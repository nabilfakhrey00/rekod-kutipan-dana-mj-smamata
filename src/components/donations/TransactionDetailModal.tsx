import React, { useState } from 'react';
import {
  X,
  Download,
  Printer,
  MessageCircle,
  Ban,
  AlertTriangle,
  UserCheck,
  Calendar,
  CreditCard,
  FileText,
  Pencil,
  Save,
  Lock,
  CheckCircle2,
  Trash2,
  Clock,
} from 'lucide-react';
import {
  DONOR_TYPES,
  PAYMENT_METHODS,
  type DonationRecord,
  type DonorType,
  type PaymentMethod,
} from '../../types/donation';
import type { MosqueSettings } from '../../types/settings';
import type { UserProfile } from '../../types/auth';
import {
  amountSenToMalayWords,
  formatRM,
  parseRmToSen,
  senToRm,
} from '../../utils/currency';
import { formatDateDMY, formatTimestampMalaysia } from '../../utils/date';
import { formatPhoneDisplay } from '../../utils/phone';
import { downloadReceiptPdf, printReceiptPdf } from '../../services/pdfService';
import {
  cancelDonationTransaction,
  deleteDonationTransaction,
  updateDonationTransaction,
  verifyDonationTransaction,
} from '../../services/donationService';
import { WhatsAppShareModal } from './WhatsAppShareModal';

export type TransactionModalMode = 'view' | 'edit' | 'delete';

