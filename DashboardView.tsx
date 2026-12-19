import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Headphones,
  Minus,
  Pencil,
  Plus,
  Scale,
  Settings,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getCategoryById,
  MONTHS,
  type AccentTheme,
  type EntryType,
  type LanguageMode,
  type LedgerEntry,
  type MonthlySummary,
  type NavTab,
  type ThemeMode,
} from '../types/ledger';
import {
  formatCompactINR,
  formatINR,
  formatShortDate,
  getTodayISO,
  shiftDateISO,
} from '../utils/format';
import { getCategoryLabel, getMonthLabel, getPaymentLabel, t, tShort } from '../utils/i18n';
import { CategoryIcon } from './CategoryIcon';
import { YearSwitcher } from './YearSwitcher';
import type { OverlayModal } from './AppOverlays';

type PeriodScope = 'daily' | 'monthly' | 'yearly';

interface DashboardViewProps {
  year: number;
  selectedMonth: number;
  selectedDate: string;
  entries: LedgerEntry[];
  summaries: MonthlySummary[];
  lang: LanguageMode;
  theme: ThemeMode;
  accent: AccentTheme;
  onYearChange: (nextYear: number) => void;
  onMonthChange: (nextMonth: number) => void;
  onDateChange: (nextDate: string) => void;
  onAddEntry: (type: EntryType, month: number, exactDate?: string) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entry: LedgerEntry) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenModal: (modal: OverlayModal) => void;
  onShare: () => void;
}

