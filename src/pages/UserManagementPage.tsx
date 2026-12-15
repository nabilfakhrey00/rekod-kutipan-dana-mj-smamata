import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  KeyRound,
  UserCheck,
  UserX,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { UserProfile } from '../types/auth';
import {
  createAjkAccount,
  formatLoginIdentifier,
  isUsernameOnlyAccount,
  requestPasswordReset,
} from '../services/authService';
import {
  subscribeAllUsers,
  toggleAjkStatus,
  updateUserName,
} from '../services/userService';
import { formatTimestampMalaysia } from '../utils/date';

const MAX_AJK_ACCOUNTS = 10;

export const UserManagementPage: React.FC = () => {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeAllUsers(
      (list) => {
        setUsers(list);
        setLoading(false);
      },
      (err) => {
        setFeedback({ type: 'error', text: err.message });
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const ajkUsers = users.filter((u) => u.role === 'AJK');
  const activeAjkCount = ajkUsers.filter((u) => u.active).length;

  const handleCreateAjk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setFeedback(null);

    if (ajkUsers.length >= MAX_AJK_ACCOUNTS) {
      setFeedback({
        type: 'error',
        text: `Had maksimum ${MAX_AJK_ACCOUNTS} akaun AJK telah dicapai.`,
      });
      return;
    }

    setCreating(true);
    try {
      await createAjkAccount({ name, email, password }, profile);
      setName('');
      setEmail('');
      setPassword('');
      setFeedback({
        type: 'success',
        text: 'Akaun AJK baharu berjaya dicipta melalui Firebase Authentication. Kata laluan tidak disimpan dalam pangkalan data.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mencipta akaun AJK.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (target: UserProfile) => {
    if (!profile) return;
    setFeedback(null);
    setBusyUid(target.uid);
    try {
      await toggleAjkStatus(target, !target.active, profile);
      setFeedback({
        type: 'success',
        text: `Akaun ${target.name} telah ${!target.active ? 'diaktifkan' : 'dinyahaktifkan'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengemas kini status akaun.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleResetPassword = async (target: UserProfile) => {
    if (!profile) return;
    setFeedback(null);
    setBusyUid(target.uid);
    try {
      await requestPasswordReset(target.email, profile);
      setFeedback({
        type: 'success',
        text: `E-mel tetapan semula kata laluan telah dihantar ke ${target.email}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghantar e-mel tetapan semula.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleSaveName = async (target: UserProfile) => {
    if (!profile) return;
    setFeedback(null);
    setBusyUid(target.uid);
    try {
      await updateUserName(target, editingName, profile);
      setEditingUid(null);
      setFeedback({
        type: 'success',
        text: 'Nama pengguna berjaya dikemas kini.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengemas kini nama.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Makluman Status */}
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

      {/* Borang Cipta Akaun AJK Baharu */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-masjid-100 bg-masjid-50/70 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-extrabold text-masjid-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-masjid-700" />
              Daftar Akaun AJK Baharu
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Setiap AJK mendapat kelayakan log masuk Firebase Authentication individu.
            </p>
          </div>
          <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-masjid-900 border border-masjid-200">
            Slot AJK: {ajkUsers.length} / {MAX_AJK_ACCOUNTS} (Aktif: {activeAjkCount})
          </span>
        </div>

        <form onSubmit={handleCreateAjk} className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ajk-name" className="label-field">
              Nama Penuh AJK <span className="text-red-600">*</span>
            </label>
            <input
              id="ajk-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cth: Encik Faizal bin Omar"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="ajk-email" className="label-field">
              Username atau E-mel Log Masuk <span className="text-red-600">*</span>
            </label>
            <input
              id="ajk-email"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Cth: ajk1 atau faizal@gmail.com"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="ajk-pass" className="label-field">
              Kata Laluan Sementara <span className="text-red-600">*</span>
            </label>
            <input
              id="ajk-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 aksara"
              className="input-field"
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-500">
              Saranan keselamatan: Minta AJK menukar kata laluan mereka melalui pautan
              &ldquo;Reset Kata Laluan&rdquo; selepas pendaftaran.
            </p>
            <button
              type="submit"
              disabled={creating || ajkUsers.length >= MAX_AJK_ACCOUNTS}
              className="btn-primary text-xs sm:text-sm"
            >
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mencipta Akaun...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Cipta Akaun AJK
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Senarai Pengguna Berdaftar */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
          <h2 className="text-base font-bold text-masjid-900">
            Senarai Akaun Pentadbir & AJK ({users.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Memuatkan senarai pengguna...
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.uid === profile?.uid;
              const isEditing = editingUid === u.uid;
              const isBusy = busyUid === u.uid;

              return (
                <div
                  key={u.uid}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5 hover:bg-masjid-50/30"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="input-field py-1 px-2.5 text-xs w-56"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveName(u)}
                            className="rounded-lg bg-masjid-800 p-1.5 text-white hover:bg-masjid-700"
                            title="Simpan nama"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUid(null)}
                            className="rounded-lg bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
                            title="Batal"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-bold text-slate-900">{u.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUid(u.uid);
                              setEditingName(u.name);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Sunting nama"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          u.role === 'ADMIN'
                            ? 'bg-emas-100 text-emas-800 border border-emas-300'
                            : 'bg-masjid-100 text-masjid-800'
                        }`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {u.role}
                      </span>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          u.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {u.active ? 'Aktif' : 'Dinyahaktifkan'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {isUsernameOnlyAccount(u.email) ? (
                        <span>
                          Username:{' '}
                          <strong className="font-mono text-masjid-900">
                            {formatLoginIdentifier(u.email)}
                          </strong>
                        </span>
                      ) : (
                        u.email
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      UID: <span className="font-mono">{u.uid}</span> • Didaftar:{' '}
                      {formatTimestampMalaysia(u.createdAt)}
                    </p>
                  </div>

                  {/* Tindakan Akaun */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isUsernameOnlyAccount(u.email) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResetPassword(u)}
                        className="btn-secondary px-3 py-2 text-xs"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset Kata Laluan
                      </button>
                    )}

                    {!isSelf && u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          u.active
                            ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            : 'border border-masjid-200 bg-masjid-50 text-masjid-800 hover:bg-masjid-100'
                        }`}
                      >
                        {u.active ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Nyahaktifkan
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Aktifkan Semula
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
