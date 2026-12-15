import {
  DONOR_TYPES,
  PAYMENT_METHODS,
  type DonationRecord,
  type DonorType,
  type PaymentMethod,
} from '../types/donation';
import {
  MALAY_MONTHS_SHORT,
  getCurrentMonthMalaysia,
  getCurrentYearMalaysia,
  getStartOfWeekMalaysiaISO,
  getTodayMalaysiaISO,
} from './date';
import { normalizeDonorName } from './receipt';

export interface DashboardSummary {
  totalAmountSen: number;
  thisMonthAmountSen: number;
  todayAmountSen: number;
  thisWeekAmountSen: number;
  thisYearAmountSen: number;
  activeTransactionCount: number;
  pendingTransactionCount: number;
  pendingAmountSen: number;
  cancelledTransactionCount: number;
  uniqueDonorCount: number;
}

export interface MonthlyChartPoint {
  monthIndex: number;
  monthLabel: string;
  monthKey: string; // YYYY-MM
  amountSen: number;
  amountRm: number;
  count: number;
}

export interface PaymentMethodStat {
  method: PaymentMethod;
  amountSen: number;
  count: number;
  percentage: number;
}

export interface DonorTypeStat {
  donorType: DonorType;
  amountSen: number;
  count: number;
  percentage: number;
}

export interface DailyCollectionRow {
  date: string; // YYYY-MM-DD
  amountSen: number;
  count: number;
}

export interface AnnualCollectionRow {
  year: number;
  amountSen: number;
  count: number;
  uniqueDonors: number;
}

/**
 * Hanya transaksi sah & aktif (status === 'ACTIVE') dimasukkan dalam pengiraan kewangan.
 */
export function getActiveDonations(donations: DonationRecord[]): DonationRecord[] {
  return donations.filter((d) => d.status === 'ACTIVE');
}

export function computeDashboardSummary(
  donations: DonationRecord[],
  referenceDate: Date = new Date()
): DashboardSummary {
  const todayIso = getTodayMalaysiaISO(referenceDate);
  const weekStartIso = getStartOfWeekMalaysiaISO(referenceDate);
  const currentMonth = getCurrentMonthMalaysia(referenceDate);
  const currentYear = String(getCurrentYearMalaysia(referenceDate));

  let totalAmountSen = 0;
  let thisMonthAmountSen = 0;
  let todayAmountSen = 0;
  let thisWeekAmountSen = 0;
  let thisYearAmountSen = 0;
  let activeTransactionCount = 0;
  let pendingTransactionCount = 0;
  let pendingAmountSen = 0;
  let cancelledTransactionCount = 0;

  const uniqueDonors = new Set<string>();

  for (const d of donations) {
    if (d.status === 'PENDING') {
      pendingTransactionCount += 1;
      pendingAmountSen += d.amountSen;
      continue;
    }
    if (d.status !== 'ACTIVE') {
      cancelledTransactionCount += 1;
      continue;
    }

    activeTransactionCount += 1;
    totalAmountSen += d.amountSen;

    const normName = d.donorNameNormalized || normalizeDonorName(d.donorName);
    if (normName) {
      uniqueDonors.add(normName);
    }

    if (d.donationDate === todayIso) {
      todayAmountSen += d.amountSen;
    }
    if (d.donationDate >= weekStartIso && d.donationDate <= todayIso) {
      thisWeekAmountSen += d.amountSen;
    }
    if (d.donationDate.startsWith(currentMonth)) {
      thisMonthAmountSen += d.amountSen;
    }
    if (d.donationDate.startsWith(currentYear)) {
      thisYearAmountSen += d.amountSen;
    }
  }

  return {
    totalAmountSen,
    thisMonthAmountSen,
    todayAmountSen,
    thisWeekAmountSen,
    thisYearAmountSen,
    activeTransactionCount,
    pendingTransactionCount,
    pendingAmountSen,
    cancelledTransactionCount,
    uniqueDonorCount: uniqueDonors.size,
  };
}

