/**
 * Utiliti mata wang Ringgit Malaysia (RM) berasaskan integer sen.
 * RM50.00 disimpan sebagai 5000 untuk mengelakkan ralat titik terapung.
 */

export function parseRmToSen(input: string | number): number | null {
  const raw = typeof input === 'number' ? String(input) : input.replace(/,/g, '').trim();
  if (!raw) return null;

  // Benarkan digit positif dengan maksimum 2 tempat perpuluhan
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return null;
  }

  const [ringgitPart, senPart = ''] = raw.split('.');
  const ringgit = Number.parseInt(ringgitPart, 10);
  const senPadded = (senPart + '00').slice(0, 2);
  const sen = Number.parseInt(senPadded, 10);

  if (!Number.isSafeInteger(ringgit) || Number.isNaN(sen)) {
    return null;
  }

  const totalSen = ringgit * 100 + sen;
  if (totalSen <= 0 || !Number.isSafeInteger(totalSen)) {
    return null;
  }

  return totalSen;
}

export function senToRm(amountSen: number): number {
  return amountSen / 100;
}

export function formatRM(amountSen: number, includeSymbol = true): string {
  const safeSen = Number.isFinite(amountSen) ? Math.round(amountSen) : 0;
  const isNegative = safeSen < 0;
  const absSen = Math.abs(safeSen);
  const ringgit = Math.floor(absSen / 100);
  const sen = absSen % 100;

  const formattedRinggit = ringgit.toLocaleString('en-MY');
  const formattedSen = String(sen).padStart(2, '0');
  const sign = isNegative ? '-' : '';

  return includeSymbol
    ? `${sign}RM ${formattedRinggit}.${formattedSen}`
    : `${sign}${formattedRinggit}.${formattedSen}`;
}

export function formatRMCompact(amountSen: number): string {
  const rm = senToRm(amountSen);
  if (rm >= 1_000_000) {
    return `RM ${(rm / 1_000_000).toFixed(2)}j`;
  }
  if (rm >= 1_000) {
    return `RM ${(rm / 1_000).toFixed(1)}k`;
  }
  return formatRM(amountSen);
}

const ONES = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Lapan',
  'Sembilan',
];

function numberToMalayWords(n: number): string {
  if (n === 0) return 'Sifar';

  const parts: string[] = [];

  const convertBelowThousand = (num: number): string => {
    const chunk: string[] = [];
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;

    if (hundreds > 0) {
      chunk.push(hundreds === 1 ? 'Seratus' : `${ONES[hundreds]} Ratus`);
    }

    if (rem >= 20) {
      const tens = Math.floor(rem / 10);
      const ones = rem % 10;
      chunk.push(`${ONES[tens]} Puluh`);
      if (ones > 0) chunk.push(ONES[ones]);
    } else if (rem >= 12) {
      chunk.push(`${ONES[rem - 10]} Belas`);
    } else if (rem === 11) {
      chunk.push('Sebelas');
    } else if (rem === 10) {
      chunk.push('Sepuluh');
    } else if (rem > 0) {
      chunk.push(ONES[rem]);
    }

    return chunk.join(' ');
  };

  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1_000);
  const rest = n % 1_000;

  if (millions > 0) {
    parts.push(`${convertBelowThousand(millions)} Juta`);
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'Seribu' : `${convertBelowThousand(thousands)} Ribu`);
  }
  if (rest > 0) {
    parts.push(convertBelowThousand(rest));
  }

  return parts.join(' ');
}

export function amountSenToMalayWords(amountSen: number): string {
  const safeSen = Math.max(0, Math.round(amountSen));
  const ringgit = Math.floor(safeSen / 100);
  const sen = safeSen % 100;

  const segments: string[] = [];
  if (ringgit > 0) {
    segments.push(`Ringgit Malaysia ${numberToMalayWords(ringgit)}`);
  }
  if (sen > 0) {
    segments.push(`${numberToMalayWords(sen)} Sen`);
  }
  if (segments.length === 0) {
    return 'Ringgit Malaysia Sifar Sahaja';
  }
  return `${segments.join(' dan ')} Sahaja`;
}
