import {
  get,
  onValue,
  push,
  ref,
  runTransaction,
  serverTimestamp,
  update,
} from 'firebase/database';
import { isDemoMode, requireDb } from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import type { UserProfile } from '../types/auth';
import type {
  DonationRecord,
  DonorType,
  NewDonationInput,
  PaymentMethod,
} from '../types/donation';
import { formatRM } from '../utils/currency';
import { getCurrentYearMalaysia } from '../utils/date';
import {
  formatReceiptNumber,
  normalizeDonorName,
  sanitizeReceiptPrefix,
  toReceiptIndexKey,
} from '../utils/receipt';

export function subscribeDonations(
  onData: (donations: DonationRecord[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (isDemoMode) {
    return demoStore.subscribeDonations(onData);
  }
  const db = requireDb();
  const donationsRef = ref(db, 'donations');

  return onValue(
    donationsRef,
    (snapshot) => {
      const val = snapshot.val() as Record<string, Omit<DonationRecord, 'id'>> | null;
      if (!val) {
        onData([]);
        return;
      }
      const list: DonationRecord[] = Object.entries(val).map(([id, data]) => ({
        id,
        ...data,
      }));
      // Susun mengikut yang terkini dahulu secara lalai
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onData(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Merekod sumbangan baharu dengan:
 * 1. Semakan idempotensi (elak transaksi berganda jika borang dihantar semula).
 * 2. Penjanaan nombor resit unik secara atomik melalui runTransaction pada /receiptCounters/{YYYY}/lastNumber.
 * 3. Penulisan atomik berbilang laluan (donations + receiptIndex + requestIndex + auditLogs).
 */
export async function createDonation(
  input: NewDonationInput,
  currentUser: UserProfile,
  receiptPrefix: string
): Promise<DonationRecord> {
  if (!currentUser.active) {
    throw new Error('Akaun anda tidak aktif. Sila hubungi Pentadbir Utama.');
  }

  const cleanDonorName = input.donorName.trim();
  if (!cleanDonorName) {
    throw new Error('Nama penyumbang diperlukan.');
  }
  if (!Number.isInteger(input.amountSen) || input.amountSen <= 0) {
    throw new Error('Jumlah sumbangan mestilah melebihi RM 0.00.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.donationDate)) {
    throw new Error('Format tarikh pembayaran tidak sah.');
  }

  if (isDemoMode) {
    return demoStore.createDonation(input, currentUser, receiptPrefix);
  }

  const db = requireDb();

  // Langkah 1: Semak jika clientRequestId sudah berjaya direkodkan sebelumnya (pencegahan penduaan)
  const existingReqSnap = await get(ref(db, `requestIndex/${input.clientRequestId}`));
  if (existingReqSnap.exists()) {
    const existingDonationId = String(existingReqSnap.val());
    const existingDonationSnap = await get(ref(db, `donations/${existingDonationId}`));
    if (existingDonationSnap.exists()) {
      return {
        id: existingDonationId,
        ...(existingDonationSnap.val() as Omit<DonationRecord, 'id'>),
      };
    }
  }

  // Langkah 2: Tentukan tahun keluaran resit mengikut zon masa Malaysia
  const receiptYear = getCurrentYearMalaysia();
  const cleanPrefix = sanitizeReceiptPrefix(receiptPrefix);

  // Langkah 3: Naikkan kaunter resit secara atomik (selamat untuk penyerahan serentak)
  const counterRef = ref(db, `receiptCounters/${receiptYear}/lastNumber`);
  const txResult = await runTransaction(counterRef, (currentValue) => {
    const current = typeof currentValue === 'number' ? currentValue : 0;
    return current + 1;
  });

  if (!txResult.committed || typeof txResult.snapshot.val() !== 'number') {
    throw new Error(
      'Gagal menjana nombor resit unik. Sila semak sambungan internet dan cuba semula.'
    );
  }

  const receiptSequence = txResult.snapshot.val() as number;
  const receiptNo = formatReceiptNumber(cleanPrefix, receiptYear, receiptSequence);
  const receiptKey = toReceiptIndexKey(receiptNo);

  // Langkah 4: Sediakan kunci unik dan lakukan kemas kini atomik berbilang laluan
  const newDonationRef = push(ref(db, 'donations'));
  const donationId = newDonationRef.key;
  if (!donationId) {
    throw new Error('Gagal menjana ID transaksi.');
  }
  const newAuditRef = push(ref(db, 'auditLogs'));
  const auditId = newAuditRef.key!;

  const donorNameNormalized = normalizeDonorName(cleanDonorName);
  const nowClientMs = Date.now();
  const isRecorderAdmin = currentUser.role === 'ADMIN';
  const initialStatus = isRecorderAdmin ? 'ACTIVE' : 'PENDING';

  const donationPayload: Record<string, unknown> = {
    receiptNo,
    receiptYear,
    receiptSequence,
    donorName: cleanDonorName,
    donorNameNormalized,
    donorType: input.donorType,
    phone: (input.phone || '').trim(),
    amountSen: input.amountSen,
    paymentMethod: input.paymentMethod,
    donationDate: input.donationDate,
    note: (input.note || '').trim(),
    status: initialStatus,
    clientRequestId: input.clientRequestId,
    createdAt: serverTimestamp(),
    createdBy: currentUser.uid,
    recorderName: currentUser.name,
    ...(isRecorderAdmin
      ? {
          verifiedAt: serverTimestamp(),
          verifiedBy: currentUser.uid,
          verifiedByName: currentUser.name,
        }
      : {}),
  };

  const auditPayload = {
    action: 'DONATION_CREATED',
    transactionId: donationId,
    receiptNo,
    performedBy: currentUser.uid,
    performedByName: currentUser.name,
    timestamp: serverTimestamp(),
    details: `Rekod sumbangan ${receiptNo}: ${formatRM(input.amountSen)} daripada ${cleanDonorName} (${input.paymentMethod}) — ${
      isRecorderAdmin ? 'Disahkan terus oleh Admin' : 'Menunggu pengesahan Admin'
    }`,
  };

  await update(ref(db), {
    [`donations/${donationId}`]: donationPayload,
    [`receiptIndex/${receiptKey}`]: donationId,
    [`requestIndex/${input.clientRequestId}`]: donationId,
    [`auditLogs/${auditId}`]: auditPayload,
  });

  // Baca semula rekod yang disimpan bagi mendapatkan cap masa pelayan sebenar
  const savedSnap = await get(ref(db, `donations/${donationId}`));
  if (savedSnap.exists()) {
    return {
      id: donationId,
      ...(savedSnap.val() as Omit<DonationRecord, 'id'>),
    };
  }

  return {
    id: donationId,
    receiptNo,
    receiptYear,
    receiptSequence,
    donorName: cleanDonorName,
    donorNameNormalized,
    donorType: input.donorType,
    phone: (input.phone || '').trim(),
    amountSen: input.amountSen,
    paymentMethod: input.paymentMethod,
    donationDate: input.donationDate,
    note: (input.note || '').trim(),
    status: initialStatus,
    clientRequestId: input.clientRequestId,
    createdAt: nowClientMs,
    createdBy: currentUser.uid,
    recorderName: currentUser.name,
    ...(isRecorderAdmin
      ? {
          verifiedAt: nowClientMs,
          verifiedBy: currentUser.uid,
          verifiedByName: currentUser.name,
        }
      : {}),
  };
}

/**
 * Pengesahan transaksi oleh ADMIN Utama selepas menerima resit daripada AJK perekod.
 * Hanya selepas disahkan (status === 'ACTIVE'), jumlah sumbangan akan dikira dalam jumlah terkumpul.
 */
export async function verifyDonationTransaction(
  donation: DonationRecord,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan mengesahkan transaksi.');
  }
  if (donation.status !== 'PENDING') {
    throw new Error('Hanya transaksi berstatus Menunggu Pengesahan boleh disahkan.');
  }

  if (isDemoMode) {
    demoStore.verifyDonation(donation, adminProfile);
    return;
  }

  const db = requireDb();
  const auditRef = push(ref(db, 'auditLogs'));

  await update(ref(db), {
    [`donations/${donation.id}/status`]: 'ACTIVE',
    [`donations/${donation.id}/verifiedAt`]: serverTimestamp(),
    [`donations/${donation.id}/verifiedBy`]: adminProfile.uid,
    [`donations/${donation.id}/verifiedByName`]: adminProfile.name,
    [`donations/${donation.id}/updatedAt`]: serverTimestamp(),
    [`donations/${donation.id}/updatedBy`]: adminProfile.uid,
    [`donations/${donation.id}/updatedByName`]: adminProfile.name,
    [`auditLogs/${auditRef.key}`]: {
      action: 'DONATION_VERIFIED',
      transactionId: donation.id,
      receiptNo: donation.receiptNo,
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Mengesahkan resit ${donation.receiptNo} (${formatRM(donation.amountSen)} - ${donation.donorName}, direkod oleh ${donation.recorderName}).`,
    },
  });
}

/**
 * Pemadaman resit/transaksi oleh ADMIN Utama sahaja (rekod audit dikekalkan & nombor resit tidak digunakan semula).
 */
export async function deleteDonationTransaction(
  donation: DonationRecord,
  reason: string,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan memadam resit.');
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error('Sila nyatakan sebab pemadaman sekurang-kurangnya 5 aksara.');
  }

  if (isDemoMode) {
    demoStore.deleteDonation(donation, cleanReason, adminProfile);
    return;
  }

  const db = requireDb();
  const auditRef = push(ref(db, 'auditLogs'));

  await update(ref(db), {
    [`donations/${donation.id}`]: null,
    [`auditLogs/${auditRef.key}`]: {
      action: 'DONATION_DELETED',
      transactionId: donation.id,
      receiptNo: donation.receiptNo,
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Memadam resit ${donation.receiptNo} (${formatRM(donation.amountSen)} - ${donation.donorName}, direkod oleh ${donation.recorderName}). Sebab: ${cleanReason}`.slice(
        0,
        590
      ),
    },
  });
}

/**
 * Pembatalan transaksi oleh ADMIN sahaja.
 * Transaksi asal & nombor resit dikekalkan; status ditukar kepada CANCELLED.
 */
export async function cancelDonationTransaction(
  donation: DonationRecord,
  reason: string,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan membatalkan transaksi.');
  }
  if (donation.status === 'CANCELLED') {
    throw new Error('Transaksi ini telah pun dibatalkan sebelum ini.');
  }

  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error('Sila nyatakan sebab pembatalan sekurang-kurangnya 5 aksara.');
  }

  if (isDemoMode) {
    demoStore.cancelDonation(donation, cleanReason, adminProfile);
    return;
  }

  const db = requireDb();
  const auditRef = push(ref(db, 'auditLogs'));

  await update(ref(db), {
    [`donations/${donation.id}/status`]: 'CANCELLED',
    [`donations/${donation.id}/cancellationReason`]: cleanReason,
    [`donations/${donation.id}/updatedAt`]: serverTimestamp(),
    [`donations/${donation.id}/updatedBy`]: adminProfile.uid,
    [`donations/${donation.id}/updatedByName`]: adminProfile.name,
    [`auditLogs/${auditRef.key}`]: {
      action: 'DONATION_CANCELLED',
      transactionId: donation.id,
      receiptNo: donation.receiptNo,
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Membatalkan transaksi ${donation.receiptNo} (${formatRM(donation.amountSen)} - ${donation.donorName}). Sebab: ${cleanReason}`,
    },
  });
}

export interface UpdateDonationInput {
  donorName: string;
  donorType: DonorType;
  phone?: string;
  amountSen: number;
  paymentMethod: PaymentMethod;
  donationDate: string; // YYYY-MM-DD
  note?: string;
}

/**
 * Suntingan transaksi oleh PENTADBIR UTAMA (ADMIN) sahaja.
 * Nombor resit, tarikh cipta asal, dan nama perekod asal dikekalkan.
 * Sebab kemaskini wajib direkodkan bersama catatan log audit.
 */
export async function updateDonationTransaction(
  donation: DonationRecord,
  updates: UpdateDonationInput,
  reason: string,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan menyunting transaksi.');
  }
  if (donation.status === 'CANCELLED') {
    throw new Error('Transaksi yang telah dibatalkan tidak boleh disunting.');
  }

  const cleanDonorName = updates.donorName.trim();
  if (!cleanDonorName || cleanDonorName.length > 150) {
    throw new Error('Nama penyumbang tidak sah.');
  }
  if (!Number.isInteger(updates.amountSen) || updates.amountSen <= 0) {
    throw new Error('Jumlah sumbangan mestilah melebihi RM 0.00.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updates.donationDate)) {
    throw new Error('Format tarikh pembayaran tidak sah.');
  }

  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error('Sila nyatakan sebab kemaskini sekurang-kurangnya 5 aksara.');
  }

  if (isDemoMode) {
    demoStore.updateDonation(donation, updates, cleanReason, adminProfile);
    return;
  }

  const db = requireDb();
  const auditRef = push(ref(db, 'auditLogs'));

  const changes: string[] = [];
  if (donation.donorName !== cleanDonorName) {
    changes.push(`Nama: "${donation.donorName}" -> "${cleanDonorName}"`);
  }
  if (donation.amountSen !== updates.amountSen) {
    changes.push(
      `Jumlah: ${formatRM(donation.amountSen)} -> ${formatRM(updates.amountSen)}`
    );
  }
  if (donation.paymentMethod !== updates.paymentMethod) {
    changes.push(`Kaedah: ${donation.paymentMethod} -> ${updates.paymentMethod}`);
  }
  if (donation.donationDate !== updates.donationDate) {
    changes.push(`Tarikh: ${donation.donationDate} -> ${updates.donationDate}`);
  }
  if (donation.donorType !== updates.donorType) {
    changes.push(`Jenis: ${donation.donorType} -> ${updates.donorType}`);
  }

  const changeSummary =
    changes.length > 0 ? changes.join('; ') : 'Kemaskini butiran/catatan transaksi';

  await update(ref(db), {
    [`donations/${donation.id}/donorName`]: cleanDonorName,
    [`donations/${donation.id}/donorNameNormalized`]: normalizeDonorName(cleanDonorName),
    [`donations/${donation.id}/donorType`]: updates.donorType,
    [`donations/${donation.id}/phone`]: (updates.phone || '').trim(),
    [`donations/${donation.id}/amountSen`]: updates.amountSen,
    [`donations/${donation.id}/paymentMethod`]: updates.paymentMethod,
    [`donations/${donation.id}/donationDate`]: updates.donationDate,
    [`donations/${donation.id}/note`]: (updates.note || '').trim(),
    [`donations/${donation.id}/modificationReason`]: cleanReason,
    [`donations/${donation.id}/updatedAt`]: serverTimestamp(),
    [`donations/${donation.id}/updatedBy`]: adminProfile.uid,
    [`donations/${donation.id}/updatedByName`]: adminProfile.name,
    [`auditLogs/${auditRef.key}`]: {
      action: 'DONATION_UPDATED',
      transactionId: donation.id,
      receiptNo: donation.receiptNo,
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Menyunting transaksi ${donation.receiptNo} (${changeSummary}). Sebab: ${cleanReason}`.slice(
        0,
        590
      ),
    },
  });
}

/**
 * Semakan lembut untuk memberi amaran jika transaksi hampir sama baru direkodkan
 * dalam tempoh 5 minit terakhir (masih membenarkan sumbangan sah berulang dengan pengesahan).
 */
export function findPotentialRecentDuplicate(
  existingDonations: DonationRecord[],
  donorName: string,
  amountSen: number,
  donationDate: string,
  windowMs = 5 * 60 * 1000
): DonationRecord | null {
  const norm = normalizeDonorName(donorName);
  const cutoff = Date.now() - windowMs;

  return (
    existingDonations.find(
      (d) =>
        (d.status === 'ACTIVE' || d.status === 'PENDING') &&
        d.donorNameNormalized === norm &&
        d.amountSen === amountSen &&
        d.donationDate === donationDate &&
        d.createdAt >= cutoff
    ) || null
  );
}
