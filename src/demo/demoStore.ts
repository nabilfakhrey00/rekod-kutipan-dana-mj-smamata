import type { AuditAction, AuditLogEntry } from '../types/audit';
import type { CreateAjkInput, UserProfile, UserRole } from '../types/auth';
import type { DonationRecord, NewDonationInput } from '../types/donation';
import { DEFAULT_MOSQUE_SETTINGS, type MosqueSettings } from '../types/settings';
import { formatRM } from '../utils/currency';
import { getCurrentYearMalaysia } from '../utils/date';
import {
  formatReceiptNumber,
  normalizeDonorName,
  sanitizeReceiptPrefix,
} from '../utils/receipt';

type Listener<T> = (data: T) => void;

const DEMO_ADMIN: UserProfile = {
  uid: 'demo-admin-1',
  name: 'Nabil (Demo Admin)',
  username: 'nabilali00',
  phone: '0163516607',
  email: 'nabilali00@smamata.app',
  role: 'ADMIN',
  active: true,
  createdAt: Date.now() - 86_400_000 * 60,
};

const DEMO_AJK: UserProfile = {
  uid: 'demo-ajk-1',
  name: 'Ustaz Ahmad bin Abdullah',
  username: 'ajk1',
  phone: '0191234567',
  email: 'ajk1@smamata.app',
  role: 'AJK',
  active: true,
  createdAt: Date.now() - 86_400_000 * 45,
};

const INITIAL_USERS: UserProfile[] = [
  DEMO_ADMIN,
  DEMO_AJK,
  {
    uid: 'demo-ajk-2',
    name: 'Encik Faizal bin Omar',
    username: 'ajk2',
    phone: '0139876543',
    email: 'ajk2@smamata.app',
    role: 'AJK',
    active: true,
    createdAt: Date.now() - 86_400_000 * 30,
  },
  {
    uid: 'demo-ajk-3',
    name: 'Puan Hajah Salmah binti Idris',
    username: 'ajk3',
    phone: '0124567890',
    email: 'ajk3@smamata.app',
    role: 'AJK',
    active: true,
    createdAt: Date.now() - 86_400_000 * 15,
  },
];

const y = getCurrentYearMalaysia();

