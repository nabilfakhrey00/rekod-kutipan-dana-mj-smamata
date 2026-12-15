import React, { createContext, useContext, useEffect, useState } from 'react';
import { subscribeSettings } from '../services/settingsService';
import { DEFAULT_MOSQUE_SETTINGS, type MosqueSettings } from '../types/settings';
import { useAuth } from './AuthContext';

interface SettingsContextValue {
  settings: MosqueSettings;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<MosqueSettings>(DEFAULT_MOSQUE_SETTINGS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) {
      setSettings(DEFAULT_MOSQUE_SETTINGS);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeSettings(
      (data) => {
        setSettings(data);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [profile]);

  return (
    <SettingsContext.Provider value={{ settings, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings mesti digunakan di dalam SettingsProvider.');
  }
  return ctx;
}
