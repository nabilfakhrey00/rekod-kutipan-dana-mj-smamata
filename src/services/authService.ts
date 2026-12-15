import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { get, ref, update, push, serverTimestamp } from 'firebase/database';
import {
  firebaseConfig,
  isDemoMode,
  requireAuth,
  requireDb,
} from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import type { CreateAjkInput, UserProfile, UserRole } from '../types/auth';
import { normalizeMalaysiaPhone } from '../utils/phone';

export const USERNAME_AUTH_DOMAIN = 'smamata.app';
export const DEFAULT_ADMIN_WHATSAPP_PHONE = '60163516607';

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9._-]{3,40}$/.test(username);
}

export function isUsernameOnlyAccount(email: string): boolean {
  return email.toLowerCase().endsWith(`@${USERNAME_AUTH_DOMAIN}`);
}

export function formatLoginIdentifier(user: {
  username?: string;
  email?: string;
}): string {
  if (user.username && user.username.trim()) {
    return user.username.trim();
  }
  if (user.email && isUsernameOnlyAccount(user.email)) {
    return user.email.slice(0, -(USERNAME_AUTH_DOMAIN.length + 1));
  }
  return user.email || '-';
}

export function mapAuthErrorMalay(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Nama pengguna / no. telefon atau kata laluan tidak sah. Sila cuba lagi.';
    case 'auth/invalid-email':
      return 'Format nama pengguna atau no. telefon tidak sah.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak cubaan log masuk. Sila tunggu beberapa minit sebelum mencuba lagi.';
    case 'auth/user-disabled':
      return 'Akaun ini telah dinyahaktifkan. Sila hubungi Pentadbir Utama.';
    case 'auth/email-already-in-use':
      return 'Nama pengguna ini sudah didaftarkan dalam sistem.';
    case 'auth/weak-password':
      return 'Kata laluan terlalu lemah. Gunakan sekurang-kurangnya 8 aksara.';
    case 'auth/network-request-failed':
      return 'Ralat rangkaian. Sila semak sambungan internet anda.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Ralat pengesahan berlaku. Sila cuba lagi.';
  }
}

/**
 * Menyelesaikan input Nama Pengguna atau No. Telefon kepada e-mel Firebase Auth dalaman
 * menggunakan indeks /loginLookup/$key (tanpa mendedahkan senarai pengguna atau kata laluan).
 */
async function resolveAuthEmailFromIdentifier(identifier: string): Promise<string> {
  const raw = identifier.trim();
  if (!raw) {
    throw new Error('Sila masukkan nama pengguna atau no. telefon.');
  }

  const db = requireDb();

  // Semak jika input berbentuk nombor telefon (hanya digit, +, -, ruang)
  const looksLikePhone = /^[\d+\-\s()]+$/.test(raw);
  if (looksLikePhone) {
    const normPhone = normalizeMalaysiaPhone(raw);
    if (!normPhone) {
      throw new Error('Format nombor telefon tidak sah. Contoh: 0163516607');
    }
    const phoneSnap = await get(ref(db, `loginLookup/p_${normPhone}`));
    if (phoneSnap.exists() && phoneSnap.val()?.authEmail) {
      return String(phoneSnap.val().authEmail);
    }
    throw new Error(
      'Nombor telefon ini tidak ditemui dalam sistem. Sila semak semula atau hubungi Pentadbir Utama.'
    );
  }

  // Semak jika input berbentuk nama pengguna (username)
  const cleanUser = normalizeUsername(raw);
  if (!cleanUser.includes('@')) {
    const userSnap = await get(ref(db, `loginLookup/u_${cleanUser}`));
    if (userSnap.exists() && userSnap.val()?.authEmail) {
      return String(userSnap.val().authEmail);
    }
    // Fallback untuk akaun AJK domain dalaman
    if (isValidUsername(cleanUser)) {
      return `${cleanUser}@${USERNAME_AUTH_DOMAIN}`;
    }
    throw new Error('Nama pengguna tidak sah.');
  }

  return cleanUser;
}

export async function loginWithUsernameOrPhone(
  identifier: string,
  password: string
) {
  const auth = requireAuth();
  try {
    const authEmail = await resolveAuthEmailFromIdentifier(identifier);
    return await signInWithEmailAndPassword(auth, authEmail, password);
  } catch (err) {
    throw new Error(mapAuthErrorMalay(err));
  }
}

export function loginDemoAsRole(role: UserRole) {
  demoStore.loginAsRole(role);
}

export async function logoutUser() {
  if (isDemoMode) {
    demoStore.logout();
    return;
  }
  const auth = requireAuth();
  await firebaseSignOut(auth);
}

/**
 * Membina pautan WhatsApp untuk permohonan tetapan semula kata laluan oleh pengguna kepada Admin.
 */
export function buildUserResetRequestWhatsAppUrl(identifier: string): string {
  const cleanId = identifier.trim() || '(tidak dinyatakan)';
  const msg = [
    'Assalamualaikum Pentadbir Utama,',
    '',
    'Saya memohon tetapan semula kata laluan bagi akaun sistem Rekod Kutipan Dana MGJ SMAMATA.',
    '',
    `Nama Pengguna / No. Telefon: ${cleanId}`,
    '',
    'Terima kasih.',
  ].join('\n');

  return `https://wa.me/${DEFAULT_ADMIN_WHATSAPP_PHONE}?text=${encodeURIComponent(msg)}`;
}

