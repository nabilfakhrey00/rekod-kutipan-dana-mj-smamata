import React, { useEffect, useState } from 'react';
import {
  Save,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Building2,
  History,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import {
  compressLogoFileToDataUrl,
  saveMosqueSettings,
} from '../services/settingsService';
import { subscribeAuditLogs } from '../services/auditService';
import type { MosqueSettings } from '../types/settings';
import type { AuditLogEntry } from '../types/audit';
import { formatReceiptNumber, sanitizeReceiptPrefix } from '../utils/receipt';
import { formatTimestampMalaysia, getCurrentYearMalaysia } from '../utils/date';
import { DEFAULT_LPS_LOGO_DATA_URL } from '../assets/defaultLogo';

const AUDIT_ACTION_LABELS: Record<string, string> = {
  DONATION_CREATED: 'Rekod Sumbangan',
  DONATION_VERIFIED: 'Pengesahan Transaksi',
  DONATION_CANCELLED: 'Pembatalan Transaksi',
  DONATION_UPDATED: 'Suntingan Transaksi',
  DONATION_DELETED: 'Pemadaman Resit',
  USER_CREATED: 'Cipta Akaun AJK',
  USER_UPDATED: 'Kemaskini Pengguna',
  USER_STATUS_CHANGED: 'Tukar Status Akaun',
  PASSWORD_RESET_SENT: 'Reset Kata Laluan',
  SETTINGS_UPDATED: 'Kemaskini Tetapan',
};

export const SystemSettingsPage: React.FC = () => {
  const { profile } = useAuth();
  const { settings } = useSettings();

  const [form, setForm] = useState<MosqueSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    const unsub = subscribeAuditLogs((logs) => setAuditLogs(logs));
    return () => unsub();
  }, []);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingLogo(true);
    try {
      const compressed = await compressLogoFileToDataUrl(file);
      setForm((prev) => ({ ...prev, mosqueLogo: compressed }));
      setFeedback({
        type: 'success',
        text: 'Logo masjid berjaya dimuat naik dan dimampatkan. Tekan "Simpan Tetapan" untuk mengesahkan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses imej logo.',
      });
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setFeedback(null);
    setSaving(true);
    try {
      await saveMosqueSettings(form, profile);
      setFeedback({
        type: 'success',
        text: 'Semua tetapan masjid dan resit telah berjaya disimpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan tetapan sistem.',
      });
    } finally {
      setSaving(false);
    }
  };

  const previewPrefix = sanitizeReceiptPrefix(form.receiptPrefix);
  const previewReceipt = formatReceiptNumber(
    previewPrefix,
    getCurrentYearMalaysia(),
    1
  );

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-masjid-200 bg-masjid-50 text-masjid-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-masjid-700 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Borang Tetapan Masjid & Resit */}
      <form onSubmit={handleSubmit} className="card-surface overflow-hidden">
        <div className="border-b border-masjid-100 bg-masjid-50/70 px-5 py-4">
          <h1 className="text-base font-extrabold text-masjid-900 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-masjid-700" />
            Tetapan Maklumat Masjid & Resit Rasmi
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Maklumat ini akan dipaparkan pada antara muka sistem dan setiap resit PDF yang
            dijana.
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Logo Masjid / LPS */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-masjid-200 bg-white overflow-hidden">
              <img
                src={form.mosqueLogo || DEFAULT_LPS_LOGO_DATA_URL}
                alt="Logo Rasmi"
                className="h-full w-full object-contain p-1.5"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-bold text-slate-800">
                Logo Rasmi Resit {form.mosqueLogo ? '(Tersuai)' : '(Logo Lalai LPS)'}
              </p>
              <p className="text-xs text-slate-500">
                Format PNG/JPG/WebP. Nisbah aspek asal imej dikekalkan secara automatik pada
                resit PDF supaya tidak tertarik.
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="btn-secondary cursor-pointer py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingLogo ? 'Memproses...' : 'Muat Naik Logo Baharu'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>
                {form.mosqueLogo && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, mosqueLogo: '' }))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Kembali ke Logo Lalai LPS
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                Nama Masjid <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={form.mosqueName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, mosqueName: e.target.value }))
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="label-field">Nombor Telefon Masjid</label>
              <input
                type="text"
                value={form.mosquePhone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, mosquePhone: e.target.value }))
                }
                placeholder="Cth: 03-8736 1234"
                className="input-field"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label-field">Alamat Masjid</label>
              <textarea
                rows={2}
                value={form.mosqueAddress}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, mosqueAddress: e.target.value }))
                }
                placeholder="Alamat penuh masjid..."
                className="input-field"
              />
            </div>

            <div>
              <label className="label-field">Tujuan Sumbangan (Pada Resit)</label>
              <input
                type="text"
                value={form.receiptPurpose}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, receiptPurpose: e.target.value }))
                }
                placeholder="Sumbangan Dana Pembinaan Masjid"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-field">
                Awalan Nombor Resit <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={10}
                value={form.receiptPrefix}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    receiptPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                  }))
                }
                placeholder="MATA"
                className="input-field font-mono font-bold uppercase"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Pratonton format resit:{' '}
                <strong className="font-mono text-masjid-800">{previewReceipt}</strong>
              </p>
            </div>

            <div>
              <label className="label-field">Nama Penandatangan Resit</label>
              <input
                type="text"
                value={form.signatoryName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, signatoryName: e.target.value }))
                }
                placeholder="Cth: Haji Mohd Razak bin Hassan"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-field">Jawatan Penandatangan</label>
              <input
                type="text"
                value={form.signatoryPosition}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, signatoryPosition: e.target.value }))
                }
                placeholder="Cth: Bendahari Jawatankuasa Pembinaan Masjid"
                className="input-field"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label-field">Mesej Terima Kasih Pada Resit</label>
              <textarea
                rows={3}
                value={form.receiptMessage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, receiptMessage: e.target.value }))
                }
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldAlert className="h-4 w-4 text-emas-600 shrink-0" />
              <span>Hanya Pentadbir Utama boleh mengubah tetapan ini.</span>
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Simpan Tetapan
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Log Audit Aktiviti Sistem */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-masjid-700" />
            <div>
              <h2 className="text-base font-bold text-masjid-900">
                Log Audit Sistem (Terkini)
              </h2>
              <p className="text-xs text-slate-500">
                Rekod kekal tindakan kewangan & pentadbiran untuk integriti audit.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {auditLogs.length} rekod
          </span>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
          {auditLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">
              Tiada log audit direkodkan lagi.
            </p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3 text-xs hover:bg-slate-50/70"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        log.action === 'DONATION_CANCELLED' ||
                        log.action === 'DONATION_DELETED'
                          ? 'bg-red-100 text-red-700'
                          : log.action === 'DONATION_CREATED' ||
                              log.action === 'DONATION_VERIFIED'
                            ? 'bg-masjid-100 text-masjid-800'
                            : 'bg-emas-100 text-emas-800'
                      }`}
                    >
                      {AUDIT_ACTION_LABELS[log.action] || log.action}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {log.performedByName}
                    </span>
                  </div>
                  <p className="text-slate-600">{log.details}</p>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                  {formatTimestampMalaysia(log.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
