import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { DonationsProvider } from './contexts/DonationsContext';
import { AdminRoute, ProtectedRoute } from './components/auth/RouteGuards';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AddDonationPage } from './pages/AddDonationPage';
import { DonationListPage } from './pages/DonationListPage';
import { ReceiptListPage } from './pages/ReceiptListPage';
import { ReportsPage } from './pages/ReportsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <DonationsProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/tambah-sumbangan" element={<AddDonationPage />} />
                  <Route path="/senarai-sumbangan" element={<DonationListPage />} />
                  <Route path="/senarai-resit" element={<ReceiptListPage />} />
                  <Route path="/laporan" element={<ReportsPage />} />

                  <Route element={<AdminRoute />}>
                    <Route path="/pengurusan-pengguna" element={<UserManagementPage />} />
                    <Route path="/tetapan-sistem" element={<SystemSettingsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </HashRouter>
        </DonationsProvider>
      </SettingsProvider>
    </AuthProvider>
  );
};

export default App;