/**
 * Membina pautan WhatsApp untuk Admin menghantar pautan log masuk / makluman reset kata laluan
 * terus ke nombor telefon pengguna.
 */
export function buildAdminToUserWhatsAppResetUrl(
  targetUser: UserProfile,
  appUrl = 'https://dana-smamata.web.app'
): string | null {
  const normPhone = normalizeMalaysiaPhone(targetUser.phone);
  if (!normPhone) return null;

  const usernameDisplay = formatLoginIdentifier(targetUser);
  const msg = [
    `Assalamualaikum ${targetUser.name},`,
    '',
    'Berikut ialah maklumat akses & tetapan semula kata laluan bagi akaun sistem Rekod Kutipan Dana MGJ SMAMATA:',
    '',
    `Pautan Sistem: ${appUrl}`,
    `Nama Pengguna: ${usernameDisplay}`,
    `No. Telefon: ${targetUser.phone || '-'}`,
    '',
    'Sila hubungi Pentadbir Utama sekiranya memerlukan kata laluan sementara yang baharu.',
    'Terima kasih.',
  ].join('\n');

  return `https://wa.me/${normPhone}?text=${encodeURIComponent(msg)}`;
}

export async function logWhatsAppResetSent(
  targetUser: UserProfile,
  adminProfile: UserProfile
): Promise<void> {
  if (isDemoMode) return;
  const db = requireDb();
  const logRef = push(ref(db, 'auditLogs'));
  await update(ref(db), {
    [`auditLogs/${logRef.key}`]: {
      action: 'PASSWORD_RESET_SENT',
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Pautan makluman akses/reset kata laluan dibuka ke WhatsApp ${targetUser.name} (${targetUser.phone || '-'})`,
    },
  });
}

/**
 * Mencipta akaun AJK baharu menggunakan Nama Pengguna & No. Telefon
 * melalui instans Firebase Auth sekunder (kata laluan TIDAK disimpan dalam RTDB).
 */
export async function createAjkAccount(
  input: CreateAjkInput,
  adminProfile: UserProfile
): Promise<string> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan mencipta akaun AJK.');
  }

  const cleanName = input.name.trim();
  const cleanUsername = normalizeUsername(input.username);
  const cleanPhoneRaw = input.phone.trim();
  const normPhone = normalizeMalaysiaPhone(cleanPhoneRaw);

  if (cleanName.length < 2) {
    throw new Error('Nama penuh AJK mesti sekurang-kurangnya 2 aksara.');
  }
  if (!isValidUsername(cleanUsername)) {
    throw new Error(
      'Nama pengguna mesti 3–40 aksara (huruf kecil, nombor, titik, _ atau - tanpa ruang).'
    );
  }
  if (!normPhone) {
    throw new Error('Sila masukkan nombor telefon Malaysia yang sah (cth: 0191234567).');
  }
  if (input.password.length < 8) {
    throw new Error('Kata laluan sementara mesti sekurang-kurangnya 8 aksara.');
  }

  if (isDemoMode) {
    return demoStore.createAjk(input, adminProfile);
  }

  const db = requireDb();

  // Semak jika username atau no. telefon sudah wujud
  const [existingUserSnap, existingPhoneSnap] = await Promise.all([
    get(ref(db, `loginLookup/u_${cleanUsername}`)),
    get(ref(db, `loginLookup/p_${normPhone}`)),
  ]);
  if (existingUserSnap.exists()) {
    throw new Error(`Nama pengguna "${cleanUsername}" telah digunakan.`);
  }
  if (existingPhoneSnap.exists()) {
    throw new Error(`Nombor telefon "${cleanPhoneRaw}" telah didaftarkan pada akaun lain.`);
  }

  const internalAuthEmail = `${cleanUsername}@${USERNAME_AUTH_DOMAIN}`;

  const secondaryName = `ajk-provisioner-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      internalAuthEmail,
      input.password
    );
    const newUid = credential.user.uid;

    await firebaseSignOut(secondaryAuth);

    const logRef = push(ref(db, 'auditLogs'));

    await update(ref(db), {
      [`users/${newUid}`]: {
        name: cleanName,
        username: cleanUsername,
        phone: cleanPhoneRaw,
        email: internalAuthEmail,
        role: 'AJK',
        active: true,
        createdAt: serverTimestamp(),
        createdBy: adminProfile.uid,
        updatedAt: serverTimestamp(),
        updatedBy: adminProfile.uid,
      },
      [`loginLookup/u_${cleanUsername}`]: {
        authEmail: internalAuthEmail,
      },
      [`loginLookup/p_${normPhone}`]: {
        authEmail: internalAuthEmail,
      },
      [`auditLogs/${logRef.key}`]: {
        action: 'USER_CREATED',
        performedBy: adminProfile.uid,
        performedByName: adminProfile.name,
        timestamp: serverTimestamp(),
        details: `Akaun AJK baharu dicipta: ${cleanName} (Username: ${cleanUsername}, Tel: ${cleanPhoneRaw})`,
      },
    });

    return newUid;
  } catch (err) {
    throw new Error(mapAuthErrorMalay(err));
  } finally {
    await deleteApp(secondaryApp).catch(() => undefined);
  }
}
