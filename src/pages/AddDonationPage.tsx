import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MessageCircle,
  PlusCircle,
  Printer,
  AlertTriangle,
  Loader2,
  User,
  Building,
  Users,
  ShieldCheck,
} from 'lucide-react';
import {
  DONOR_TYPES,
  PAYMENT_METHODS,
  type DonationRecord,
  type DonorType,
  type PaymentMethod,
} from '../types/donation';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { useDonations } from '../contexts/DonationsContext';
import {
  createDonation,
  findPotentialRecentDuplicate,
} from '../services/donationService';
import { downloadReceiptPdf, printReceiptPdf } from '../services/pdfService';
import { formatRM, parseRmToSen } from '../utils/currency';
import { formatDateDMY, formatTimestampMalaysia, getTodayMalaysiaISO } from '../utils/date';
import { generateClientRequestId } from '../utils/receipt';
import { WhatsAppShareModal } from '../components/donations/WhatsAppShareModal';

const QUICK_AMOUNTS = [10, 50, 100, 500, 1000];

export const AddDonationPage: React.FC = () => {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const { donations } = useDonations();

  const [donorName, setDonorName] = useState('');
  const [donorType, setDonorType] = useState<DonorType>('Individu');
  const [phone, setPhone] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [donationDate, setDonationDate] = useState(getTodayMalaysiaISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [note, setNote] = useState('');

  // Kunci idempotensi bagi satu sesi borang (elak penduaan transaksi)
  const [clientRequestId, setClientRequestId] = useState<string>(() =>
    generateClientRequestId()
  );

  const isSubmittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [duplicateCandidate, setDuplicateCandidate] = useState<DonationRecord | null>(
    null
  );
  const [savedDonation, setSavedDonation] = useState<DonationRecord | null>(null);
  const [showWaModal, setShowWaModal] = useState(false);

  const resetForNewDonation = () => {
    setDonorName('');
    setDonorType('Individu');
    setPhone('');
    setAmountInput('');
    setDonationDate(getTodayMalaysiaISO());
    setPaymentMethod('');
    setNote('');
    setError(null);
    setDuplicateCandidate(null);
    setSavedDonation(null);
    setShowWaModal(false);
    setClientRequestId(generateClientRequestId());
  };

  const executeSave = async (amountSen: number) => {
    if (!profile || !paymentMethod || isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setSubmitting(true);
    setError(null);
    setDuplicateCandidate(null);

    try {
      const record = await createDonation(
        {
          donorName,
          donorType,
          phone,
          amountSen,
          paymentMethod,
          donationDate,
          note,
          clientRequestId,
        },
        profile,
        settings.receiptPrefix
      );
      setSavedDonation(record);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan transaksi sumbangan. Sila cuba semula.'
      );
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setError(null);

    if (!donorName.trim()) {
      setError('Sila masukkan nama penyumbang (individu, syarikat atau organisasi).');
      return;
    }

    const amountSen = parseRmToSen(amountInput);
    if (amountSen === null) {
      setError(
        'Jumlah sumbangan mestilah angka sah melebihi RM 0.00 (maksimum 2 tempat perpuluhan).'
      );
      return;
    }

    if (!donationDate) {
      setError('Sila pilih tarikh pembayaran.');
      return;
    }

    if (!paymentMethod) {
      setError('Sila pilih kaedah pembayaran.');
      return;
    }

    // Semakan amaran lembut jika rekod hampir sama baru sahaja dimasukkan
    const recentDup = findPotentialRecentDuplicate(
      donations,
      donorName,
      amountSen,
      donationDate
    );
    if (recentDup) {
      setDuplicateCandidate(recentDup);
      return;
    }

    await executeSave(amountSen);
  };

  // Skrin Pengesahan Kejayaan Selepas Rekod Disimpan
  if (savedDonation) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card-surface overflow-hidden border-masjid-200 shadow-lg">
          <div className="bg-gradient-to-r from-masjid-900 to-masjid-700 px-6 py-7 text-center text-white">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 ring-2 ring-emas-400">
              <CheckCircle2 className="h-8 w-8 text-emas-300" />
            </div>
            <h1 className="text-xl font-extrabold">
              {savedDonation.status === 'PENDING'
                ? 'Sumbangan Berjaya Direkodkan (Menunggu Pengesahan)'
                : 'Sumbangan Berjaya Direkodkan & Disahkan!'}
            </h1>
            <p className="mt-1 text-xs text-masjid-100 max-w-md mx-auto">
              {savedDonation.status === 'PENDING'
                ? 'Sila serahkan resit ini kepada Pentadbir Utama untuk pengesahan. Jumlah sumbangan akan ditambah ke jumlah terkumpul selepas disahkan oleh Admin.'
                : 'Transaksi telah disahkan terus oleh Pentadbir Utama dan angka dashboard dikemas kini serta-merta.'}
            </p>
            <div className="mt-4 inline-flex flex-col items-center rounded-2xl bg-white/10 px-6 py-2.5 border border-emas-300/40">
              <span className="text-[11px] uppercase tracking-wider text-emas-200">
                No. Resit Rasmi
              </span>
              <span className="mt-0.5 font-mono text-xl font-extrabold tracking-wide text-white">
                {savedDonation.receiptNo}
              </span>
              <span
                className={`mt-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  savedDonation.status === 'PENDING'
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                    : 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                }`}
              >
                {savedDonation.status === 'PENDING'
                  ? 'MENUNGGU PENGESAHAN ADMIN'
                  : 'DISAHKAN'}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-500">Nama Penyumbang</p>
                <p className="font-bold text-slate-900">{savedDonation.donorName}</p>
                <p className="text-xs text-slate-500">{savedDonation.donorType}</p>
              </div>
              <div className="rounded-xl bg-masjid-50/70 p-3 border border-masjid-100">
                <p className="text-xs text-masjid-700">Jumlah Sumbangan</p>
                <p className="text-xl font-extrabold text-masjid-900 tabular-nums">
                  {formatRM(savedDonation.amountSen)}
                </p>
                <p className="text-xs text-masjid-700">{savedDonation.paymentMethod}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-500">Tarikh Pembayaran</p>
                <p className="font-semibold text-slate-800">
                  {formatDateDMY(savedDonation.donationDate)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-500">Direkod Oleh</p>
                <p className="font-semibold text-slate-800">
                  {savedDonation.recorderName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatTimestampMalaysia(savedDonation.createdAt)}
                </p>
              </div>
            </div>

            {/* 3 Butang Utama Selepas Kejayaan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => downloadReceiptPdf(savedDonation, settings)}
                className="btn-primary py-3.5 text-sm font-bold"
              >
                <Download className="h-5 w-5" />
                JANA RESIT PDF
              </button>

              <button
                type="button"
                onClick={() => setShowWaModal(true)}
                className="btn-gold py-3.5 text-sm font-bold"
              >
                <MessageCircle className="h-5 w-5" />
                KONGSI MELALUI WHATSAPP
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => printReceiptPdf(savedDonation, settings)}
                className="btn-secondary py-2.5 text-xs sm:text-sm"
              >
                <Printer className="h-4 w-4" />
                Cetak Resit
              </button>

              <button
                type="button"
                onClick={resetForNewDonation}
                className="btn-secondary border-masjid-300 text-masjid-800 hover:bg-masjid-50 py-2.5 text-xs sm:text-sm font-bold"
              >
                <PlusCircle className="h-4 w-4" />
                TAMBAH SUMBANGAN BAHARU
              </button>
            </div>
          </div>
        </div>

        {showWaModal && (
          <WhatsAppShareModal
            donation={savedDonation}
            settings={settings}
            onClose={() => setShowWaModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="card-surface overflow-hidden">
        {/* Header Borang */}
        <div className="border-b border-masjid-100 bg-masjid-50/70 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-masjid-900">
                TAMBAH SUMBANGAN
              </h1>
              <p className="mt-0.5 text-xs text-slate-600">
                Rekod sumbangan baharu — nombor resit rasmi ({settings.receiptPrefix}/
                {new Date().getFullYear()}/XXXXXX) akan dijana secara automatik.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-masjid-800 border border-masjid-200">
              <ShieldCheck className="h-4 w-4 text-emas-600" />
              Perekod: {profile?.name}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* A. Nama Penyumbang */}
          <div>
            <label htmlFor="donorName" className="label-field">
              Nama Penyumbang <span className="text-red-600">*</span>
            </label>
            <input
              id="donorName"
              type="text"
              required
              maxLength={150}
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Cth: Haji Ismail bin Yusof / Syarikat Maju Sdn Bhd"
              className="input-field py-3 text-base"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Terima nama individu, syarikat atau organisasi. Penyumbang sama boleh
              direkodkan berulang kali sebagai transaksi berasingan.
            </p>
          </div>

          {/* B. Jenis Penyumbang */}
          <div>
            <span className="label-field">
              Jenis Penyumbang <span className="text-red-600">*</span>
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {DONOR_TYPES.map((type) => {
                const active = donorType === type;
                const Icon =
                  type === 'Individu' ? User : type === 'Syarikat' ? Building : Users;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDonorType(type)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                      active
                        ? 'border-masjid-700 bg-masjid-800 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-masjid-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{type}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* C. Nombor Telefon */}
          <div>
            <label htmlFor="phone" className="label-field">
              Nombor Telefon <span className="text-xs font-normal text-slate-400">(Pilihan)</span>
            </label>
            <input
              id="phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Cth: 019-1234567"
              className="input-field"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Digunakan untuk resit dan pra-isi nombor penerima WhatsApp jika tersedia.
            </p>
          </div>

          {/* D. Jumlah Sumbangan (RM) */}
          <div>
            <label htmlFor="amount" className="label-field">
              Jumlah Sumbangan (RM) <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-masjid-800">
                RM
              </span>
              <input
                id="amount"
                type="text"
                inputMode="decimal"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="input-field pl-12 py-3 text-lg font-extrabold text-masjid-900 tabular-nums"
              />
            </div>

            {/* Butang Pantas Jumlah */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmountInput(amt.toFixed(2))}
                  className="rounded-lg border border-masjid-200 bg-masjid-50/70 px-2.5 py-1 text-xs font-bold text-masjid-800 hover:bg-masjid-100"
                >
                  RM {amt.toLocaleString('en-MY')}
                </button>
              ))}
            </div>
          </div>

          {/* E. Tarikh Pembayaran & F. Kaedah Pembayaran */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="donationDate" className="label-field">
                Tarikh Pembayaran <span className="text-red-600">*</span>
              </label>
              <input
                id="donationDate"
                type="date"
                required
                value={donationDate}
                onChange={(e) => setDonationDate(e.target.value)}
                className="input-field"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Paparan rasmi: <strong className="text-slate-700">{formatDateDMY(donationDate)}</strong>
              </p>
            </div>

            <div>
              <label htmlFor="paymentMethod" className="label-field">
                Kaedah Pembayaran <span className="text-red-600">*</span>
              </label>
              <select
                id="paymentMethod"
                required
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="input-field"
              >
                <option value="">-- Pilih Kaedah Pembayaran --</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* G. Catatan */}
          <div>
            <label htmlFor="note" className="label-field">
              Catatan <span className="text-xs font-normal text-slate-400">(Pilihan)</span>
            </label>
            <textarea
              id="note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Cth: No. rujukan pindahan bank atau hajat penyumbang..."
              className="input-field"
            />
          </div>

          {/* Butang Simpan */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3.5 text-base font-bold shadow-md"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Menyimpan & Menjana No. Resit...
                </>
              ) : (
                'SIMPAN SUMBANGAN'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Modal Amaran Potensi Penduaan */}
      {duplicateCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pengesahan Transaksi Serupa
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Sumbangan yang sama daripada{' '}
                  <strong>{duplicateCandidate.donorName}</strong> berjumlah{' '}
                  <strong>{formatRM(duplicateCandidate.amountSen)}</strong> baru sahaja
                  direkodkan sebentar tadi ({duplicateCandidate.receiptNo}).
                </p>
                <p className="mt-2 text-xs font-medium text-slate-700">
                  Adakah ini sumbangan baharu yang berasingan?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDuplicateCandidate(null)}
                className="btn-secondary text-xs"
              >
                Semak Semula
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  const sen = parseRmToSen(amountInput);
                  if (sen) void executeSave(sen);
                }}
                className="btn-primary text-xs"
              >
                Ya, Rekod Sebagai Transaksi Baharu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