const INITIAL_DONATIONS: DonationRecord[] = [
  {
    id: 'demo-don-10',
    receiptNo: `MATA/${y}/000010`,
    receiptYear: y,
    receiptSequence: 10,
    donorName: 'Encik Hafizuddin bin Razak',
    donorNameNormalized: 'encik hafizuddin bin razak',
    donorType: 'Individu',
    phone: '0173344556',
    amountSen: 50000, // RM 500.00 (Menunggu Pengesahan)
    paymentMethod: 'QR DuitNow',
    donationDate: `${y}-12-15`,
    note: 'Sumbangan tabung binaan fasa 2',
    status: 'PENDING',
    clientRequestId: 'demo-req-10',
    createdAt: Date.now() - 1000 * 60 * 18,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
  },
  {
    id: 'demo-don-9',
    receiptNo: `MATA/${y}/000009`,
    receiptYear: y,
    receiptSequence: 9,
    donorName: 'Koperasi Alumni SMAMATA',
    donorNameNormalized: 'koperasi alumni smamata',
    donorType: 'Organisasi',
    phone: '0195566778',
    amountSen: 250000, // RM 2,500.00 (Menunggu Pengesahan)
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-12-14`,
    note: 'Sumbangan kutipan ahli alumni',
    status: 'PENDING',
    clientRequestId: 'demo-req-9',
    createdAt: Date.now() - 1000 * 60 * 95,
    createdBy: 'demo-ajk-2',
    recorderName: 'Encik Faizal bin Omar',
  },
  {
    id: 'demo-don-8',
    receiptNo: `MATA/${y}/000008`,
    receiptYear: y,
    receiptSequence: 8,
    donorName: 'Syarikat Barakah Bina Sdn Bhd',
    donorNameNormalized: 'syarikat barakah bina sdn bhd',
    donorType: 'Syarikat',
    phone: '0123322110',
    amountSen: 5000000, // RM 50,000.00
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-12-10`,
    note: 'Tajaan struktur bumbung utama',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-8',
    createdAt: Date.now() - 86_400_000 * 5,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 4,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-7',
    receiptNo: `MATA/${y}/000007`,
    receiptYear: y,
    receiptSequence: 7,
    donorName: 'Dato\' Haji Kamarul Zaman',
    donorNameNormalized: 'dato\' haji kamarul zaman',
    donorType: 'Individu',
    phone: '0192211334',
    amountSen: 3500000, // RM 35,000.00
    paymentMethod: 'Cek',
    donationDate: `${y}-11-18`,
    note: 'Wakaf pembinaan ruang solat',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-7',
    createdAt: Date.now() - 86_400_000 * 27,
    createdBy: DEMO_ADMIN.uid,
    recorderName: DEMO_ADMIN.name,
    verifiedAt: Date.now() - 86_400_000 * 27,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-6',
    receiptNo: `MATA/${y}/000006`,
    receiptYear: y,
    receiptSequence: 6,
    donorName: 'Persatuan Ibu Bapa & Guru (PIBG)',
    donorNameNormalized: 'persatuan ibu bapa & guru (pibg)',
    donorType: 'Organisasi',
    phone: '0136677889',
    amountSen: 2800000, // RM 28,000.00
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-10-22`,
    note: 'Kutipan Hari Terbuka SMAMATA',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-6',
    createdAt: Date.now() - 86_400_000 * 54,
    createdBy: 'demo-ajk-3',
    recorderName: 'Puan Hajah Salmah binti Idris',
    verifiedAt: Date.now() - 86_400_000 * 53,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-5',
    receiptNo: `MATA/${y}/000005`,
    receiptYear: y,
    receiptSequence: 5,
    donorName: 'Haji Ismail bin Yusof',
    donorNameNormalized: 'haji ismail bin yusof',
    donorType: 'Individu',
    phone: '0198877665',
    amountSen: 1555000, // RM 15,550.00
    paymentMethod: 'QR DuitNow',
    donationDate: `${y}-09-12`,
    note: 'Sumbangan keluarga',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-5',
    createdAt: Date.now() - 86_400_000 * 90,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 89,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-4',
    receiptNo: `MATA/${y}/000004`,
    receiptYear: y,
    receiptSequence: 4,
    donorName: 'Puan Hajah Aminah binti Hassan',
    donorNameNormalized: 'puan hajah aminah binti hassan',
    donorType: 'Individu',
    phone: '0164455667',
    amountSen: 1200000, // RM 12,000.00
    paymentMethod: 'Tunai',
    donationDate: `${y}-08-05`,
    note: 'Serahan tunai di pejabat LPS',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-4',
    createdAt: Date.now() - 86_400_000 * 120,
    createdBy: 'demo-ajk-2',
    recorderName: 'Encik Faizal bin Omar',
    verifiedAt: Date.now() - 86_400_000 * 119,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-3',
    receiptNo: `MATA/${y}/000003`,
    receiptYear: y,
    receiptSequence: 3,
    donorName: 'Syarikat Al-Falah Trading',
    donorNameNormalized: 'syarikat al-falah trading',
    donorType: 'Syarikat',
    phone: '0147788990',
    amountSen: 1200000, // RM 12,000.00
    paymentMethod: 'QR DuitNow',
    donationDate: `${y}-07-19`,
    note: 'Infaq jariah syarikat',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-3',
    createdAt: Date.now() - 86_400_000 * 145,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 144,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
];

const INITIAL_SETTINGS: MosqueSettings = {
  ...DEFAULT_MOSQUE_SETTINGS,
  mosqueName: 'MGJ SMAMATA',
  mosqueAddress: "SMA Ma'ahad Tahfiz Al-Abidin (SMAMATA)",
  mosquePhone: '016-351 6607',
  receiptPrefix: 'MATA',
  signatoryName: 'Nabil',
  signatoryPosition: 'Pentadbir Utama Jawatankuasa LPS',
};

const INITIAL_LOGS: AuditLogEntry[] = [
  {
    id: 'demo-log-2',
    action: 'DONATION_CREATED',
    transactionId: 'demo-don-10',
    receiptNo: `MATA/${y}/000010`,
    performedBy: DEMO_AJK.uid,
    performedByName: DEMO_AJK.name,
    timestamp: Date.now() - 1000 * 60 * 18,
    details: `Rekod sumbangan MATA/${y}/000010: RM 500.00 daripada Encik Hafizuddin bin Razak (QR DuitNow) — Menunggu pengesahan Admin`,
  },
  {
    id: 'demo-log-1',
    action: 'DONATION_VERIFIED',
    transactionId: 'demo-don-8',
    receiptNo: `MATA/${y}/000008`,
    performedBy: DEMO_ADMIN.uid,
    performedByName: DEMO_ADMIN.name,
    timestamp: Date.now() - 86_400_000 * 4,
    details: `Mengesahkan resit MATA/${y}/000008 (RM 50,000.00 - Syarikat Barakah Bina Sdn Bhd).`,
  },
];

// Simpanan memori dalam pelayar sahaja (tidak menyentuh Firebase sebenar)
let currentUser: UserProfile | null = null;
let users: UserProfile[] = [...INITIAL_USERS];
let donations: DonationRecord[] = [...INITIAL_DONATIONS];
let settings: MosqueSettings = { ...INITIAL_SETTINGS };
let auditLogs: AuditLogEntry[] = [...INITIAL_LOGS];
let lastSequence = 10;

const authListeners = new Set<Listener<UserProfile | null>>();
const userListeners = new Set<Listener<UserProfile[]>>();
const donationListeners = new Set<Listener<DonationRecord[]>>();
const settingsListeners = new Set<Listener<MosqueSettings>>();
const logListeners = new Set<Listener<AuditLogEntry[]>>();

const emitAuth = () => authListeners.forEach((fn) => fn(currentUser));
const emitUsers = () => userListeners.forEach((fn) => fn([...users]));
const emitDonations = () =>
  donationListeners.forEach((fn) =>
    fn([...donations].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)))
  );
const emitSettings = () => settingsListeners.forEach((fn) => fn({ ...settings }));
const emitLogs = () =>
  logListeners.forEach((fn) =>
    fn([...auditLogs].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)))
  );

function addDemoLog(
  action: AuditAction,
  actor: UserProfile,
  details: string,
  extra?: { transactionId?: string; receiptNo?: string }
) {
  auditLogs = [
    {
      id: `demo-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      transactionId: extra?.transactionId,
      receiptNo: extra?.receiptNo,
      performedBy: actor.uid,
      performedByName: actor.name,
      timestamp: Date.now(),
      details,
    },
    ...auditLogs,
  ];
  emitLogs();
}

