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
type MainReportTab = 'breakdown' | 'period' | 'history';
type BreakdownSubTab = 'payment' | 'donorType';

export const ReportsPage: React.FC = () => {
  const { donations, loading } = useDonations();
  const { settings } = useSettings();

  const todayIso = getTodayMalaysiaISO();
  const currentYear = getCurrentYearMalaysia();
  const currentMonth = getCurrentMonthMalaysia();

  const [mode, setMode] = useState<ReportMode>('monthly');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(todayIso);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Tab & Sub-Tab untuk mengelakkan paparan sesak di telefon pintar
  const [mainTab, setMainTab] = useState<MainReportTab>('breakdown');
  const [breakdownSubTab, setBreakdownSubTab] = useState<BreakdownSubTab>('payment');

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
        periodLabel: `Harian — ${formatDateDMY(selectedDate)}`,
        filteredDonations: donations.filter((d) => d.donationDate === selectedDate),
      };
    }
    if (mode === 'monthly') {
      const [y, m] = selectedMonth.split('-');
      const mName = MALAY_MONTHS_FULL[Number(m) - 1] || m;
      return {
        periodLabel: `Bulanan — ${mName} ${y}`,
        filteredDonations: donations.filter((d) =>
          d.donationDate.startsWith(selectedMonth)
        ),
      };
    }
    if (mode === 'annual') {
      return {
        periodLabel: `Tahunan — ${selectedYear}`,
        filteredDonations: donations.filter((d) =>
          d.donationDate.startsWith(`${selectedYear}-`)
        ),
      };
    }
    if (mode === 'range') {
      return {
        periodLabel: `${formatDateDMY(startDate)} – ${formatDateDMY(endDate)}`,
        filteredDonations: donations.filter(
          (d) => d.donationDate >= startDate && d.donationDate <= endDate
        ),
      };
    }
    return {
      periodLabel: 'Keseluruhan Tempoh',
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
    <div className="space-y-4 sm:space-y-5">
      {/* Kawalan Tempoh & Eksport */}
      <div className="card-surface p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-masjid-900">
              Laporan Sumbangan
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Hanya mengira transaksi <strong>disahkan Admin</strong>.
              {pendingCount > 0 && (
                <span className="ml-1 font-semibold text-amber-700">
                  ({pendingCount} menunggu pengesahan)
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="btn-primary flex-1 sm:flex-none px-3 py-2 text-xs"
            >
              <FileDown className="h-3.5 w-3.5" />
              PDF
            </button>
            <button
              type="button"
              disabled={exportingExcel}
              onClick={handleExportExcel}
              className="btn-gold flex-1 sm:flex-none px-3 py-2 text-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {exportingExcel ? 'Menjana...' : 'Excel'}
            </button>
          </div>
        </div>

        {/* Sub-pilihan Tempoh */}
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {(
            [
              ['daily', 'Harian'],
              ['monthly', 'Bulanan'],
              ['annual', 'Tahunan'],
              ['range', 'Julat'],
              ['all', 'Semua'],
            ] as [ReportMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                mode === key
                  ? 'bg-masjid-800 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-masjid-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Pemilih Tarikh */}
        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'daily' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field py-1.5 text-xs w-40"
              aria-label="Pilih tarikh"
            />
          )}

          {mode === 'monthly' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="input-field py-1.5 text-xs w-44"
              aria-label="Pilih bulan"
            />
          )}

          {mode === 'annual' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="input-field py-1.5 text-xs w-36"
              aria-label="Pilih tahun"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          )}

          {mode === 'range' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field py-1.5 text-xs w-36"
                aria-label="Tarikh mula"
              />
              <span className="text-xs text-slate-400">hingga</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field py-1.5 text-xs w-36"
                aria-label="Tarikh tamat"
              />
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-masjid-50 px-2.5 py-1.5 text-[11px] font-semibold text-masjid-900 border border-masjid-200">
            <Calendar className="h-3.5 w-3.5 text-masjid-700 shrink-0" />
            {periodLabel}
          </div>
        </div>
      </div>

      {/* Kad Ringkasan 2x2 Padat */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-surface p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Wallet className="h-3.5 w-3.5 text-masjid-700 shrink-0" />
            Kutipan Disahkan
          </div>
          <p className="mt-1.5 text-base sm:text-xl font-extrabold text-masjid-900 tabular-nums truncate">
            {formatRM(totalActiveSen)}
          </p>
        </div>

        <div className="card-surface p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <ReceiptText className="h-3.5 w-3.5 text-emas-600 shrink-0" />
            Transaksi Sah
          </div>
          <p className="mt-1.5 text-base sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {activeDonations.length}
          </p>
        </div>

        <div className="card-surface p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Users className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            Jumlah Penyumbang
          </div>
          <p className="mt-1.5 text-base sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {uniqueDonorCount}
          </p>
        </div>

        <div className="card-surface p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Ban className="h-3.5 w-3.5 text-red-500 shrink-0" />
            Dibatalkan
          </div>
          <p className="mt-1.5 text-base sm:text-xl font-extrabold text-red-700 tabular-nums">
            {cancelledCount}
          </p>
        </div>
      </div>

      {/* Tab Utama Laporan */}
      <div className="card-surface overflow-hidden">
        <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50/80 p-1.5 gap-1">
          {(
            [
              ['breakdown', 'Pecahan'],
              ['period', 'Tempoh'],
              ['history', `Sejarah (${filteredDonations.length})`],
            ] as [MainReportTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMainTab(key)}
              className={`rounded-xl py-2 px-2 text-xs sm:text-sm font-bold transition ${
                mainTab === key
                  ? 'bg-masjid-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-masjid-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: Pecahan (dengan Sub-Tab Kaedah Pembayaran & Jenis Penyumbang) */}
        {mainTab === 'breakdown' && (
          <div>
            <div className="flex items-center gap-2 border-b border-slate-100 bg-masjid-50/40 px-3 py-2.5 sm:px-5">
              <button
                type="button"
                onClick={() => setBreakdownSubTab('payment')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  breakdownSubTab === 'payment'
                    ? 'bg-white text-masjid-900 shadow-xs border border-masjid-200'
                    : 'text-slate-600 hover:text-masjid-900'
                }`}
              >
                Kaedah Pembayaran
              </button>
              <button
                type="button"
                onClick={() => setBreakdownSubTab('donorType')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  breakdownSubTab === 'donorType'
                    ? 'bg-white text-masjid-900 shadow-xs border border-masjid-200'
                    : 'text-slate-600 hover:text-masjid-900'
                }`}
              >
                Jenis Penyumbang
              </button>
            </div>

            {breakdownSubTab === 'payment' ? (
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] sm:text-xs text-slate-500">
                  <tr>
                    <th className="w-[36%] px-2.5 sm:px-4 py-2.5 text-left">Kaedah</th>
                    <th className="w-[14%] px-1 sm:px-3 py-2.5 text-center">Bil.</th>
                    <th className="w-[34%] px-1.5 sm:px-4 py-2.5 text-right">Jumlah</th>
                    <th className="w-[16%] px-2 sm:px-4 py-2.5 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentBreakdown.map((p) => (
                    <tr key={p.method}>
                      <td className="px-2.5 sm:px-4 py-2.5 font-medium text-slate-800 truncate">
                        {p.method}
                      </td>
                      <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                        {p.count}
                      </td>
                      <td className="px-1.5 sm:px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums whitespace-nowrap">
                        {formatRM(p.amountSen)}
                      </td>
                      <td className="px-2 sm:px-4 py-2.5 text-right text-[11px] sm:text-xs text-slate-500 tabular-nums">
                        {p.percentage.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] sm:text-xs text-slate-500">
                  <tr>
                    <th className="w-[36%] px-2.5 sm:px-4 py-2.5 text-left">Jenis</th>
                    <th className="w-[14%] px-1 sm:px-3 py-2.5 text-center">Bil.</th>
                    <th className="w-[34%] px-1.5 sm:px-4 py-2.5 text-right">Jumlah</th>
                    <th className="w-[16%] px-2 sm:px-4 py-2.5 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donorTypeBreakdown.map((dt) => (
                    <tr key={dt.donorType}>
                      <td className="px-2.5 sm:px-4 py-2.5 font-medium text-slate-800 truncate">
                        {dt.donorType}
                      </td>
                      <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                        {dt.count}
                      </td>
                      <td className="px-1.5 sm:px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums whitespace-nowrap">
                        {formatRM(dt.amountSen)}
                      </td>
                      <td className="px-2 sm:px-4 py-2.5 text-right text-[11px] sm:text-xs text-slate-500 tabular-nums">
                        {dt.percentage.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 2: Mengikut Tempoh (Harian / Bulanan / Tahunan) */}
        {mainTab === 'period' && (
          <div>
            {mode === 'annual' ? (
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] sm:text-xs text-slate-500">
                  <tr>
                    <th className="w-[44%] px-2.5 sm:px-4 py-2.5 text-left">Bulan</th>
                    <th className="w-[18%] px-1 sm:px-3 py-2.5 text-center">Bil.</th>
                    <th className="w-[38%] px-2.5 sm:px-4 py-2.5 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlySummary.map((m) => (
                    <tr key={m.monthKey}>
                      <td className="px-2.5 sm:px-4 py-2.5 font-medium text-slate-800 truncate">
                        {MALAY_MONTHS_FULL[m.monthIndex]} {selectedYear}
                      </td>
                      <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                        {m.count}
                      </td>
                      <td className="px-2.5 sm:px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums whitespace-nowrap">
                        {formatRM(m.amountSen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : mode === 'all' ? (
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] sm:text-xs text-slate-500">
                  <tr>
                    <th className="w-[22%] px-2.5 sm:px-4 py-2.5 text-left">Tahun</th>
                    <th className="w-[18%] px-1 sm:px-3 py-2.5 text-center">Tx</th>
                    <th className="w-[22%] px-1 sm:px-3 py-2.5 text-center">Penyumbang</th>
                    <th className="w-[38%] px-2.5 sm:px-4 py-2.5 text-right">Jumlah</th>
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
                        <td className="px-2.5 sm:px-4 py-2.5 font-bold text-slate-800">
                          {a.year}
                        </td>
                        <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                          {a.count}
                        </td>
                        <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                          {a.uniqueDonors}
                        </td>
                        <td className="px-2.5 sm:px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums whitespace-nowrap">
                          {formatRM(a.amountSen)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] sm:text-xs text-slate-500">
                  <tr>
                    <th className="w-[40%] px-2.5 sm:px-4 py-2.5 text-left">Tarikh</th>
                    <th className="w-[20%] px-1 sm:px-3 py-2.5 text-center">Bil.</th>
                    <th className="w-[40%] px-2.5 sm:px-4 py-2.5 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailySummary.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                        Tiada kutipan disahkan dalam tempoh ini.
                      </td>
                    </tr>
                  ) : (
                    dailySummary.map((row) => (
                      <tr key={row.date}>
                        <td className="px-2.5 sm:px-4 py-2.5 font-medium text-slate-800">
                          {formatDateDMY(row.date)}
                        </td>
                        <td className="px-1 sm:px-3 py-2.5 text-center text-slate-600 tabular-nums">
                          {row.count}
                        </td>
                        <td className="px-2.5 sm:px-4 py-2.5 text-right font-bold text-masjid-800 tabular-nums whitespace-nowrap">
                          {formatRM(row.amountSen)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 3: Sejarah Transaksi (Kad kemas di telefon pintar, jadual penuh di desktop) */}
        {mainTab === 'history' && (
          <div>
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">
                Memuatkan laporan...
              </p>
            ) : filteredDonations.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">
                Tiada transaksi direkodkan dalam tempoh yang dipilih.
              </p>
            ) : (
              <>
                {/* Paparan Mudah Alih (Tiada heretan mendatar) */}
                <div className="divide-y divide-slate-100 sm:hidden">
                  {filteredDonations.map((d) => (
                    <div
                      key={d.id}
                      className={`px-3.5 py-3 space-y-1 ${
                        d.status === 'CANCELLED' ? 'bg-red-50/30' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {d.donorName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            <span className="font-mono font-semibold text-masjid-800">
                              {d.receiptNo}
                            </span>{' '}
                            • {formatDateDMY(d.donationDate)}
                          </p>
                        </div>
                        <p
                          className={`text-sm font-extrabold tabular-nums shrink-0 ${
                            d.status === 'CANCELLED'
                              ? 'text-red-600 line-through'
                              : 'text-masjid-800'
                          }`}
                        >
                          {formatRM(d.amountSen)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="truncate">
                          {d.paymentMethod} • {d.recorderName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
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
                              ? 'Menunggu'
                              : 'Dibatalkan'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Paparan Jadual Tablet & Desktop */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">No. Resit</th>
                        <th className="px-3 py-2.5">Tarikh</th>
                        <th className="px-3 py-2.5">Penyumbang</th>
                        <th className="px-3 py-2.5">Kaedah</th>
                        <th className="px-3 py-2.5">Direkod Oleh</th>
                        <th className="px-3 py-2.5 text-right">Jumlah</th>
                        <th className="px-3 py-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDonations.map((d) => (
                        <tr
                          key={d.id}
                          className={d.status === 'CANCELLED' ? 'bg-red-50/30' : ''}
                        >
                          <td className="px-3 py-2.5 font-mono text-xs font-bold text-masjid-900 whitespace-nowrap">
                            {d.receiptNo}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                            {formatDateDMY(d.donationDate)}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-800">
                            {d.donorName}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                            {d.paymentMethod}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{d.recorderName}</td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold tabular-nums whitespace-nowrap ${
                              d.status === 'CANCELLED'
                                ? 'text-red-600 line-through'
                                : 'text-masjid-800'
                            }`}
                          >
                            {formatRM(d.amountSen)}
                          </td>
                          <td className="px-3 py-2.5 text-center">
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
