import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DonationRecord } from '../types/donation';
import type { MosqueSettings } from '../types/settings';
import type { DonorTypeStat, PaymentMethodStat } from '../utils/analytics';
import { amountSenToMalayWords, formatRM } from '../utils/currency';
import { formatDateDMY, formatTimestampMalaysia, getTodayMalaysiaISO } from '../utils/date';
import { formatPhoneDisplay } from '../utils/phone';
import { DEFAULT_LPS_LOGO_DATA_URL } from '../assets/defaultLogo';

const EMERALD: [number, number, number] = [15, 81, 50]; // #0f5132
const EMERALD_LIGHT: [number, number, number] = [240, 249, 244]; // #f0f9f4
const GOLD: [number, number, number] = [197, 155, 39]; // #c59b27
const SLATE_DARK: [number, number, number] = [30, 41, 59];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];
const RED_CANCEL: [number, number, number] = [185, 28, 28];

export function getReceiptFileName(receiptNo: string): string {
  return `RESIT_${receiptNo.replace(/\//g, '_')}.pdf`;
}

function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) {
    return 'WEBP';
  }
  return 'PNG';
}

/**
 * Menjana dokumen PDF A4 Resit Rasmi Sumbangan Pembinaan Masjid.
 */
export function buildReceiptPdf(
  donation: DonationRecord,
  settings: MosqueSettings
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  // Jalur atas hijau zamrud & emas
  doc.setFillColor(...EMERALD);
  doc.rect(0, 0, pageWidth, 8, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 8, pageWidth, 1.5, 'F');

  // Bingkai luar lembut
  doc.setDrawColor(218, 241, 227);
  doc.setLineWidth(0.5);
  doc.roundedRect(10, 14, pageWidth - 20, pageHeight - 28, 3, 3, 'S');

  let cursorY = 22;

  // Pengepala: Logo Rasmi (kekalkan nisbah aspek asal tanpa tertarik) + Maklumat Masjid
  const logoSource =
    settings.mosqueLogo && settings.mosqueLogo.startsWith('data:image/')
      ? settings.mosqueLogo
      : DEFAULT_LPS_LOGO_DATA_URL;
  let textStartX = marginX;

  if (logoSource) {
    try {
      const fmt = detectImageFormat(logoSource);
      const maxBox = 24;
      const imgProps = doc.getImageProperties(logoSource);
      const ratio =
        imgProps.width > 0 && imgProps.height > 0
          ? Math.min(maxBox / imgProps.width, maxBox / imgProps.height)
          : 1;
      const drawW =
        imgProps.width > 0 ? imgProps.width * ratio : maxBox;
      const drawH =
        imgProps.height > 0 ? imgProps.height * ratio : maxBox;
      const offsetX = marginX + (maxBox - drawW) / 2;
      const offsetY = cursorY + (maxBox - drawH) / 2;

      doc.addImage(logoSource, fmt, offsetX, offsetY, drawW, drawH);
      textStartX = marginX + maxBox + 5;
    } catch {
      textStartX = marginX;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...EMERALD);
  const mosqueTitleLines = doc.splitTextToSize(
    (settings.mosqueName || 'MASJID').toUpperCase(),
    pageWidth - marginX - textStartX
  );
  doc.text(mosqueTitleLines, textStartX, cursorY + 6);

  let headerInfoY = cursorY + 6 + mosqueTitleLines.length * 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_MUTED);
  if (settings.mosqueAddress && settings.mosqueAddress !== '-') {
    const addrLines = doc.splitTextToSize(
      settings.mosqueAddress,
      pageWidth - marginX - textStartX
    );
    doc.text(addrLines, textStartX, headerInfoY);
    headerInfoY += addrLines.length * 4.5;
  }
  if (settings.mosquePhone && settings.mosquePhone !== '-') {
    doc.text(`Tel: ${settings.mosquePhone}`, textStartX, headerInfoY);
    headerInfoY += 4.5;
  }

  cursorY = Math.max(cursorY + 26, headerInfoY + 4);

  // Garisan pemisah emas
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 8;

  // Tajuk Rasmi Resit
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...EMERALD);
  doc.text('RESIT RASMI SUMBANGAN', pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 6;
  doc.setFontSize(11);
  doc.setTextColor(...SLATE_DARK);
  doc.text('PEMBINAAN MASJID', pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 8;

  // Jika transaksi dibatalkan atau menunggu pengesahan, papar status jelas
  if (donation.status === 'CANCELLED') {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(...RED_CANCEL);
    doc.setLineWidth(0.6);
    doc.roundedRect(marginX, cursorY, contentWidth, 14, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...RED_CANCEL);
    doc.text('STATUS: RESIT INI TELAH DIBATALKAN', pageWidth / 2, cursorY + 6, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Sebab: ${donation.cancellationReason || '-'}`,
      pageWidth / 2,
      cursorY + 11,
      { align: 'center' }
    );
    cursorY += 19;
  } else if (donation.status === 'PENDING') {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.5);
    doc.roundedRect(marginX, cursorY, contentWidth, 10, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(180, 83, 9);
    doc.text(
      'STATUS: MENUNGGU PENGESAHAN PENTADBIR UTAMA',
      pageWidth / 2,
      cursorY + 6.5,
      { align: 'center' }
    );
    cursorY += 14;
  }

  // Kotak No. Resit & Tarikh
  doc.setFillColor(...EMERALD_LIGHT);
  doc.setDrawColor(183, 226, 202);
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, cursorY, contentWidth, 18, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_MUTED);
  doc.text('NO. RESIT RASMI', marginX + 5, cursorY + 6);
  doc.text('TARIKH PEMBAYARAN', pageWidth - marginX - 5, cursorY + 6, {
    align: 'right',
  });

  doc.setFontSize(13);
  doc.setTextColor(...EMERALD);
  doc.text(donation.receiptNo, marginX + 5, cursorY + 13.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text(formatDateDMY(donation.donationDate), pageWidth - marginX - 5, cursorY + 13.5, {
    align: 'right',
  });

  cursorY += 24;

  // Jadual Maklumat Penyumbang & Transaksi
  const detailRows: [string, string][] = [
    ['Diterima Daripada', donation.donorName],
    ['Jenis Penyumbang', donation.donorType],
  ];

  if (donation.phone && donation.phone.trim()) {
    detailRows.push(['No. Telefon', formatPhoneDisplay(donation.phone)]);
  }

  detailRows.push(
    ['Tujuan Sumbangan', settings.receiptPurpose || 'Sumbangan Dana Pembinaan Masjid'],
    ['Kaedah Pembayaran', donation.paymentMethod]
  );

  if (donation.note && donation.note.trim()) {
    detailRows.push(['Catatan', donation.note.trim()]);
  }

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 10,
      cellPadding: { top: 3.8, right: 4, bottom: 3.8, left: 4 },
      textColor: SLATE_DARK,
      lineColor: [226, 232, 240],
      lineWidth: 0.3,
    },
    columnStyles: {
      0: {
        cellWidth: 52,
        fontStyle: 'bold',
        fillColor: [248, 250, 249],
        textColor: SLATE_MUTED,
      },
      1: {
        cellWidth: contentWidth - 52,
        fontStyle: 'normal',
      },
    },
    body: detailRows,
  });

  const tableEndY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ||
    cursorY + 55;
  cursorY = tableEndY + 8;

  // Kotak Jumlah Sumbangan terserlah
  doc.setFillColor(...EMERALD);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 3, 3, 'F');
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.roundedRect(marginX + 1, cursorY + 1, contentWidth - 2, 22, 2.5, 2.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(218, 241, 227);
  doc.text('JUMLAH SUMBANGAN DITERIMA', marginX + 6, cursorY + 7);

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(formatRM(donation.amountSen), pageWidth - marginX - 6, cursorY + 11.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.8);
  doc.setTextColor(249, 240, 208);
  const wordsText = amountSenToMalayWords(donation.amountSen);
  const wrappedWords = doc.splitTextToSize(wordsText, contentWidth - 12);
  doc.text(wrappedWords, marginX + 6, cursorY + 17.5);

  cursorY += 32;

  // Ucapan Terima Kasih
  doc.setFillColor(253, 250, 240);
  doc.setDrawColor(242, 222, 155);
  doc.setLineWidth(0.4);
  const thankYouMsg =
    settings.receiptMessage ||
    'Terima kasih atas sumbangan anda. Semoga sumbangan ini menjadi amal jariah dan mendapat ganjaran daripada Allah SWT.';
  const thankYouLines = doc.splitTextToSize(thankYouMsg, contentWidth - 14);
  const msgBoxHeight = Math.max(18, thankYouLines.length * 5 + 10);

  doc.roundedRect(marginX, cursorY, contentWidth, msgBoxHeight, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(106, 76, 27);
  doc.text(thankYouLines, pageWidth / 2, cursorY + 7.5, { align: 'center' });

  cursorY += msgBoxHeight + 14;

  // Bahagian Pegawai Diberi Kuasa & Maklumat Perekod
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_MUTED);
  doc.text('DIKELUARKAN BAGI PIHAK JAWATANKUASA', marginX, cursorY);
  doc.text('MAKLUMAT REKOD SISTEM', pageWidth - marginX, cursorY, { align: 'right' });

  cursorY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...SLATE_DARK);
  doc.text(
    settings.signatoryName || 'Bendahari Jawatankuasa Pembinaan Masjid',
    marginX,
    cursorY
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE_MUTED);
  doc.text(`Direkod oleh: ${donation.recorderName}`, pageWidth - marginX, cursorY, {
    align: 'right',
  });

  cursorY += 5;
  doc.text(
    settings.signatoryPosition || 'Jawatankuasa Pembinaan Masjid',
    marginX,
    cursorY
  );
  doc.text(
    `Tarikh/Masa Rekod: ${formatTimestampMalaysia(donation.createdAt)}`,
    pageWidth - marginX,
    cursorY,
    { align: 'right' }
  );

  // Pengaki (Footer)
  const footerY = pageHeight - 20;
  doc.setDrawColor(218, 241, 227);
  doc.setLineWidth(0.4);
  doc.line(marginX, footerY - 5, pageWidth - marginX, footerY - 5);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(...SLATE_MUTED);
  doc.text(
    'Resit ini dijana secara komputer oleh Sistem Rekod Sumbangan Pembinaan Masjid dan sah tanpa tandatangan fizikal.',
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${settings.mosqueName}  •  No. Resit: ${donation.receiptNo}`,
    pageWidth / 2,
    footerY + 4.5,
    { align: 'center' }
  );

  return doc;
}

export function createReceiptPdfFile(
  donation: DonationRecord,
  settings: MosqueSettings
): File {
  const doc = buildReceiptPdf(donation, settings);
  const blob = doc.output('blob');
  return new File([blob], getReceiptFileName(donation.receiptNo), {
    type: 'application/pdf',
  });
}

export function downloadReceiptPdf(
  donation: DonationRecord,
  settings: MosqueSettings
): string {
  const doc = buildReceiptPdf(donation, settings);
  const filename = getReceiptFileName(donation.receiptNo);
  doc.save(filename);
  return filename;
}

export function printReceiptPdf(
  donation: DonationRecord,
  settings: MosqueSettings
): void {
  const doc = buildReceiptPdf(donation, settings);
  const blobUrl = URL.createObjectURL(doc.output('blob'));
  const printWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer');

  if (!printWindow) {
    // Fallback jika pop-up disekat pelayar: muat turun fail PDF
    doc.save(getReceiptFileName(donation.receiptNo));
  }

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60_000);
}

export interface ReportPdfPayload {
  title: string;
  periodLabel: string;
  settings: MosqueSettings;
  totalActiveSen: number;
  activeCount: number;
  cancelledCount: number;
  uniqueDonorCount: number;
  paymentBreakdown: PaymentMethodStat[];
  donorTypeBreakdown: DonorTypeStat[];
  donations: DonationRecord[];
}

export function exportDonationReportPdf(payload: ReportPdfPayload): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;

  // Header
  doc.setFillColor(...EMERALD);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(payload.settings.mosqueName.toUpperCase(), marginX, 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(218, 241, 227);
  doc.text(payload.title, marginX, 17.5);

  doc.setFontSize(8.5);
  doc.text(
    `Dijana: ${formatDateDMY(getTodayMalaysiaISO())}`,
    pageWidth - marginX,
    17.5,
    { align: 'right' }
  );

  let y = 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...SLATE_DARK);
  doc.text(`Tempoh Laporan: ${payload.periodLabel}`, marginX, y);
  y += 6;

  // Ringkasan KPI
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [
      [
        'Jumlah Kutipan Aktif',
        'Transaksi Aktif',
        'Jumlah Penyumbang',
        'Transaksi Dibatalkan',
      ],
    ],
    body: [
      [
        formatRM(payload.totalActiveSen),
        String(payload.activeCount),
        String(payload.uniqueDonorCount),
        String(payload.cancelledCount),
      ],
    ],
    headStyles: { fillColor: EMERALD, fontSize: 9 },
    styles: { fontSize: 9.5, halign: 'center' },
  });

  y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ||
      y + 20) + 7;

  // Pecahan Kaedah Pembayaran & Jenis Penyumbang
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...EMERALD);
  doc.text('Pecahan Mengikut Kaedah Pembayaran (Transaksi Aktif)', marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    head: [['Kaedah Pembayaran', 'Bil. Transaksi', 'Jumlah (RM)', 'Peratus (%)']],
    body: payload.paymentBreakdown.map((p) => [
      p.method,
      String(p.count),
      formatRM(p.amountSen),
      `${p.percentage.toFixed(1)}%`,
    ]),
    headStyles: { fillColor: EMERALD, fontSize: 8.5 },
    styles: { fontSize: 8.5 },
  });

  y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ||
      y + 30) + 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...EMERALD);
  doc.text('Pecahan Mengikut Jenis Penyumbang (Transaksi Aktif)', marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    head: [['Jenis Penyumbang', 'Bil. Transaksi', 'Jumlah (RM)', 'Peratus (%)']],
    body: payload.donorTypeBreakdown.map((d) => [
      d.donorType,
      String(d.count),
      formatRM(d.amountSen),
      `${d.percentage.toFixed(1)}%`,
    ]),
    headStyles: { fillColor: EMERALD, fontSize: 8.5 },
    styles: { fontSize: 8.5 },
  });

  y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ||
      y + 30) + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...EMERALD);
  doc.text('Senarai Transaksi Sumbangan', marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [
      [
        'No. Resit',
        'Tarikh',
        'Nama Penyumbang',
        'Kaedah',
        'Jumlah (RM)',
        'Direkod Oleh',
        'Status',
      ],
    ],
    body: payload.donations.map((d) => [
      d.receiptNo,
      formatDateDMY(d.donationDate),
      d.donorName,
      d.paymentMethod,
      formatRM(d.amountSen),
      d.recorderName,
      d.status === 'ACTIVE'
        ? 'Disahkan'
        : d.status === 'PENDING'
          ? 'Menunggu Pengesahan'
          : 'Dibatalkan',
    ]),
    headStyles: { fillColor: EMERALD, fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: {
      4: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const safeDate = getTodayMalaysiaISO();
  doc.save(`LAPORAN_SUMBANGAN_${safeDate}.pdf`);
}
