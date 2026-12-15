import React, { useMemo, useState } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  Calendar,
  Wallet,
  ReceiptText,
  Users,
  Ban,
} from 'lucide-react';
import { useDonations } from '../contexts/DonationsContext';
import { useSettings } from '../contexts/SettingsContext';
import {
  computeAnnualCollection,
  computeDailyCollection,
  computeDonorTypeBreakdown,
  computeMonthlySeries,
  computePaymentMethodBreakdown,
} from '../utils/analytics';
import { formatRM } from '../utils/currency';
import {
  formatDateDMY,
  getCurrentMonthMalaysia,
  getCurrentYearMalaysia,
  getTodayMalaysiaISO,
  MALAY_MONTHS_FULL,
} from '../utils/date';
import { normalizeDonorName } from '../utils/receipt';
import { exportDonationReportPdf } from '../services/pdfService';

type ReportMode = 'daily' | 'monthly' | 'annual' | 'range' | 'all';

export const ReportsPage: React.FC = () => {
  const { donations, loading } = useDonations();
  const { settings } = useSettings();

  const todayIso = getTodayMalaysiaISO();
  const currentYear = getCurrentYearMalaysia();
  const currentMonth = getCurrentMonthMalaysia(); // YYYY-MM

  const [mode, setMode] = useState<ReportMode>('monthly');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(todayIso);
  const [exportingExcel, setExportingExcel] = useState(false);

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear]);
    for (const d of donations) {
      const y = Number.parseInt(d.donationDate.slice(0, 4), 10);
      if (!Number.isNaN(y)) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [donations, currentYear]);

  const { periodLabel, filteredDonations } = useMemo(() => {
    if (mode === 'daily') {
      return {
        periodLabel: `Kutipan Harian — ${formatDateDMY(selectedDate)}`,
        filteredDonations: donations.filter((d) => d.donationDate === selectedDate),
      };
    }
    if (mode === 'monthly') {
      const [y, m] = selectedMonth.split('-');
      const mName = MALAY_MONTHS_FULL[Number(m) - 1] || m;
      return {
        periodLabel: `Kutipan Bulanan — ${mName} ${y}`,
        filteredDonations: donations.filter((d) =>
          d.donationDate.startsWith(selectedMonth)
        ),
      };
    }
    if (mode === 'annual') {
      return {
        periodLabel: `Kutipan Tahunan — Tahun ${selectedYear}`,
        filteredDonations: donations.filter((d) =>
          d.donationDate.startsWith(`${selectedYear}-`)
        ),
      };
    }
    if (mode === 'range') {
      return {
        periodLabel: `Julat Tarikh — ${formatDateDMY(startDate)} hingga ${formatDateDMY(endDate)}`,
        filteredDonations: donations.filter(
          (d) => d.donationDate >= startDate && d.donationDate <= endDate
        ),
      };
    }
    return {
      periodLabel: 'Keseluruhan Tempoh Rekod',
      filteredDonations: donations,
    };
  }, [donations, mode, selectedDate, selectedMonth, selectedYear, startDate, endDate]);

  const activeDonations = useMemo(
    () => filteredDonations.filter((d) => d.status === 'ACTIVE'),
    [filteredDonations]
  );

  const pendingCount = useMemo(
    () => filteredDonations.filter((d) => d.status === 'PENDING').length,
    [filteredDonations]
  );

  const cancelledCount = useMemo(
    () => filteredDonations.filter((d) => d.status === 'CANCELLED').length,
    [filteredDonations]
  );

  const totalActiveSen = useMemo(
    () => activeDonations.reduce((sum, d) => sum + d.amountSen, 0),
    [activeDonations]
  );

  const uniqueDonorCount = useMemo(() => {
    const set = new Set<string>();
    for (const d of activeDonations) {
      set.add(d.donorNameNormalized || normalizeDonorName(d.donorName));
    }
    return set.size;
  }, [activeDonations]);

  const paymentBreakdown = useMemo(
    () => computePaymentMethodBreakdown(filteredDonations),
    [filteredDonations]
  );

  const donorTypeBreakdown = useMemo(
    () => computeDonorTypeBreakdown(filteredDonations),
    [filteredDonations]
  );

  const dailySummary = useMemo(
    () => computeDailyCollection(filteredDonations),
    [filteredDonations]
  );

  const monthlySummary = useMemo(
    () => computeMonthlySeries(donations, selectedYear),
    [donations, selectedYear]
  );

  const annualSummary = useMemo(
    () => computeAnnualCollection(donations),
    [donations]
  );

  const handleExportPdf = () => {
    exportDonationReportPdf({
      title: 'LAPORAN SUMBANGAN PEMBINAAN MASJID',
      periodLabel,
      settings,
      totalActiveSen,
      activeCount: activeDonations.length,
      cancelledCount,
      uniqueDonorCount,
      paymentBreakdown,
      donorTypeBreakdown,
      donations: filteredDonations,
    });
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      const { exportDonationReportExcel } = await import('../services/excelService');
      await exportDonationReportExcel({
        title: 'LAPORAN SUMBANGAN PEMBINAAN MASJID',
        periodLabel,
        settings,
        totalActiveSen,
        activeCount: activeDonations.length,
        cancelledCount,
        uniqueDonorCount,
        paymentBreakdown,
        donorTypeBreakdown,
        donations: filteredDonations,
      });
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Kawalan Tempoh & Eksport */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-extrabold text-masjid-900">
              Laporan & Analitik Sumbangan
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Semua jumlah kutipan hanya mengambil kira transaksi yang telah{' '}
              <strong>disahkan oleh Pentadbir Utama</strong> (transaksi menunggu pengesahan
              & dibatalkan dikecualikan).
              {pendingCount > 0 && (
                <span className="ml-1 font-semibold text-amber-700">
                  [{pendingCount} menunggu pengesahan]
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="btn-primary text-xs sm:text-sm"
            >
              <FileDown className="h-4 w-4" />
              Eksport PDF
            </button>
            <button
              type="button"
              disabled={exportingExcel}
              onClick={handleExportExcel}
              className="btn-gold text-xs sm:text-sm"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {exportingExcel ? 'Menjana Excel...' : 'Eksport Excel (.xlsx)'}
            </button>
          </div>
        </div>

        {/* Tab Jenis Tempoh */}
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {(
            [
              ['daily', 'Harian'],
              ['monthly', 'Bulanan'],
              ['annual', 'Tahunan'],
              ['range', 'Julat Tarikh'],
              ['all', 'Keseluruhan'],
            ] as [ReportMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                mode === key
                  ? 'bg-masjid-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-masjid-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Pemilih Tarikh Mengikut Mod */}
        <div className="flex flex-wrap items-end gap-3">
          {mode === 'daily' && (
            <div>
              <label className="label-field text-xs">Pilih Tarikh</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input-field py-2 text-xs w-48"
              />
            </div>
          )}

          {mode === 'monthly' && (
            <div>
              <label className="label-field text-xs">Pilih Bulan & Tahun</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="input-field py-2 text-xs w-48"
              />
            </div>
          )}

          {mode === 'annual' && (
            <div>
              <label className="label-field text-xs">Pilih Tahun</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="input-field py-2 text-xs w-40"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Tahun {yr}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'range' && (
            <>
              <div>
                <label className="label-field text-xs">Tarikh Mula</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field py-2 text-xs w-44"
                />
              </div>
              <div>
                <label className="label-field text-xs">Tarikh Tamat</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field py-2 text-xs w-44"
                />
              </div>
            </>
          )}

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-masjid-50 px-3 py-2 text-xs font-semibold text-masjid-900 border border-masjid-200">
            <Calendar className="h-3.5 w-3.5 text-masjid-700" />
            {periodLabel}
          </div>
        </div>
      </div>

      {/* Kad Ringkasan Laporan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Wallet className="h-4 w-4 text-masjid-700" />
            Kutipan Aktif
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-masjid-900 tabular-nums">
            {formatRM(totalActiveSen)}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <ReceiptText className="h-4 w-4 text-emas-600" />
            Transaksi Aktif
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {activeDonations.length}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-emerald-600" />
            Jumlah Penyumbang
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {uniqueDonorCount}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Ban className="h-4 w-4 text-red-500" />
            Dibatalkan (Dikecualikan)
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-red-700 tabular-nums">
            {cancelledCount}
          </p>
        </div>
      </div>

      {/* Pecahan Kaedah Pembayaran & Jenis Penyumbang */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-100 bg-masjid-50/50 px-5 py-3.5">
            <h2 className="text-sm font-bold text-masjid-900">
              Kutipan Mengikut Kaedah Pembayaran
            </h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Kaedah</th>
                <th className="px-4 py-2.5 text-center">Transaksi</th>
                <th className="px-4 py-2.5 text-right">Jumlah</th>
                <th className="px-4 py-2.5 text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paymentBreakdown.map((p) => (
                <tr key={p.method}>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{p.method}</td>
                  <td className="px-4 py-2.5 text-center text-slate-600">{p.count}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums">
                    {formatRM(p.amountSen)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                    {p.percentage.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-100 bg-masjid-50/50 px-5 py-3.5">
            <h2 className="text-sm font-bold text-masjid-900">
              Kutipan Mengikut Jenis Penyumbang
            </h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Jenis Penyumbang</th>
                <th className="px-4 py-2.5 text-center">Transaksi</th>
                <th className="px-4 py-2.5 text-right">Jumlah</th>
                <th className="px-4 py-2.5 text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donorTypeBreakdown.map((dt) => (
                <tr key={dt.donorType}>
                  <td className="px-4 py-2.5 font-medium text-slate-800">
                    {dt.donorType}
                  </td>
                  <td className="px-4 py-2.5 text-center text-slate-600">{dt.count}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums">
                    {formatRM(dt.amountSen)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                    {dt.percentage.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Jadual Ringkasan Mengikut Tempoh (Harian / Bulanan / Tahunan) */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 bg-masjid-50/50 px-5 py-3.5">
          <h2 className="text-sm font-bold text-masjid-900">
            {mode === 'annual'
              ? `Pecahan Bulanan Tahun ${selectedYear}`
              : mode === 'all'
                ? 'Ringkasan Kutipan Tahunan'
                : 'Ringkasan Kutipan Mengikut Tarikh (Harian)'}
          </h2>
        </div>

        <div className="overflow-x-auto">
          {mode === 'annual' ? (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Bulan</th>
                  <th className="px-4 py-2.5 text-center">Bil. Transaksi</th>
                  <th className="px-4 py-2.5 text-right">Jumlah Kutipan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlySummary.map((m) => (
                  <tr key={m.monthKey}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {MALAY_MONTHS_FULL[m.monthIndex]} {selectedYear}
                    </td>
                    <td className="px-4 py-2.5 text-center text-slate-600">{m.count}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums">
                      {formatRM(m.amountSen)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : mode === 'all' ? (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Tahun</th>
                  <th className="px-4 py-2.5 text-center">Transaksi Aktif</th>
                  <th className="px-4 py-2.5 text-center">Jumlah Penyumbang</th>
                  <th className="px-4 py-2.5 text-right">Jumlah Kutipan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {annualSummary.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                      Tiada data tahunan lagi.
                    </td>
                  </tr>
                ) : (
                  annualSummary.map((a) => (
                    <tr key={a.year}>
                      <td className="px-4 py-2.5 font-bold text-slate-800">{a.year}</td>
                      <td className="px-4 py-2.5 text-center text-slate-600">{a.count}</td>
                      <td className="px-4 py-2.5 text-center text-slate-600">
                        {a.uniqueDonors}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums">
                        {formatRM(a.amountSen)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Tarikh</th>
                  <th className="px-4 py-2.5 text-center">Bil. Transaksi Aktif</th>
                  <th className="px-4 py-2.5 text-right">Jumlah Kutipan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dailySummary.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                      Tiada kutipan aktif dalam tempoh ini.
                    </td>
                  </tr>
                ) : (
                  dailySummary.map((row) => (
                    <tr key={row.date}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {formatDateDMY(row.date)}
                      </td>
                      <td className="px-4 py-2.5 text-center text-slate-600">{row.count}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums">
                        {formatRM(row.amountSen)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Sejarah Transaksi Dalam Tempoh */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 bg-masjid-50/50 px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-sm font-bold text-masjid-900">
            Sejarah Transaksi ({filteredDonations.length} rekod)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5">No. Resit</th>
                <th className="px-4 py-2.5">Tarikh</th>
                <th className="px-4 py-2.5">Penyumbang</th>
                <th className="px-4 py-2.5">Kaedah</th>
                <th className="px-4 py-2.5">Direkod Oleh</th>
                <th className="px-4 py-2.5 text-right">Jumlah</th>
                <th className="px-4 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Memuatkan laporan...
                  </td>
                </tr>
              ) : filteredDonations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Tiada transaksi direkodkan dalam tempoh yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredDonations.map((d) => (
                  <tr key={d.id} className={d.status === 'CANCELLED' ? 'bg-red-50/30' : ''}>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-masjid-900 whitespace-nowrap">
                      {d.receiptNo}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                      {formatDateDMY(d.donationDate)}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{d.donorName}</td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                      {d.paymentMethod}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{d.recorderName}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold tabular-nums whitespace-nowrap ${
                        d.status === 'CANCELLED'
                          ? 'text-red-600 line-through'
                          : 'text-masjid-800'
                      }`}
                    >
                      {formatRM(d.amountSen)}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                          d.status === 'ACTIVE'
                            ? 'bg-masjid-100 text-masjid-800'
                            : d.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {d.status === 'ACTIVE'
                          ? 'Disahkan'
                          : d.status === 'PENDING'
                            ? 'Menunggu Pengesahan'
                            : 'Dibatalkan'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
