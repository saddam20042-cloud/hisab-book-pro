import { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  getCategoriesByType,
  getCategoryById,
  MONTHS,
  type EntryType,
  type LanguageMode,
  type LedgerEntry,
  type MonthlySummary,
} from '../types/ledger';
import {
  computeDailySummaries,
  downloadCSV,
  formatCompactINR,
  formatINR,
  formatShortDate,
} from '../utils/format';
import { getCategoryLabel, getMonthLabel, getPaymentLabel, t, tShort } from '../utils/i18n';
import { CategoryIcon } from './CategoryIcon';
import { YearSwitcher } from './YearSwitcher';

interface ReportsViewProps {
  year: number;
  selectedMonth: number;
  entries: LedgerEntry[];
  summaries: MonthlySummary[];
  lang: LanguageMode;
  onYearChange: (nextYear: number) => void;
  onMonthChange: (nextMonth: number) => void;
  onAddEntry: (type: EntryType, month: number, exactDate?: string) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entry: LedgerEntry) => void;
  onNotify: (msg: string) => void;
}

export function ReportsView({
  year,
  selectedMonth,
  entries,
  summaries,
  lang,
  onYearChange,
  onMonthChange,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onNotify,
}: ReportsViewProps) {
  const [reportTab, setReportTab] = useState<'pnl' | 'daily' | 'income' | 'expense'>('pnl');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const dailySummaries = useMemo(
    () => computeDailySummaries(entries, year, selectedMonth),
    [entries, year, selectedMonth]
  );

  const activeDailyRows = useMemo(
    () => dailySummaries.filter((d) => d.income > 0 || d.expense > 0),
    [dailySummaries]
  );

  const yearlyTotals = useMemo(() => {
    const income = summaries.reduce((s, m) => s + m.income, 0);
    const expense = summaries.reduce((s, m) => s + m.expense, 0);
    const balance = income - expense;
    return { income, expense, balance };
  }, [summaries]);

  const activeMode: EntryType = reportTab === 'expense' ? 'expense' : 'income';
  const categories = getCategoriesByType(activeMode);

  const monthEntries = useMemo(() => {
    if (reportTab === 'pnl') return [];
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((e) => e.year === year && e.month === selectedMonth && e.type === activeMode)
      .filter((e) => (categoryFilter === 'all' ? true : e.category === categoryFilter))
      .filter((e) => {
        if (!q) return true;
        const cat = getCategoryById(e.category);
        return (
          e.note.toLowerCase().includes(q) ||
          (cat?.labelEn.toLowerCase().includes(q) ?? false) ||
          (cat?.labelHi.toLowerCase().includes(q) ?? false) ||
          String(e.amount).includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [entries, year, selectedMonth, reportTab, activeMode, categoryFilter, searchQuery]);

  const handleExportCSV = () => {
    downloadCSV(entries, year);
    onNotify(t(lang, `${year} की CSV रिपोर्ट डाउनलोड हो गई`, `${year} CSV report downloaded`));
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t(lang, 'रिपोर्ट और 12 महीने का हिसाब', 'Reports & Ledgers')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t(lang, `${year} का लाभ-हानि, आय और खर्च विवरण`, `Profit & Loss, 12-month income & expense statements for ${year}`)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <YearSwitcher year={year} onChange={onYearChange} />
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{tShort(lang, 'प्रिंट', 'Print')}</span>
          </button>
        </div>
      </div>

      {/* Report Sub-navigation: Profit & Loss | Daily | Income (12M) | Expense (12M) */}
      <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/75 dark:bg-slate-800 no-print">
        {(
          [
            { id: 'pnl', hi: 'लाभ-हानि', en: 'Profit & Loss' },
            { id: 'daily', hi: 'दैनिक', en: 'Daily' },
            { id: 'income', hi: 'आय (12 महीने)', en: 'Income (12M)' },
            { id: 'expense', hi: 'खर्च (12 महीने)', en: 'Expenses (12M)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setReportTab(tab.id);
              setCategoryFilter('all');
            }}
            className={`min-h-[40px] px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              reportTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tShort(lang, tab.hi, tab.en)}
          </button>
        ))}
      </div>

      {reportTab === 'daily' ? (
        <div className="space-y-4">
          {/* 12 Month Buttons in 3 rows */}
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5 no-print">
            {MONTHS.map((m) => {
              const active = m.index === selectedMonth;
              const s = summaries[m.index];
              return (
                <button
                  key={m.index}
                  type="button"
                  onClick={() => onMonthChange(m.index)}
                  className={`min-h-[54px] px-2 py-2 rounded-2xl border text-center transition-all cursor-pointer active:scale-[0.97] ${
                    active
                      ? 'bg-[#07318f] border-amber-400 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-blue-400'
                  }`}
                >
                  <span className="block text-xs font-bold leading-none">
                    {lang === 'hi' ? m.shortHi : m.shortEn}
                  </span>
                  <span
                    className={`block mt-1 text-[10px] font-mono tabular-nums font-semibold truncate ${
                      active ? 'text-amber-300' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {(s?.income ?? 0) > 0 ? formatCompactINR(s?.income ?? 0) : '₹0'}
                  </span>
                </button>
              );
            })}
          </div>

          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {MONTHS[selectedMonth] ? getMonthLabel(MONTHS[selectedMonth], lang, 'full') : ''} {year} —{' '}
                {tShort(lang, 'दैनिक आय-व्यय तालिका', 'Daily Income & Expense Table')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  const mStr = String(selectedMonth + 1).padStart(2, '0');
                  onAddEntry('income', selectedMonth, `${year}-${mStr}-01`);
                }}
                className="min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer no-print"
              >
                <Plus className="w-3.5 h-3.5" />
                {tShort(lang, 'आय जोड़ें', 'Add Income')}
              </button>
            </div>

            {activeDailyRows.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {t(lang, 'इस महीने में अभी कोई दैनिक एंट्री नहीं है', 'No daily entries recorded in this month yet')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse min-w-[460px]">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs font-semibold border-b border-slate-200 dark:border-slate-700">
                      <th className="py-3 px-5 text-left">{tShort(lang, 'तारीख', 'Date')}</th>
                      <th className="py-3 px-4 text-right">{tShort(lang, 'दैनिक आय', 'Daily Income')}</th>
                      <th className="py-3 px-4 text-right">{tShort(lang, 'दैनिक खर्च', 'Daily Expense')}</th>
                      <th className="py-3 px-4 text-right">{tShort(lang, 'शुद्ध बचत', 'Net')}</th>
                      <th className="py-3 px-4 text-right no-print">{tShort(lang, 'जोड़ें', 'Add')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeDailyRows.map((d) => (
                      <tr key={d.dateISO} className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="py-3 px-5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatShortDate(d.dateISO)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                          {formatINR(d.income)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 font-semibold whitespace-nowrap">
                          {formatINR(d.expense)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            d.balance >= 0
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {d.balance >= 0 ? '+' : ''}
                          {formatINR(d.balance)}
                        </td>
                        <td className="py-3 px-4 text-right no-print">
                          <button
                            type="button"
                            onClick={() => onAddEntry('income', selectedMonth, d.dateISO)}
                            className="h-8 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                          >
                            +
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-blue-50/80 dark:bg-blue-950/50 border-t-2 border-blue-200 dark:border-blue-800 font-extrabold">
                      <td className="py-3.5 px-5 text-blue-950 dark:text-white">
                        {tShort(lang, 'मासिक कुल', 'Month Total')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-800 dark:text-emerald-400 whitespace-nowrap">
                        {formatINR(summaries[selectedMonth]?.income ?? 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-800 dark:text-rose-400 whitespace-nowrap">
                        {formatINR(summaries[selectedMonth]?.expense ?? 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-950 dark:text-blue-300 whitespace-nowrap">
                        {formatINR(summaries[selectedMonth]?.balance ?? 0)}
                      </td>
                      <td className="no-print" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : reportTab === 'pnl' ? (
        <div className="space-y-5">
          {/* Yearly KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t(lang, 'वार्षिक कुल आय', 'Yearly Total Income')}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatINR(yearlyTotals.income)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {tShort(lang, 'औसत/महीना', 'Avg/mo')}: {formatINR(yearlyTotals.income / 12)}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t(lang, 'वार्षिक कुल खर्च', 'Yearly Total Expenses')}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums text-rose-700 dark:text-rose-400">
                {formatINR(yearlyTotals.expense)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {tShort(lang, 'औसत/महीना', 'Avg/mo')}: {formatINR(yearlyTotals.expense / 12)}
              </p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-emerald-800 text-white p-5">
              <p className="text-xs font-semibold text-blue-100">
                {t(lang, 'वार्षिक शुद्ध लाभ / हानि', 'Net Yearly Profit / Loss')}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums">
                {yearlyTotals.balance >= 0 ? '+' : ''}
                {formatINR(yearlyTotals.balance)}
              </p>
              <p className="mt-1 text-xs text-emerald-100">
                {yearlyTotals.balance >= 0
                  ? tShort(lang, 'बचत / मुनाफ़ा', 'Net surplus for year')
                  : tShort(lang, 'नुकसान', 'Expenses exceeded income')}
              </p>
            </div>
          </div>

          {/* 12-Month Profit & Loss Statement Table */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t(lang, `${year} — 12 महीने की लाभ-हानि तालिका`, `${year} — 12-Month Profit & Loss Statement`)}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[540px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-5 text-left">{tShort(lang, 'महीना', 'Month')}</th>
                    <th className="py-3 px-4 text-right">{tShort(lang, 'आय', 'Income')}</th>
                    <th className="py-3 px-4 text-right">{tShort(lang, 'खर्च', 'Expenses')}</th>
                    <th className="py-3 px-4 text-right">{tShort(lang, 'लाभ / हानि', 'Profit / Loss')}</th>
                    <th className="py-3 px-5 text-right">{tShort(lang, 'कुल संचित', 'Cumulative')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {MONTHS.map((m) => {
                    const s = summaries[m.index];
                    const inc = s?.income ?? 0;
                    const exp = s?.expense ?? 0;
                    const bal = s?.balance ?? 0;
                    const run = s?.runningBalance ?? 0;
                    return (
                      <tr
                        key={m.index}
                        onClick={() => {
                          onMonthChange(m.index);
                          setReportTab('income');
                        }}
                        className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {getMonthLabel(m, lang, 'full')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                          {formatINR(inc)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 font-semibold whitespace-nowrap">
                          {formatINR(exp)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            bal >= 0
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {bal >= 0 ? '+' : ''}
                          {formatINR(bal)}
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                          {formatINR(run)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-blue-50/80 dark:bg-blue-950/50 border-t-2 border-blue-200 dark:border-blue-800 font-extrabold">
                    <td className="py-3.5 px-5 text-blue-950 dark:text-white">
                      {tShort(lang, 'कुल योग', 'Yearly Total')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-800 dark:text-emerald-400 whitespace-nowrap">
                      {formatINR(yearlyTotals.income)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-800 dark:text-rose-400 whitespace-nowrap">
                      {formatINR(yearlyTotals.expense)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-950 dark:text-blue-300 whitespace-nowrap">
                      {yearlyTotals.balance >= 0 ? '+' : ''}
                      {formatINR(yearlyTotals.balance)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-blue-950 dark:text-white whitespace-nowrap">
                      {formatINR(yearlyTotals.balance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 12 Month Buttons arranged in 3 rows (4 columns) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {MONTHS.map((m) => {
              const active = m.index === selectedMonth;
              const s = summaries[m.index];
              const mTotal = activeMode === 'income' ? s?.income ?? 0 : s?.expense ?? 0;
              return (
                <button
                  key={m.index}
                  type="button"
                  onClick={() => {
                    onMonthChange(m.index);
                    setCategoryFilter('all');
                  }}
                  className={`min-h-[58px] px-2 py-2 rounded-2xl border text-center transition-all cursor-pointer active:scale-[0.97] ${
                    active
                      ? activeMode === 'income'
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                        : 'bg-blue-700 border-blue-700 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-blue-400'
                  }`}
                >
                  <span className="block text-xs font-bold leading-none">
                    {lang === 'hi' ? m.shortHi : m.shortEn}
                  </span>
                  <span
                    className={`block mt-1.5 text-[10px] sm:text-xs font-mono tabular-nums font-semibold truncate ${
                      active
                        ? 'text-white/90'
                        : mTotal > 0
                          ? activeMode === 'income'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {mTotal > 0 ? formatCompactINR(mTotal) : '₹0'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Category Filter & Add Action */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'विवरण, श्रेणी या राशि से खोजें...', 'Search note, category or amount...')}
                className="w-full min-h-[46px] pl-10 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onAddEntry(activeMode, selectedMonth)}
              className={`min-h-[46px] px-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>
                {activeMode === 'income'
                  ? tShort(lang, 'आय जोड़ें', 'Add Income')
                  : tShort(lang, 'खर्च जोड़ें', 'Add Expense')}
              </span>
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === 'all'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tShort(lang, 'सभी', 'All')}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'hi' ? cat.labelHi : cat.labelEn}
              </button>
            ))}
          </div>

          {/* Selected Month Ledger */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {MONTHS[selectedMonth] ? getMonthLabel(MONTHS[selectedMonth], lang, 'full') : ''} {year}
              </span>
              <span
                className={`text-base font-extrabold font-mono tabular-nums ${
                  activeMode === 'income'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatINR(
                  activeMode === 'income'
                    ? summaries[selectedMonth]?.income ?? 0
                    : summaries[selectedMonth]?.expense ?? 0
                )}
              </span>
            </div>

            {monthEntries.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {t(lang, 'इस महीने के लिए कोई रिकॉर्ड नहीं मिला', 'No records found for this month')}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthEntries.map((entry) => {
                  const cat = getCategoryById(entry.category);
                  const isIncome = entry.type === 'income';
                  return (
                    <li
                      key={entry.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isIncome
                            ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        <CategoryIcon categoryId={entry.category} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {entry.note || getCategoryLabel(cat, entry.category, lang)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {formatShortDate(entry.date)} · {getCategoryLabel(cat, entry.category, lang)} ·{' '}
                          {getPaymentLabel(entry.paymentMode || 'cash', lang)}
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
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry)}
                          aria-label={tShort(lang, 'हटाएं', 'Delete')}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
