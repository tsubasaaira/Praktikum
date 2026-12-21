import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc, writeBatch } from 'firebase/firestore';
import type { AppData } from './types';

const env = import.meta.env;
const ready = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_APP_ID);
const app = ready ? (getApps()[0] ?? initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
})) : null;

export const firebaseReady = ready;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

const collections = [
  ['rph', 'rph'], ['koko', 'koko'], ['journals', 'journals'],
  ['classes', 'pbdClasses'], ['events', 'calendarEvents'], ['templates', 'templates'],
] as const;

export async function loadCloudData(uid: string): Promise<Partial<AppData> | null> {
  if (!db) return null;
  const payload: any = {};
  let hasCloudData = false;
  for (const [key, collectionName] of collections) {
    const snap = await getDocs(collection(db, 'users', uid, collectionName));
    payload[key] = snap.docs.map(item => item.data());
    if (!snap.empty) hasCloudData = true;
  }
  const profileSnap = await getDocs(collection(db, 'users', uid, 'profile'));
  payload.profile = profileSnap.docs[0]?.data() || { name: '', school: '', institute: '' };
  if (!profileSnap.empty) hasCloudData = true;
  return hasCloudData ? payload : null;
}

export async function saveCloudData(uid: string, payload: AppData) {
  if (!db) return;
  // Store each RPH, journal, class and calendar item separately to avoid a single large Firestore document.
  for (const [key, collectionName] of collections) {
    const items = (payload as any)[key] as Array<{ id: string }>;
    const ref = collection(db, 'users', uid, collectionName);
    const existing = await getDocs(ref);
    const incomingIds = new Set(items.map(item => item.id));
    const batch = writeBatch(db);
    existing.docs.forEach(item => { if (!incomingIds.has(item.id)) batch.delete(item.ref); });
    items.forEach(item => batch.set(doc(db!, 'users', uid, collectionName, item.id), item));
    await batch.commit();
  }
  await setDoc(doc(db, 'users', uid, 'profile', 'main'), payload.profile);
}