export function computeMonthlySeries(
  donations: DonationRecord[],
  year: number
): MonthlyChartPoint[] {
  const active = getActiveDonations(donations);
  const yearPrefix = `${year}-`;

  const buckets = Array.from({ length: 12 }, (_, idx) => ({
    monthIndex: idx,
    monthLabel: MALAY_MONTHS_SHORT[idx],
    monthKey: `${year}-${String(idx + 1).padStart(2, '0')}`,
    amountSen: 0,
    amountRm: 0,
    count: 0,
  }));

  for (const d of active) {
    if (!d.donationDate.startsWith(yearPrefix)) continue;
    const monthNum = Number.parseInt(d.donationDate.slice(5, 7), 10);
    if (monthNum >= 1 && monthNum <= 12) {
      buckets[monthNum - 1].amountSen += d.amountSen;
      buckets[monthNum - 1].count += 1;
    }
  }

  for (const b of buckets) {
    b.amountRm = Number((b.amountSen / 100).toFixed(2));
  }

  return buckets;
}

export function computePaymentMethodBreakdown(
  donations: DonationRecord[]
): PaymentMethodStat[] {
  const active = getActiveDonations(donations);
  const totalSen = active.reduce((sum, d) => sum + d.amountSen, 0);

  const map = new Map<PaymentMethod, { amountSen: number; count: number }>();
  for (const method of PAYMENT_METHODS) {
    map.set(method, { amountSen: 0, count: 0 });
  }

  for (const d of active) {
    const current = map.get(d.paymentMethod) || { amountSen: 0, count: 0 };
    current.amountSen += d.amountSen;
    current.count += 1;
    map.set(d.paymentMethod, current);
  }

  return PAYMENT_METHODS.map((method) => {
    const entry = map.get(method)!;
    return {
      method,
      amountSen: entry.amountSen,
      count: entry.count,
      percentage: totalSen > 0 ? Number(((entry.amountSen / totalSen) * 100).toFixed(1)) : 0,
    };
  });
}

export function computeDonorTypeBreakdown(
  donations: DonationRecord[]
): DonorTypeStat[] {
  const active = getActiveDonations(donations);
  const totalSen = active.reduce((sum, d) => sum + d.amountSen, 0);

  const map = new Map<DonorType, { amountSen: number; count: number }>();
  for (const t of DONOR_TYPES) {
    map.set(t, { amountSen: 0, count: 0 });
  }

  for (const d of active) {
    const current = map.get(d.donorType) || { amountSen: 0, count: 0 };
    current.amountSen += d.amountSen;
    current.count += 1;
    map.set(d.donorType, current);
  }

  return DONOR_TYPES.map((donorType) => {
    const entry = map.get(donorType)!;
    return {
      donorType,
      amountSen: entry.amountSen,
      count: entry.count,
      percentage: totalSen > 0 ? Number(((entry.amountSen / totalSen) * 100).toFixed(1)) : 0,
    };
  });
}

export function computeDailyCollection(
  donations: DonationRecord[]
): DailyCollectionRow[] {
  const active = getActiveDonations(donations);
  const map = new Map<string, { amountSen: number; count: number }>();

  for (const d of active) {
    const current = map.get(d.donationDate) || { amountSen: 0, count: 0 };
    current.amountSen += d.amountSen;
    current.count += 1;
    map.set(d.donationDate, current);
  }

  return Array.from(map.entries())
    .map(([date, val]) => ({ date, ...val }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function computeAnnualCollection(
  donations: DonationRecord[]
): AnnualCollectionRow[] {
  const active = getActiveDonations(donations);
  const map = new Map<number, { amountSen: number; count: number; donors: Set<string> }>();

  for (const d of active) {
    const yr = Number.parseInt(d.donationDate.slice(0, 4), 10);
    if (Number.isNaN(yr)) continue;
    const entry = map.get(yr) || { amountSen: 0, count: 0, donors: new Set<string>() };
    entry.amountSen += d.amountSen;
    entry.count += 1;
    entry.donors.add(d.donorNameNormalized || normalizeDonorName(d.donorName));
    map.set(yr, entry);
  }

  return Array.from(map.entries())
    .map(([year, val]) => ({
      year,
      amountSen: val.amountSen,
      count: val.count,
      uniqueDonors: val.donors.size,
    }))
    .sort((a, b) => b.year - a.year);
}
