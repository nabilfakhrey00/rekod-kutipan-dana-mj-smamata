import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ListOrdered,
  FileText,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_LPS_LOGO_DATA_URL } from '../../assets/defaultLogo';
import { formatLoginIdentifier } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { isDemoMode } from '../../config/firebase';
import { logoutUser } from '../../services/authService';
import { formatTodayLongMalay } from '../../utils/date';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Halaman Utama',
    shortLabel: 'Utama',
    icon: LayoutDashboard,
  },
  {
    to: '/tambah-sumbangan',
    label: 'Tambah Sumbangan',
    shortLabel: 'Rekod',
    icon: PlusCircle,
  },
  {
    to: '/senarai-sumbangan',
    label: 'Senarai Sumbangan',
    shortLabel: 'Senarai',
    icon: ListOrdered,
  },
  {
    to: '/senarai-resit',
    label: 'Senarai Resit',
    shortLabel: 'Resit',
    icon: FileText,
  },
  {
    to: '/laporan',
    label: 'Laporan Sumbangan',
    shortLabel: 'Laporan',
    icon: BarChart3,
  },
  {
    to: '/pengurusan-pengguna',
    label: 'Pengurusan Pengguna',
    shortLabel: 'Pengguna',
    icon: Users,
    adminOnly: true,
  },
  {
    to: '/tetapan-sistem',
    label: 'Tetapan Sistem',
    shortLabel: 'Tetapan',
    icon: Settings,
    adminOnly: true,
  },
];

export const AppLayout: React.FC = () => {
  const { profile, isAdmin } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const regularItems = visibleItems.filter((item) => !item.adminOnly);
  const adminItems = visibleItems.filter((item) => item.adminOnly);

  const currentNav = visibleItems.find((item) => location.pathname === item.to);

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login', { replace: true });
  };

  const renderSidebarLinks = (onClickItem?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-masjid-300/80">
        Menu Utama
      </p>
      {regularItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClickItem}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-white text-masjid-900 shadow-sm font-semibold'
                  : 'text-masjid-100/90 hover:bg-masjid-800/80 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? 'text-masjid-700' : 'text-emas-300'
                  }`}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}

      {adminItems.length > 0 && (
        <div className="pt-5">
          <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-emas-300/90">
            Pentadbir Utama
          </p>
          <div className="space-y-1">
            {adminItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClickItem}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-white text-masjid-900 shadow-sm font-semibold'
                        : 'text-masjid-100/90 hover:bg-masjid-800/80 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-5 w-5 shrink-0 ${
                          isActive ? 'text-masjid-700' : 'text-emas-300'
                        }`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#f7faf8]">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-masjid-900 text-white shadow-xl">
        {/* Identiti Masjid / LPS */}
        <div className="flex items-center gap-3 border-b border-masjid-800 px-5 py-5">
          <img
            src={settings.mosqueLogo || DEFAULT_LPS_LOGO_DATA_URL}
            alt="Logo LPS SMAMATA"
            className="h-11 w-11 rounded-full bg-white p-0.5 object-contain shadow-sm ring-2 ring-emas-400/60 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              {settings.mosqueName}
            </h1>
            <p className="truncate text-xs text-emas-200/90">
              Rekod Kutipan Dana MGJ SMAMATA
            </p>
          </div>
        </div>

        {renderSidebarLinks()}

        {/* Profil Pengguna & Log Keluar */}
        <div className="border-t border-masjid-800 p-4">
          <div className="mb-3 rounded-xl bg-masjid-950/60 p-3 border border-masjid-800/80">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emas-400 shrink-0" />
              <span className="truncate text-xs font-bold text-white">
                {profile?.name}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-masjid-200">
              <span className="truncate">
                {profile ? formatLoginIdentifier(profile) : ''}
              </span>
              <span className="ml-2 shrink-0 rounded-full bg-emas-500/20 px-2 py-0.5 font-bold text-emas-200 border border-emas-400/30">
                {profile?.role}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-masjid-800/90 px-3 py-2.5 text-xs font-semibold text-masjid-100 transition hover:bg-red-700/90 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Log Keluar
          </button>
        </div>
      </aside>

      {/* Drawer Mudah Alih */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[82vw] flex-col bg-masjid-900 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-masjid-800 px-4 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={settings.mosqueLogo || DEFAULT_LPS_LOGO_DATA_URL}
                  alt="Logo"
                  className="h-9 w-9 rounded-full bg-white p-0.5 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{settings.mosqueName}</p>
                  <p className="text-[11px] text-emas-200">Rekod Kutipan Dana MGJ SMAMATA</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-masjid-200 hover:bg-masjid-800 hover:text-white"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderSidebarLinks(() => setMobileMenuOpen(false))}

            <div className="border-t border-masjid-800 p-4">
              <div className="mb-3 text-xs">
                <p className="font-bold text-white">{profile?.name}</p>
                <p className="text-masjid-300">
                  Peranan: <span className="font-semibold text-emas-300">{profile?.role}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600/90 px-3 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <LogOut className="h-4 w-4" />
                Log Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kandungan Utama */}
      <div className="flex flex-1 flex-col lg:pl-72 min-w-0">
        {/* Bar Atas */}
        <header className="sticky top-0 z-30 border-b border-masjid-100 bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-base sm:text-lg font-bold text-masjid-900">
                    {currentNav?.label || 'Sistem Rekod Sumbangan'}
                  </h2>
                  {isDemoMode && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800 border border-amber-300">
                      MOD DEMO
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-slate-500">
                  {formatTodayLongMalay()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden md:flex items-center gap-2 rounded-xl border border-masjid-100 bg-masjid-50/70 px-3 py-1.5">
                <span className="text-xs font-semibold text-masjid-900">
                  {profile?.name}
                </span>
                <span className="rounded-md bg-masjid-800 px-1.5 py-0.5 text-[10px] font-bold text-emas-200">
                  {profile?.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-600 hover:text-white hover:border-red-600"
                title="Log Keluar"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Ruang Halaman */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        {/* Navigasi Bawah Mudah Alih */}
        <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-masjid-100 bg-white/95 backdrop-blur-md lg:hidden">
          <div className="grid grid-cols-5 items-center px-1 py-1.5">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-masjid-800' : 'text-slate-500'
                }`
              }
            >
              <LayoutDashboard className="h-5 w-5" />
              <span>Utama</span>
            </NavLink>

            <NavLink
              to="/senarai-sumbangan"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-masjid-800' : 'text-slate-500'
                }`
              }
            >
              <ListOrdered className="h-5 w-5" />
              <span>Senarai</span>
            </NavLink>

            <NavLink
              to="/tambah-sumbangan"
              className="flex flex-col items-center -mt-4"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-masjid-800 text-white shadow-lg ring-4 ring-white border border-emas-400/50">
                <PlusCircle className="h-6 w-6 text-emas-300" />
              </span>
              <span className="mt-0.5 text-[11px] font-bold text-masjid-800">
                Tambah
              </span>
            </NavLink>

            <NavLink
              to="/senarai-resit"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-masjid-800' : 'text-slate-500'
                }`
              }
            >
              <FileText className="h-5 w-5" />
              <span>Resit</span>
            </NavLink>

            <NavLink
              to="/laporan"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-masjid-800' : 'text-slate-500'
                }`
              }
            >
              <BarChart3 className="h-5 w-5" />
              <span>Laporan</span>
            </NavLink>
          </div>
        </nav>
      </div>
    </div>
  );
};
