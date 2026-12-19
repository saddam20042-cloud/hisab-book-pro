import type { CategoryInfo, LanguageMode, MonthInfo, PaymentMode } from '../types/ledger';

export function t(lang: LanguageMode, hi: string, en: string): string {
  if (lang === 'hi') return hi;
  if (lang === 'en') return en;
  return `${hi} · ${en}`;
}

export function tShort(lang: LanguageMode, hi: string, en: string): string {
  if (lang === 'hi') return hi;
  return en;
}

export function getMonthLabel(month: MonthInfo, lang: LanguageMode, style: 'short' | 'full' = 'full'): string {
  if (style === 'short') {
    if (lang === 'hi') return month.shortHi;
    return month.shortEn;
  }
  if (lang === 'hi') return month.fullHi;
  if (lang === 'en') return month.fullEn;
  return `${month.fullEn} (${month.fullHi})`;
}

export function getCategoryLabel(cat: CategoryInfo | undefined, fallbackId: string, lang: LanguageMode): string {
  if (!cat) return fallbackId;
  if (lang === 'hi') return cat.labelHi;
  if (lang === 'en') return cat.labelEn;
  return `${cat.labelHi} · ${cat.labelEn}`;
}

export function getPaymentLabel(mode: PaymentMode, lang: LanguageMode): string {
  switch (mode) {
    case 'cash':
      return lang === 'hi' ? 'नकद' : lang === 'en' ? 'Cash' : 'नकद · Cash';
    case 'upi':
      return lang === 'hi' ? 'यूपीआई' : lang === 'en' ? 'UPI' : 'यूपीआई · UPI';
    case 'bank':
      return lang === 'hi' ? 'बैंक' : lang === 'en' ? 'Bank' : 'बैंक · Bank';
  }
}

export const LANG_OPTIONS: { id: LanguageMode; label: string }[] = [
  { id: 'bi', label: 'हिं + EN' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'en', label: 'EN' },
];
