import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { ref, update, push, serverTimestamp } from 'firebase/database';
import { firebaseConfig, requireAuth, requireDb } from '../config/firebase';
import type { CreateAjkInput, UserProfile } from '../types/auth';

export const USERNAME_AUTH_DOMAIN = 'smamata.app';

/**
 * Menukar input "username" atau "e-mel" kepada alamat e-mel Firebase Auth yang sah.
 * Contoh: "ajk1" -> "ajk1@smamata.app", "nabil@gmail.com" -> "nabil@gmail.com"
 */
export function resolveLoginEmail(identifier: string): string {
  const cleaned = identifier.trim().toLowerCase();
  if (!cleaned) {
    throw new Error('Sila masukkan username atau alamat e-mel.');
  }
  if (cleaned.includes('@')) {
    return cleaned;
  }
  const normalizedUsername = cleaned.replace(/\s+/g, '');
  if (!/^[a-z0-9._-]{3,40}$/.test(normalizedUsername)) {
    throw new Error(
      'Username mesti 3 hingga 40 aksara (huruf, nombor, titik, _ atau - sahaja).'
    );
  }
  return `${normalizedUsername}@${USERNAME_AUTH_DOMAIN}`;
}

export function isUsernameOnlyAccount(email: string): boolean {
  return email.toLowerCase().endsWith(`@${USERNAME_AUTH_DOMAIN}`);
}

export function formatLoginIdentifier(email: string): string {
  if (isUsernameOnlyAccount(email)) {
    return email.slice(0, -(USERNAME_AUTH_DOMAIN.length + 1));
  }
  return email;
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
      return 'Username / e-mel atau kata laluan tidak sah. Sila cuba lagi.';
    case 'auth/invalid-email':
      return 'Format username atau alamat e-mel tidak sah.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak cubaan log masuk. Sila tunggu beberapa minit sebelum mencuba lagi.';
    case 'auth/user-disabled':
      return 'Akaun ini telah dinyahaktifkan. Sila hubungi Pentadbir Utama.';
    case 'auth/email-already-in-use':
      return 'Username atau alamat e-mel ini sudah didaftarkan dalam sistem.';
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

export async function loginWithEmail(identifier: string, password: string) {
  const auth = requireAuth();
  try {
    const resolvedEmail = resolveLoginEmail(identifier);
    return await signInWithEmailAndPassword(auth, resolvedEmail, password);
  } catch (err) {
    throw new Error(mapAuthErrorMalay(err));
  }
}

export async function logoutUser() {
  const auth = requireAuth();
  await firebaseSignOut(auth);
}

export async function requestPasswordReset(
  email: string,
  performedByAdmin?: UserProfile
) {
  const auth = requireAuth();
  try {
    await sendPasswordResetEmail(auth, email.trim());
    if (performedByAdmin) {
      const db = requireDb();
      const logRef = push(ref(db, 'auditLogs'));
      await update(ref(db), {
        [`auditLogs/${logRef.key}`]: {
          action: 'PASSWORD_RESET_SENT',
          performedBy: performedByAdmin.uid,
          performedByName: performedByAdmin.name,
          timestamp: serverTimestamp(),
          details: `Pautan tetapan semula kata laluan dihantar ke ${email.trim()}`,
        },
      });
    }
  } catch (err) {
    throw new Error(mapAuthErrorMalay(err));
  }
}

/**
 * Mencipta akaun AJK baharu menggunakan instans Firebase Auth sekunder
 * supaya sesi ADMIN utama tidak terlog keluar.
 * Kata laluan TIDAK PERNAH disimpan dalam Realtime Database.
 */
export async function createAjkAccount(
  input: CreateAjkInput,
  adminProfile: UserProfile
): Promise<string> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan mencipta akaun AJK.');
  }

  const cleanName = input.name.trim();
  const cleanEmail = resolveLoginEmail(input.email);

  if (cleanName.length < 2) {
    throw new Error('Nama penuh AJK mesti sekurang-kurangnya 2 aksara.');
  }
  if (input.password.length < 8) {
    throw new Error('Kata laluan sementara mesti sekurang-kurangnya 8 aksara.');
  }

  const secondaryName = `ajk-provisioner-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      cleanEmail,
      input.password
    );
    const newUid = credential.user.uid;

    // Log keluar instans sekunder serta-merta
    await firebaseSignOut(secondaryAuth);

    // Simpan profil pengguna dalam RTDB menggunakan sesi ADMIN utama
    const db = requireDb();
    const logRef = push(ref(db, 'auditLogs'));

    await update(ref(db), {
      [`users/${newUid}`]: {
        name: cleanName,
        email: cleanEmail,
        role: 'AJK',
        active: true,
        createdAt: serverTimestamp(),
        createdBy: adminProfile.uid,
        updatedAt: serverTimestamp(),
        updatedBy: adminProfile.uid,
      },
      [`auditLogs/${logRef.key}`]: {
        action: 'USER_CREATED',
        performedBy: adminProfile.uid,
        performedByName: adminProfile.name,
        timestamp: serverTimestamp(),
        details: `Akaun AJK baharu dicipta: ${cleanName} (${cleanEmail})`,
      },
    });

    return newUid;
  } catch (err) {
    throw new Error(mapAuthErrorMalay(err));
  } finally {
    await deleteApp(secondaryApp).catch(() => undefined);
  }
}
