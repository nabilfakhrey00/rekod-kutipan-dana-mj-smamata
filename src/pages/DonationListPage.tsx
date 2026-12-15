import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Eye,
  Download,
  Printer,
  RotateCcw,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import {
  PAYMENT_METHODS,
  type DonationRecord,
  type DonationStatus,
  type PaymentMethod,
} from '../types/donation';
import { useDonations } from '../contexts/DonationsContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { formatRM } from '../utils/currency';
import { formatDateDMY, MALAY_MONTHS_FULL } from '../utils/date';
import { downloadReceiptPdf, printReceiptPdf } from '../services/pdfService';
import { verifyDonationTransaction } from '../services/donationService';
import {
  TransactionDetailModal,
  type TransactionModalMode,
} from '../components/donations/TransactionDetailModal';

const PAGE_SIZE = 20;

export const DonationListPage: React.FC = () => {
  const { donations, loading } = useDonations();
  const { settings } = useSettings();
  const { profile, isAdmin } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterPayment, setFilterPayment] = useState<PaymentMethod | ''>('');
  const [filterStatus, setFilterStatus] = useState<DonationStatus | 'ALL'>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const activeFilterCount = [
    filterDate,
    filterMonth,
    filterYear,
    filterPayment,
    filterStatus !== 'ALL' ? filterStatus : '',
  ].filter(Boolean).length;

  const [selectedDonation, setSelectedDonation] = useState<DonationRecord | null>(null);
  const [modalMode, setModalMode] = useState<TransactionModalMode>('view');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleQuickVerify = async (tx: DonationRecord) => {
    if (!profile || !isAdmin) return;
    setVerifyingId(tx.id);
    try {
      await verifyDonationTransaction(tx, profile);
    } finally {
      setVerifyingId(null);
    }
  };

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const d of donations) {
      years.add(d.donationDate.slice(0, 4));
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [donations]);

  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = donations.filter((d) => {
      if (q) {
        const matchesName = d.donorName.toLowerCase().includes(q);
        const matchesReceipt = d.receiptNo.toLowerCase().includes(q);
        if (!matchesName && !matchesReceipt) return false;
      }
      if (filterDate && d.donationDate !== filterDate) return false;
      if (filterYear && !d.donationDate.startsWith(filterYear)) return false;
      if (filterMonth && d.donationDate.slice(5, 7) !== filterMonth) return false;
      if (filterPayment && d.paymentMethod !== filterPayment) return false;
      if (filterStatus !== 'ALL' && d.status !== filterStatus) return false;
      return true;
    });

    list.sort((a, b) => {
      const diff = (a.createdAt || 0) - (b.createdAt || 0);
      return sortOrder === 'newest' ? -diff : diff;
    });

    return list;
  }, [
    donations,
    searchQuery,
    filterDate,
    filterMonth,
    filterYear,
    filterPayment,
    filterStatus,
    sortOrder,
  ]);

  const filteredActiveTotalSen = useMemo(
    () =>
      filteredDonations
        .filter((d) => d.status === 'ACTIVE')
        .reduce((sum, d) => sum + d.amountSen, 0),
    [filteredDonations]
  );

  const totalPages = Math.max(1, Math.ceil(filteredDonations.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredDonations.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetFilters = () => {
    setSearchQuery('');
    setFilterDate('');
    setFilterMonth('');
    setFilterYear('');
    setFilterPayment('');
    setFilterStatus('ALL');
    setSortOrder('newest');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Bar Ringkas dengan Ikon Carian & Tapisan Tersembunyi */}
      <div className="card-surface p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-slate-600">
              <strong>{filteredDonations.length}</strong> rekod transaksi
            </p>
            <p className="text-xs font-semibold text-masjid-900 truncate">
              Disahkan:{' '}
              <strong className="tabular-nums text-masjid-800">
                {formatRM(filteredActiveTotalSen)}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearch((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showSearch || searchQuery
                  ? 'border-masjid-700 bg-masjid-800 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Buka carian"
              aria-label="Carian"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Cari</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`relative inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showFilters || activeFilterCount > 0
                  ? 'border-masjid-700 bg-masjid-800 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Buka tapisan"
              aria-label="Tapisan"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Tapis</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emas-400 px-1 text-[10px] font-extrabold text-masjid-950">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
              }
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
              title={sortOrder === 'newest' ? 'Terbaru Dahulu' : 'Terlama Dahulu'}
              aria-label="Tukar susunan tarikh"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>

            {(searchQuery || activeFilterCount > 0) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center rounded-xl border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100"
                title="Set semula carian & tapisan"
                aria-label="Set semula"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Kotak Carian (Muncul bila ikon Cari ditekan) */}
        {showSearch && (
          <div className="relative pt-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 mt-0.5" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama penyumbang atau no. resit..."
              className="input-field pl-10 pr-9 py-2 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 mt-0.5"
                aria-label="Padam carian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* Panel Tapisan (Muncul bila ikon Tapis ditekan) */}
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 border-t border-slate-100 pt-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Tarikh Spesifik
              </label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => {
                  setFilterDate(e.target.value);
                  setPage(1);
                }}
                className="input-field py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Bulan
              </label>
              <select
                value={filterMonth}
                onChange={(e) => {
                  setFilterMonth(e.target.value);
                  setPage(1);
                }}
                className="input-field py-2 text-xs"
              >
                <option value="">Semua Bulan</option>
                {MALAY_MONTHS_FULL.map((name, idx) => (
                  <option key={name} value={String(idx + 1).padStart(2, '0')}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Tahun
              </label>
              <select
                value={filterYear}
                onChange={(e) => {
                  setFilterYear(e.target.value);
                  setPage(1);
                }}
                className="input-field py-2 text-xs"
              >
                <option value="">Semua Tahun</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Kaedah Pembayaran
              </label>
              <select
                value={filterPayment}
                onChange={(e) => {
                  setFilterPayment(e.target.value as PaymentMethod | '');
                  setPage(1);
                }}
                className="input-field py-2 text-xs"
              >
                <option value="">Semua Kaedah</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Status Transaksi
              </label>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as DonationStatus | 'ALL');
                  setPage(1);
                }}
                className="input-field py-2 text-xs"
              >
                <option value="ALL">Semua Status</option>
                <option value="PENDING">Menunggu Pengesahan</option>
                <option value="ACTIVE">Disahkan Sahaja</option>
                <option value="CANCELLED">Dibatalkan Sahaja</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Paparan Jadual Desktop */}
      <div className="hidden lg:block card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-masjid-900 text-xs uppercase tracking-wider text-masjid-100">
              <tr>
                <th className="px-4 py-3.5">No. Resit</th>
                <th className="px-4 py-3.5">Tarikh</th>
                <th className="px-4 py-3.5">Nama Penyumbang</th>
                <th className="px-4 py-3.5">Jenis</th>
                <th className="px-4 py-3.5 text-right">Jumlah</th>
                <th className="px-4 py-3.5">Kaedah</th>
                <th className="px-4 py-3.5">Direkod Oleh</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    Memuatkan rekod sumbangan...
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    Tiada rekod sumbangan ditemui berdasarkan penapis semasa.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((d) => (
                  <tr
                    key={d.id}
                    className={`transition hover:bg-masjid-50/40 ${
                      d.status === 'CANCELLED' ? 'bg-red-50/30' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-masjid-900 whitespace-nowrap">
                      {d.receiptNo}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateDMY(d.donationDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 max-w-[220px] truncate">
                      {d.donorName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{d.donorType}</td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                        d.status === 'CANCELLED'
                          ? 'text-red-600 line-through'
                          : 'text-masjid-800'
                      }`}
                    >
                      {formatRM(d.amountSen)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {d.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 max-w-[160px] truncate">
                      {d.recorderName}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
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
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {isAdmin && d.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={verifyingId === d.id}
                            onClick={() => handleQuickVerify(d)}
                            className="inline-flex items-center gap-1 rounded-lg bg-masjid-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-masjid-700 disabled:opacity-60"
                            title="Sahkan Transaksi Ini"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sahkan
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setModalMode('view');
                            setSelectedDonation(d);
                          }}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-masjid-100 hover:text-masjid-900"
                          title="Lihat Butiran"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin && d.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalMode('edit');
                              setSelectedDonation(d);
                            }}
                            className="rounded-lg p-1.5 text-masjid-700 hover:bg-masjid-100 hover:text-masjid-900"
                            title="Sunting Resit (Pentadbir Utama)"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalMode('delete');
                              setSelectedDonation(d);
                            }}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-100 hover:text-red-800"
                            title="Padam Resit (Pentadbir Utama)"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => downloadReceiptPdf(d, settings)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-masjid-100 hover:text-masjid-900"
                          title="Muat Turun Resit PDF"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => printReceiptPdf(d, settings)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-masjid-100 hover:text-masjid-900"
                          title="Cetak Resit"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paparan Kad Mudah Alih & Tablet */}
      <div className="space-y-3 lg:hidden">
        {paginatedRows.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-400">
            Tiada rekod sumbangan ditemui.
          </div>
        ) : (
          paginatedRows.map((d) => (
            <div
              key={d.id}
              className={`card-surface p-4 space-y-3 ${
                d.status === 'CANCELLED' ? 'border-red-200 bg-red-50/30' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-masjid-900">
                      {d.receiptNo}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
                  </div>
                  <p className="mt-1 font-bold text-slate-900">{d.donorName}</p>
                  <p className="text-xs text-slate-500">
                    {d.donorType} • {formatDateDMY(d.donationDate)} • {d.paymentMethod}
                  </p>
                </div>
                <p
                  className={`text-base font-extrabold tabular-nums shrink-0 ${
                    d.status === 'CANCELLED'
                      ? 'text-red-600 line-through'
                      : 'text-masjid-800'
                  }`}
                >
                  {formatRM(d.amountSen)}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-slate-500 truncate">
                  Direkod: <strong className="text-slate-700">{d.recorderName}</strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isAdmin && d.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={verifyingId === d.id}
                      onClick={() => handleQuickVerify(d)}
                      className="rounded-lg bg-masjid-800 px-2.5 py-1.5 text-xs font-bold text-white"
                    >
                      Sahkan
                    </button>
                  )}
                  {isAdmin && d.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('edit');
                        setSelectedDonation(d);
                      }}
                      className="rounded-lg border border-masjid-200 bg-masjid-50 px-2.5 py-1.5 text-xs font-semibold text-masjid-800"
                    >
                      Sunting
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('delete');
                        setSelectedDonation(d);
                      }}
                      className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700"
                      aria-label="Padam Resit"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('view');
                      setSelectedDonation(d);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Butiran
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadReceiptPdf(d, settings)}
                    className="rounded-lg bg-masjid-800 p-1.5 text-white"
                    aria-label="Muat turun PDF"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Penomboran Halaman */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between card-surface px-4 py-3 text-xs">
          <span className="text-slate-600">
            Halaman <strong>{safePage}</strong> daripada <strong>{totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelum
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              Seterusnya
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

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
