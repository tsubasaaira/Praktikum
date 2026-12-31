import { deleteApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, type Auth, type User } from 'firebase/auth';
import { collection, doc, getDocs, getFirestore, setDoc, writeBatch, type Firestore } from 'firebase/firestore';
import type { AppData } from './types';

export type FirebaseWebConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export const FIREBASE_CONFIG_KEY = 'rph-smart-firebase-config-v1';
const APP_NAME = 'rph-smart-user-app';

export function readFirebaseConfig(): FirebaseWebConfig {
  try {
    const value = JSON.parse(localStorage.getItem(FIREBASE_CONFIG_KEY) || '{}');
    return {
      apiKey: value.apiKey || '', authDomain: value.authDomain || '', projectId: value.projectId || '',
      storageBucket: value.storageBucket || '', messagingSenderId: value.messagingSenderId || '', appId: value.appId || '',
    };
  } catch {
    return { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' };
  }
}

export function isFirebaseConfigComplete(config: FirebaseWebConfig) {
  return Boolean(config.apiKey.trim() && config.authDomain.trim() && config.projectId.trim() && config.appId.trim());
}

export let firebaseApp: FirebaseApp | null = null;
export let auth: Auth | null = null;
export let db: Firestore | null = null;
export let firebaseReady = false;

export function initializeFirebaseConfig(config: FirebaseWebConfig) {
  if (!isFirebaseConfigComplete(config)) throw new Error('Lengkapkan sekurang-kurangnya API Key, Auth Domain, Project ID dan App ID Firebase.');
  const options: FirebaseOptions = {
    apiKey: config.apiKey.trim(), authDomain: config.authDomain.trim(), projectId: config.projectId.trim(),
    storageBucket: config.storageBucket.trim() || undefined,
    messagingSenderId: config.messagingSenderId.trim() || undefined,
    appId: config.appId.trim(),
  };
  const existing = getApps().find(app => app.name === APP_NAME);
  let appInstance: FirebaseApp;
  if (existing) {
    const same = existing.options.apiKey === options.apiKey && existing.options.projectId === options.projectId && existing.options.appId === options.appId;
    if (!same) throw new Error('Konfigurasi Firebase berbeza daripada sesi aktif. Simpan tetapan dan muat semula website sebelum menukar projek.');
    appInstance = existing;
  } else {
    appInstance = initializeApp(options, APP_NAME);
  }
  firebaseApp = appInstance;
  auth = getAuth(appInstance);
  db = getFirestore(appInstance);
  firebaseReady = true;
  return { app: firebaseApp, auth, db };
}

export function clearFirebaseConfig() {
  const existing = getApps().find(app => app.name === APP_NAME);
  if (existing) void deleteApp(existing);
  firebaseApp = null; auth = null; db = null; firebaseReady = false;
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
}

// Initialize from this browser's own configuration, if the teacher has already saved it.
try {
  const saved = readFirebaseConfig();
  if (isFirebaseConfigComplete(saved)) initializeFirebaseConfig(saved);
} catch (error) {
  console.warn('Firebase belum dapat dimulakan:', error);
}

const collections = [
  ['rph', 'rph'], ['koko', 'koko'], ['journals', 'journals'],
  ['classes', 'pbdClasses'], ['events', 'calendarEvents'], ['templates', 'templates'], ['referenceDocs', 'referenceDocs'],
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
  const groupSnap = await getDocs(collection(db, 'users', uid, 'group'));
  payload.group = groupSnap.docs[0]?.data() || undefined;
  if (!groupSnap.empty) hasCloudData = true;
  const countdownSnap = await getDocs(collection(db, 'users', uid, 'countdowns'));
  payload.countdowns = countdownSnap.docs.map(item => item.data());
  if (!countdownSnap.empty) hasCloudData = true;
  return hasCloudData ? payload : null;
}

export async function saveCloudData(uid: string, payload: AppData) {
  if (!db) return;
  for (const [key, collectionName] of collections) {
    const items = ((payload as any)[key] || []) as Array<{ id: string }>;
    const ref = collection(db, 'users', uid, collectionName);
    const existing = await getDocs(ref);
    const incomingIds = new Set(items.map(item => item.id));
    const batch = writeBatch(db);
    existing.docs.forEach(item => { if (!incomingIds.has(item.id)) batch.delete(item.ref); });
    items.forEach(item => batch.set(doc(db!, 'users', uid, collectionName, item.id), item));
    await batch.commit();
  }
  await setDoc(doc(db, 'users', uid, 'profile', 'main'), payload.profile);
  if (payload.group) await setDoc(doc(db, 'users', uid, 'group', 'main'), payload.group);
  const countdownRef = collection(db, 'users', uid, 'countdowns');
  const existingCountdowns = await getDocs(countdownRef);
  const countdownBatch = writeBatch(db);
  existingCountdowns.docs.forEach(item => countdownBatch.delete(item.ref));
  (payload.countdowns || []).forEach((item, index) => countdownBatch.set(doc(db!, 'users', uid, 'countdowns', `phase-${index + 1}`), item));
  await countdownBatch.commit();
}

export { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut };
export type { User };
