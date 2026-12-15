/**
 * Utiliti tarikh dan masa menggunakan zon masa Asia/Kuala_Lumpur
 * dan format paparan DD/MM/YYYY.
 */

export const MALAYSIA_TIMEZONE = 'Asia/Kuala_Lumpur';

export const MALAY_MONTHS_FULL = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
] as const;

export const MALAY_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
] as const;

export function getMalaysiaDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: MALAYSIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: string) =>
    Number.parseInt(parts.find((p) => p.type === type)?.value || '0', 10);

  return {
    year: getPart('year'),
    month: getPart('month'),
    day: getPart('day'),
    hour: getPart('hour'),
    minute: getPart('minute'),
  };
}

export function getTodayMalaysiaISO(date: Date = new Date()): string {
  const { year, month, day } = getMalaysiaDateParts(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getCurrentYearMalaysia(date: Date = new Date()): number {
  return getMalaysiaDateParts(date).year;
}

export function getCurrentMonthMalaysia(date: Date = new Date()): string {
  const { year, month } = getMalaysiaDateParts(date);
  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Tukar tarikh ISO YYYY-MM-DD kepada format rasmi DD/MM/YYYY
 */
export function formatDateDMY(isoDate?: string): string {
  if (!isoDate) return '-';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Tukar Unix timestamp (ms) kepada DD/MM/YYYY, HH:mm (zon masa Asia/Kuala_Lumpur)
 */
export function formatTimestampMalaysia(timestamp?: number): string {
  if (!timestamp || !Number.isFinite(timestamp)) return '-';
  const { year, month, day, hour, minute } = getMalaysiaDateParts(new Date(timestamp));
  const d = String(day).padStart(2, '0');
  const m = String(month).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${d}/${m}/${year}, ${hh}:${mm}`;
}

export function formatMonthYearMalay(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  const year = match[1];
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const monthName = MALAY_MONTHS_FULL[monthIdx] || match[2];
  return `${monthName} ${year}`;
}

export function formatTodayLongMalay(date: Date = new Date()): string {
  const weekdayFormatter = new Intl.DateTimeFormat('ms-MY', {
    timeZone: MALAYSIA_TIMEZONE,
    weekday: 'long',
  });
  const weekday = weekdayFormatter.format(date);
  const { year, month, day } = getMalaysiaDateParts(date);
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalizedWeekday}, ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

export function getStartOfWeekMalaysiaISO(date: Date = new Date()): string {
  const todayIso = getTodayMalaysiaISO(date);
  const [y, m, d] = todayIso.split('-').map(Number);
  // Bina tarikh UTC tengah hari untuk pengiraan hari minggu tanpa isu DST
  const refDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayOfWeek = refDate.getUTCDay(); // 0=Ahad .. 6=Sabtu
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  refDate.setUTCDate(refDate.getUTCDate() - diffToMonday);

  const sy = refDate.getUTCFullYear();
  const sm = String(refDate.getUTCMonth() + 1).padStart(2, '0');
  const sd = String(refDate.getUTCDate()).padStart(2, '0');
  return `${sy}-${sm}-${sd}`;
}
