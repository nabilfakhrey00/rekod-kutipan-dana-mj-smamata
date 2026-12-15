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
  name: 'Ustaz Zulkifli bin Mat Isa',
  username: 'zulkifli_ajk',
  phone: '0194421876',
  email: 'zulkifli_ajk@smamata.app',
  role: 'AJK',
  active: true,
  createdAt: Date.now() - 86_400_000 * 40,
};

const INITIAL_USERS: UserProfile[] = [
  DEMO_ADMIN,
  DEMO_AJK,
  {
    uid: 'demo-ajk-2',
    name: 'Encik Ridzuan bin Othman',
    username: 'ridzuan_ajk',
    phone: '0135182290',
    email: 'ridzuan_ajk@smamata.app',
    role: 'AJK',
    active: true,
    createdAt: Date.now() - 86_400_000 * 28,
  },
  {
    uid: 'demo-ajk-3',
    name: 'Puan Rosnah binti Che Mat',
    username: 'rosnah_ajk',
    phone: '0124779103',
    email: 'rosnah_ajk@smamata.app',
    role: 'AJK',
    active: true,
    createdAt: Date.now() - 86_400_000 * 14,
  },
];

const y = getCurrentYearMalaysia();

const INITIAL_DONATIONS: DonationRecord[] = [
  {
    id: 'demo-don-8',
    receiptNo: `MGJ/${y}/000008`,
    receiptYear: y,
    receiptSequence: 8,
    donorName: 'Encik Azhar bin Sulaiman',
    donorNameNormalized: 'encik azhar bin sulaiman',
    donorType: 'Individu',
    phone: '0174882311',
    amountSen: 35000, // RM 350.00 (Menunggu Pengesahan)
    paymentMethod: 'QR DuitNow',
    donationDate: `${y}-12-15`,
    note: 'Sumbangan jariah pembinaan ruang wuduk',
    status: 'PENDING',
    clientRequestId: 'demo-req-8',
    createdAt: Date.now() - 1000 * 60 * 14,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
  },
  {
    id: 'demo-don-7',
    receiptNo: `MGJ/${y}/000007`,
    receiptYear: y,
    receiptSequence: 7,
    donorName: 'Pertubuhan Kebajikan Pendang',
    donorNameNormalized: 'pertubuhan kebajikan pendang',
    donorType: 'Organisasi',
    phone: '0195532018',
    amountSen: 150000, // RM 1,500.00 (Menunggu Pengesahan)
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-12-14`,
    note: 'Sumbangan tabung infaq komuniti Pokok Tai',
    status: 'PENDING',
    clientRequestId: 'demo-req-7',
    createdAt: Date.now() - 1000 * 60 * 75,
    createdBy: 'demo-ajk-2',
    recorderName: 'Encik Ridzuan bin Othman',
  },
  {
    id: 'demo-don-6',
    receiptNo: `MGJ/${y}/000006`,
    receiptYear: y,
    receiptSequence: 6,
    donorName: 'Kilang Padi Sejahtera Pendang Sdn Bhd',
    donorNameNormalized: 'kilang padi sejahtera pendang sdn bhd',
    donorType: 'Syarikat',
    phone: '0124908821',
    amountSen: 3000000, // RM 30,000.00
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-12-12`,
    note: 'Tajaan fasa struktur lantai & tiang',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-6',
    createdAt: Date.now() - 86_400_000 * 3,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 2,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-5',
    receiptNo: `MGJ/${y}/000005`,
    receiptYear: y,
    receiptSequence: 5,
    donorName: 'Haji Ramli bin Saad',
    donorNameNormalized: 'haji ramli bin saad',
    donorType: 'Individu',
    phone: '0194127765',
    amountSen: 1850000, // RM 18,500.00
    paymentMethod: 'Cek',
    donationDate: `${y}-11-24`,
    note: 'Wakaf keluarga Kg Cheruk Manggis',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-5',
    createdAt: Date.now() - 86_400_000 * 21,
    createdBy: DEMO_ADMIN.uid,
    recorderName: DEMO_ADMIN.name,
    verifiedAt: Date.now() - 86_400_000 * 21,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-4',
    receiptNo: `MGJ/${y}/000004`,
    receiptYear: y,
    receiptSequence: 4,
    donorName: 'Koperasi Guru-Guru SMAMATA',
    donorNameNormalized: 'koperasi guru-guru smamata',
    donorType: 'Organisasi',
    phone: '0134091124',
    amountSen: 1200000, // RM 12,000.00
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-10-18`,
    note: 'Sumbangan khas warga pendidik SMAMATA',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-4',
    createdAt: Date.now() - 86_400_000 * 58,
    createdBy: 'demo-ajk-3',
    recorderName: 'Puan Rosnah binti Che Mat',
    verifiedAt: Date.now() - 86_400_000 * 57,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-3',
    receiptNo: `MGJ/${y}/000003`,
    receiptYear: y,
    receiptSequence: 3,
    donorName: 'Puan Hajah Fatimah binti Hashim',
    donorNameNormalized: 'puan hajah fatimah binti hashim',
    donorType: 'Individu',
    phone: '0164223019',
    amountSen: 850000, // RM 8,500.00
    paymentMethod: 'QR DuitNow',
    donationDate: `${y}-09-08`,
    note: 'Infaq jariah arwah ibu bapa',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-3',
    createdAt: Date.now() - 86_400_000 * 96,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 95,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-2',
    receiptNo: `MGJ/${y}/000002`,
    receiptYear: y,
    receiptSequence: 2,
    donorName: 'Syarikat Maju Tani Utara Enterprise',
    donorNameNormalized: 'syarikat maju tani utara enterprise',
    donorType: 'Syarikat',
    phone: '0143318870',
    amountSen: 1500000, // RM 15,000.00
    paymentMethod: 'Bank Transfer',
    donationDate: `${y}-08-14`,
    note: 'Tajaan bahan binaan bumbung',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-2',
    createdAt: Date.now() - 86_400_000 * 121,
    createdBy: 'demo-ajk-2',
    recorderName: 'Encik Ridzuan bin Othman',
    verifiedAt: Date.now() - 86_400_000 * 120,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
  {
    id: 'demo-don-1',
    receiptNo: `MGJ/${y}/000001`,
    receiptYear: y,
    receiptSequence: 1,
    donorName: 'Haji Mahmud bin Lebai Ahmad',
    donorNameNormalized: 'haji mahmud bin lebai ahmad',
    donorType: 'Individu',
    phone: '0194880021',
    amountSen: 450000, // RM 4,500.00
    paymentMethod: 'Tunai',
    donationDate: `${y}-07-05`,
    note: 'Serahan tunai permulaan tabung MGJ',
    status: 'ACTIVE',
    clientRequestId: 'demo-req-1',
    createdAt: Date.now() - 86_400_000 * 160,
    createdBy: DEMO_AJK.uid,
    recorderName: DEMO_AJK.name,
    verifiedAt: Date.now() - 86_400_000 * 159,
    verifiedBy: DEMO_ADMIN.uid,
    verifiedByName: DEMO_ADMIN.name,
  },
];

const INITIAL_SETTINGS: MosqueSettings = {
  ...DEFAULT_MOSQUE_SETTINGS,
  mosqueName: 'SURAU/MASJID GHAIRU JAMIK SMAMATA',
  mosqueAddress:
    "SMA MA'AHAD TAHFIZ AL-ABIDIN\nKG CHERUK MANGGIS, POKOK TAI,\n06720 PENDANG, KEDAH",
  mosquePhone: '012-2526109',
  mosqueLogo: '',
  receiptPrefix: 'MGJ',
  receiptPurpose: 'Sumbangan Dana Pembinaan Masjid',
  receiptMessage:
    'Terima kasih atas sumbangan anda. Semoga sumbangan ini menjadi amal jariah dan mendapat ganjaran daripada Allah SWT.',
  signatoryName: 'ANAS BIN ZAINAL ABIDIN',
  signatoryPosition: 'BENDAHARI LPS',
};

const INITIAL_LOGS: AuditLogEntry[] = [
  {
    id: 'demo-log-2',
    action: 'DONATION_CREATED',
    transactionId: 'demo-don-8',
    receiptNo: `MGJ/${y}/000008`,
    performedBy: DEMO_AJK.uid,
    performedByName: DEMO_AJK.name,
    timestamp: Date.now() - 1000 * 60 * 14,
    details: `Rekod sumbangan MGJ/${y}/000008: RM 350.00 daripada Encik Azhar bin Sulaiman (QR DuitNow) — Menunggu pengesahan Admin`,
  },
  {
    id: 'demo-log-1',
    action: 'DONATION_VERIFIED',
    transactionId: 'demo-don-6',
    receiptNo: `MGJ/${y}/000006`,
    performedBy: DEMO_ADMIN.uid,
    performedByName: DEMO_ADMIN.name,
    timestamp: Date.now() - 86_400_000 * 2,
    details: `Mengesahkan resit MGJ/${y}/000006 (RM 30,000.00 - Kilang Padi Sejahtera Pendang Sdn Bhd).`,
  },
];

// Simpanan memori dalam pelayar sahaja (tidak menyentuh Firebase sebenar)
let currentUser: UserProfile | null = null;
let users: UserProfile[] = [...INITIAL_USERS];
let donations: DonationRecord[] = [...INITIAL_DONATIONS];
let settings: MosqueSettings = { ...INITIAL_SETTINGS };
let auditLogs: AuditLogEntry[] = [...INITIAL_LOGS];
let lastSequence = 8;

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
