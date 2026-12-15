import { onValue, push, ref, serverTimestamp, update } from 'firebase/database';
import { isDemoMode, requireDb } from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import type { UserProfile } from '../types/auth';

export function subscribeAllUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (isDemoMode) {
    return demoStore.subscribeUsers(onData);
  }
  const db = requireDb();
  const usersRef = ref(db, 'users');

  return onValue(
    usersRef,
    (snapshot) => {
      const val = snapshot.val() as Record<string, Omit<UserProfile, 'uid'>> | null;
      if (!val) {
        onData([]);
        return;
      }
      const list: UserProfile[] = Object.entries(val).map(([uid, data]) => ({
        uid,
        ...data,
      }));
      list.sort((a, b) => {
        if (a.role !== b.role) return a.role === 'ADMIN' ? -1 : 1;
        return a.name.localeCompare(b.name, 'ms');
      });
      onData(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function toggleAjkStatus(
  targetUser: UserProfile,
  nextActive: boolean,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan menukar status akaun.');
  }
  if (targetUser.uid === adminProfile.uid) {
    throw new Error('Pentadbir Utama tidak boleh menyahaktifkan akaun sendiri.');
  }

  if (isDemoMode) {
    demoStore.toggleUserActive(targetUser, nextActive, adminProfile);
    return;
  }

  const db = requireDb();
  const logRef = push(ref(db, 'auditLogs'));
  const statusLabel = nextActive ? 'DIAKTIFKAN' : 'DINYAHAKTIFKAN';

  await update(ref(db), {
    [`users/${targetUser.uid}/active`]: nextActive,
    [`users/${targetUser.uid}/updatedAt`]: serverTimestamp(),
    [`users/${targetUser.uid}/updatedBy`]: adminProfile.uid,
    [`auditLogs/${logRef.key}`]: {
      action: 'USER_STATUS_CHANGED',
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Akaun ${targetUser.name} (${targetUser.email}) telah ${statusLabel}.`,
    },
  });
}

export async function updateUserName(
  targetUser: UserProfile,
  newName: string,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan mengemas kini nama pengguna.');
  }
  const cleanName = newName.trim();
  if (cleanName.length < 2 || cleanName.length > 120) {
    throw new Error('Nama pengguna mesti antara 2 hingga 120 aksara.');
  }

  if (isDemoMode) {
    demoStore.updateUserName(targetUser, cleanName, adminProfile);
    return;
  }

  const db = requireDb();
  const logRef = push(ref(db, 'auditLogs'));

  await update(ref(db), {
    [`users/${targetUser.uid}/name`]: cleanName,
    [`users/${targetUser.uid}/updatedAt`]: serverTimestamp(),
    [`users/${targetUser.uid}/updatedBy`]: adminProfile.uid,
    [`auditLogs/${logRef.key}`]: {
      action: 'USER_UPDATED',
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Nama pengguna dikemas kini daripada "${targetUser.name}" kepada "${cleanName}".`,
    },
  });
}
