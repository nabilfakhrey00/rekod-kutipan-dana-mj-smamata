import React, { createContext, useContext, useEffect, useState } from 'react';
import { subscribeDonations } from '../services/donationService';
import type { DonationRecord } from '../types/donation';
import { useAuth } from './AuthContext';

interface DonationsContextValue {
  donations: DonationRecord[];
  loading: boolean;
  error: string | null;
}

const DonationsContext = createContext<DonationsContextValue | undefined>(undefined);

export const DonationsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { profile } = useAuth();
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      setDonations([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeDonations(
      (list) => {
        setDonations(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message || 'Gagal memuatkan data sumbangan.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [profile]);

  return (
    <DonationsContext.Provider value={{ donations, loading, error }}>
      {children}
    </DonationsContext.Provider>
  );
};

export function useDonations(): DonationsContextValue {
  const ctx = useContext(DonationsContext);
  if (!ctx) {
    throw new Error('useDonations mesti digunakan di dalam DonationsProvider.');
  }
  return ctx;
}