export function DashboardView({
  year,
  selectedMonth,
  selectedDate,
  entries,
  summaries,
  lang,
  theme,
  accent,
  onYearChange,
  onMonthChange,
  onDateChange,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onNavigateTab,
  onOpenModal,
  onShare,
}: DashboardViewProps) {
  const [periodScope, setPeriodScope] = useState<PeriodScope>('monthly');
  const [historyFilter, setHistoryFilter] = useState<'scope' | 'income' | 'expense' | 'all'>('scope');
  const [chartMode, setChartMode] = useState<'income' | 'compare'>('income');

  const todayISO = useMemo(() => getTodayISO(), []);

  const yearlyTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const s of summaries) {
      income += s.income;
      expense += s.expense;
      incomeCount += s.incomeCount;
      expenseCount += s.expenseCount;
    }
    return {
      income,
      expense,
      incomeCount,
      expenseCount,
      balance: income - expense,
    };
  }, [summaries]);

  const dailyTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const e of entries) {
      if (e.date !== selectedDate) continue;
      if (e.type === 'income') {
        income += e.amount;
        incomeCount += 1;
      } else {
        expense += e.amount;
        expenseCount += 1;
      }
    }
    return { income, expense, incomeCount, expenseCount, balance: income - expense };
  }, [entries, selectedDate]);

  const monthInfo = MONTHS[selectedMonth];
  const monthSummary = summaries[selectedMonth] ?? {
    month: selectedMonth,
    income: 0,
    expense: 0,
    balance: 0,
    runningBalance: 0,
    incomeCount: 0,
    expenseCount: 0,
  };

  const activeMetrics =
    periodScope === 'daily'
      ? {
          income: dailyTotals.income,
          expense: dailyTotals.expense,
          balance: dailyTotals.balance,
          heading: tShort(lang, 'दैनिक सारांश', 'Daily Summary'),
          calTop: selectedDate === todayISO ? tShort(lang, 'आज', 'Today') : formatShortDate(selectedDate).split(' ')[1] || '',
          calMain: selectedDate.split('-')[2] || String(year),
          subTag: selectedDate === todayISO ? tShort(lang, 'आज', 'Today') : formatShortDate(selectedDate),
        }
      : periodScope === 'monthly'
        ? {
            income: monthSummary.income,
            expense: monthSummary.expense,
            balance: monthSummary.balance,
            heading: tShort(lang, 'मासिक सारांश', 'Monthly Summary'),
            calTop: monthInfo ? (lang === 'hi' ? monthInfo.fullHi : monthInfo.fullEn) : '',
            calMain: String(year),
            subTag: monthInfo ? (lang === 'hi' ? monthInfo.shortHi : monthInfo.shortEn) : '',
          }
        : {
            income: yearlyTotals.income,
            expense: yearlyTotals.expense,
            balance: yearlyTotals.balance,
            heading: tShort(lang, 'वार्षिक सारांश', 'Yearly Summary'),
            calTop: tShort(lang, 'पूरा साल', 'Full Year'),
            calMain: String(year),
            subTag: String(year),
          };

  const handleAddWithScope = (type: EntryType) => {
    if (periodScope === 'daily') {
      onAddEntry(type, selectedMonth, selectedDate);
    } else {
      onAddEntry(type, selectedMonth);
    }
  };

  const scrollToTransactions = () => {
    const el = document.getElementById('transactions-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const chartData = useMemo(
    () =>
      MONTHS.map((m, idx) => ({
        monthIndex: idx,
        label: lang === 'hi' ? m.shortHi : m.shortEn,
        fullLabel: getMonthLabel(m, lang, 'full'),
        income: summaries[idx]?.income ?? 0,
        expense: summaries[idx]?.expense ?? 0,
      })),
    [summaries, lang]
  );

  const visibleTransactions = useMemo(() => {
    const base =
      historyFilter === 'all'
        ? entries.filter((e) => e.year === year)
        : periodScope === 'daily'
          ? entries.filter((e) => e.date === selectedDate)
          : periodScope === 'monthly'
            ? entries.filter((e) => e.year === year && e.month === selectedMonth)
            : entries.filter((e) => e.year === year);

    return base
      .filter((e) => {
        if (historyFilter === 'income') return e.type === 'income';
        if (historyFilter === 'expense') return e.type === 'expense';
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, historyFilter === 'all' ? 20 : 25);
  }, [entries, year, selectedMonth, selectedDate, periodScope, historyFilter]);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const axisTextColor = isDark ? '#94a3b8' : '#64748b';

  // Signature 3x3 Vibrant Action Tile Grid matching the user's screenshot
  const actionTiles = [
    {
      id: 'add-income',
      title: tShort(lang, 'आय जोड़ें', 'Add Income'),
      subtitle: tShort(lang, 'इनकम एंट्री', 'Income Entry'),
      icon: Plus,
      circleClass: 'bg-gradient-to-b from-emerald-400 to-green-600 shadow-emerald-500/35',
      cardBorder: 'border-emerald-300/80 dark:border-emerald-700/70',
      bottomAccent: 'bg-emerald-500',
      tintBg: 'from-white via-white to-emerald-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40',
      onClick: () => handleAddWithScope('income'),
    },
    {
      id: 'add-expense',
      title: tShort(lang, 'खर्च जोड़ें', 'Add Expense'),
      subtitle: tShort(lang, 'खर्च एंट्री', 'Expense Entry'),
      icon: Minus,
      circleClass: 'bg-gradient-to-b from-rose-400 to-red-600 shadow-red-500/35',
      cardBorder: 'border-rose-300/80 dark:border-rose-700/70',
      bottomAccent: 'bg-red-500',
      tintBg: 'from-white via-white to-rose-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/40',
      onClick: () => handleAddWithScope('expense'),
    },
    {
      id: 'view-chart',
      title: tShort(lang, 'चार्ट देखें', 'View Chart'),
      subtitle: tShort(lang, 'ग्राफ़ रिपोर्ट', 'Graph Report'),
      icon: BarChart3,
      circleClass: 'bg-gradient-to-b from-blue-400 to-blue-700 shadow-blue-500/35',
      cardBorder: 'border-blue-300/80 dark:border-blue-700/70',
      bottomAccent: 'bg-blue-600',
      tintBg: 'from-white via-white to-blue-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/40',
      onClick: () => onNavigateTab('chart'),
    },
    {
      id: 'transactions',
      title: tShort(lang, 'लेन-देन', 'Transactions'),
      subtitle: tShort(lang, 'सभी रिकॉर्ड', 'All Records'),
      icon: FileText,
      circleClass: 'bg-gradient-to-b from-amber-400 to-orange-500 shadow-orange-500/35',
      cardBorder: 'border-amber-300/85 dark:border-amber-700/70',
      bottomAccent: 'bg-orange-500',
      tintBg: 'from-white via-white to-amber-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/35',
      onClick: scrollToTransactions,
    },
    {
      id: 'monthly-report',
      title: tShort(lang, 'मासिक रिपोर्ट', 'Monthly Report'),
      subtitle: tShort(lang, 'महीने वार', 'Month Wise'),
      icon: Calendar,
      circleClass: 'bg-gradient-to-b from-violet-400 to-purple-700 shadow-purple-500/35',
      cardBorder: 'border-purple-300/80 dark:border-purple-700/70',
      bottomAccent: 'bg-purple-600',
      tintBg: 'from-white via-white to-purple-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-purple-950/40',
      onClick: () => onNavigateTab('reports'),
    },
    {
      id: 'share-app',
      title: tShort(lang, 'शेयर करें', 'Share App'),
      subtitle: tShort(lang, 'दोस्तों के साथ', 'Share with Friends'),
      icon: Share2,
      circleClass: 'bg-gradient-to-b from-lime-500 to-green-600 shadow-green-500/35',
      cardBorder: 'border-green-300/80 dark:border-green-700/70',
      bottomAccent: 'bg-green-600',
      tintBg: 'from-white via-white to-green-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-green-950/35',
      onClick: onShare,
    },
    {
      id: 'customer-help',
      title: tShort(lang, 'सहायता', 'Customer Help'),
      subtitle: tShort(lang, 'मदद पाएं', 'Get Help'),
      icon: Headphones,
      circleClass: 'bg-gradient-to-b from-cyan-400 to-teal-600 shadow-teal-500/35',
      cardBorder: 'border-cyan-300/80 dark:border-cyan-700/70',
      bottomAccent: 'bg-teal-500',
      tintBg: 'from-white via-white to-cyan-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-cyan-950/35',
      onClick: () => onOpenModal('help'),
    },
    {
      id: 'settings',
      title: tShort(lang, 'सेटिंग्स', 'Settings'),
      subtitle: tShort(lang, 'ऐप सेटिंग्स', 'App Settings'),
      icon: Settings,
      circleClass: 'bg-gradient-to-b from-pink-400 to-rose-600 shadow-pink-500/35',
      cardBorder: 'border-pink-300/80 dark:border-pink-700/70',
      bottomAccent: 'bg-pink-500',
      tintBg: 'from-white via-white to-pink-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-pink-950/35',
      onClick: () => onNavigateTab('settings'),
    },
    {
      id: 'rate-us',
      title: tShort(lang, 'रेटिंग दें', 'Rate Us'),
      subtitle: tShort(lang, 'सुझाव दें', 'Give Feedback'),
      icon: Star,
      circleClass: 'bg-gradient-to-b from-fuchsia-500 to-purple-700 shadow-fuchsia-500/35',
      cardBorder: 'border-fuchsia-300/80 dark:border-fuchsia-700/70',
      bottomAccent: 'bg-purple-600',
      tintBg: 'from-white via-white to-fuchsia-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-fuchsia-950/35',
      onClick: () => onOpenModal('rate'),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Monthly Summary Glass Card with Tear-Off Calendar Widget */}
      <section className="animate-home-tile rounded-3xl bg-gradient-to-br from-sky-50/95 via-white to-blue-100/90 dark:from-slate-900 dark:via-[#0b1b3d] dark:to-slate-900 border-2 border-white dark:border-sky-500/30 shadow-xl shadow-blue-900/15 dark:shadow-black/50 p-3.5 sm:p-5 relative overflow-hidden">
        {/* Subtle decorative highlight arc */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-sky-300/25 dark:bg-blue-500/15 blur-2xl" />

        <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-5">
          {/* Left: 3D Tear-Off Calendar Card */}
          <div className="flex items-center justify-between sm:block shrink-0">
            <button
              type="button"
              onClick={() =>
                setPeriodScope((prev) =>
                  prev === 'monthly' ? 'daily' : prev === 'daily' ? 'yearly' : 'monthly'
                )
              }
              title={t(lang, 'दैनिक / मासिक / वार्षिक बदलें', 'Switch Daily / Monthly / Yearly')}
              className="w-[106px] sm:w-[116px] rounded-2xl bg-white dark:bg-slate-800 shadow-lg shadow-blue-950/20 border border-slate-200/80 dark:border-slate-700 overflow-hidden active:scale-95 transition-transform cursor-pointer -rotate-1 hover:rotate-0"
            >
              <div className="bg-gradient-to-r from-red-500 to-rose-600 text-white py-1.5 px-2 text-center relative">
                {/* Tiny binder rings */}
                <span className="absolute top-0 left-4 w-1.5 h-2.5 -translate-y-0.5 rounded-full bg-slate-200 shadow-sm" />
                <span className="absolute top-0 right-4 w-1.5 h-2.5 -translate-y-0.5 rounded-full bg-slate-200 shadow-sm" />
                <span className="text-[11px] font-extrabold tracking-wide block truncate">
                  {activeMetrics.calTop}
                </span>
              </div>
              <div className="py-2 px-2 text-center">
                <p className="text-2xl font-extrabold font-mono text-[#062770] dark:text-amber-300 leading-none tabular-nums">
                  {activeMetrics.calMain}
                </p>
                <div className="mt-1.5 flex items-center justify-center text-slate-400 dark:text-slate-400">
                  <CalendarDays className="w-4 h-4" />
                </div>
              </div>
            </button>

            {/* Mobile compact Year Switcher beside calendar */}
            <div className="sm:hidden">
              <YearSwitcher year={year} onChange={onYearChange} compact />
            </div>
          </div>

          {/* Right: Summary Title + 3 Columns (Income | Expense | Balance) */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-sm sm:text-base font-extrabold text-[#062770] dark:text-white tracking-tight text-center sm:text-left">
                {activeMetrics.heading}
              </h2>
              <div className="hidden sm:block">
                <YearSwitcher year={year} onChange={onYearChange} compact />
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-sky-200/90 dark:divide-slate-700/90 rounded-2xl bg-white/75 dark:bg-slate-900/65 backdrop-blur-sm border border-sky-100 dark:border-slate-800 py-3 px-1">
              {/* Income */}
              <button
                type="button"
                onClick={() => setHistoryFilter(historyFilter === 'income' ? 'scope' : 'income')}
                className="px-1.5 sm:px-3 text-center cursor-pointer group active:scale-95 transition-transform min-w-0"
              >
                <span className="w-8 h-8 mx-auto rounded-full bg-gradient-to-b from-emerald-500 to-green-700 text-white flex items-center justify-center shadow-sm shadow-green-600/30">
                  <ArrowUp className="w-4 h-4" strokeWidth={3} />
                </span>
                <span className="mt-1.5 block text-[11px] font-bold text-green-700 dark:text-emerald-400">
                  {tShort(lang, 'आय', 'Income')}
                </span>
                <span className="mt-0.5 block text-xs sm:text-base font-extrabold font-mono text-green-700 dark:text-emerald-400 tabular-nums truncate">
                  {formatINR(activeMetrics.income)}
                </span>
              </button>

              {/* Expense */}
              <button
                type="button"
                onClick={() => setHistoryFilter(historyFilter === 'expense' ? 'scope' : 'expense')}
                className="px-1.5 sm:px-3 text-center cursor-pointer group active:scale-95 transition-transform min-w-0"
              >
                <span className="w-8 h-8 mx-auto rounded-full bg-gradient-to-b from-rose-500 to-red-700 text-white flex items-center justify-center shadow-sm shadow-red-600/30">
                  <ArrowDown className="w-4 h-4" strokeWidth={3} />
                </span>
                <span className="mt-1.5 block text-[11px] font-bold text-red-600 dark:text-rose-400">
                  {tShort(lang, 'खर्च', 'Expense')}
                </span>
                <span className="mt-0.5 block text-xs sm:text-base font-extrabold font-mono text-red-600 dark:text-rose-400 tabular-nums truncate">
                  {formatINR(activeMetrics.expense)}
                </span>
              </button>

              {/* Balance */}
              <button
                type="button"
                onClick={() => setHistoryFilter('scope')}
                className="px-1.5 sm:px-3 text-center cursor-pointer group active:scale-95 transition-transform min-w-0"
              >
                <span className="w-8 h-8 mx-auto rounded-full bg-gradient-to-b from-blue-600 to-[#062770] text-amber-300 flex items-center justify-center shadow-sm shadow-blue-900/30">
                  <Scale className="w-4 h-4" strokeWidth={2.5} />
                </span>
                <span className="mt-1.5 block text-[11px] font-bold text-[#062770] dark:text-sky-300">
                  {tShort(lang, 'बैलेंस', 'Balance')}
                </span>
                <span
                  className={`mt-0.5 block text-xs sm:text-base font-extrabold font-mono tabular-nums truncate ${
                    activeMetrics.balance >= 0
                      ? 'text-[#062770] dark:text-amber-300'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatINR(activeMetrics.balance)}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Daily | Monthly | Yearly compact switcher inside Summary */}
        <div className="mt-3 pt-3 border-t border-sky-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-sky-100/90 dark:bg-slate-800/90">
            {(
              [
                { id: 'daily', hi: 'दैनिक', en: 'Daily' },
                { id: 'monthly', hi: 'मासिक', en: 'Monthly' },
                { id: 'yearly', hi: 'वार्षिक', en: 'Yearly' },
              ] as const
            ).map((opt) => {
              const active = periodScope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPeriodScope(opt.id);
                    setHistoryFilter('scope');
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#07318f] text-amber-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#07318f] dark:hover:text-white'
                  }`}
                >
                  {tShort(lang, opt.hi, opt.en)}
                </button>
              );
            })}
          </div>

          {periodScope === 'daily' && (
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 rounded-xl px-1.5 py-1 border border-sky-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onDateChange(shiftDateISO(selectedDate, -1))}
                aria-label="Previous day"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onDateChange(e.target.value);
                }}
                className="bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
              />
              <button
                type="button"
                onClick={() => onDateChange(shiftDateISO(selectedDate, 1))}
                aria-label="Next day"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. Vibrant Promo Banner: "Manage Your Money Smartly!" */}
      <section
        className="animate-home-tile relative rounded-2xl bg-gradient-to-r from-[#04236a] via-[#0a4ad6] to-[#06319c] border border-sky-300/60 shadow-lg shadow-blue-900/20 px-3.5 sm:px-5 py-3 flex items-center justify-between gap-2 overflow-hidden"
        style={{ animationDelay: '60ms' }}
      >
        {/* Subtle glossy light sweep */}
        <div className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-shimmer" />

        {/* Left: Mini Rising Growth Bar Chart SVG */}
        <div className="w-16 h-12 sm:w-20 sm:h-14 shrink-0 relative z-10">
          <svg viewBox="0 0 80 56" className="w-full h-full drop-shadow-md" fill="none">
            <rect x="4" y="38" width="12" height="14" rx="2" fill="#84cc16" />
            <rect x="21" y="30" width="12" height="22" rx="2" fill="#65a30d" />
            <rect x="38" y="21" width="12" height="31" rx="2" fill="#22c55e" />
            <rect x="55" y="13" width="12" height="39" rx="2" fill="#16a34a" />
            <path
              d="M6 34 Q 30 22 65 8"
              stroke="#fde047"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M56 5 L68 7 L64 19" fill="#fde047" />
          </svg>
        </div>

        {/* Center: Bold Headline */}
        <div className="text-center flex-1 min-w-0 relative z-10">
          <p className="text-xs sm:text-base font-extrabold text-white leading-tight drop-shadow-sm">
            {tShort(lang, 'अपने पैसों का करें', 'Manage Your Money')}
          </p>
          <p className="text-lg sm:text-2xl font-extrabold italic text-amber-300 leading-tight drop-shadow-md tracking-tight">
            {tShort(lang, 'स्मार्ट हिसाब!', 'Smartly!')}
          </p>
          <div className="mx-auto mt-0.5 h-0.5 w-24 sm:w-32 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
        </div>

        {/* Right: Golden Rupee Bag & Coins SVG */}
        <div className="w-16 h-12 sm:w-20 sm:h-14 shrink-0 relative z-10">
          <svg viewBox="0 0 84 60" className="w-full h-full drop-shadow-md" fill="none">
            {/* Coin stacks */}
            <ellipse cx="18" cy="48" rx="11" ry="4" fill="#d97706" />
            <ellipse cx="18" cy="43" rx="11" ry="4" fill="#f59e0b" />
            <ellipse cx="18" cy="38" rx="11" ry="4" fill="#fde047" />
            <ellipse cx="32" cy="51" rx="9" ry="3.5" fill="#d97706" />
            <ellipse cx="32" cy="47" rx="9" ry="3.5" fill="#fbbf24" />
            {/* Rupee money bag */}
            <path
              d="M52 16 C47 16 44 10 47 7 L67 7 C70 10 67 16 62 16 Z"
              fill="#f59e0b"
              stroke="#fef08a"
              strokeWidth="1.2"
            />
            <path
              d="M42 48 C40 34 45 20 57 18 C69 20 74 34 72 48 C70 54 64 56 57 56 C50 56 44 54 42 48 Z"
              fill="#fbbf24"
              stroke="#fef08a"
              strokeWidth="1.5"
            />
            <rect x="49" y="15" width="16" height="4" rx="2" fill="#b45309" />
            <text
              x="57"
              y="44"
              textAnchor="middle"
              fill="#78350f"
              fontSize="20"
              fontWeight="900"
            >
              ₹
            </text>
          </svg>
        </div>
      </section>

      {/* 3. Iconic 3×3 Colorful Action Tile Grid */}
      <section aria-label="Quick Actions" className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {actionTiles.map((tile, idx) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onClick}
              style={{ animationDelay: `${90 + idx * 35}ms` }}
              className={`animate-home-tile relative rounded-2xl bg-gradient-to-b ${tile.tintBg} border-2 ${tile.cardBorder} shadow-md shadow-blue-950/10 dark:shadow-black/40 p-2.5 sm:p-4 flex flex-col items-center justify-center text-center min-h-[118px] sm:min-h-[132px] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.95] cursor-pointer overflow-hidden`}
            >
              <span
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full ${tile.circleClass} text-white flex items-center justify-center shadow-lg shrink-0`}
              >
                <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={tile.id === 'add-income' || tile.id === 'add-expense' ? 3.2 : 2.3} />
              </span>
              <span className="mt-2 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight line-clamp-1">
                {tile.title}
              </span>
              <span className="mt-0.5 text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 leading-tight line-clamp-1">
                {tile.subtitle}
              </span>
              <span className={`mt-1.5 h-0.5 w-10 rounded-full ${tile.bottomAccent} opacity-80`} />
            </button>
          );
        })}
      </section>

      {/* 4. 12 Monthly Buttons (3 rows x 4 columns) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm sm:text-base font-extrabold text-[#062770] dark:text-white">
            {t(lang, `${year} के 12 महीने चुनें`, `Select Month (${year})`)}
          </h2>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {tShort(lang, 'मासिक आय', 'Monthly Income')}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-2.5" role="tablist" aria-label="12 Months">
          {MONTHS.map((m) => {
            const active = m.index === selectedMonth;
            const s = summaries[m.index];
            const net = s?.balance ?? 0;
            const inc = s?.income ?? 0;
            const hasActivity = inc > 0 || (s?.expense ?? 0) > 0;
            return (
              <button
                key={m.index}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onMonthChange(m.index);
                  if (periodScope === 'daily') {
                    setPeriodScope('monthly');
                  }
                }}
                className={`min-h-[58px] sm:min-h-[64px] px-2 py-2 rounded-2xl border text-center transition-all cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center ${
                  active
                    ? accent === 'gold'
                      ? 'bg-[#07318f] border-amber-400 text-white shadow-md shadow-blue-900/25'
                      : 'bg-blue-700 border-blue-700 text-white shadow-md shadow-blue-700/20'
                    : 'bg-sky-50/70 dark:bg-slate-800/70 border-sky-200/70 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                <span className="text-xs sm:text-sm font-bold leading-none whitespace-nowrap">
                  {lang === 'hi' ? m.shortHi : m.shortEn}
                </span>
                <span
                  className={`mt-1.5 text-[10px] sm:text-xs font-mono tabular-nums font-bold truncate max-w-full ${
                    active
                      ? accent === 'gold'
                        ? 'text-amber-300'
                        : 'text-blue-100'
                      : !hasActivity
                        ? 'text-slate-400 dark:text-slate-500'
                        : net >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {hasActivity ? formatCompactINR(inc) : '₹0'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Monthly Income Chart & Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#062770] dark:text-white">
                {chartMode === 'income'
                  ? t(lang, 'मासिक आय ग्राफ़ (जन – दिस)', 'Monthly Income (Jan – Dec)')
                  : t(lang, 'आय बनाम खर्च (जन – दिस)', 'Income vs Expense (Jan – Dec)')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tShort(lang, 'पूरे 12 महीने की प्रगति', `Performance across ${year}`)}
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setChartMode('income')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  chartMode === 'income'
                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tShort(lang, 'आय', 'Income')}
              </button>
              <button
                type="button"
                onClick={() => setChartMode('compare')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  chartMode === 'compare'
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tShort(lang, 'तुलना', 'Compare')}
              </button>
            </div>
          </div>

          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: axisTextColor, fontWeight: 500 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                  tick={{ fontSize: 11, fill: axisTextColor }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#cbd5e1',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    fontSize: 13,
                    boxShadow: '0 10px 25px -8px rgba(15,23,42,0.2)',
                  }}
                  formatter={(value, name) => [
                    formatINR(Number(value ?? 0)),
                    name === 'income' ? tShort(lang, 'आय', 'Income') : tShort(lang, 'खर्च', 'Expense'),
                  ]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#incomeAreaGrad)"
                  activeDot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                />
                {chartMode === 'compare' && (
                  <Area
                    type="monotone"
                    dataKey="expense"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    fill="url(#expenseAreaGrad)"
                    activeDot={{ r: 5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Transaction History */}
        <section
          id="transactions-section"
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5 scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
            <h2 className="text-base font-extrabold text-[#062770] dark:text-white">
              {t(lang, 'लेन-देन इतिहास', 'Transaction History')}
            </h2>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['scope', 'income', 'expense', 'all'] as const).map((key) => {
                const label =
                  key === 'scope'
                    ? activeMetrics.subTag
                    : key === 'income'
                      ? tShort(lang, 'आय', 'Inc')
                      : key === 'expense'
                        ? tShort(lang, 'खर्च', 'Exp')
                        : tShort(lang, 'सभी', 'All');
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHistoryFilter(key)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      historyFilter === key
                        ? 'bg-white dark:bg-slate-700 text-[#07318f] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {visibleTransactions.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {periodScope === 'daily' && historyFilter !== 'all'
                  ? t(
                      lang,
                      `${formatShortDate(selectedDate)} को कोई लेन-देन नहीं है`,
                      `No entries recorded on ${formatShortDate(selectedDate)}`
                    )
                  : t(lang, 'इस चयन में कोई लेन-देन नहीं है', 'No transactions in this selection')}
              </p>
              <button
                type="button"
                onClick={() => handleAddWithScope('income')}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{tShort(lang, 'आय जोड़ें', 'Add Income')}</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleTransactions.map((entry) => {
                const cat = getCategoryById(entry.category);
                const isIncome = entry.type === 'income';
                return (
                  <li key={entry.id} className="py-3 flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <CategoryIcon categoryId={entry.category} className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {entry.note || getCategoryLabel(cat, entry.category, lang)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {formatShortDate(entry.date)} · {getPaymentLabel(entry.paymentMode || 'cash', lang)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-sm font-bold font-mono tabular-nums mr-1 ${
                          isIncome
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '−'}
                        {formatINR(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        aria-label={tShort(lang, 'बदलें', 'Edit')}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry)}
                        aria-label={tShort(lang, 'हटाएं', 'Delete')}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
