import React, { useMemo, useState } from 'react';
import {
  X,
  Share2,
  MessageCircle,
  Download,
  CheckCircle2,
  Info,
  Phone,
} from 'lucide-react';
import type { DonationRecord } from '../../types/donation';
import type { MosqueSettings } from '../../types/settings';
import {
  buildWhatsAppMessage,
  shareReceiptViaWhatsApp,
  supportsNativeFileShare,
  type WhatsAppShareResult,
} from '../../services/whatsappService';
import { createReceiptPdfFile } from '../../services/pdfService';
import { normalizeMalaysiaPhone } from '../../utils/phone';

interface WhatsAppShareModalProps {
  donation: DonationRecord;
  settings: MosqueSettings;
  onClose: () => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  donation,
  settings,
  onClose,
}) => {
  const [phoneInput, setPhoneInput] = useState(donation.phone || '');
  const [sharing, setSharing] = useState(false);
  const [result, setResult] = useState<WhatsAppShareResult | null>(null);

  const normalizedPhone = useMemo(
    () => normalizeMalaysiaPhone(phoneInput),
    [phoneInput]
  );

  const messagePreview = useMemo(
    () => buildWhatsAppMessage(donation),
    [donation]
  );

  const canNativeShare = useMemo(() => {
    try {
      const probeFile = createReceiptPdfFile(donation, settings);
      return supportsNativeFileShare(probeFile);
    } catch {
      return false;
    }
  }, [donation, settings]);

  const handleShare = async (preferDirectPhoneLink: boolean) => {
    setSharing(true);
    setResult(null);
    try {
      const res = await shareReceiptViaWhatsApp(donation, settings, {
        preferDirectPhoneLink,
        phoneOverride: phoneInput,
      });
      setResult(res);
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-masjid-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between bg-masjid-800 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-5 w-5 text-emas-300" />
            <div>
              <h3 className="text-sm font-bold">Kongsi Resit Melalui WhatsApp</h3>
              <p className="text-xs text-masjid-200">{donation.receiptNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-masjid-200 hover:bg-masjid-700 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 max-h-[80vh] overflow-y-auto">
          {/* Nombor Telefon Penerima */}
          <div>
            <label className="label-field flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-masjid-700" />
              Nombor Telefon Penerima (Pilihan untuk pautan terus wa.me)
            </label>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="Cth: 019-1234567"
              className="input-field"
            />
            {phoneInput.trim() && (
              <p
                className={`mt-1 text-xs ${
                  normalizedPhone ? 'text-masjid-700' : 'text-amber-600'
                }`}
              >
                {normalizedPhone
                  ? `Format WhatsApp disahkan: +${normalizedPhone}`
                  : 'Format nombor telefon tidak lengkap. Anda masih boleh berkongsi tanpa nombor.'}
              </p>
            )}
          </div>

          {/* Pratonton Mesej */}
          <div>
            <p className="label-field">Pratonton Mesej WhatsApp</p>
            <pre className="whitespace-pre-wrap rounded-xl border border-masjid-100 bg-masjid-50/60 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
              {messagePreview}
            </pre>
          </div>

          {/* Penerangan Kaedah Perkongsian */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <p>
              {canNativeShare
                ? 'Peranti anda menyokong perkongsian fail terus (Web Share). Anda boleh berkongsi fail PDF terus melalui helaian kongsi WhatsApp, atau muat turun PDF dan buka sembang nombor penyumbang.'
                : 'Pelayar ini tidak menyokong lampiran fail terus ke WhatsApp. Sistem akan memuat turun fail PDF resit dan membuka WhatsApp dengan mesej pra-isi. Sila lampirkan fail PDF tersebut secara manual sebelum menghantar.'}
            </p>
          </div>

          {/* Status Selepas Tindakan */}
          {result && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                result.mode === 'cancelled'
                  ? 'border-slate-200 bg-slate-50 text-slate-700'
                  : 'border-masjid-200 bg-masjid-50 text-masjid-900'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-masjid-700 mt-0.5" />
              <p>{result.message}</p>
            </div>
          )}

          {/* Butang Tindakan */}
          <div className="flex flex-col gap-2.5 pt-1">
            {canNativeShare && (
              <button
                type="button"
                disabled={sharing}
                onClick={() => handleShare(false)}
                className="btn-primary w-full py-3"
              >
                <Share2 className="h-4 w-4" />
                {sharing
                  ? 'Menyediakan Fail PDF...'
                  : 'Kongsi Fail PDF & Mesej (Pilih WhatsApp)'}
              </button>
            )}

            <button
              type="button"
              disabled={sharing}
              onClick={() => handleShare(true)}
              className={
                canNativeShare
                  ? 'btn-secondary w-full py-2.5'
                  : 'btn-primary w-full py-3'
              }
            >
              <Download className="h-4 w-4" />
              {normalizedPhone
                ? `Muat Turun PDF & Buka WhatsApp (+${normalizedPhone})`
                : 'Muat Turun PDF & Buka WhatsApp (wa.me)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
