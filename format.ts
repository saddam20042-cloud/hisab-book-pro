import { getCategoryById, MONTHS, type LedgerEntry, type MonthlySummary } from '../types/ledger';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return showDecimals ? inrDecimalFormatter.format(safe) : inrFormatter.format(Math.round(safe));
}

export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}K`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const m = MONTHS[monthIdx];
  if (!m) return dateStr;
  return `${day} ${m.shortEn} ${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultDateForMonth(year: number, month: number): string {
  const now = new Date();
  if (now.getFullYear() === year && now.getMonth() === month) {
    return getTodayISO();
  }
  const m = String(month + 1).padStart(2, '0');
  return `${year}-${m}-01`;
}

export function computeMonthlySummaries(entries: LedgerEntry[], year: number): MonthlySummary[] {
  const summaries: MonthlySummary[] = Array.from({ length: 12 }, (_, month) => ({
    month,
    income: 0,
    expense: 0,
    balance: 0,
    runningBalance: 0,
    incomeCount: 0,
    expenseCount: 0,
  }));

  for (const entry of entries) {
    if (entry.year !== year) continue;
    const slot = summaries[entry.month];
    if (!slot) continue;
    if (entry.type === 'income') {
      slot.income += entry.amount;
      slot.incomeCount += 1;
    } else {
      slot.expense += entry.amount;
      slot.expenseCount += 1;
    }
  }

  let running = 0;
  for (const slot of summaries) {
    slot.balance = slot.income - slot.expense;
    running += slot.balance;
    slot.runningBalance = running;
  }

  return summaries;
}

export interface DailySummary {
  day: number;
  dateISO: string;
  income: number;
  expense: number;
  balance: number;
  incomeCount: number;
  expenseCount: number;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function shiftDateISO(dateISO: string, deltaDays: number): string {
  const parts = dateISO.split('-').map(Number);
  const dt = new Date(parts[0] || new Date().getFullYear(), (parts[1] || 1) - 1, parts[2] || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDailySummaries(
  entries: LedgerEntry[],
  year: number,
  month: number
): DailySummary[] {
  const daysCount = getDaysInMonth(year, month);
  const mStr = String(month + 1).padStart(2, '0');
  const summaries: DailySummary[] = Array.from({ length: daysCount }, (_, idx) => {
    const day = idx + 1;
    return {
      day,
      dateISO: `${year}-${mStr}-${String(day).padStart(2, '0')}`,
      income: 0,
      expense: 0,
      balance: 0,
      incomeCount: 0,
      expenseCount: 0,
    };
  });

  for (const entry of entries) {
    if (entry.year !== year || entry.month !== month) continue;
    const dayPart = Number(entry.date.split('-')[2]);
    if (!Number.isFinite(dayPart) || dayPart < 1 || dayPart > daysCount) continue;
    const slot = summaries[dayPart - 1];
    if (!slot) continue;
    if (entry.type === 'income') {
      slot.income += entry.amount;
      slot.incomeCount += 1;
    } else {
      slot.expense += entry.amount;
      slot.expenseCount += 1;
    }
  }

  for (const slot of summaries) {
    slot.balance = slot.income - slot.expense;
  }

  return summaries;
}

export function downloadCSV(entries: LedgerEntry[], year: number): void {
  const yearEntries = entries
    .filter((e) => e.year === year)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);

  const escapeCsv = (value: string | number) => {
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    ['Date', 'Month', 'Type', 'Category', 'Note', 'Payment Mode', 'Amount (INR)'].join(','),
  ];

  for (const e of yearEntries) {
    const cat = getCategoryById(e.category);
    rows.push(
      [
        escapeCsv(e.date),
        escapeCsv(MONTHS[e.month]?.fullEn ?? ''),
        escapeCsv(e.type === 'income' ? 'Income' : 'Expense'),
        escapeCsv(cat ? `${cat.labelEn} (${cat.labelHi})` : e.category),
        escapeCsv(e.note),
        escapeCsv(e.paymentMode.toUpperCase()),
        escapeCsv(e.amount),
      ].join(',')
    );
  }

  const totalIncome = yearEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = yearEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  rows.push('');
  rows.push(['', '', '', '', 'Total Income', '', totalIncome].join(','));
  rows.push(['', '', '', '', 'Total Expenses', '', totalExpense].join(','));
  rows.push(['', '', '', '', 'Remaining Balance', '', totalIncome - totalExpense].join(','));

  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Hisab_Book_Pro_${year}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJSONBackup(entries: LedgerEntry[]): void {
  const payload = {
    app: 'Hisab Book Pro',
    version: 1,
    exportedAt: new Date().toISOString(),
    entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Hisab_Book_Pro_Backup_${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
