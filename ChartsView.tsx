import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getCategoryById,
  MONTHS,
  type EntryType,
  type LanguageMode,
  type LedgerEntry,
  type MonthlySummary,
  type ThemeMode,
} from '../types/ledger';
import { computeDailySummaries, formatCompactINR, formatINR } from '../utils/format';
import { getCategoryLabel, getMonthLabel, t, tShort } from '../utils/i18n';
import { YearSwitcher } from './YearSwitcher';

interface ChartsViewProps {
  year: number;
  selectedMonth: number;
  entries: LedgerEntry[];
  summaries: MonthlySummary[];
  lang: LanguageMode;
  theme: ThemeMode;
  onYearChange: (nextYear: number) => void;
  onMonthChange: (nextMonth: number) => void;
}

const CHART_PALETTE = [
  '#1d4ed8',
  '#059669',
  '#0284c7',
  '#4338ca',
  '#be123c',
  '#b45309',
  '#0f766e',
  '#7c3aed',
  '#64748b',
];

export function ChartsView({
  year,
  selectedMonth,
  entries,
  summaries,
  lang,
  theme,
  onYearChange,
  onMonthChange,
}: ChartsViewProps) {
  const [breakdownType, setBreakdownType] = useState<EntryType>('expense');

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  const dailyData = useMemo(
    () =>
      computeDailySummaries(entries, year, selectedMonth).map((d) => ({
        dayLabel: String(d.day),
        dateLabel: `${d.day} ${MONTHS[selectedMonth]?.shortEn ?? ''} ${year}`,
        income: d.income,
        expense: d.expense,
      })),
    [entries, year, selectedMonth]
  );

  const yearEntries = useMemo(
    () => entries.filter((e) => e.year === year),
    [entries, year]
  );

  const monthlyData = useMemo(
    () =>
      MONTHS.map((m, idx) => ({
        label: lang === 'hi' ? m.shortHi : m.shortEn,
        fullLabel: getMonthLabel(m, lang, 'full'),
        income: summaries[idx]?.income ?? 0,
        expense: summaries[idx]?.expense ?? 0,
        profit: summaries[idx]?.balance ?? 0,
        runningBalance: summaries[idx]?.runningBalance ?? 0,
      })),
    [summaries, lang]
  );

  const highlights = useMemo(() => {
    const totalIncome = summaries.reduce((s, m) => s + m.income, 0);
    const totalExpense = summaries.reduce((s, m) => s + m.expense, 0);
    let bestMonthIdx = 0;
    let maxIncome = -1;
    for (const s of summaries) {
      if (s.income > maxIncome) {
        maxIncome = s.income;
        bestMonthIdx = s.month;
      }
    }
    return {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      bestMonthLabel: MONTHS[bestMonthIdx] ? getMonthLabel(MONTHS[bestMonthIdx], lang, 'full') : '',
      bestMonthIncome: Math.max(0, maxIncome),
    };
  }, [summaries, lang]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const e of yearEntries) {
      if (e.type !== breakdownType) continue;
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
      total += e.amount;
    }
    return Array.from(map.entries())
      .map(([categoryId, amount], idx) => {
        const cat = getCategoryById(categoryId);
        return {
          id: categoryId,
          name: getCategoryLabel(cat, categoryId, lang),
          amount,
          percent: total > 0 ? Math.round((amount / total) * 100) : 0,
          color: cat?.color ?? CHART_PALETTE[idx % CHART_PALETTE.length],
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [yearEntries, breakdownType, lang]);

  const breakdownTotal = categoryBreakdown.reduce((s, c) => s + c.amount, 0);

  const tooltipStyle = {
    borderRadius: 12,
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    color: isDark ? '#f8fafc' : '#0f172a',
    fontSize: 13,
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t(lang, 'चार्ट और विश्लेषण', 'Charts & Analytics')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t(lang, `${year} की आय, खर्च और बचत का ग्राफ़`, `Visual income, expense & profit trends for ${year}`)}
          </p>
        </div>
        <YearSwitcher year={year} onChange={onYearChange} />
      </div>

      {/* Quick KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {tShort(lang, 'सबसे ज़्यादा आय वाला महीना', 'Highest Income Month')}
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-blue-700 dark:text-blue-400 truncate">
            {highlights.bestMonthIncome > 0 ? highlights.bestMonthLabel : '—'}
          </p>
          <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatINR(highlights.bestMonthIncome)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {tShort(lang, 'औसत मासिक आय', 'Average Monthly Income')}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatINR(highlights.totalIncome / 12)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {tShort(lang, 'कुल', 'Total')}: {formatINR(highlights.totalIncome)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {tShort(lang, 'शुद्ध वार्षिक लाभ / हानि', 'Yearly Net Profit / Loss')}
          </p>
          <p
            className={`mt-1.5 text-2xl font-extrabold font-mono tabular-nums ${
              highlights.netBalance >= 0
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {highlights.netBalance >= 0 ? '+' : ''}
            {formatINR(highlights.netBalance)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {tShort(lang, 'औसत खर्च', 'Avg Expense')}: {formatINR(highlights.totalExpense / 12)}
          </p>
        </div>
      </div>

      {/* Daily Income & Expense Chart (Selected Month) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'दैनिक आय और खर्च ग्राफ़', 'Daily Income & Expense Chart')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {MONTHS[selectedMonth] ? getMonthLabel(MONTHS[selectedMonth], lang, 'full') : ''} {year}
            </p>
          </div>
          <select
            value={selectedMonth}
            onChange={(e) => onMonthChange(Number(e.target.value))}
            aria-label="Select month for daily chart"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {MONTHS.map((m) => (
              <option key={m.index} value={m.index}>
                {getMonthLabel(m, lang, 'full')}
              </option>
            ))}
          </select>
        </div>

        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }} barGap={1}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="dayLabel"
                axisLine={false}
                tickLine={false}
                interval={2}
                tick={{ fontSize: 11, fill: axisColor }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactINR(Number(v))}
                tick={{ fontSize: 11, fill: axisColor }}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(59,130,246,0.1)' : '#eff6ff' }}
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  formatINR(Number(value ?? 0)),
                  name === 'income' ? tShort(lang, 'दैनिक आय', 'Daily Income') : tShort(lang, 'दैनिक खर्च', 'Daily Expense'),
                ]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.dateLabel ?? ''}
              />
              <Bar dataKey="income" fill="#059669" radius={[3, 3, 0, 0]} maxBarSize={12} />
              <Bar dataKey="expense" fill="#2563eb" radius={[3, 3, 0, 0]} maxBarSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Primary Monthly Income vs Expense Grouped Bar Chart */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'मासिक आय बनाम खर्च (जनवरी – दिसंबर)', 'Monthly Income vs Expense (Jan – Dec)')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t(lang, 'हर महीने की सीधी तुलना', 'Side-by-side comparison across all 12 months')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
              {tShort(lang, 'आय', 'Income')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
              {tShort(lang, 'खर्च', 'Expense')}
            </span>
          </div>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: axisColor }} />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactINR(Number(v))}
                tick={{ fontSize: 11, fill: axisColor }}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(59,130,246,0.1)' : '#eff6ff' }}
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  formatINR(Number(value ?? 0)),
                  name === 'income' ? tShort(lang, 'आय', 'Income') : tShort(lang, 'खर्च', 'Expense'),
                ]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
              />
              <Bar dataKey="income" fill="#059669" radius={[5, 5, 0, 0]} maxBarSize={20} />
              <Bar dataKey="expense" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Running Balance & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t(lang, 'संचित बचत ग्राफ़', 'Cumulative Balance Trend')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            {t(lang, 'साल भर में बढ़ती हुई कुल बचत', 'Running balance across all 12 months')}
          </p>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="runningGradChart" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: axisColor }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                  tick={{ fontSize: 11, fill: axisColor }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatINR(Number(value ?? 0)), tShort(lang, 'कुल बचत', 'Running Balance')]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
                />
                <Area
                  type="monotone"
                  dataKey="runningBalance"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fill="url(#runningGradChart)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'श्रेणी के अनुसार वितरण', 'Category Breakdown')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t(lang, 'प्रमुख आय या खर्च स्रोत देखें', 'Top sources by percentage share')}
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setBreakdownType('expense')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  breakdownType === 'expense'
                    ? 'bg-white dark:bg-slate-700 text-rose-700 dark:text-rose-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tShort(lang, 'खर्च', 'Expenses')}
              </button>
              <button
                type="button"
                onClick={() => setBreakdownType('income')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  breakdownType === 'income'
                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tShort(lang, 'आय', 'Income')}
              </button>
            </div>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, `${year} में इस प्रकार का कोई डेटा नहीं है`, `No ${breakdownType} data for ${year}`)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5 h-52 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="86%"
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((item) => (
                        <Cell key={item.id} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => formatINR(Number(value ?? 0))}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tShort(lang, 'कुल', 'Total')}
                  </span>
                  <span className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCompactINR(breakdownTotal)}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                {categoryBreakdown.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                        {formatINR(item.amount)}{' '}
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {item.percent}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
