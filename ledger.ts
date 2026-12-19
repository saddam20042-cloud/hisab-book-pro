export type EntryType = 'income' | 'expense';

export type NavTab = 'balance' | 'reports' | 'chart' | 'settings' | 'admin';

export type LanguageMode = 'bi' | 'hi' | 'en';

export type ThemeMode = 'light' | 'dark';

export type AccentTheme = 'gold' | 'green';

export const BRAND_LOGO_URL = '/assets/aistudio/file_00000000202081fa9dd17803fe513d21_16d8df6b.png';

export const PRIMARY_ADMIN_EMAIL = 'saddam.20042@gmail.com';

export interface LedgerEntry {
  id: string;
  type: EntryType;
  amount: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number; // 0 = Jan, 11 = Dec
  paymentMode: PaymentMode;
  createdAt: number;
  updatedAt: number;
}

export type PaymentMode = 'cash' | 'upi' | 'bank';

export interface MonthInfo {
  index: number;
  shortEn: string;
  fullEn: string;
  shortHi: string;
  fullHi: string;
}

export interface CategoryInfo {
  id: string;
  labelEn: string;
  labelHi: string;
  color: string;
  bgTint: string;
  type: EntryType;
}

export const MONTHS: MonthInfo[] = [
  { index: 0, shortEn: 'Jan', fullEn: 'January', shortHi: 'जन', fullHi: 'जनवरी' },
  { index: 1, shortEn: 'Feb', fullEn: 'February', shortHi: 'फ़र', fullHi: 'फ़रवरी' },
  { index: 2, shortEn: 'Mar', fullEn: 'March', shortHi: 'मार्च', fullHi: 'मार्च' },
  { index: 3, shortEn: 'Apr', fullEn: 'April', shortHi: 'अप्रै', fullHi: 'अप्रैल' },
  { index: 4, shortEn: 'May', fullEn: 'May', shortHi: 'मई', fullHi: 'मई' },
  { index: 5, shortEn: 'Jun', fullEn: 'June', shortHi: 'जून', fullHi: 'जून' },
  { index: 6, shortEn: 'Jul', fullEn: 'July', shortHi: 'जुला', fullHi: 'जुलाई' },
  { index: 7, shortEn: 'Aug', fullEn: 'August', shortHi: 'अग', fullHi: 'अगस्त' },
  { index: 8, shortEn: 'Sep', fullEn: 'September', shortHi: 'सित', fullHi: 'सितंबर' },
  { index: 9, shortEn: 'Oct', fullEn: 'October', shortHi: 'अक्तू', fullHi: 'अक्टूबर' },
  { index: 10, shortEn: 'Nov', fullEn: 'November', shortHi: 'नव', fullHi: 'नवंबर' },
  { index: 11, shortEn: 'Dec', fullEn: 'December', shortHi: 'दिस', fullHi: 'दिसंबर' },
];

export const INCOME_CATEGORIES: CategoryInfo[] = [
  { id: 'salary', labelEn: 'Salary', labelHi: 'वेतन', color: '#1d4ed8', bgTint: '#eff6ff', type: 'income' },
  { id: 'business', labelEn: 'Business', labelHi: 'व्यापार', color: '#0369a1', bgTint: '#f0f9ff', type: 'income' },
  { id: 'freelance', labelEn: 'Side Work', labelHi: 'अतिरिक्त काम', color: '#0f766e', bgTint: '#f0fdfa', type: 'income' },
  { id: 'rent_income', labelEn: 'Rent Received', labelHi: 'किराया प्राप्त', color: '#4338ca', bgTint: '#eef2ff', type: 'income' },
  { id: 'commission', labelEn: 'Commission', labelHi: 'कमीशन', color: '#047857', bgTint: '#ecfdf5', type: 'income' },
  { id: 'interest', labelEn: 'Interest / Bonus', labelHi: 'ब्याज / बोनस', color: '#0e7490', bgTint: '#ecfeff', type: 'income' },
  { id: 'other_income', labelEn: 'Other Income', labelHi: 'अन्य आय', color: '#475569', bgTint: '#f1f5f9', type: 'income' },
];

export const EXPENSE_CATEGORIES: CategoryInfo[] = [
  { id: 'ration', labelEn: 'Groceries / Ration', labelHi: 'राशन / किराना', color: '#1d4ed8', bgTint: '#eff6ff', type: 'expense' },
  { id: 'rent_bill', labelEn: 'Rent & EMI', labelHi: 'किराया / ईएमआई', color: '#be123c', bgTint: '#fff1f2', type: 'expense' },
  { id: 'utilities', labelEn: 'Bills & Recharge', labelHi: 'बिल / रिचार्ज', color: '#b45309', bgTint: '#fffbeb', type: 'expense' },
  { id: 'travel', labelEn: 'Travel & Fuel', labelHi: 'यात्रा / पेट्रोल', color: '#0369a1', bgTint: '#f0f9ff', type: 'expense' },
  { id: 'health', labelEn: 'Medical', labelHi: 'दवाई / इलाज', color: '#dc2626', bgTint: '#fef2f2', type: 'expense' },
  { id: 'education', labelEn: 'Education', labelHi: 'पढ़ाई / फ़ीस', color: '#4338ca', bgTint: '#eef2ff', type: 'expense' },
  { id: 'shop_stock', labelEn: 'Shop / Stock', labelHi: 'दुकान / माल', color: '#0f766e', bgTint: '#f0fdfa', type: 'expense' },
  { id: 'family', labelEn: 'Family / Festival', labelHi: 'परिवार / त्योहार', color: '#9333ea', bgTint: '#faf5ff', type: 'expense' },
  { id: 'other_expense', labelEn: 'Other Expense', labelHi: 'अन्य खर्च', color: '#475569', bgTint: '#f1f5f9', type: 'expense' },
];

export const ALL_CATEGORIES: CategoryInfo[] = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export function getCategoryById(id: string): CategoryInfo | undefined {
  return ALL_CATEGORIES.find((c) => c.id === id);
}

export function getCategoriesByType(type: EntryType): CategoryInfo[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export interface MonthlySummary {
  month: number;
  income: number;
  expense: number;
  balance: number;
  runningBalance: number;
  incomeCount: number;
  expenseCount: number;
}
