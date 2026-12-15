/**
 * Utiliti penomboran resit rasmi: MATA/YYYY/000001
 */

export function sanitizeReceiptPrefix(prefix?: string): string {
  const cleaned = (prefix || 'MATA')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  return cleaned.length >= 2 ? cleaned : 'MATA';
}

export function formatReceiptNumber(
  prefix: string,
  year: number,
  sequence: number
): string {
  const cleanPrefix = sanitizeReceiptPrefix(prefix);
  const paddedSeq = String(sequence).padStart(6, '0');
  return `${cleanPrefix}/${year}/${paddedSeq}`;
}

export function toReceiptIndexKey(receiptNo: string): string {
  return receiptNo.replace(/\//g, '_');
}

export function normalizeDonorName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function generateClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback selamat jika pelayar lama
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `req-${ts}-${rand}-${Math.random().toString(36).slice(2, 10)}`;
}
