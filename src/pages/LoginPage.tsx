import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Lock,
  User,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { DEFAULT_LPS_LOGO_DATA_URL } from '../assets/defaultLogo';
import { isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { loginWithEmail, requestPasswordReset } from '../services/authService';

export const LoginPage: React.FC = () => {
  const { profile, loading, authError, clearAuthError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf8]">
        <Loader2 className="h-8 w-8 animate-spin text-masjid-800" />
      </div>
    );
  }

  if (profile) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setError(null);
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal log masuk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSuccess(null);
    setSubmitting(true);
    try {
      await requestPasswordReset(resetEmail);
      setResetSuccess(
        'Pautan tetapan semula kata laluan telah dihantar ke e-mel anda. Sila semak peti masuk atau folder spam.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menghantar e-mel tetapan semula kata laluan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = error || authError;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-masjid-950 via-masjid-900 to-masjid-800 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        {/* Identiti Atas */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-white p-1.5 ring-2 ring-emas-400 shadow-xl overflow-hidden">
            <img
              src={DEFAULT_LPS_LOGO_DATA_URL}
              alt="Logo Lembaga Pengelola Sekolah (LPS) SMAMATA"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            REKOD KUTIPAN DANA
          </h1>
          <p className="mt-1 text-base font-bold text-emas-300 tracking-wide">
            MGJ SMAMATA
          </p>
          <p className="mt-1.5 text-xs text-masjid-200/90">
            Portal Pengurusan Dalaman Jawatankuasa LPS
          </p>
        </div>

        {/* Kad Log Masuk */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-emas-200/40">
          {!isFirebaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
              <p className="font-bold">Konfigurasi Firebase Belum Ditetapkan</p>
              <p className="mt-1 leading-relaxed">
                Sila salin fail <code className="font-mono font-bold">.env.example</code>{' '}
                kepada <code className="font-mono font-bold">.env</code> dan masukkan
                maklumat projek Firebase Realtime Database anda sebelum log masuk.
              </p>
            </div>
          )}

          {activeError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          {resetSuccess && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-masjid-200 bg-masjid-50 p-3.5 text-xs text-masjid-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-masjid-700 mt-0.5" />
              <span>{resetSuccess}</span>
            </div>
          )}

          {!resetMode ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-masjid-900">Log Masuk Akaun</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sila log masuk menggunakan username atau e-mel individu anda.
                </p>
              </div>

              <div>
                <label htmlFor="email" className="label-field">
                  Username atau E-mel
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="text"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Cth: ajk1 atau nama@gmail.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-semibold text-slate-700">
                    Kata Laluan
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setResetEmail(email);
                      setError(null);
                      setResetSuccess(null);
                    }}
                    className="text-xs font-semibold text-masjid-700 hover:text-masjid-900 hover:underline"
                  >
                    Lupa kata laluan?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata laluan"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Sembunyi kata laluan' : 'Papar kata laluan'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="btn-primary w-full py-3 text-sm mt-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengesahkan...
                  </>
                ) : (
                  'LOG MASUK'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-masjid-900">
                  Tetapan Semula Kata Laluan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Masukkan e-mel berdaftar anda untuk menerima pautan tetapan semula yang
                  selamat.
                </p>
              </div>

              <div>
                <label htmlFor="reset-email" className="label-field">
                  Alamat E-mel Berdaftar
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="nama@masjid.org.my"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={submitting || !isFirebaseConfigured}
                  className="btn-primary w-full py-2.5"
                >
                  {submitting ? 'Menghantar...' : 'Hantar Pautan Tetapan Semula'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setError(null);
                    setResetSuccess(null);
                  }}
                  className="btn-secondary w-full py-2.5"
                >
                  Kembali ke Log Masuk
                </button>
              </div>
            </form>
          )}

          {/* Notis Keselamatan */}
          <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
            <ShieldCheck className="h-4 w-4 text-masjid-700 shrink-0" />
            <span>Akses terhad kepada Pentadbir dan AJK Jawatankuasa LPS yang diberi kuasa sahaja.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