export const demoStore = {
  // Auth
  subscribeAuth(fn: Listener<UserProfile | null>): () => void {
    authListeners.add(fn);
    fn(currentUser);
    return () => authListeners.delete(fn);
  },

  loginAsRole(role: UserRole) {
    currentUser = role === 'ADMIN' ? DEMO_ADMIN : DEMO_AJK;
    emitAuth();
  },

  logout() {
    currentUser = null;
    emitAuth();
  },

  // Users
  subscribeUsers(fn: Listener<UserProfile[]>): () => void {
    userListeners.add(fn);
    fn([...users]);
    return () => userListeners.delete(fn);
  },

  createAjk(input: CreateAjkInput, admin: UserProfile): string {
    const uid = `demo-ajk-${Date.now()}`;
    const cleanUsername = input.username.trim().toLowerCase().replace(/\s+/g, '');
    const newUser: UserProfile = {
      uid,
      name: input.name.trim(),
      username: cleanUsername,
      phone: input.phone.trim(),
      email: `${cleanUsername}@smamata.app`,
      role: 'AJK',
      active: true,
      createdAt: Date.now(),
      createdBy: admin.uid,
    };
    users = [...users, newUser];
    emitUsers();
    addDemoLog(
      'USER_CREATED',
      admin,
      `Akaun AJK baharu dicipta (Demo): ${newUser.name} (Username: ${cleanUsername}, Tel: ${newUser.phone})`
    );
    return uid;
  },

  toggleUserActive(target: UserProfile, nextActive: boolean, admin: UserProfile) {
    users = users.map((u) =>
      u.uid === target.uid ? { ...u, active: nextActive, updatedAt: Date.now() } : u
    );
    emitUsers();
    addDemoLog(
      'USER_STATUS_CHANGED',
      admin,
      `Akaun ${target.name} telah ${nextActive ? 'DIAKTIFKAN' : 'DINYAHAKTIFKAN'} (Demo).`
    );
  },

  updateUserName(target: UserProfile, newName: string, admin: UserProfile) {
    users = users.map((u) =>
      u.uid === target.uid ? { ...u, name: newName.trim(), updatedAt: Date.now() } : u
    );
    emitUsers();
    addDemoLog(
      'USER_UPDATED',
      admin,
      `Nama pengguna dikemas kini kepada "${newName.trim()}" (Demo).`
    );
  },

  // Donations
  subscribeDonations(fn: Listener<DonationRecord[]>): () => void {
    donationListeners.add(fn);
    emitDonations();
    return () => donationListeners.delete(fn);
  },

  createDonation(
    input: NewDonationInput,
    actor: UserProfile,
    receiptPrefix: string
  ): DonationRecord {
    const existing = donations.find((d) => d.clientRequestId === input.clientRequestId);
    if (existing) return existing;

    lastSequence += 1;
    const year = getCurrentYearMalaysia();
    const receiptNo = formatReceiptNumber(
      sanitizeReceiptPrefix(receiptPrefix),
      year,
      lastSequence
    );
    const isAdmin = actor.role === 'ADMIN';
    const now = Date.now();

    const record: DonationRecord = {
      id: `demo-don-${now}`,
      receiptNo,
      receiptYear: year,
      receiptSequence: lastSequence,
      donorName: input.donorName.trim(),
      donorNameNormalized: normalizeDonorName(input.donorName),
      donorType: input.donorType,
      phone: (input.phone || '').trim(),
      amountSen: input.amountSen,
      paymentMethod: input.paymentMethod,
      donationDate: input.donationDate,
      note: (input.note || '').trim(),
      status: isAdmin ? 'ACTIVE' : 'PENDING',
      clientRequestId: input.clientRequestId,
      createdAt: now,
      createdBy: actor.uid,
      recorderName: actor.name,
      ...(isAdmin
        ? {
            verifiedAt: now,
            verifiedBy: actor.uid,
            verifiedByName: actor.name,
          }
        : {}),
    };

    donations = [record, ...donations];
    emitDonations();
    addDemoLog(
      'DONATION_CREATED',
      actor,
      `Rekod sumbangan ${receiptNo}: ${formatRM(record.amountSen)} daripada ${record.donorName} (${record.paymentMethod})`,
      { transactionId: record.id, receiptNo }
    );
    return record;
  },

  verifyDonation(donation: DonationRecord, admin: UserProfile) {
    const now = Date.now();
    donations = donations.map((d) =>
      d.id === donation.id
        ? {
            ...d,
            status: 'ACTIVE',
            verifiedAt: now,
            verifiedBy: admin.uid,
            verifiedByName: admin.name,
            updatedAt: now,
            updatedBy: admin.uid,
            updatedByName: admin.name,
          }
        : d
    );
    emitDonations();
    addDemoLog(
      'DONATION_VERIFIED',
      admin,
      `Mengesahkan resit ${donation.receiptNo} (${formatRM(donation.amountSen)} - ${donation.donorName}).`,
      { transactionId: donation.id, receiptNo: donation.receiptNo }
    );
  },

  updateDonation(
    donation: DonationRecord,
    updates: {
      donorName: string;
      donorType: DonationRecord['donorType'];
      phone?: string;
      amountSen: number;
      paymentMethod: DonationRecord['paymentMethod'];
      donationDate: string;
      note?: string;
    },
    reason: string,
    admin: UserProfile
  ) {
    const now = Date.now();
    donations = donations.map((d) =>
      d.id === donation.id
        ? {
            ...d,
            donorName: updates.donorName.trim(),
            donorNameNormalized: normalizeDonorName(updates.donorName),
            donorType: updates.donorType,
            phone: (updates.phone || '').trim(),
            amountSen: updates.amountSen,
            paymentMethod: updates.paymentMethod,
            donationDate: updates.donationDate,
            note: (updates.note || '').trim(),
            modificationReason: reason.trim(),
            updatedAt: now,
            updatedBy: admin.uid,
            updatedByName: admin.name,
          }
        : d
    );
    emitDonations();
    addDemoLog(
      'DONATION_UPDATED',
      admin,
      `Menyunting resit ${donation.receiptNo}. Sebab: ${reason.trim()}`,
      { transactionId: donation.id, receiptNo: donation.receiptNo }
    );
  },

  cancelDonation(donation: DonationRecord, reason: string, admin: UserProfile) {
    const now = Date.now();
    donations = donations.map((d) =>
      d.id === donation.id
        ? {
            ...d,
            status: 'CANCELLED',
            cancellationReason: reason.trim(),
            updatedAt: now,
            updatedBy: admin.uid,
            updatedByName: admin.name,
          }
        : d
    );
    emitDonations();
    addDemoLog(
      'DONATION_CANCELLED',
      admin,
      `Membatalkan transaksi ${donation.receiptNo}. Sebab: ${reason.trim()}`,
      { transactionId: donation.id, receiptNo: donation.receiptNo }
    );
  },

  deleteDonation(donation: DonationRecord, reason: string, admin: UserProfile) {
    donations = donations.filter((d) => d.id !== donation.id);
    emitDonations();
    addDemoLog(
      'DONATION_DELETED',
      admin,
      `Memadam resit ${donation.receiptNo} (${formatRM(donation.amountSen)} - ${donation.donorName}). Sebab: ${reason.trim()}`,
      { transactionId: donation.id, receiptNo: donation.receiptNo }
    );
  },

  // Settings
  subscribeSettings(fn: Listener<MosqueSettings>): () => void {
    settingsListeners.add(fn);
    fn({ ...settings });
    return () => settingsListeners.delete(fn);
  },

  saveSettings(next: MosqueSettings, admin: UserProfile) {
    settings = {
      ...next,
      receiptPrefix: sanitizeReceiptPrefix(next.receiptPrefix),
      updatedAt: Date.now(),
      updatedBy: admin.uid,
    };
    emitSettings();
    addDemoLog(
      'SETTINGS_UPDATED',
      admin,
      `Tetapan sistem dikemas kini (Demo): ${settings.mosqueName}`
    );
  },

  // Audit Logs
  subscribeAuditLogs(fn: Listener<AuditLogEntry[]>): () => void {
    logListeners.add(fn);
    emitLogs();
    return () => logListeners.delete(fn);
  },
};
