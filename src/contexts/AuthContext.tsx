import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { onValue, ref } from 'firebase/database';
import { auth, db, isDemoMode, isFirebaseConfigured } from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import { logoutUser } from '../services/authService';
import type { UserProfile } from '../types/auth';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      const unsubscribeDemo = demoStore.subscribeAuth((demoUser) => {
        setProfile(demoUser);
        setLoading(false);
      });
      return () => unsubscribeDemo();
    }

    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);

      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const userRef = ref(db!, `users/${user.uid}`);

      unsubscribeProfile = onValue(
        userRef,
        async (snapshot) => {
          const data = snapshot.val() as Omit<UserProfile, 'uid'> | null;
          if (!data) {
            setAuthError(
              'Profil akaun anda tidak ditemui dalam sistem. Sila hubungi Pentadbir Utama.'
            );
            setProfile(null);
            setLoading(false);
            await logoutUser().catch(() => undefined);
            return;
          }

          if (!data.active) {
            setAuthError(
              'Akaun anda telah dinyahaktifkan oleh Pentadbir Utama. Akses tidak dibenarkan.'
            );
            setProfile(null);
            setLoading(false);
            await logoutUser().catch(() => undefined);
            return;
          }

          if (data.role !== 'ADMIN' && data.role !== 'AJK') {
            setAuthError('Peranan akaun anda tidak sah. Sila hubungi Pentadbir Utama.');
            setProfile(null);
            setLoading(false);
            await logoutUser().catch(() => undefined);
            return;
          }

          setAuthError(null);
          setProfile({
            uid: user.uid,
            ...data,
          });
          setLoading(false);
        },
        async () => {
          setAuthError(
            'Gagal mengesahkan profil pengguna. Sila semak kebenaran pangkalan data atau cuba log masuk semula.'
          );
          setProfile(null);
          setLoading(false);
          await logoutUser().catch(() => undefined);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authError,
        clearAuthError: () => setAuthError(null),
        isAdmin: profile?.role === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth mesti digunakan di dalam AuthProvider.');
  }
  return ctx;
}
