import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Printer,
  MessageCircle,
  FileText,
  Eye,
  Info,
  CheckCircle2,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useDonations } from '../contexts/DonationsContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import type { DonationRecord, DonationStatus } from '../types/donation';
import { formatRM } from '../utils/currency';
import { formatDateDMY } from '../utils/date';
import { downloadReceiptPdf, printReceiptPdf } from '../services/pdfService';
import { verifyDonationTransaction } from '../services/donationService';
import { WhatsAppShareModal } from '../components/donations/WhatsAppShareModal';
import {
  TransactionDetailModal,
  type TransactionModalMode,
} from '../components/donations/TransactionDetailModal';

export const ReceiptListPage: React.FC = () => {
  const { donations, loading } = useDonations();
  const { settings } = useSettings();
  const { profile, isAdmin } = useAuth();

  const [queryText, setQueryText] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<DonationStatus | 'ALL'>('ALL');
  const [waTarget, setWaTarget] = useState<DonationRecord | null>(null);
  const [detailTarget, setDetailTarget] = useState<DonationRecord | null>(null);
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

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const d of donations) {
      set.add(String(d.receiptYear));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [donations]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return donations.filter((d) => {
      if (yearFilter && String(d.receiptYear) !== yearFilter) return false;
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.receiptNo.toLowerCase().includes(q) ||
        d.donorName.toLowerCase().includes(q) ||
        (d.phone || '').toLowerCase().includes(q)
      );
    });
  }, [donations, queryText, yearFilter, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Notis Integriti Resit */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-masjid-200 bg-masjid-50/70 p-4 text-xs text-masjid-900">
        <Info className="h-4 w-4 shrink-0 text-masjid-700 mt-0.5" />
        <p>
          Anda boleh mencari, menjana semula, memuat turun, mencetak atau berkongsi mana-mana
          resit sedia ada di sini. Menjana semula resit <strong>tidak akan</strong> mencipta
          transaksi atau nombor resit baharu.
        </p>
      </div>

      {/* Bar Carian */}
      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari no. resit (MATA/2026/000001), nama penyumbang atau no. telefon..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DonationStatus | 'ALL')}
          className="input-field sm:w-52"
          aria-label="Tapis status resit"
        >
          <option value="ALL">Semua Status</option>
          <option value="PENDING">Menunggu Pengesahan</option>
          <option value="ACTIVE">Disahkan</option>
          <option value="CANCELLED">Dibatalkan</option>
        </select>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="input-field sm:w-44"
          aria-label="Tapis tahun resit"
        >
          <option value="">Semua Tahun Resit</option>
          {years.map((y) => (
            <option key={y} value={y}>
              Tahun {y}
            </option>
          ))}
        </select>
      </div>

      {/* Grid Resit */}
      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          Memuatkan senarai resit...
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-600">
            Tiada resit ditemui
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Cuba ubah kata kunci carian atau rekod sumbangan baharu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const isCancelled = item.status === 'CANCELLED';
            return (
              <div
                key={item.id}
                className={`card-surface p-4 flex flex-col justify-between gap-4 transition hover:shadow-md ${
                  isCancelled ? 'border-red-200 bg-red-50/20' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-masjid-50 px-2.5 py-1 font-mono text-xs font-extrabold text-masjid-900 border border-masjid-200">
                      <FileText className="h-3.5 w-3.5 text-emas-600" />
                      {item.receiptNo}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isCancelled
                          ? 'bg-red-100 text-red-700'
                          : item.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-masjid-100 text-masjid-800'
                      }`}
                    >
                      {isCancelled
                        ? 'DIBATALKAN'
                        : item.status === 'PENDING'
                          ? 'MENUNGGU PENGESAHAN'
                          : 'DISAHKAN'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 line-clamp-1">
                      {item.donorName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.donorType} • {formatDateDMY(item.donationDate)} •{' '}
                      {item.paymentMethod}
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="text-xs text-slate-500">Jumlah</span>
                    <span
                      className={`text-base font-extrabold tabular-nums ${
                        isCancelled ? 'text-red-600 line-through' : 'text-masjid-800'
                      }`}
                    >
                      {formatRM(item.amountSen)}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Direkod oleh: <strong className="text-slate-700">{item.recorderName}</strong>
                  </p>
                </div>

                {/* Tindakan Resit */}
                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => downloadReceiptPdf(item, settings)}
                    className="btn-primary py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Muat Turun PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => printReceiptPdf(item, settings)}
                    className="btn-secondary py-2 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak Resit
                  </button>
                  {!isCancelled && (
                    <button
                      type="button"
                      onClick={() => setWaTarget(item)}
                      className="btn-gold py-2 text-xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('view');
                      setDetailTarget(item);
                    }}
                    className={`btn-secondary py-2 text-xs ${
                      isCancelled ? 'col-span-2' : ''
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat Butiran
                  </button>
                </div>

                {/* Kawalan Pentadbir Utama: Sahkan / Sunting / Padam */}
                {isAdmin && (
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                    {item.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={verifyingId === item.id}
                        onClick={() => handleQuickVerify(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-masjid-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-masjid-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {verifyingId === item.id ? 'Mengesahkan...' : 'Sahkan'}
                      </button>
                    )}
                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalMode('edit');
                          setDetailTarget(item);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-masjid-200 bg-masjid-50 px-2.5 py-1.5 text-xs font-semibold text-masjid-800 hover:bg-masjid-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sunting
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('delete');
                        setDetailTarget(item);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Padam
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {waTarget && (
        <WhatsAppShareModal
          donation={waTarget}
          settings={settings}
          onClose={() => setWaTarget(null)}
        />
      )}

      {detailTarget && profile && (
        <TransactionDetailModal
          donation={detailTarget}
          settings={settings}
          currentUser={profile}
          initialMode={modalMode}
          onClose={() => {
            setDetailTarget(null);
            setModalMode('view');
          }}
        />
      )}
    </div>
  );
};
