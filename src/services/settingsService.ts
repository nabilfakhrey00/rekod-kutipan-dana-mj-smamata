import { onValue, push, ref, serverTimestamp, update } from 'firebase/database';
import { isDemoMode, requireDb } from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import type { UserProfile } from '../types/auth';
import { DEFAULT_MOSQUE_SETTINGS, type MosqueSettings } from '../types/settings';
import { sanitizeReceiptPrefix } from '../utils/receipt';

export function subscribeSettings(
  onData: (settings: MosqueSettings) => void,
  onError?: (error: Error) => void
): () => void {
  if (isDemoMode) {
    return demoStore.subscribeSettings(onData);
  }
  const db = requireDb();
  const settingsRef = ref(db, 'settings');

  return onValue(
    settingsRef,
    (snapshot) => {
      const val = snapshot.val() as Partial<MosqueSettings> | null;
      onData({
        ...DEFAULT_MOSQUE_SETTINGS,
        ...(val || {}),
      });
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function saveMosqueSettings(
  nextSettings: MosqueSettings,
  adminProfile: UserProfile
): Promise<void> {
  if (adminProfile.role !== 'ADMIN') {
    throw new Error('Hanya Pentadbir Utama dibenarkan mengubah tetapan sistem.');
  }

  const cleanName = nextSettings.mosqueName.trim();
  if (cleanName.length < 2) {
    throw new Error('Nama masjid mesti sekurang-kurangnya 2 aksara.');
  }

  const cleanPrefix = sanitizeReceiptPrefix(nextSettings.receiptPrefix);
  const logo = nextSettings.mosqueLogo || '';
  if (logo.length > 250_000) {
    throw new Error('Saiz fail logo terlalu besar. Sila pilih imej yang lebih kecil.');
  }

  if (isDemoMode) {
    demoStore.saveSettings(nextSettings, adminProfile);
    return;
  }

  const db = requireDb();
  const logRef = push(ref(db, 'auditLogs'));

  const payload = {
    mosqueName: cleanName,
    mosqueAddress: nextSettings.mosqueAddress.trim() || '-',
    mosquePhone: nextSettings.mosquePhone.trim() || '-',
    mosqueLogo: logo,
    receiptPrefix: cleanPrefix,
    receiptMessage:
      nextSettings.receiptMessage.trim() || DEFAULT_MOSQUE_SETTINGS.receiptMessage,
    receiptPurpose:
      nextSettings.receiptPurpose.trim() || DEFAULT_MOSQUE_SETTINGS.receiptPurpose,
    signatoryName: nextSettings.signatoryName.trim() || '-',
    signatoryPosition: nextSettings.signatoryPosition.trim() || '-',
    updatedAt: serverTimestamp(),
    updatedBy: adminProfile.uid,
  };

  await update(ref(db), {
    settings: payload,
    [`auditLogs/${logRef.key}`]: {
      action: 'SETTINGS_UPDATED',
      performedBy: adminProfile.uid,
      performedByName: adminProfile.name,
      timestamp: serverTimestamp(),
      details: `Tetapan sistem dikemas kini (Masjid: ${cleanName}, Awalan Resit: ${cleanPrefix}).`,
    },
  });
}

/**
 * Mampatkan imej logo masjid kepada data URL PNG/JPEG kecil (maks 280x280px)
 * supaya selamat disimpan dalam RTDB & bebas isu CORS semasa menjana PDF.
 */
export function compressLogoFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Sila pilih fail imej sahaja (PNG, JPG atau WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail imej.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format imej tidak sah.'));
      img.onload = () => {
        const maxSize = 260;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Pelayar tidak menyokong pemprosesan imej.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 220_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > 250_000) {
          reject(
            new Error(
              'Imej masih terlalu besar selepas pemampatan. Sila gunakan logo yang lebih ringkas.'
            )
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
