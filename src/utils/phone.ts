/**
 * Normalisasi nombor telefon Malaysia untuk pautan WhatsApp (wa.me).
 * Contoh: "019-123 4567" -> "60191234567"
 *         "+60 12-3456789" -> "60123456789"
 */
export function normalizeMalaysiaPhone(raw?: string): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  // Buang awalan panggilan antarabangsa 00
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Format tempatan Malaysia bermula dengan 0 (cth: 012..., 03...)
  if (digits.startsWith('0')) {
    digits = `60${digits.slice(1)}`;
  } else if (digits.startsWith('1') && digits.length >= 9 && digits.length <= 10) {
    // Jika pengguna tidak menaip 0 di hadapan nombor bimbit Malaysia
    digits = `60${digits}`;
  }

  // Sahkan panjang munasabah untuk nombor telefon Malaysia / antarabangsa
  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return digits;
}

export function formatPhoneDisplay(raw?: string): string {
  if (!raw || !raw.trim()) return '-';
  return raw.trim();
}
