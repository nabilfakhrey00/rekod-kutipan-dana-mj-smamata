import type { DonationRecord } from '../types/donation';
import type { MosqueSettings } from '../types/settings';
import { formatRM } from '../utils/currency';
import { normalizeMalaysiaPhone } from '../utils/phone';
import { createReceiptPdfFile, downloadReceiptPdf } from './pdfService';

export function buildWhatsAppMessage(donation: DonationRecord): string {
  const amountText = formatRM(donation.amountSen, false);
  return [
    'Assalamualaikum.',
    '',
    `Terima kasih kepada ${donation.donorName} atas sumbangan sebanyak RM${amountText} bagi pembinaan masjid.`,
    '',
    `No. Resit: ${donation.receiptNo}`,
    '',
    'Semoga sumbangan ini menjadi amal jariah.',
    '',
    'Terima kasih.',
  ].join('\n');
}

export function supportsNativeFileShare(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export interface WhatsAppShareResult {
  mode: 'native-share' | 'wa-fallback' | 'cancelled';
  downloadedFileName?: string;
  normalizedPhone?: string | null;
  message: string;
}

/**
 * Aliran perkongsian WhatsApp:
 * 1. Jana fail PDF resit terlebih dahulu.
 * 2. Jika preferDirectNumber=false dan Web Share API dengan fail disokong,
 *    buka helaian kongsi peranti supaya AJK pilih WhatsApp bersama fail PDF.
 * 3. Jika tidak disokong atau AJK memilih pautan terus ke nombor penyumbang,
 *    muat turun PDF dan buka wa.me dengan mesej pra-isi serta maklumkan
 *    pengguna perlu melampirkan PDF secara manual.
 */
export async function shareReceiptViaWhatsApp(
  donation: DonationRecord,
  settings: MosqueSettings,
  options?: { preferDirectPhoneLink?: boolean; phoneOverride?: string }
): Promise<WhatsAppShareResult> {
  const text = buildWhatsAppMessage(donation);
  const pdfFile = createReceiptPdfFile(donation, settings);
  const rawPhone = options?.phoneOverride ?? donation.phone;
  const normalizedPhone = normalizeMalaysiaPhone(rawPhone);

  if (!options?.preferDirectPhoneLink && supportsNativeFileShare(pdfFile)) {
    try {
      await navigator.share({
        title: `Resit Rasmi ${donation.receiptNo}`,
        text,
        files: [pdfFile],
      });
      return {
        mode: 'native-share',
        normalizedPhone,
        message:
          'Helaian kongsi peranti telah dibuka bersama fail PDF resit. Sila sahkan penghantaran di dalam WhatsApp.',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          mode: 'cancelled',
          normalizedPhone,
          message: 'Perkongsian dibatalkan oleh pengguna.',
        };
      }
      // Teruskan ke kaedah fallback jika pelayar gagal melaksanakan Web Share
    }
  }

  // Fallback: Muat turun fail PDF dan buka wa.me dengan teks pra-isi
  const downloadedFileName = downloadReceiptPdf(donation, settings);
  const encodedText = encodeURIComponent(text);
  const waUrl = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;

  window.open(waUrl, '_blank', 'noopener,noreferrer');

  return {
    mode: 'wa-fallback',
    downloadedFileName,
    normalizedPhone,
    message: `Fail resit (${downloadedFileName}) telah dimuat turun dan WhatsApp dibuka dengan mesej pra-isi. Sila lampirkan fail PDF yang dimuat turun secara manual di dalam sembang WhatsApp sebelum menghantar.`,
  };
}
