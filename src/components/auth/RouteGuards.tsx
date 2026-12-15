import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7faf8] px-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 shadow-sm border border-masjid-100">
          <Loader2 className="h-9 w-9 animate-spin text-masjid-700" />
          <p className="text-sm font-medium text-slate-600">
            Mengesahkan sesi pengguna...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export const AdminRoute: React.FC = () => {
  const { profile, loading, isAdmin } = useAuth();

  if (loading) {
    return null;
  }

  if (!profile) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
