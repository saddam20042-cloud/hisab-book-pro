import { useRef } from 'react';
import {
  Check,
  ChevronRight,
  Cloud,
  Download,
  HardDrive,
  Languages,
  LogIn,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BRAND_LOGO_URL,
  type AccentTheme,
  type LanguageMode,
  type LedgerEntry,
  type ThemeMode,
} from '../types/ledger';
import { downloadJSONBackup } from '../utils/format';
import { LANG_OPTIONS, t, tShort } from '../utils/i18n';

interface SettingsViewProps {
  theme: ThemeMode;
  accent: AccentTheme;
  lang: LanguageMode;
  entries: LedgerEntry[];
  user: User | null;
  authBusy: boolean;
  isAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onThemeChange: (nextTheme: ThemeMode) => void;
  onAccentChange: (nextAccent: AccentTheme) => void;
  onLangChange: (nextLang: LanguageMode) => void;
  onImportBackup: (rawText: string) => void;
  onLoadSampleData: () => void;
  onRequestClearAll: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  theme,
  accent,
  lang,
  entries,
  user,
  authBusy,
  isAdmin,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onThemeChange,
  onAccentChange,
  onLangChange,
  onImportBackup,
  onLoadSampleData,
  onRequestClearAll,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJSON = () => {
    downloadJSONBackup(entries);
    onNotify(t(lang, 'बैकअप फ़ाइल सेव हो गई', 'Backup file downloaded'));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Brand Identity Showcase Banner featuring user's actual Hisab Book Pro logo */}
      <section className="rounded-3xl bg-gradient-to-br from-[#062770] via-[#0838a3] to-[#04194a] border border-amber-400/45 text-white p-5 sm:p-6 shadow-lg shadow-blue-950/20 flex items-center gap-4 sm:gap-5">
        <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 ring-2 ring-amber-400/80 shadow-md bg-[#04194a]">
          <img
            src={BRAND_LOGO_URL}
            alt="Hisab Book Pro"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
            Hisab <span className="text-amber-300">Book Pro</span>
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {t(lang, 'थीम, भाषा और डिवाइस डेटा सेटिंग्स', 'Theme, brand style, language & device storage')}
          </p>
        </div>
      </section>

      {/* Google Account & Cloud Sync Card */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-[#07318f] dark:text-amber-300 flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'आपका Google अकाउंट और क्लाउड सिंक', 'Google Account & Cloud Sync')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {user
                ? t(
                    lang,
                    'आपका सारा हिसाब आपकी Gmail ID पर ऑनलाइन सुरक्षित और सिंक हो रहा है।',
                    'All entries automatically sync to your Google account across devices.'
                  )
                : t(
                    lang,
                    'अपनी Gmail ID से लॉगिन करें ताकि मोबाइल और कंप्यूटर दोनों में आपका वही हिसाब दिखे।',
                    'Sign in with your Google ID to sync your ledger safely across mobile and desktop.'
                  )}
            </p>
          </div>
        </div>

        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900">
            <div className="flex items-center gap-3 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-emerald-500/50 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#07318f] text-amber-300 font-extrabold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user.displayName || 'Hisab Book Pro User'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>{tShort(lang, 'लॉगआउट', 'Sign Out')}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="w-full min-h-[52px] px-5 rounded-2xl bg-[#07318f] hover:bg-[#093aa8] text-white text-sm font-bold flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <LogIn className="w-5 h-5 text-amber-300 shrink-0" />
            <span>
              {authBusy
                ? tShort(lang, 'लॉगिन हो रहा है...', 'Signing in...')
                : t(lang, 'Google ID से लॉगिन करें', 'Sign in with Google')}
            </span>
          </button>
        )}
      </section>

      {/* Admin Panel Access Card (shown only for verified admin accounts) */}
      {isAdmin && (
        <section className="rounded-2xl bg-gradient-to-r from-[#062770] via-[#0838a3] to-[#062770] border border-amber-400/50 text-white p-5 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-amber-400 text-[#04194a] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-white">
                  {tShort(lang, 'एडमिन पैनल', 'Admin Panel')}
                </h2>
                <p className="text-xs text-blue-100 truncate">
                  {t(lang, 'यूज़र्स, खाता बही और लाइव नोटिस प्रबंधित करें', 'Manage users, ledgers & live app notices')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#04194a] text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>{tShort(lang, 'खोलें', 'Open')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Theme Mode Selector */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-[#07318f] dark:text-amber-300 flex items-center justify-center shrink-0">
            {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'थीम चुनें', 'Appearance Theme')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, 'दिन के लिए लाइट या रात के लिए डार्क मोड चुनें', 'Choose crisp Light or deep Midnight Navy Dark mode')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onThemeChange('light')}
            className={`min-h-[74px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
              theme === 'light'
                ? 'border-[#07318f] bg-blue-50/80 dark:bg-blue-950/40'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <Sun className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {tShort(lang, 'लाइट मोड', 'Light Mode')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tShort(lang, 'सफ़ेद और नीला', 'Bright white & blue')}
                </p>
              </div>
            </div>
            {theme === 'light' && (
              <span className="w-6 h-6 rounded-full bg-[#07318f] text-amber-300 flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onThemeChange('dark')}
            className={`min-h-[74px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
              theme === 'dark'
                ? 'border-amber-400 bg-blue-50/70 dark:bg-[#071c4a]'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-blue-600 dark:text-amber-300 shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {tShort(lang, 'डार्क मोड', 'Dark Mode')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tShort(lang, 'नेवी और गोल्ड', 'Midnight navy & gold')}
                </p>
              </div>
            </div>
            {theme === 'dark' && (
              <span className="w-6 h-6 rounded-full bg-amber-400 text-[#04194a] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Brand Accent Style Selector (Royal Gold vs Emerald Green) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'ब्रांड कलर स्टाइल', 'Color Style')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, 'अपने लोगो के अनुसार रॉयल गोल्ड या हरा रंग चुनें', 'Match your Hisab Book Pro logo with Royal Gold or Emerald Green')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onAccentChange('gold')}
            className={`min-h-[74px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
              accent === 'gold'
                ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/30'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex -space-x-1.5 shrink-0">
                <span className="w-6 h-6 rounded-full bg-[#07318f] ring-2 ring-white dark:ring-slate-900" />
                <span className="w-6 h-6 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {tShort(lang, 'रॉयल गोल्ड', 'Royal Gold')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {tShort(lang, 'नीला + गोल्ड', 'Logo theme')}
                </p>
              </div>
            </div>
            {accent === 'gold' && (
              <span className="w-6 h-6 rounded-full bg-amber-400 text-[#04194a] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onAccentChange('green')}
            className={`min-h-[74px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
              accent === 'green'
                ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-emerald-400'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex -space-x-1.5 shrink-0">
                <span className="w-6 h-6 rounded-full bg-blue-700 ring-2 ring-white dark:ring-slate-900" />
                <span className="w-6 h-6 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {tShort(lang, 'एमराल्ड ग्रीन', 'Emerald Green')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {tShort(lang, 'नीला + हरा', 'Blue & green')}
                </p>
              </div>
            </div>
            {accent === 'green' && (
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Language Selector */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'भाषा चुनें', 'App Language')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, 'अपनी पसंद की भाषा में हिसाब देखें', 'Choose English, Hindi, or Bilingual display')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLangChange(opt.id)}
                className={`min-h-[50px] px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Device Data & Backup */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'डेटा बैकअप और रीस्टोर', 'Device Data & Backup')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {t(
                lang,
                `सभी ${entries.length} रिकॉर्ड इस डिवाइस में स्थायी रूप से सेव हैं।`,
                `All ${entries.length} records are permanently stored on this device.`
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="min-h-[50px] px-4 rounded-xl bg-[#07318f] hover:bg-[#093aa8] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{tShort(lang, 'बैकअप डाउनलोड करें', 'Download JSON Backup')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[50px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{tShort(lang, 'बैकअप रीस्टोर करें', 'Restore Backup File')}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleData}
            className="min-h-[50px] px-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{tShort(lang, 'डेमो डेटा दोबारा भरें', 'Reload Sample Data')}</span>
          </button>

          <button
            type="button"
            onClick={onRequestClearAll}
            disabled={entries.length === 0}
            className="min-h-[50px] px-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{tShort(lang, 'सारा डेटा मिटाएं', 'Clear All Data')}</span>
          </button>
        </div>
      </section>

      <footer className="text-center text-xs text-slate-500 dark:text-slate-400 py-2">
        Hisab Book Pro · {tShort(lang, 'भारतीय आय-व्यय खाता बही', 'Indian Accounting & Income Manager')}
      </footer>
    </div>
  );
}
