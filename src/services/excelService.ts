import ExcelJS from 'exceljs';
import type { DonationRecord } from '../types/donation';
import type { MosqueSettings } from '../types/settings';
import type { DonorTypeStat, PaymentMethodStat } from '../utils/analytics';
import { senToRm } from '../utils/currency';
import { formatDateDMY, formatTimestampMalaysia, getTodayMalaysiaISO } from '../utils/date';

export interface ReportExcelPayload {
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

export async function exportDonationReportExcel(
  payload: ReportExcelPayload
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = payload.settings.mosqueName;
  workbook.created = new Date();

  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F5132' },
  };
  const headerFont: Partial<ExcelJS.Font> = {
    bold: true,
    color: { argb: 'FFFFFFFF' },
    size: 11,
  };

  // Lembaran 1: Ringkasan Laporan
  const summarySheet = workbook.addWorksheet('Ringkasan Laporan');
  summarySheet.columns = [
    { width: 32 },
    { width: 22 },
    { width: 22 },
    { width: 16 },
  ];

  summarySheet.addRow([payload.settings.mosqueName.toUpperCase()]).font = {
    bold: true,
    size: 14,
    color: { argb: 'FF0F5132' },
  };
  summarySheet.addRow([payload.title]).font = { bold: true, size: 11 };
  summarySheet.addRow([`Tempoh Laporan: ${payload.periodLabel}`]);
  summarySheet.addRow([`Tarikh Dijana: ${formatDateDMY(getTodayMalaysiaISO())}`]);
  summarySheet.addRow([]);

  const kpiHeader = summarySheet.addRow(['Metrik Utama', 'Nilai']);
  kpiHeader.eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });

  const totalRow = summarySheet.addRow([
    'Jumlah Kutipan Aktif (RM)',
    senToRm(payload.totalActiveSen),
  ]);
  totalRow.getCell(2).numFmt = '"RM "#,##0.00';
  totalRow.getCell(2).font = { bold: true };

  summarySheet.addRow(['Jumlah Transaksi Aktif', payload.activeCount]);
  summarySheet.addRow(['Jumlah Penyumbang', payload.uniqueDonorCount]);
  summarySheet.addRow([
    'Transaksi Dibatalkan (Dikecualikan)',
    payload.cancelledCount,
  ]);
  summarySheet.addRow([]);

  // Pecahan Kaedah Pembayaran
  const pmHeader = summarySheet.addRow([
    'Kaedah Pembayaran',
    'Bil. Transaksi',
    'Jumlah (RM)',
    'Peratus (%)',
  ]);
  pmHeader.eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  for (const pm of payload.paymentBreakdown) {
    const r = summarySheet.addRow([
      pm.method,
      pm.count,
      senToRm(pm.amountSen),
      `${pm.percentage.toFixed(1)}%`,
    ]);
    r.getCell(3).numFmt = '"RM "#,##0.00';
  }
  summarySheet.addRow([]);

  // Pecahan Jenis Penyumbang
  const dtHeader = summarySheet.addRow([
    'Jenis Penyumbang',
    'Bil. Transaksi',
    'Jumlah (RM)',
    'Peratus (%)',
  ]);
  dtHeader.eachCell((c) => {
    c.fill = headerFill;
    c.font = headerFont;
  });
  for (const dt of payload.donorTypeBreakdown) {
    const r = summarySheet.addRow([
      dt.donorType,
      dt.count,
      senToRm(dt.amountSen),
      `${dt.percentage.toFixed(1)}%`,
    ]);
    r.getCell(3).numFmt = '"RM "#,##0.00';
  }

  // Lembaran 2: Senarai Transaksi
  const txSheet = workbook.addWorksheet('Senarai Transaksi');
  txSheet.columns = [
    { header: 'No. Resit', key: 'receiptNo', width: 20 },
    { header: 'Tarikh Pembayaran', key: 'donationDate', width: 16 },
    { header: 'Nama Penyumbang', key: 'donorName', width: 30 },
    { header: 'Jenis Penyumbang', key: 'donorType', width: 16 },
    { header: 'No. Telefon', key: 'phone', width: 16 },
    { header: 'Jumlah (RM)', key: 'amountRm', width: 16 },
    { header: 'Kaedah Pembayaran', key: 'paymentMethod', width: 18 },
    { header: 'Direkod Oleh', key: 'recorderName', width: 24 },
    { header: 'Tarikh & Masa Rekod', key: 'createdAt', width: 20 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Catatan / Sebab Batal', key: 'note', width: 32 },
  ];

  txSheet.getRow(1).eachCell((cell) => {
    cell.fill = headerFill;
    cell.font = headerFont;
  });

  for (const d of payload.donations) {
    const row = txSheet.addRow({
      receiptNo: d.receiptNo,
      donationDate: formatDateDMY(d.donationDate),
      donorName: d.donorName,
      donorType: d.donorType,
      phone: d.phone || '-',
      amountRm: senToRm(d.amountSen),
      paymentMethod: d.paymentMethod,
      recorderName: d.recorderName,
      createdAt: formatTimestampMalaysia(d.createdAt),
      status:
        d.status === 'ACTIVE'
          ? 'Disahkan'
          : d.status === 'PENDING'
            ? 'Menunggu Pengesahan'
            : 'Dibatalkan',
      note:
        d.status === 'CANCELLED'
          ? `DIBATALKAN: ${d.cancellationReason || '-'}`
          : d.note || '-',
    });
    row.getCell('amountRm').numFmt = '"RM "#,##0.00';
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `LAPORAN_SUMBANGAN_${getTodayMalaysiaISO()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
