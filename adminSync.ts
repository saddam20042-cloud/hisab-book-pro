import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  PRIMARY_ADMIN_EMAIL,
  type AccentTheme,
  type LanguageMode,
  type LedgerEntry,
  type ThemeMode,
} from '../types/ledger';
import { handleFirestoreError, OperationType } from './firestoreSync';

const MAX_NOTICE_LEN = 240;
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  return ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : '';
}

export interface AdminUserRecord {
  uid: string;
  displayName: string;
  email: string;
  theme: ThemeMode;
  accent: AccentTheme;
  lang: LanguageMode;
  createdAt: number;
  updatedAt: number;
}

export interface GlobalAppConfig {
  noticeEnabled: boolean;
  noticeText: string;
  updatedBy: string;
  updatedAt: number;
}

/**
 * Checks if the signed-in user qualifies as an Admin.
 * Note: Firestore Security Rules remain the authoritative enforcement boundary.
 */
export async function checkIsAdminUser(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const safeUid = sanitizeId(uid);
  if (!safeUid) return false;
  try {
    const adminDoc = await getDoc(doc(db, 'admins', safeUid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export async function fetchAllUsers(maxCount = 100): Promise<AdminUserRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(Math.max(1, Math.min(200, maxCount))));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          displayName: typeof data.displayName === 'string' && data.displayName.trim() ? data.displayName.trim() : 'Hisab User',
          email: typeof data.email === 'string' ? data.email : '',
          theme: (data.theme === 'dark' ? 'dark' : 'light') as ThemeMode,
          accent: (data.accent === 'green' ? 'green' : 'gold') as AccentTheme,
          lang: (data.lang === 'hi' || data.lang === 'en' || data.lang === 'bi' ? data.lang : 'bi') as LanguageMode,
          createdAt: timestampToMs(data.createdAt),
          updatedAt: timestampToMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserEntriesForAdmin(
  targetUid: string,
  maxCount = 200
): Promise<LedgerEntry[]> {
  const safeUid = sanitizeId(targetUid);
  if (!safeUid) return [];
  const path = `users/${safeUid}/entries`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'entries'),
      limit(Math.max(1, Math.min(500, maxCount)))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const rawDate = typeof data.date === 'string' ? data.date : '';
        return {
          id: d.id,
          type: (data.type === 'expense' ? 'expense' : 'income') as 'income' | 'expense',
          amount: Number(data.amount) || 0,
          category: typeof data.category === 'string' ? data.category : 'other_income',
          note: typeof data.note === 'string' ? data.note : '',
          date: rawDate,
          year: Number(data.year) || new Date().getFullYear(),
          month: Math.max(0, Math.min(11, Number(data.month) || 0)),
          paymentMode: (
            data.paymentMode === 'upi' || data.paymentMode === 'bank' ? data.paymentMode : 'cash'
          ) as 'cash' | 'upi' | 'bank',
          createdAt: timestampToMs(data.createdAt),
          updatedAt: timestampToMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.updatedAt - a.updatedAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteEntryAsAdmin(targetUid: string, entryIdRaw: string): Promise<void> {
  const safeUid = sanitizeId(targetUid);
  const safeEntryId = sanitizeId(entryIdRaw);
  if (!safeUid || !safeEntryId) return;
  const path = `users/${safeUid}/entries/${safeEntryId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'entries', safeEntryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchGlobalAppConfig(): Promise<GlobalAppConfig | null> {
  const path = 'appConfig/global';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'global'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      noticeEnabled: Boolean(data.noticeEnabled),
      noticeText: typeof data.noticeText === 'string' ? data.noticeText : '',
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
      updatedAt: timestampToMs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveGlobalAppConfig(
  adminUid: string,
  noticeEnabled: boolean,
  noticeText: string
): Promise<void> {
  const safeAdminUid = sanitizeId(adminUid);
  const path = 'appConfig/global';
  const ref = doc(db, 'appConfig', 'global');
  const trimmedNotice = noticeText.trim().slice(0, MAX_NOTICE_LEN);

  try {
    const snap = await getDoc(ref);
    const payload = {
      noticeEnabled: Boolean(noticeEnabled),
      noticeText: trimmedNotice,
      updatedBy: safeAdminUid,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeGlobalAppConfig(
  onData: (config: GlobalAppConfig | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'appConfig', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        noticeEnabled: Boolean(data.noticeEnabled),
        noticeText: typeof data.noticeText === 'string' ? data.noticeText : '',
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
        updatedAt: timestampToMs(data.updatedAt),
      });
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}
