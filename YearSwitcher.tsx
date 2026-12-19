import { ChevronLeft, ChevronRight } from 'lucide-react';

interface YearSwitcherProps {
  year: number;
  onChange: (nextYear: number) => void;
  compact?: boolean;
}

export function YearSwitcher({ year, onChange, compact = false }: YearSwitcherProps) {
  return (
    <div
      className={`inline-flex items-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 ${
        compact ? 'h-10' : 'h-11'
      }`}
    >
      <button
        type="button"
        onClick={() => onChange(year - 1)}
        aria-label="Previous year"
        className={`${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        } flex items-center justify-center rounded-l-xl text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 active:bg-blue-100 dark:active:bg-slate-700 transition-colors cursor-pointer`}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <span
        className={`px-2.5 text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums select-none ${
          compact ? 'min-w-[54px]' : 'min-w-[64px]'
        } text-center`}
      >
        {year}
      </span>
      <button
        type="button"
        onClick={() => onChange(year + 1)}
        aria-label="Next year"
        className={`${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        } flex items-center justify-center rounded-r-xl text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 active:bg-blue-100 dark:active:bg-slate-700 transition-colors cursor-pointer`}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
