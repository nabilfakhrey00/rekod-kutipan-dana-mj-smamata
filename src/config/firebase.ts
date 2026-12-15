import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

export const isFirebaseConfigured =
  isDemoMode ||
  Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.databaseURL &&
      firebaseConfig.projectId &&
      firebaseConfig.appId &&
      !firebaseConfig.apiKey.includes('your_api_key')
  );

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Database | null = null;
let storage: FirebaseStorage | null = null;

if (!isDemoMode && isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getDatabase(app);
  storage = firebaseConfig.storageBucket ? getStorage(app) : null;
}

export { app, auth, db, storage };

export function requireAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Konfigurasi Firebase belum dilengkapkan. Sila semak fail .env anda.'
    );
  }
  return auth;
}

export function requireDb(): Database {
  if (!db) {
    throw new Error(
      'Sambungan Firebase Realtime Database belum dikonfigurasi. Sila semak fail .env anda.'
    );
  }
  return db;
}