interface TransactionDetailModalProps {
  donation: DonationRecord;
  settings: MosqueSettings;
  currentUser: UserProfile;
  initialMode?: TransactionModalMode;
  onClose: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  donation,
  settings,
  currentUser,
  initialMode = 'view',
  onClose,
}) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const isPending = donation.status === 'PENDING';
  const isCancelled = donation.status === 'CANCELLED';

  const [showWaModal, setShowWaModal] = useState(false);
  const [activeMode, setActiveMode] = useState<
    'view' | 'edit' | 'cancel' | 'delete'
  >(() => {
    if (!isAdmin) return 'view';
    if (initialMode === 'edit' && !isCancelled) return 'edit';
    if (initialMode === 'delete') return 'delete';
    return 'view';
  });

  // Pengesahan ADMIN
  const [verifying, setVerifying] = useState(false);

  // Medan pembatalan
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Medan pemadaman ADMIN
  const [deleteReason, setDeleteReason] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Medan suntingan ADMIN sahaja
  const [editDonorName, setEditDonorName] = useState(donation.donorName);
  const [editDonorType, setEditDonorType] = useState<DonorType>(donation.donorType);
  const [editPhone, setEditPhone] = useState(donation.phone || '');
  const [editAmountInput, setEditAmountInput] = useState(
    senToRm(donation.amountSen).toFixed(2)
  );
  const [editDate, setEditDate] = useState(donation.donationDate);
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>(
    donation.paymentMethod
  );
  const [editNote, setEditNote] = useState(donation.note || '');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    if (!isAdmin || !isPending) return;
    setError(null);
    setVerifying(true);
    try {
      await verifyDonationTransaction(donation, currentUser);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengesahkan transaksi.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCancelling(true);
    try {
      await cancelDonationTransaction(donation, cancelReason, currentUser);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan transaksi.');
    } finally {
      setCancelling(false);
    }
  };

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDeleting(true);
    try {
      await deleteDonationTransaction(donation, deleteReason, currentUser);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memadam resit.');
    } finally {
      setDeleting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedSen = parseRmToSen(editAmountInput);
    if (parsedSen === null) {
      setError(
        'Jumlah sumbangan mestilah angka sah melebihi RM 0.00 (maksimum 2 tempat perpuluhan).'
      );
      return;
    }

    setSavingEdit(true);
    try {
      await updateDonationTransaction(
        donation,
        {
          donorName: editDonorName,
          donorType: editDonorType,
          phone: editPhone,
          amountSen: parsedSen,
          paymentMethod: editPaymentMethod,
          donationDate: editDate,
          note: editNote,
        },
        editReason,
        currentUser
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengemas kini transaksi.');
    } finally {
      setSavingEdit(false);
    }
  };

  if (showWaModal) {
    return (
      <WhatsAppShareModal
        donation={donation}
        settings={settings}
        onClose={() => setShowWaModal(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-masjid-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between bg-masjid-900 px-5 py-4 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-masjid-800 ring-1 ring-emas-400/40">
              <FileText className="h-5 w-5 text-emas-300" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold">
                {activeMode === 'edit'
                  ? 'Sunting Resit / Transaksi (Pentadbir Utama)'
                  : activeMode === 'delete'
                    ? 'Padam Resit / Transaksi (Pentadbir Utama)'
                    : 'Butiran Transaksi Sumbangan'}
              </h3>
              <p className="text-xs font-semibold text-emas-200">{donation.receiptNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-masjid-200 hover:bg-masjid-800 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[80vh] overflow-y-auto p-5 space-y-5">
          {activeMode === 'edit' && isAdmin && !isCancelled ? (
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="rounded-xl border border-emas-200 bg-emas-50/70 p-3 text-xs text-emas-900">
                No. Resit <strong className="font-mono">{donation.receiptNo}</strong> dan
                perekod asal (<strong>{donation.recorderName}</strong>) kekal direkodkan
                demi integriti audit.
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="label-field">
                    Nama Penyumbang <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={editDonorName}
                    onChange={(e) => setEditDonorName(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label-field">Jenis Penyumbang</label>
                  <select
                    value={editDonorType}
                    onChange={(e) => setEditDonorType(e.target.value as DonorType)}
                    className="input-field"
                  >
                    {DONOR_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label-field">Nombor Telefon</label>
                  <input
                    type="tel"
                    maxLength={30}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="Cth: 019-1234567"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label-field">
                    Jumlah Sumbangan (RM) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={editAmountInput}
                    onChange={(e) => setEditAmountInput(e.target.value)}
                    className="input-field font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="label-field">
                    Tarikh Pembayaran <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="label-field">Kaedah Pembayaran</label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) =>
                      setEditPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="input-field"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="label-field">Catatan</label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="label-field">
                    Sebab Kemaskini (Wajib untuk Log Audit){' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    maxLength={500}
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="Cth: Pembetulan amaun / ejaan nama penyumbang mengikut resit diterima..."
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMode('view');
                    setError(null);
                  }}
                  className="btn-secondary text-xs sm:text-sm"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary text-xs sm:text-sm"
                >
                  <Save className="h-4 w-4" />
                  {savingEdit ? 'Menyimpan...' : 'Simpan Kemaskini'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              {/* Banner Pengesahan (Jika PENDING) */}
              {isPending && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-950">
                    <Clock className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-bold">Menunggu Pengesahan Pentadbir Utama</p>
                      <p className="mt-0.5 text-amber-900">
                        Transaksi ini <strong>belum dikira</strong> dalam jumlah sumbangan
                        terkumpul sehingga disahkan oleh Pentadbir Utama selepas menerima
                        resit daripada perekod ({donation.recorderName}).
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={handleVerify}
                      className="btn-primary w-full sm:w-auto text-xs sm:text-sm"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {verifying
                        ? 'Mengesahkan Transaksi...'
                        : 'Sahkan Transaksi Ini Sekarang'}
                    </button>
                  )}
                </div>
              )}

              {/* Status & Jumlah */}
              <div
                className={`rounded-2xl p-4 border ${
                  isCancelled
                    ? 'bg-red-50/70 border-red-200'
                    : isPending
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-masjid-50/70 border-masjid-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Jumlah Sumbangan
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isCancelled
                        ? 'bg-red-100 text-red-700'
                        : isPending
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-masjid-100 text-masjid-800'
                    }`}
                  >
                    {isCancelled
                      ? 'DIBATALKAN'
                      : isPending
                        ? 'MENUNGGU PENGESAHAN'
                        : 'DISAHKAN'}
                  </span>
                </div>
                <p
                  className={`mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums ${
                    isCancelled ? 'text-red-700 line-through' : 'text-masjid-900'
                  }`}
                >
                  {formatRM(donation.amountSen)}
                </p>
                <p className="mt-1 text-xs italic text-slate-600">
                  {amountSenToMalayWords(donation.amountSen)}
                </p>
              </div>

              {/* Maklumat Pengesahan Admin (Jika sudah disahkan) */}
              {donation.status === 'ACTIVE' && donation.verifiedByName && (
                <div className="rounded-xl border border-masjid-200 bg-masjid-50/50 p-3 text-xs text-masjid-900 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-masjid-700 shrink-0" />
                  <span>
                    Disahkan oleh <strong>{donation.verifiedByName}</strong> pada{' '}
                    {formatTimestampMalaysia(donation.verifiedAt)}
                  </span>
                </div>
              )}

              {/* Amaran Pembatalan jika dibatalkan */}
              {isCancelled && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-red-800">
                    <AlertTriangle className="h-4 w-4" />
                    Transaksi ini telah dibatalkan dan dikecualikan daripada jumlah kutipan
                    terkumpul.
                  </p>
                  <p>
                    <span className="font-semibold">Sebab pembatalan:</span>{' '}
                    {donation.cancellationReason || '-'}
                  </p>
                  <p>
                    <span className="font-semibold">Dibatalkan oleh:</span>{' '}
                    {donation.updatedByName || '-'} pada{' '}
                    {formatTimestampMalaysia(donation.updatedAt)}
                  </p>
                </div>
              )}

              {/* Rekod Kemaskini Terakhir jika pernah disunting ADMIN */}
              {!isCancelled && donation.modificationReason && (
                <div className="rounded-xl border border-emas-200 bg-emas-50/60 p-3 text-xs text-emas-900">
                  <p className="font-semibold">
                    Dikemas kini oleh {donation.updatedByName || 'Pentadbir Utama'} pada{' '}
                    {formatTimestampMalaysia(donation.updatedAt)}
                  </p>
                  <p className="mt-0.5">Sebab: {donation.modificationReason}</p>
                </div>
              )}

              {/* Grid Maklumat Lengkap */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500">Nama Penyumbang</p>
                  <p className="mt-0.5 font-bold text-slate-900">{donation.donorName}</p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500">Jenis Penyumbang</p>
                  <p className="mt-0.5 font-semibold text-slate-800">{donation.donorType}</p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500">Nombor Telefon</p>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {formatPhoneDisplay(donation.phone)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5 text-masjid-700" />
                    Kaedah Pembayaran
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {donation.paymentMethod}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-masjid-700" />
                    Tarikh Pembayaran
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {formatDateDMY(donation.donationDate)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-masjid-700" />
                    Direkod Oleh
                  </p>
                  <p className="mt-0.5 font-bold text-masjid-900">
                    {donation.recorderName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Tarikh & Masa Rekod: {formatTimestampMalaysia(donation.createdAt)}
                  </p>
                </div>
              </div>

              {donation.note && donation.note.trim() && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm">
                  <p className="text-xs text-slate-500">Catatan</p>
                  <p className="mt-0.5 text-slate-800">{donation.note}</p>
                </div>
              )}

              {/* Borang Padam Resit (ADMIN Sahaja) */}
              {activeMode === 'delete' && isAdmin && (
                <form
                  onSubmit={handleDeleteSubmit}
                  className="rounded-xl border border-red-300 bg-red-50 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2 text-xs text-red-900">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    <p>
                      <strong>Amaran Pemadaman Resit:</strong> Resit{' '}
                      <strong className="font-mono">{donation.receiptNo}</strong> (
                      {formatRM(donation.amountSen)} — {donation.donorName}) akan dipadam
                      daripada senarai rekod dan tidak lagi dikira dalam laporan. Rekod
                      tindakan pemadaman akan disimpan dalam <strong>Log Audit</strong> dan
                      nombor resit tidak akan digunakan semula.
                    </p>
                  </div>
                  <div>
                    <label className="label-field text-red-900">
                      Sebab Pemadaman (Wajib untuk Log Audit) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      minLength={5}
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder="Nyatakan sebab pemadaman resit ini (cth: rekod ujian / tersilap masukkan dua kali)..."
                      className="input-field border-red-200 focus:border-red-500 focus:ring-red-500/20"
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveMode('view')}
                      className="btn-secondary text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={deleting}
                      className="btn-danger text-xs"
                    >
                      <Trash2 className="h-4 w-4" />
                      {deleting ? 'Memadam Resit...' : 'Sahkan Padam Resit'}
                    </button>
                  </div>
                </form>
              )}

              {/* Borang Pembatalan (ADMIN Sahaja) */}
              {activeMode === 'cancel' && isAdmin && !isCancelled && (
                <form
                  onSubmit={handleCancelSubmit}
                  className="rounded-xl border border-red-200 bg-red-50/60 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2 text-xs text-red-900">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    <p>
                      <strong>Perhatian:</strong> Pembatalan mengekalkan resit{' '}
                      <strong>{donation.receiptNo}</strong> dengan status DIBATALKAN dan
                      mengecualikannya daripada jumlah terkumpul.
                    </p>
                  </div>
                  <div>
                    <label className="label-field text-red-900">
                      Sebab Pembatalan (Wajib) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      minLength={5}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Nyatakan sebab pembatalan dengan jelas..."
                      className="input-field border-red-200 focus:border-red-500 focus:ring-red-500/20"
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveMode('view')}
                      className="btn-secondary text-xs"
                    >
                      Kembali
                    </button>
                    <button
                      type="submit"
                      disabled={cancelling}
                      className="btn-danger text-xs"
                    >
                      <Ban className="h-4 w-4" />
                      {cancelling ? 'Membatalkan...' : 'Sahkan Pembatalan Transaksi'}
                    </button>
                  </div>
                </form>
              )}

              {/* Notis akses baca sahaja bagi AJK */}
              {!isAdmin && (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span>
                    Mod paparan AJK: Hanya Pentadbir Utama dibenarkan mengesahkan,
                    menyunting atau memadam resit.
                  </span>
                </div>
              )}

              {/* Bar Tindakan */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadReceiptPdf(donation, settings)}
                    className="btn-primary text-xs sm:text-sm"
                  >
                    <Download className="h-4 w-4" />
                    Muat Turun PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => printReceiptPdf(donation, settings)}
                    className="btn-secondary text-xs sm:text-sm"
                  >
                    <Printer className="h-4 w-4" />
                    Cetak Resit
                  </button>
                  {!isCancelled && (
                    <button
                      type="button"
                      onClick={() => setShowWaModal(true)}
                      className="btn-gold text-xs sm:text-sm"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Kongsi WhatsApp
                    </button>
                  )}
                </div>

                {isAdmin && activeMode === 'view' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMode('edit');
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-masjid-200 bg-masjid-50 px-3 py-2 text-xs font-semibold text-masjid-800 hover:bg-masjid-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sunting
                      </button>
                    )}
                    {donation.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMode('cancel');
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Batalkan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMode('delete');
                        setError(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Padam Resit
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
