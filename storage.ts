import type { AccentTheme, LanguageMode, LedgerEntry, PaymentMode, ThemeMode } from '../types/ledger';

const STORAGE_KEY_ENTRIES = 'hisab_book_pro_entries_v1';
const STORAGE_KEY_LANG = 'hisab_book_pro_lang_v1';
const STORAGE_KEY_THEME = 'hisab_book_pro_theme_v1';
const STORAGE_KEY_ACCENT = 'hisab_book_pro_accent_v1';
const STORAGE_KEY_INIT = 'hisab_book_pro_initialized_v1';

export function loadAccentTheme(): AccentTheme {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ACCENT);
    if (raw === 'green' || raw === 'gold') return raw;
    return 'gold';
  } catch {
    return 'gold';
  }
}

export function saveAccentTheme(accent: AccentTheme): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_ACCENT, accent);
  } catch {
    // ignore storage errors
  }
}

export function hasInitialized(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY_INIT) === '1';
  } catch {
    return false;
  }
}

export function markInitialized(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_INIT, '1');
  } catch {
    // ignore storage errors
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_THEME);
    if (raw === 'dark' || raw === 'light') return raw;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch {
    // ignore storage errors
  }
}

export function loadEntries(): LedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ENTRIES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry);
  } catch {
    return [];
  }
}

export function saveEntries(entries: LedgerEntry[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY_ENTRIES, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function loadLanguage(): LanguageMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LANG);
    if (raw === 'hi' || raw === 'en' || raw === 'bi') return raw;
    return 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: LanguageMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_LANG, lang);
  } catch {
    // ignore storage quota errors
  }
}

export function isValidEntry(value: unknown): value is LedgerEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  const validPayment = e.paymentMode === 'cash' || e.paymentMode === 'upi' || e.paymentMode === 'bank';
  return (
    typeof e.id === 'string' &&
    (e.type === 'income' || e.type === 'expense') &&
    typeof e.amount === 'number' &&
    Number.isFinite(e.amount) &&
    e.amount > 0 &&
    typeof e.category === 'string' &&
    typeof e.note === 'string' &&
    typeof e.date === 'string' &&
    typeof e.year === 'number' &&
    typeof e.month === 'number' &&
    e.month >= 0 &&
    e.month <= 11 &&
    (validPayment || e.paymentMode === undefined)
  );
}

export function parseBackupFile(rawText: string): LedgerEntry[] | null {
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.entries) ? parsed.entries : null;
    if (!list) return null;
    const normalized: LedgerEntry[] = [];
    for (const item of list) {
      if (!isValidEntry(item)) continue;
      normalized.push({
        ...item,
        paymentMode: (item.paymentMode as PaymentMode) || 'cash',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      });
    }
    return normalized;
  } catch {
    return null;
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `hb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Generates realistic 12-month sample records for the given year when the user
 * explicitly chooses "Try with Sample Data" from the empty state or Reports page.
 */
export function buildSampleEntries(year: number): LedgerEntry[] {
  const now = Date.now();
  const entries: LedgerEntry[] = [];

  const push = (
    month: number,
    day: number,
    type: 'income' | 'expense',
    amount: number,
    category: string,
    note: string,
    paymentMode: PaymentMode
  ) => {
    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    const stamp = new Date(year, month, day, 10, 30).getTime() || now;
    entries.push({
      id: generateId(),
      type,
      amount,
      category,
      note,
      date: `${year}-${mStr}-${dStr}`,
      year,
      month,
      paymentMode,
      createdAt: stamp,
      updatedAt: stamp,
    });
  };

  const businessAmounts = [14500, 11200, 16800, 12400, 18200, 13600, 15400, 19500, 17800, 24500, 21000, 19200];
  const rationAmounts = [6200, 5800, 6400, 6100, 6900, 6300, 6600, 7200, 6500, 8400, 7600, 6800];
  const utilityAmounts = [2100, 1950, 2300, 2850, 3400, 3650, 3200, 2900, 2500, 2750, 2200, 2050];
  const travelAmounts = [2400, 2100, 2600, 2300, 3100, 2800, 2200, 2950, 2400, 3600, 3050, 2700];

  for (let m = 0; m < 12; m++) {
    // Monthly income
    push(m, 1, 'income', 32000, 'salary', 'Monthly Salary / मासिक वेतन', 'bank');
    push(m, 14, 'income', businessAmounts[m], 'business', 'Shop Sales / दुकान बिक्री', 'upi');
    if (m % 2 === 1) {
      push(m, 22, 'income', 6500, 'rent_income', 'Room Rent / कमरा किराया', 'cash');
    }

    // Monthly expenses
    push(m, 3, 'expense', 8500, 'rent_bill', 'House Rent / घर किराया', 'bank');
    push(m, 6, 'expense', rationAmounts[m], 'ration', 'Monthly Ration / मासिक राशन', 'upi');
    push(m, 11, 'expense', utilityAmounts[m], 'utilities', 'Electricity & Mobile / बिजली और रिचार्ज', 'upi');
    push(m, 18, 'expense', travelAmounts[m], 'travel', 'Petrol & Travel / पेट्रोल व सफ़र', 'cash');
  }

  // Realistic seasonal items
  push(2, 24, 'expense', 3200, 'family', 'Holi Festival / होली खर्च', 'cash');
  push(6, 10, 'expense', 4800, 'education', 'School Fees / स्कूल फ़ीस', 'bank');
  push(7, 19, 'expense', 1900, 'health', 'Medical Checkup / दवाई खर्च', 'cash');
  push(9, 28, 'income', 12000, 'interest', 'Diwali Bonus / दिवाली बोनस', 'bank');
  push(9, 29, 'expense', 9500, 'family', 'Diwali Shopping / दिवाली खरीदारी', 'upi');
  push(11, 15, 'expense', 4200, 'shop_stock', 'Winter Stock / नया माल', 'upi');

  return entries;
}
