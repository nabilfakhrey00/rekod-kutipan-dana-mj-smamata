import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  CalendarRange,
  ReceiptText,
  Users,
  ArrowRight,
  Download,
  CreditCard,
  TrendingUp,
  FileText,
  Loader2,
  Clock,
  CheckCircle2,
  Pencil,
  Trash2,
  Repeat2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useDonations } from '../contexts/DonationsContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import {
  computeDashboardSummary,
  computeMonthlySeries,
  computePaymentMethodBreakdown,
} from '../utils/analytics';
import { formatRM } from '../utils/currency';
import { formatDateDMY, getCurrentYearMalaysia } from '../utils/date';
import { downloadReceiptPdf } from '../services/pdfService';
import { verifyDonationTransaction } from '../services/donationService';
import type { DonationRecord } from '../types/donation';
import {
  TransactionDetailModal,
  type TransactionModalMode,
} from '../components/donations/TransactionDetailModal';

const PIE_COLORS = ['#0f5132', '#2f9365', '#c59b27', '#53af82', '#94a3b8'];
const TARGET_COLLECTION_SEN = 100_000_000; // Sasaran RM 1,000,000.00

export const DashboardPage: React.FC = () => {
  const { donations, loading } = useDonations();
  const { settings } = useSettings();
  const { profile, isAdmin } = useAuth();

  const currentYear = getCurrentYearMalaysia();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [chartFlipped, setChartFlipped] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState<DonationRecord | null>(null);
  const [modalMode, setModalMode] = useState<TransactionModalMode>('view');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    for (const d of donations) {
      const y = Number.parseInt(d.donationDate.slice(0, 4), 10);
      if (!Number.isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [donations, currentYear]);

  const summary = useMemo(() => computeDashboardSummary(donations), [donations]);
  const monthlySeries = useMemo(
    () => computeMonthlySeries(donations, selectedYear),
    [donations, selectedYear]
  );
  const paymentBreakdown = useMemo(
    () => computePaymentMethodBreakdown(donations),
    [donations]
  );

  const pendingTransactions = useMemo(
    () => donations.filter((d) => d.status === 'PENDING'),
    [donations]
  );

  const latestActiveTransactions = useMemo(
    () => donations.filter((d) => d.status === 'ACTIVE').slice(0, 6),
    [donations]
  );

  const handleQuickVerify = async (tx: DonationRecord) => {
    if (!profile || !isAdmin) return;
    setVerifyingId(tx.id);
    try {
      await verifyDonationTransaction(tx, profile);
    } finally {
      setVerifyingId(null);
    }
  };

  const latestReceipts = useMemo(() => donations.slice(0, 6), [donations]);

  const pieData = useMemo(
    () =>
      paymentBreakdown
        .filter((p) => p.amountSen > 0)
        .map((p) => ({
          name: p.method,
          value: Number((p.amountSen / 100).toFixed(2)),
          percentage: p.percentage,
        })),
    [paymentBreakdown]
  );

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-masjid-700" />
          Memuatkan data kutipan masa nyata...
        </div>
      </div>
    );
  }

  const remainingTargetSen = Math.max(0, TARGET_COLLECTION_SEN - summary.totalAmountSen);
  const targetPercent = (summary.totalAmountSen / TARGET_COLLECTION_SEN) * 100;
  const progressBarWidth = Math.min(
    100,
    summary.totalAmountSen > 0 ? Math.max(1.5, targetPercent) : 0
  );

  return (
    <div className="space-y-6">
      {/* Kad Hero Sasaran Kutipan RM1,000,000 — Surau/Masjid Ghairu Jamik SMAMATA */}
      <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl shadow-lg border border-masjid-200/80 bg-[#084436]">
        {/* Gambar Masjid Penuh (Nisbah Asal 3:2 — Nampak Penuh dari Bumbung Atas ke Bawah Tanpa Zoom-In) */}
        <div className="relative w-full overflow-hidden bg-[#0c3f27]">
          <img
            src="./masjid-smamata.jpg"
            alt="Surau / Masjid Ghairu Jamik SMAMATA"
            className="block w-full h-auto object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#084436]/60 to-transparent" />
        </div>

        {/* Garisan Emas Halus Pemisah */}
        <div className="h-[3px] w-full bg-gradient-to-r from-emas-600 via-emas-300 to-emas-600" />

        {/* Kad 3D Flip: Kutipan Semasa (Hadapan) & 4 Stat Card (Belakang) */}
        <div className="flip-perspective bg-[#06382c]">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setHeroFlipped((prev) => !prev)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setHeroFlipped((prev) => !prev);
              }
            }}
            aria-label={
              heroFlipped
                ? 'Tekan untuk kembali ke paparan Kutipan Semasa'
                : 'Tekan untuk melihat 4 kad statistik sumbangan'
            }
            className={`flip-card-inner min-h-[345px] sm:min-h-[325px] cursor-pointer select-none ${
              heroFlipped ? 'is-flipped' : ''
            }`}
          >
            {/* MUKA HADAPAN: Panel Kutipan Semasa & Sasaran RM1,000,000 */}
            <div className="flip-card-face absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-[#084b3b] to-[#06382c] px-5 py-6 sm:px-8 sm:py-7 text-center text-white">
              <div>
                <div className="flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-emas-300">
                  <span className="h-px w-8 sm:w-12 bg-emas-400/60" />
                  <span>KUTIPAN SEMASA</span>
                  <span className="h-px w-8 sm:w-12 bg-emas-400/60" />
                </div>

                <p className="mt-2.5 text-4xl sm:text-5xl font-extrabold tracking-tight text-white tabular-nums">
                  {formatRM(summary.totalAmountSen)}
                </p>

                <p className="mt-1.5 text-xs sm:text-sm font-medium text-masjid-100/90">
                  Daripada sasaran RM1,000,000
                </p>

                {/* Bar Kemajuan Emas */}
                <div className="mx-auto mt-5 max-w-2xl">
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5 shadow-inner">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emas-600 via-emas-300 to-emas-200 transition-all duration-700"
                      style={{ width: `${progressBarWidth}%` }}
                    />
                  </div>
                </div>

                {/* 3 Metrik Bawah: Baki Diperlukan | Tercapai | Transaksi Sah */}
                <div className="mx-auto mt-5 grid max-w-2xl grid-cols-3 divide-x divide-white/15 pt-1">
                  <div className="px-1.5 sm:px-4">
                    <p className="text-[11px] sm:text-xs text-masjid-200/90">
                      Baki diperlukan
                    </p>
                    <p className="mt-1 text-sm sm:text-lg font-extrabold text-emas-200 tabular-nums">
                      {formatRM(remainingTargetSen)}
                    </p>
                  </div>

                  <div className="px-1.5 sm:px-4">
                    <p className="text-[11px] sm:text-xs text-masjid-200/90">Tercapai</p>
                    <p className="mt-1 text-sm sm:text-lg font-extrabold text-emas-200 tabular-nums">
                      {targetPercent.toFixed(2)}%
                    </p>
                  </div>

                  <div className="px-1.5 sm:px-4">
                    <p className="text-[11px] sm:text-xs text-masjid-200/90">
                      Transaksi sah
                    </p>
                    <p className="mt-1 text-sm sm:text-lg font-extrabold text-emas-200 tabular-nums">
                      {summary.activeTransactionCount.toLocaleString('en-MY')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-center gap-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-emas-200 border border-emas-300/30">
                  <Repeat2 className="h-3.5 w-3.5" />
                  Tekan untuk lihat Ringkasan Statistik
                </span>
                {summary.pendingTransactionCount > 0 && (
                  <p className="text-[11px] text-emas-200/80">
                    * {summary.pendingTransactionCount} transaksi sedang menunggu pengesahan Admin.
                  </p>
                )}
              </div>
            </div>

            {/* MUKA BELAKANG: 4 Stat Card Kemas (2x2 Grid) */}
            <div className="flip-card-face flip-card-back absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-[#063a2e] to-[#042a21] px-4 py-5 sm:px-7 sm:py-6 text-white">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-emas-300">
                  <span className="h-px w-5 sm:w-8 bg-emas-400/60" />
                  <span>RINGKASAN STATISTIK</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold text-emas-200 border border-emas-300/30">
                  <Repeat2 className="h-3 w-3" />
                  Kembali
                </span>
              </div>

              {/* 4 Stat Card (2x2 Grid) */}
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:gap-3.5">
                <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs p-3.5 sm:p-4 text-left shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-masjid-100/90 leading-tight">
                      Jumlah Keseluruhan Sumbangan
                    </p>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emas-400/20 text-emas-300 border border-emas-300/30">
                      <Wallet className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-base sm:text-xl lg:text-2xl font-extrabold text-white tabular-nums truncate">
                      {formatRM(summary.totalAmountSen)}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-masjid-200/80">
                      Kutipan disahkan
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-emas-400/30 bg-white/10 backdrop-blur-xs p-3.5 sm:p-4 text-left shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-masjid-100/90 leading-tight">
                      Kutipan Bulan Ini
                    </p>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emas-400/20 text-emas-300 border border-emas-300/30">
                      <CalendarRange className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-base sm:text-xl lg:text-2xl font-extrabold text-emas-200 tabular-nums truncate">
                      {formatRM(summary.thisMonthAmountSen)}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-masjid-200/80 truncate">
                      Hari ini: {formatRM(summary.todayAmountSen)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs p-3.5 sm:p-4 text-left shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-masjid-100/90 leading-tight">
                      Jumlah Transaksi
                    </p>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                      <ReceiptText className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-lg sm:text-2xl font-extrabold text-white tabular-nums">
                      {summary.activeTransactionCount.toLocaleString('en-MY')}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-masjid-200/80">
                      Transaksi disahkan
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs p-3.5 sm:p-4 text-left shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-masjid-100/90 leading-tight">
                      Jumlah Penyumbang
                    </p>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-lg sm:text-2xl font-extrabold text-white tabular-nums">
                      {summary.uniqueDonorCount.toLocaleString('en-MY')}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-masjid-200/80">
                      Penyumbang aktif
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Panel Menunggu Pengesahan Admin */}
      {pendingTransactions.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-amber-950">
                  Menunggu Pengesahan Pentadbir Utama ({pendingTransactions.length} resit •{' '}
                  {formatRM(summary.pendingAmountSen)})
                </h2>
                <p className="text-xs text-amber-900">
                  {isAdmin
                    ? 'Sila semak resit daripada AJK perekod dan klik "Sahkan" untuk memasukkan amaun ke dalam jumlah terkumpul.'
                    : 'Rekod berikut sedang menunggu semakan & pengesahan Pentadbir Utama sebelum dikira dalam jumlah terkumpul.'}
                </p>
              </div>
            </div>
            <Link
              to="/senarai-sumbangan"
              className="text-xs font-bold text-amber-900 underline hover:text-amber-700"
            >
              Lihat Semua Rekod
            </Link>
          </div>

          {isAdmin && (
            <div className="divide-y divide-amber-200/70 rounded-xl border border-amber-200 bg-white overflow-hidden">
              {pendingTransactions.slice(0, 5).map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 hover:bg-amber-50/30"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-masjid-900">
                        {tx.receiptNo}
                      </span>
                      <span className="font-bold text-sm text-slate-900 truncate">
                        {tx.donorName}
                      </span>
                      <span className="text-sm font-extrabold text-masjid-800 tabular-nums">
                        {formatRM(tx.amountSen)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDateDMY(tx.donationDate)} • {tx.paymentMethod} • Direkod oleh:{' '}
                      <strong className="text-slate-700">{tx.recorderName}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={verifyingId === tx.id}
                      onClick={() => handleQuickVerify(tx)}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {verifyingId === tx.id ? 'Mengesahkan...' : 'Sahkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('edit');
                        setSelectedDonation(tx);
                      }}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                      title="Sunting Resit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('delete');
                        setSelectedDonation(tx);
                      }}
                      className="inline-flex items-center rounded-xl border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                      title="Padam Resit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ringkasan Sumbangan Mengikut Tarikh */}
      <div className="card-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-masjid-900">
            Ringkasan Kutipan Mengikut Tarikh
          </h2>
          <Link
            to="/laporan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-masjid-700 hover:underline"
          >
            Lihat Laporan Penuh
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl bg-masjid-50/70 p-3.5 border border-masjid-100">
            <p className="text-xs font-medium text-slate-500">Hari Ini</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-masjid-900 tabular-nums">
              {formatRM(summary.todayAmountSen)}
            </p>
          </div>
          <div className="rounded-xl bg-masjid-50/70 p-3.5 border border-masjid-100">
            <p className="text-xs font-medium text-slate-500">Minggu Ini</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-masjid-900 tabular-nums">
              {formatRM(summary.thisWeekAmountSen)}
            </p>
          </div>
          <div className="rounded-xl bg-emas-50/70 p-3.5 border border-emas-200/70">
            <p className="text-xs font-medium text-slate-600">Bulan Ini</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {formatRM(summary.thisMonthAmountSen)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500">Tahun {currentYear}</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 tabular-nums">
              {formatRM(summary.thisYearAmountSen)}
            </p>
          </div>
        </div>
      </div>

      {/* Kad 3D Flip: Carta Kutipan Bulanan (Hadapan) & Tren Kutipan Sumbangan (Belakang) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 flip-perspective">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setChartFlipped((prev) => !prev)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setChartFlipped((prev) => !prev);
              }
            }}
            aria-label={
              chartFlipped
                ? 'Klik untuk kembali ke Carta Kutipan Bulanan'
                : 'Klik untuk melihat Tren Kutipan Sumbangan'
            }
            className={`flip-card-inner min-h-[365px] sm:min-h-[380px] cursor-pointer select-none ${
              chartFlipped ? 'is-flipped' : ''
            }`}
          >
            {/* MUKA HADAPAN: Carta Kutipan Bulanan */}
            <div className="flip-card-face card-surface absolute inset-0 flex flex-col justify-between p-5 hover:border-masjid-300 transition-colors">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-masjid-900">
                      Carta Kutipan Bulanan ({selectedYear})
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-masjid-50 px-2.5 py-0.5 text-[11px] font-semibold text-masjid-700 border border-masjid-200">
                      <Repeat2 className="h-3 w-3" />
                      Tekan untuk Tren
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Jumlah kutipan sumbangan disahkan setiap bulan dalam RM
                  </p>
                </div>
                <select
                  value={selectedYear}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-masjid-600 focus:outline-none"
                  aria-label="Pilih tahun carta"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      Tahun {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-64 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlySeries}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2e8f0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="monthLabel"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `RM${v}`}
                    />
                    <Tooltip
                      formatter={(value: number) => [
                        `RM ${Number(value).toLocaleString('en-MY', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`,
                        'Kutipan',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #daf1e3',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="amountRm"
                      fill="#146c43"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* MUKA BELAKANG: Tren Kutipan Sumbangan */}
            <div className="flip-card-face flip-card-back card-surface absolute inset-0 flex flex-col justify-between p-5 border-emas-200 hover:border-emas-400 transition-colors">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <TrendingUp className="h-5 w-5 text-emas-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-masjid-900">
                        Tren Kutipan Sumbangan ({selectedYear})
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emas-50 px-2.5 py-0.5 text-[11px] font-semibold text-emas-800 border border-emas-200">
                        <Repeat2 className="h-3 w-3" />
                        Tekan untuk Carta Bulanan
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Corak aliran kutipan sumbangan sepanjang tahun {selectedYear}
                    </p>
                  </div>
                </div>
                <select
                  value={selectedYear}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-masjid-600 focus:outline-none"
                  aria-label="Pilih tahun tren"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      Tahun {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-64 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={monthlySeries}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="masjidTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#c59b27" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#c59b27" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2e8f0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="monthLabel"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `RM${v}`}
                    />
                    <Tooltip
                      formatter={(value: number) => [
                        `RM ${Number(value).toLocaleString('en-MY', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`,
                        'Kutipan',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="amountRm"
                      stroke="#c59b27"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#masjidTrend)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Pecahan Kaedah Pembayaran */}
        <div className="card-surface p-5 flex flex-col">
          <div className="mb-3 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-masjid-700" />
            <h2 className="text-base font-bold text-masjid-900">
              Pecahan Kaedah Pembayaran
            </h2>
          </div>

          {pieData.length > 0 ? (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={70}
                    paddingAngle={2}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) =>
                      `RM ${Number(value).toLocaleString('en-MY', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-36 items-center justify-center text-xs text-slate-400">
              Tiada transaksi aktif direkodkan lagi.
            </div>
          )}

          <div className="mt-3 space-y-2.5 flex-1">
            {paymentBreakdown.map((item, idx) => (
              <div key={item.method} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.method}
                    <span className="text-slate-400">({item.count})</span>
                  </span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {formatRM(item.amountSen)} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transaksi Terkini & Nombor Resit Terkini */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Transaksi Sumbangan Terkini */}
        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-masjid-900">
              Transaksi Sumbangan Terkini
            </h2>
            <Link
              to="/senarai-sumbangan"
              className="inline-flex items-center gap-1 text-xs font-semibold text-masjid-700 hover:underline"
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {latestActiveTransactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Belum ada rekod sumbangan. Klik &ldquo;Tambah Sumbangan Baharu&rdquo; untuk mula
              merekod.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestActiveTransactions.map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => {
                    setModalMode('view');
                    setSelectedDonation(tx);
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 py-3 transition hover:bg-masjid-50/40 rounded-xl px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {tx.donorName}
                      </span>
                      <span className="rounded-md bg-masjid-50 px-2 py-0.5 text-[11px] font-semibold text-masjid-800 border border-masjid-100">
                        {tx.paymentMethod}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {tx.receiptNo} • {formatDateDMY(tx.donationDate)} • Direkod:{' '}
                      <span className="font-medium text-slate-700">{tx.recorderName}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm sm:text-base font-extrabold text-masjid-800 tabular-nums">
                      {formatRM(tx.amountSen)}
                    </p>
                    <p className="text-[11px] text-slate-400">{tx.donorType}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nombor Resit Terkini */}
        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-masjid-900 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-emas-600" />
              Nombor Resit Terkini
            </h2>
            <Link
              to="/senarai-resit"
              className="text-xs font-semibold text-masjid-700 hover:underline"
            >
              Semua Resit
            </Link>
          </div>

          {latestReceipts.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Tiada resit dijana lagi.
            </p>
          ) : (
            <div className="space-y-2.5">
              {latestReceipts.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-masjid-900 font-mono">
                        {r.receiptNo}
                      </span>
                      {r.status === 'PENDING' && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          MENUNGGU
                        </span>
                      )}
                      {r.status === 'CANCELLED' && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                          BATAL
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-600">{r.donorName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadReceiptPdf(r, settings)}
                    className="rounded-lg border border-masjid-200 bg-white p-2 text-masjid-800 hover:bg-masjid-50"
                    title="Muat Turun Resit PDF"
                    aria-label={`Muat turun resit ${r.receiptNo}`}
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedDonation && profile && (
        <TransactionDetailModal
          donation={selectedDonation}
          settings={settings}
          currentUser={profile}
          initialMode={modalMode}
          onClose={() => {
            setSelectedDonation(null);
            setModalMode('view');
          }}
        />
      )}
    </div>
  );
};
