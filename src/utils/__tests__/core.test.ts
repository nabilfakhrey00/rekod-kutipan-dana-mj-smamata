import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  amountSenToMalayWords,
  formatRM,
  parseRmToSen,
} from '../currency';
import { formatDateDMY, formatMonthYearMalay } from '../date';
import { normalizeMalaysiaPhone } from '../phone';
import {
  formatReceiptNumber,
  normalizeDonorName,
  sanitizeReceiptPrefix,
  toReceiptIndexKey,
} from '../receipt';
import {
  computeAnnualCollection,
  computeDailyCollection,
  computeDashboardSummary,
  computeDonorTypeBreakdown,
  computeMonthlySeries,
  computePaymentMethodBreakdown,
} from '../analytics';
import { buildWhatsAppMessage } from '../../services/whatsappService';
import { findPotentialRecentDuplicate } from '../../services/donationService';
import type { DonationRecord } from '../../types/donation';

const makeDonation = (overrides: Partial<DonationRecord>): DonationRecord => ({
  id: 'don-1',
  receiptNo: 'MATA/2026/000001',
  receiptYear: 2026,
  receiptSequence: 1,
  donorName: 'Haji Ismail bin Yusof',
  donorNameNormalized: 'haji ismail bin yusof',
  donorType: 'Individu',
  phone: '019-1234567',
  amountSen: 5000,
  paymentMethod: 'QR DuitNow',
  donationDate: '2026-12-15',
  note: '',
  status: 'ACTIVE',
  clientRequestId: 'req-1',
  createdAt: Date.now(),
  createdBy: 'uid-ajk-1',
  recorderName: 'Ustaz Ahmad',
  ...overrides,
});

describe('Utiliti Mata Wang (Integer Sen)', () => {
  it('menukar RM kepada integer sen dengan tepat', () => {
    expect(parseRmToSen('50.00')).toBe(5000);
    expect(parseRmToSen('50')).toBe(5000);
    expect(parseRmToSen('1,250.5')).toBe(125050);
    expect(parseRmToSen('0.05')).toBe(5);
    expect(parseRmToSen('0')).toBeNull();
    expect(parseRmToSen('-10')).toBeNull();
    expect(parseRmToSen('10.123')).toBeNull();
    expect(parseRmToSen('abc')).toBeNull();
  });

  it('memformat jumlah RM dan perkataan Bahasa Melayu dengan betul', () => {
    expect(formatRM(5000)).toBe('RM 50.00');
    expect(formatRM(125075)).toBe('RM 1,250.75');
    expect(amountSenToMalayWords(50000)).toBe('Ringgit Malaysia Lima Ratus Sahaja');
    expect(amountSenToMalayWords(5025)).toBe(
      'Ringgit Malaysia Lima Puluh dan Dua Puluh Lima Sen Sahaja'
    );
  });
});

describe('Penomboran Resit Rasmi & Normalisasi', () => {
  it('menjana format rasmi MATA/YYYY/000001', () => {
    expect(formatReceiptNumber('MATA', 2026, 1)).toBe('MATA/2026/000001');
    expect(formatReceiptNumber('mata', 2026, 42)).toBe('MATA/2026/000042');
    expect(toReceiptIndexKey('MATA/2026/000001')).toBe('MATA_2026_000001');
    expect(sanitizeReceiptPrefix('ma-ta 1')).toBe('MATA1');
    expect(sanitizeReceiptPrefix('m@ta 1')).toBe('MTA1');
    expect(normalizeDonorName('  Haji   Ismail Bin Yusof  ')).toBe(
      'haji ismail bin yusof'
    );
  });

  it('memformat tarikh kepada DD/MM/YYYY', () => {
    expect(formatDateDMY('2026-12-15')).toBe('15/12/2026');
    expect(formatMonthYearMalay('2026-03')).toBe('Mac 2026');
  });

  it('menormalkan nombor telefon Malaysia untuk WhatsApp', () => {
    expect(normalizeMalaysiaPhone('019-123 4567')).toBe('60191234567');
    expect(normalizeMalaysiaPhone('+60 12-3456789')).toBe('60123456789');
    expect(normalizeMalaysiaPhone('123')).toBeNull();
    expect(normalizeMalaysiaPhone('')).toBeNull();
  });
});

