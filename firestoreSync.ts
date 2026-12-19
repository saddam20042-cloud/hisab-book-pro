import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  AccentTheme,
  LanguageMode,
  LedgerEntry,
  PaymentMode,
  ThemeMode,
} from '../types/ledger';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation limits synced verbatim with firebase-blueprint.json & firestore.rules
const MAX_NOTE_LEN = 120;
const MAX_CATEGORY_LEN = 40;
const MAX_NAME_LEN = 120;
const MAX_EMAIL_LEN = 200;
const MAX_AMOUNT = 1000000000;
const CATEGORY_REGEX = /^[a-z_]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function sanitizeCategory(raw: string, type: 'income' | 'expense'): string {
  const trimmed = raw.trim().slice(0, MAX_CATEGORY_LEN);
  if (CATEGORY_REGEX.test(trimmed)) return trimmed;
  return type === 'income' ? 'other_income' : 'other_expense';
}

function sanitizeDate(raw: string): string {
  if (DATE_REGEX.test(raw)) return raw;
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  return ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : `hb_${Date.now()}`;
}

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

export interface CloudUserPrefs {
  theme: ThemeMode;
  accent: AccentTheme;
  lang: LanguageMode;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string | null,
  email: string | null,
  defaults: CloudUserPrefs
): Promise<CloudUserPrefs> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        theme: defaults.theme,
        accent: defaults.accent,
        lang: defaults.lang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (displayName) payload.displayName = displayName.slice(0, MAX_NAME_LEN);
      if (email) payload.email = email.slice(0, MAX_EMAIL_LEN);
      await setDoc(ref, payload);
      return defaults;
    }
    const data = snap.data();
    return {
      theme: data.theme === 'dark' ? 'dark' : 'light',
      accent: data.accent === 'green' ? 'green' : 'gold',
      lang: data.lang === 'hi' || data.lang === 'bi' || data.lang === 'en' ? data.lang : defaults.lang,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreference(
  uid: string,
  patch: Partial<CloudUserPrefs>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserEntries(
  uid: string,
  onData: (entries: LedgerEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/entries`;
  const entriesQuery = query(
    collection(db, 'users', uid, 'entries'),
    where('ownerId', '==', uid),
    limit(500)
  );
  return onSnapshot(
    entriesQuery,
    (snapshot) => {
      const list: LedgerEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          type: data.type === 'expense' ? 'expense' : 'income',
          amount: Number(data.amount) || 0,
          category: typeof data.category === 'string' ? data.category : 'other_income',
          note: typeof data.note === 'string' ? data.note : '',
          date: typeof data.date === 'string' ? data.date : sanitizeDate(''),
          year: Number(data.year) || new Date().getFullYear(),
          month: Math.max(0, Math.min(11, Number(data.month) || 0)),
          paymentMode:
            data.paymentMode === 'upi' || data.paymentMode === 'bank' ? data.paymentMode : 'cash',
          createdAt: timestampToMs(data.createdAt),
          updatedAt: timestampToMs(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // already logged inside handleFirestoreError
      }
    }
  );
}

export async function createCloudEntry(uid: string, entry: LedgerEntry): Promise<void> {
  const entryId = sanitizeId(entry.id);
  const path = `users/${uid}/entries/${entryId}`;
  const safeAmount = Math.min(MAX_AMOUNT, Math.max(0.01, Math.round(entry.amount * 100) / 100));
  const safeDate = sanitizeDate(entry.date);
  const [yStr, mStr] = safeDate.split('-');
  const year = Math.max(1970, Math.min(2100, Number(yStr) || new Date().getFullYear()));
  const month = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  const paymentMode: PaymentMode =
    entry.paymentMode === 'upi' || entry.paymentMode === 'bank' ? entry.paymentMode : 'cash';

  try {
    await setDoc(doc(db, 'users', uid, 'entries', entryId), {
      ownerId: uid,
      type: entry.type,
      amount: safeAmount,
      category: sanitizeCategory(entry.category, entry.type),
      note: entry.note.trim().slice(0, MAX_NOTE_LEN),
      date: safeDate,
      year,
      month,
      paymentMode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudEntry(uid: string, entry: LedgerEntry): Promise<void> {
  const entryId = sanitizeId(entry.id);
  const path = `users/${uid}/entries/${entryId}`;
  const safeAmount = Math.min(MAX_AMOUNT, Math.max(0.01, Math.round(entry.amount * 100) / 100));
  const safeDate = sanitizeDate(entry.date);
  const [yStr, mStr] = safeDate.split('-');
  const year = Math.max(1970, Math.min(2100, Number(yStr) || new Date().getFullYear()));
  const month = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  const paymentMode: PaymentMode =
    entry.paymentMode === 'upi' || entry.paymentMode === 'bank' ? entry.paymentMode : 'cash';

  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), {
      type: entry.type,
      amount: safeAmount,
      category: sanitizeCategory(entry.category, entry.type),
      note: entry.note.trim().slice(0, MAX_NOTE_LEN),
      date: safeDate,
      year,
      month,
      paymentMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudEntry(uid: string, entryIdRaw: string): Promise<void> {
  const entryId = sanitizeId(entryIdRaw);
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchImportCloudEntries(
  uid: string,
  entries: LedgerEntry[]
): Promise<void> {
  const path = `users/${uid}/entries`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const slice = entries.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const entry of slice) {
        const entryId = sanitizeId(entry.id);
        const safeAmount = Math.min(MAX_AMOUNT, Math.max(0.01, Math.round(entry.amount * 100) / 100));
        const safeDate = sanitizeDate(entry.date);
        const [yStr, mStr] = safeDate.split('-');
        const year = Math.max(1970, Math.min(2100, Number(yStr) || new Date().getFullYear()));
        const month = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
        const paymentMode: PaymentMode =
          entry.paymentMode === 'upi' || entry.paymentMode === 'bank' ? entry.paymentMode : 'cash';
        batch.set(doc(db, 'users', uid, 'entries', entryId), {
          ownerId: uid,
          type: entry.type,
          amount: safeAmount,
          category: sanitizeCategory(entry.category, entry.type),
          note: entry.note.trim().slice(0, MAX_NOTE_LEN),
          date: safeDate,
          year,
          month,
          paymentMode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllCloudEntries(
  uid: string,
  currentEntries: LedgerEntry[]
): Promise<void> {
  const path = `users/${uid}/entries`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < currentEntries.length; i += chunkSize) {
      const slice = currentEntries.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const entry of slice) {
        batch.delete(doc(db, 'users', uid, 'entries', sanitizeId(entry.id)));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