describe('Pengiraan Dashboard, Laporan & Pengecualian Transaksi Dibatalkan', () => {
  const refDate = new Date('2026-12-15T10:00:00+08:00');
  const sample: DonationRecord[] = [
    makeDonation({
      id: '1',
      receiptNo: 'MATA/2026/000001',
      donorName: 'Haji Ismail',
      donorNameNormalized: 'haji ismail',
      donorType: 'Individu',
      amountSen: 10000, // RM100
      paymentMethod: 'QR DuitNow',
      donationDate: '2026-12-15',
      status: 'ACTIVE',
    }),
    makeDonation({
      id: '2',
      receiptNo: 'MATA/2026/000002',
      donorName: '  haji   ismail ',
      donorNameNormalized: 'haji ismail',
      donorType: 'Individu',
      amountSen: 5000, // RM50 (penyumbang sama, transaksi berasingan)
      paymentMethod: 'Tunai',
      donationDate: '2026-12-10',
      status: 'ACTIVE',
    }),
    makeDonation({
      id: '3',
      receiptNo: 'MATA/2026/000003',
      donorName: 'Syarikat Barakah Sdn Bhd',
      donorNameNormalized: 'syarikat barakah sdn bhd',
      donorType: 'Syarikat',
      amountSen: 50000, // RM500
      paymentMethod: 'Bank Transfer',
      donationDate: '2026-11-20',
      status: 'ACTIVE',
    }),
    makeDonation({
      id: '4',
      receiptNo: 'MATA/2026/000004',
      donorName: 'Transaksi Tersilap',
      donorNameNormalized: 'transaksi tersilap',
      donorType: 'Organisasi',
      amountSen: 99900, // MESTI DIKECUALIKAN
      paymentMethod: 'Cek',
      donationDate: '2026-12-15',
      status: 'CANCELLED',
      cancellationReason: 'Tersilap jumlah',
    }),
    makeDonation({
      id: '5',
      receiptNo: 'MATA/2026/000005',
      donorName: 'Penyumbang Belum Disahkan',
      donorNameNormalized: 'penyumbang belum disahkan',
      donorType: 'Individu',
      amountSen: 30000, // RM300 — MENUNGGU PENGESAHAN, MESTI DIKECUALIKAN DARIPADA JUMLAH TERKUMPUL
      paymentMethod: 'QR DuitNow',
      donationDate: '2026-12-15',
      status: 'PENDING',
    }),
  ];

  it('mengecualikan transaksi menunggu pengesahan & dibatalkan daripada semua jumlah terkumpul', () => {
    const summary = computeDashboardSummary(sample, refDate);
    expect(summary.totalAmountSen).toBe(65000); // RM650.00 (sahaja yang DISAHKAN)
    expect(summary.thisMonthAmountSen).toBe(15000); // RM150.00
    expect(summary.todayAmountSen).toBe(10000); // RM100.00
    expect(summary.activeTransactionCount).toBe(3);
    expect(summary.pendingTransactionCount).toBe(1);
    expect(summary.pendingAmountSen).toBe(30000);
    expect(summary.cancelledTransactionCount).toBe(1);
    expect(summary.uniqueDonorCount).toBe(2); // Haji Ismail (2 tx) + Syarikat Barakah (1 tx)
  });

  it('mengira siri bulanan, kaedah pembayaran, jenis penyumbang, harian & tahunan', () => {
    const monthly = computeMonthlySeries(sample, 2026);
    expect(monthly[10].amountSen).toBe(50000); // November
    expect(monthly[11].amountSen).toBe(15000); // Disember (batal dikecualikan)

    const pm = computePaymentMethodBreakdown(sample);
    const cekStat = pm.find((x) => x.method === 'Cek');
    expect(cekStat?.amountSen).toBe(0); // transaksi cek dibatalkan

    const dt = computeDonorTypeBreakdown(sample);
    expect(dt.find((x) => x.donorType === 'Syarikat')?.amountSen).toBe(50000);

    const daily = computeDailyCollection(sample);
    expect(daily[0]).toEqual({ date: '2026-12-15', amountSen: 10000, count: 1 });

    const annual = computeAnnualCollection(sample);
    expect(annual[0]).toEqual({
      year: 2026,
      amountSen: 65000,
      count: 3,
      uniqueDonors: 2,
    });
  });
});

describe('Mesej WhatsApp & Pengesanan Penduaan Lembut', () => {
  it('membina mesej WhatsApp Bahasa Melayu dengan maklumat lengkap', () => {
    const d = makeDonation({
      donorName: 'Puan Aminah',
      amountSen: 25050,
      receiptNo: 'MATA/2026/000099',
    });
    const msg = buildWhatsAppMessage(d);
    expect(msg).toContain('Assalamualaikum.');
    expect(msg).toContain('Puan Aminah');
    expect(msg).toContain('RM250.50');
    expect(msg).toContain('MATA/2026/000099');
  });

  it('mengesan transaksi serupa dalam tempoh 5 minit terakhir', () => {
    const recent = makeDonation({
      donorName: 'Encik Ali',
      donorNameNormalized: 'encik ali',
      amountSen: 10000,
      donationDate: '2026-12-15',
      createdAt: Date.now() - 60_000,
    });
    expect(
      findPotentialRecentDuplicate([recent], 'Encik Ali', 10000, '2026-12-15')
    ).toBeTruthy();
    expect(
      findPotentialRecentDuplicate([recent], 'Encik Ali', 20000, '2026-12-15')
    ).toBeNull();
  });
});

describe('Pengesahan Struktur Peraturan Keselamatan RTDB (database.rules.json)', () => {
  it('mempunyai peraturan lalai sekat semua & perlindungan ketat', () => {
    const raw = readFileSync(resolve(process.cwd(), 'database.rules.json'), 'utf-8');
    const rules = JSON.parse(raw);

    expect(rules.rules['.read']).toBe(false);
    expect(rules.rules['.write']).toBe(false);
    // Pastikan tiada medan tambahan (seperti password) dibenarkan dalam /users/$uid
    expect(rules.rules.users.$uid.$other['.validate']).toBe(false);
    // Pastikan AJK hanya boleh mencipta rekod PENDING dan hanya ADMIN boleh kemas kini/padam
    expect(rules.rules.donations.$donationId['.validate']).toContain(
      "newData.child('status').val() === 'PENDING'"
    );
    expect(rules.rules.donations.$donationId['.write']).toContain(
      "data.exists() && root.child('users').child(auth.uid).child('role').val() === 'ADMIN'"
    );
    // Pastikan /receiptCounters hanya boleh meningkat +1 secara atomik
    expect(rules.rules.receiptCounters.$year.lastNumber['.write']).toContain(
      'newData.val() === data.val() + 1'
    );
    // Pastikan /auditLogs hanya boleh ditambah (!data.exists())
    expect(rules.rules.auditLogs.$logId['.write']).toContain('!data.exists()');
  });
});
