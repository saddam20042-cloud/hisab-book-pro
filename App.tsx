import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  FileText,
  Home,
  Info,
  LogIn,
  Megaphone,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  BRAND_LOGO_URL,
  type AccentTheme,
  type EntryType,
  type LanguageMode,
  type LedgerEntry,
  type NavTab,
  type PaymentMode,
  type ThemeMode,
} from './types/ledger';
import { computeMonthlySummaries, getTodayISO } from './utils/format';
import { t, tShort } from './utils/i18n';
import {
  batchImportCloudEntries,
  clearAllCloudEntries,
  createCloudEntry,
  deleteCloudEntry,
  ensureUserProfile,
  subscribeUserEntries,
  updateCloudEntry,
  updateUserPreference,
} from './utils/firestoreSync';
import {
  buildSampleEntries,
  generateId,
  hasInitialized,
  loadAccentTheme,
  loadEntries,
  loadLanguage,
  loadTheme,
  markInitialized,
  parseBackupFile,
  saveAccentTheme,
  saveEntries,
  saveLanguage,
  saveTheme,
} from './utils/storage';
import {
  checkIsAdminUser,
  subscribeGlobalAppConfig,
  type GlobalAppConfig,
} from './utils/adminSync';
import { AdminView } from './components/AdminView';
import {
  InfoOverlays,
  SideMenuOverlay,
  type OverlayModal,
} from './components/AppOverlays';
import { ChartsView } from './components/ChartsView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { EntrySheet } from './components/EntrySheet';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';

const NAV_ITEMS: { id: NavTab; hi: string; en: string; icon: typeof Wallet }[] = [
  { id: 'balance', hi: 'बैलेंस', en: 'Balance', icon: Wallet },
  { id: 'reports', hi: 'रिपोर्ट', en: 'Reports', icon: FileText },
  { id: 'chart', hi: 'चार्ट', en: 'Chart', icon: BarChart3 },
  { id: 'settings', hi: 'सेटिंग्स', en: 'Settings', icon: Settings },
];

export default function App() {
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();

  const [localEntries, setLocalEntries] = useState<LedgerEntry[]>(() => {
    const existing = loadEntries();
    if (!hasInitialized() && existing.length === 0) {
      const seeded = buildSampleEntries(currentYear);
      saveEntries(seeded);
      markInitialized();
      return seeded;
    }
    if (!hasInitialized()) {
      markInitialized();
    }
    return existing;
  });
  const [cloudEntries, setCloudEntries] = useState<LedgerEntry[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [globalNotice, setGlobalNotice] = useState<GlobalAppConfig | null>(null);
  const [dismissedNoticeAt, setDismissedNoticeAt] = useState<number | null>(null);

  const [lang, setLang] = useState<LanguageMode>(() => loadLanguage());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [accent, setAccent] = useState<AccentTheme>(() => loadAccentTheme());
  const [activeTab, setActiveTab] = useState<NavTab>('balance');
  const [year, setYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());

  // Entry sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetType, setSheetType] = useState<EntryType>('income');
  const [sheetMonth, setSheetMonth] = useState<number>(now.getMonth());
  const [sheetDate, setSheetDate] = useState<string | undefined>(undefined);
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);

  // Confirm dialogs
  const [entryToDelete, setEntryToDelete] = useState<LedgerEntry | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Splash, Menu & Info Overlays
  const [showSplash, setShowSplash] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overlayModal, setOverlayModal] = useState<OverlayModal>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudEntries([]);
        setCloudReady(false);
        setIsAdmin(false);
        setActiveTab((prev) => (prev === 'admin' ? 'balance' : prev));
      }
    });
    return unsubscribe;
  }, []);

  // Verify admin authorization for signed-in user
  useEffect(() => {
    if (!authReady || !user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    void checkIsAdminUser(user.uid, user.email, user.emailVerified).then((ok) => {
      if (active) setIsAdmin(ok);
    });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Subscribe to global non-PII announcement banner from /appConfig/global
  useEffect(() => {
    const unsub = subscribeGlobalAppConfig((cfg) => {
      setGlobalNotice(cfg);
    });
    return unsub;
  }, []);

  // Sync user profile & subscribe to live cloud entries when authenticated
  const userUid = user?.uid ?? null;
  const userEmail = user?.email ?? null;
  const userDisplayName = user?.displayName ?? null;
  const initialPrefsRef = useRef({ theme, accent, lang });

  useEffect(() => {
    if (!authReady || !userUid) return;
    let active = true;
    let unsubEntries: (() => void) | null = null;

    (async () => {
      try {
        const cloudPrefs = await ensureUserProfile(
          userUid,
          userDisplayName,
          userEmail,
          initialPrefsRef.current
        );
        if (!active) return;
        setTheme(cloudPrefs.theme);
        setAccent(cloudPrefs.accent);
        setLang(cloudPrefs.lang);

        unsubEntries = subscribeUserEntries(
          userUid,
          (items) => {
            if (!active) return;
            setCloudEntries(items);
            setCloudReady(true);
          },
          () => {
            if (!active) return;
            showToast(t(initialPrefsRef.current.lang, 'डेटा सिंक में समस्या आई', 'Could not sync cloud data'));
          }
        );
      } catch (err) {
        if (!active) return;
        console.error('Failed to initialize cloud user profile:', err);
        showToast(t(initialPrefsRef.current.lang, 'अकाउंट सिंक शुरू नहीं हो सका', 'Could not connect to cloud account'));
      }
    })();

    return () => {
      active = false;
      if (unsubEntries) unsubEntries();
    };
  }, [authReady, userUid, userDisplayName, userEmail, showToast]);

  // Active entries source: cloud when signed in & ready, local otherwise
  const entries = user ? cloudEntries : localEntries;

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist local entries when signed out
  useEffect(() => {
    saveEntries(localEntries);
  }, [localEntries]);

  useEffect(() => {
    saveLanguage(lang);
  }, [lang]);

  useEffect(() => {
    saveAccentTheme(accent);
  }, [accent]);

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    if (userUid && cloudReady) {
      void updateUserPreference(userUid, { theme: nextTheme });
    }
  };

  const handleAccentChange = (nextAccent: AccentTheme) => {
    setAccent(nextAccent);
    if (userUid && cloudReady) {
      void updateUserPreference(userUid, { accent: nextAccent });
    }
  };

  const handleLangChange = (nextLang: LanguageMode) => {
    setLang(nextLang);
    if (userUid && cloudReady) {
      void updateUserPreference(userUid, { lang: nextLang });
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(t(lang, 'Google ID से लॉगिन सफल!', 'Signed in with Google!'));
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      showToast(t(lang, 'लॉगिन पूरा नहीं हुआ, दोबारा कोशिश करें', 'Sign-in cancelled or failed'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast(t(lang, 'आप सफलतापूर्वक लॉगआउट हो गए', 'Signed out successfully'));
    } catch (error) {
      console.error('Sign-out failed:', error);
      showToast(t(lang, 'लॉगआउट नहीं हो सका', 'Could not sign out'));
    } finally {
      setAuthBusy(false);
    }
  };

  const summaries = useMemo(
    () => computeMonthlySummaries(entries, year),
    [entries, year]
  );

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    const [yStr, mStr] = nextDate.split('-');
    const nextYear = Number(yStr);
    const nextMonth = Number(mStr) - 1;
    if (Number.isFinite(nextYear) && nextYear >= 1970 && nextYear <= 2100) {
      setYear(nextYear);
    }
    if (Number.isFinite(nextMonth) && nextMonth >= 0 && nextMonth <= 11) {
      setSelectedMonth(nextMonth);
    }
  };

  const openAddSheet = (type: EntryType, month?: number, exactDate?: string) => {
    setEditingEntry(null);
    setSheetType(type);
    setSheetMonth(month ?? selectedMonth);
    setSheetDate(exactDate);
    setSheetOpen(true);
  };

  const openEditSheet = (entry: LedgerEntry) => {
    setEditingEntry(entry);
    setSheetType(entry.type);
    setSheetMonth(entry.month);
    setSheetOpen(true);
  };

  const handleSaveEntry = async (data: {
    id?: string;
    type: EntryType;
    amount: number;
    category: string;
    note: string;
    date: string;
    paymentMode: PaymentMode;
  }) => {
    const [yStr, mStr] = data.date.split('-');
    const entryYear = Number(yStr) || year;
    const entryMonth = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
    const timestamp = Date.now();

    const targetEntry: LedgerEntry = {
      id: data.id || generateId(),
      type: data.type,
      amount: data.amount,
      category: data.category,
      note: data.note,
      date: data.date,
      year: entryYear,
      month: entryMonth,
      paymentMode: data.paymentMode,
      createdAt: editingEntry?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };

    if (userUid) {
      try {
        if (data.id) {
          await updateCloudEntry(userUid, targetEntry);
          showToast(t(lang, 'एंट्री अपडेट हो गई', 'Entry updated in cloud'));
        } else {
          await createCloudEntry(userUid, targetEntry);
          showToast(
            data.type === 'income'
              ? t(lang, 'आय क्लाउड में सेव हो गई', 'Income saved to cloud')
              : t(lang, 'खर्च क्लाउड में सेव हो गया', 'Expense saved to cloud')
          );
        }
      } catch (err) {
        console.error('Failed saving cloud entry:', err);
        showToast(t(lang, 'सेव नहीं हो सका, दोबारा कोशिश करें', 'Could not save entry to cloud'));
        return;
      }
    } else {
      if (data.id) {
        setLocalEntries((prev) =>
          prev.map((item) => (item.id === data.id ? targetEntry : item))
        );
        showToast(t(lang, 'एंट्री अपडेट हो गई', 'Entry updated'));
      } else {
        setLocalEntries((prev) => [targetEntry, ...prev]);
        showToast(
          data.type === 'income'
            ? t(lang, 'आय सेव हो गई', 'Income saved')
            : t(lang, 'खर्च सेव हो गया', 'Expense saved')
        );
      }
    }

    setYear(entryYear);
    setSelectedMonth(entryMonth);
    setSelectedDate(data.date);
    setSheetOpen(false);
    setSheetDate(undefined);
    setEditingEntry(null);
  };

  const handleConfirmDeleteEntry = async () => {
    if (!entryToDelete) return;
    if (userUid) {
      try {
        await deleteCloudEntry(userUid, entryToDelete.id);
        showToast(t(lang, 'एंट्री हटा दी गई', 'Entry deleted from cloud'));
      } catch (err) {
        console.error('Failed deleting cloud entry:', err);
        showToast(t(lang, 'एंट्री हट नहीं सकी', 'Could not delete entry'));
        return;
      }
    } else {
      setLocalEntries((prev) => prev.filter((item) => item.id !== entryToDelete.id));
      showToast(t(lang, 'एंट्री हटा दी गई', 'Entry deleted'));
    }
    setEntryToDelete(null);
    setSheetOpen(false);
    setEditingEntry(null);
  };

  const handleLoadSampleData = async () => {
    const sample = buildSampleEntries(year);
    if (userUid) {
      try {
        await batchImportCloudEntries(userUid, sample);
        showToast(
          t(lang, `${year} का डेमो डेटा क्लाउड में जुड़ गया`, `Loaded sample data for ${year}`)
        );
      } catch (err) {
        console.error('Sample data cloud load failed:', err);
        showToast(t(lang, 'डेमो डेटा लोड नहीं हो सका', 'Could not load sample data'));
      }
    } else {
      setLocalEntries((prev) => {
        const otherYears = prev.filter((e) => e.year !== year);
        return [...otherYears, ...sample];
      });
      showToast(
        t(lang, `${year} का डेमो डेटा जुड़ गया`, `Loaded sample data for ${year}`)
      );
    }
  };

  const handleImportBackup = async (rawText: string) => {
    const restored = parseBackupFile(rawText);
    if (!restored || restored.length === 0) {
      showToast(t(lang, 'गलत या खाली बैकअप फ़ाइल', 'Invalid or empty backup file'));
      return;
    }
    if (userUid) {
      try {
        await batchImportCloudEntries(userUid, restored);
        showToast(
          t(lang, `${restored.length} रिकॉर्ड क्लाउड में वापस आ गए`, `Synced ${restored.length} records to cloud`)
        );
      } catch (err) {
        console.error('Cloud restore failed:', err);
        showToast(t(lang, 'बैकअप सिंक नहीं हो सका', 'Could not restore backup to cloud'));
      }
    } else {
      setLocalEntries(restored);
      showToast(
        t(lang, `${restored.length} रिकॉर्ड वापस आ गए`, `Restored ${restored.length} records`)
      );
    }
  };

  const handleConfirmClearAll = async () => {
    if (userUid) {
      try {
        await clearAllCloudEntries(userUid, cloudEntries);
        showToast(t(lang, 'सारा क्लाउड डेटा मिटा दिया गया', 'All cloud records cleared'));
      } catch (err) {
        console.error('Cloud clear failed:', err);
        showToast(t(lang, 'डेटा साफ नहीं हो सका', 'Could not clear cloud data'));
      }
    } else {
      setLocalEntries([]);
      showToast(t(lang, 'सारा डेटा मिटा दिया गया', 'All data cleared'));
    }
    setConfirmClearAll(false);
  };

  const handleNavigateTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    handleThemeChange(theme === 'light' ? 'dark' : 'light');
  };

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: 'My Hisab Book Pro',
      text: 'Apne Hisab Par Puri Nazar — Daily, Monthly & Yearly Income/Expense Tracker!',
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareData.title} - ${shareData.text} ${shareUrl}`);
        showToast(t(lang, 'ऐप लिंक कॉपी हो गया! अब शेयर करें', 'App link copied to share!'));
      } else {
        showToast(t(lang, 'शेयर करने के लिए ब्राउज़र मेनू उपयोग करें', 'Use browser menu to share link'));
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const hasUnreadNotice = Boolean(
    globalNotice?.noticeEnabled &&
      globalNotice.noticeText.trim().length > 0 &&
      dismissedNoticeAt !== globalNotice.updatedAt
  );

  const handleBellClick = () => {
    if (globalNotice?.noticeEnabled && globalNotice.noticeText.trim().length > 0) {
      setDismissedNoticeAt(null);
      showToast(t(lang, 'नया नोटिस ऊपर दिखाया गया है', 'Showing latest announcement above'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showToast(t(lang, 'अभी कोई नई सूचना नहीं है', 'No new notifications right now'));
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-sky-200/75 via-sky-50 to-blue-100/90 dark:bg-none dark:bg-[#060e20] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 z-30 no-print">
        <div className="h-18 px-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-[#062770] to-[#0838a3] text-white">
          <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 ring-2 ring-amber-400/90 shadow-sm bg-[#04194a]">
            <img
              src={BRAND_LOGO_URL}
              alt="Hisab Book Pro"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
            Hisab <span className="text-amber-300">Book Pro</span>
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? accent === 'gold'
                      ? 'bg-[#07318f] text-amber-300 shadow-sm'
                      : 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">
                  {lang === 'bi' ? `${item.hi} · ${item.en}` : lang === 'hi' ? item.hi : item.en}
                </span>
              </button>
            );
          })}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNavigateTab('admin')}
              className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap mt-2 border ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-[#062770] to-[#0838a3] text-amber-300 border-amber-400/50 shadow-sm'
                  : 'border-amber-300/60 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 text-[#07318f] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50'
              }`}
            >
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span className="truncate">
                {lang === 'bi' ? 'एडमिन · Admin' : lang === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}
              </span>
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          {user ? (
            <button
              type="button"
              onClick={() => handleNavigateTab('settings')}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-left hover:border-blue-400 transition-colors cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#07318f] text-amber-300 text-xs font-bold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user.displayName || 'Account'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authBusy}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07318f] hover:bg-[#093aa8] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{authBusy ? 'Signing in...' : tShort(lang, 'Google लॉगिन', 'Sign in with Google')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openAddSheet('income', selectedMonth)}
            className={`w-full min-h-[46px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
              accent === 'gold'
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-[#04194a]'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
            <span>{tShort(lang, 'आय जोड़ें', 'Add Income')}</span>
          </button>

          <button
            type="button"
            onClick={() => openAddSheet('expense', selectedMonth)}
            className="w-full min-h-[46px] px-4 rounded-xl bg-blue-50 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 border border-blue-200 dark:border-slate-700 text-blue-900 dark:text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{tShort(lang, 'खर्च जोड़ें', 'Add Expense')}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>{tShort(lang, 'लाइट मोड', 'Light Theme')}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-blue-700" />
                <span>{tShort(lang, 'डार्क मोड', 'Dark Theme')}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Top Header matching screenshot: Circular Menu | Logo + Tagline | Notification Bell */}
      <header className="lg:hidden sticky top-0 z-30 h-[64px] px-3 bg-gradient-to-r from-[#041f66] via-[#0737ab] to-[#042473] border-b border-amber-400/50 text-white flex items-center justify-between gap-2 no-print shadow-md shadow-blue-950/25">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="w-10 h-10 rounded-full bg-[#03174a]/90 border border-sky-300/40 flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer shrink-0 shadow-inner"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleNavigateTab('balance')}
          className="flex items-center gap-2 min-w-0 cursor-pointer"
        >
          <span className="w-9 h-9 rounded-xl overflow-hidden shrink-0 ring-2 ring-amber-400 bg-[#04194a] shadow-sm">
            <img
              src={BRAND_LOGO_URL}
              alt="Hisab Book Pro"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </span>
          <div className="min-w-0 text-left leading-tight">
            <p className="text-[15px] font-extrabold tracking-tight text-white truncate whitespace-nowrap">
              Hisab Book <span className="text-amber-300 italic">Pro</span>
            </p>
            <p className="text-[10px] font-semibold text-blue-100/95 truncate whitespace-nowrap">
              Apne Hisab Par Puri Nazar
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleBellClick}
          aria-label="Notifications"
          className="relative w-10 h-10 rounded-full bg-[#03174a]/75 border border-sky-300/35 flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer shrink-0"
        >
          <Bell className="w-5 h-5 fill-white/95" />
          {hasUnreadNotice && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 border-2 border-[#062770] text-[10px] font-extrabold text-white flex items-center justify-center leading-none">
              1
            </span>
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-7">
          {globalNotice?.noticeEnabled &&
            globalNotice.noticeText.trim().length > 0 &&
            dismissedNoticeAt !== globalNotice.updatedAt && (
              <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#062770] to-[#0838a3] border border-amber-400/50 text-white px-4 py-3 flex items-start gap-3 shadow-sm">
                <Megaphone className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm font-semibold leading-snug flex-1 min-w-0 break-words">
                  {globalNotice.noticeText}
                </p>
                <button
                  type="button"
                  onClick={() => setDismissedNoticeAt(globalNotice.updatedAt)}
                  aria-label="Dismiss notice"
                  className="min-w-[32px] min-h-[32px] rounded-lg hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4 text-blue-100" />
                </button>
              </div>
            )}

          {user && !cloudReady && (
            <div className="mb-4 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-4 py-2.5 text-xs font-semibold text-blue-900 dark:text-blue-200">
              {t(lang, 'आपकी Gmail ID से हिसाब लोड हो रहा है...', 'Syncing your records from Google Cloud...')}
            </div>
          )}

          {activeTab === 'balance' && (
            <DashboardView
              year={year}
              selectedMonth={selectedMonth}
              selectedDate={selectedDate}
              entries={entries}
              summaries={summaries}
              lang={lang}
              theme={theme}
              accent={accent}
              onYearChange={setYear}
              onMonthChange={setSelectedMonth}
              onDateChange={handleDateChange}
              onAddEntry={openAddSheet}
              onEditEntry={openEditSheet}
              onDeleteEntry={(entry) => setEntryToDelete(entry)}
              onNavigateTab={handleNavigateTab}
              onOpenModal={setOverlayModal}
              onShare={() => void handleShareApp()}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              year={year}
              selectedMonth={selectedMonth}
              entries={entries}
              summaries={summaries}
              lang={lang}
              onYearChange={setYear}
              onMonthChange={setSelectedMonth}
              onAddEntry={openAddSheet}
              onEditEntry={openEditSheet}
              onDeleteEntry={(entry) => setEntryToDelete(entry)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'chart' && (
            <ChartsView
              year={year}
              selectedMonth={selectedMonth}
              entries={entries}
              summaries={summaries}
              lang={lang}
              theme={theme}
              onYearChange={setYear}
              onMonthChange={setSelectedMonth}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              theme={theme}
              accent={accent}
              lang={lang}
              entries={entries}
              user={user}
              authBusy={authBusy}
              isAdmin={isAdmin}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onOpenAdmin={() => handleNavigateTab('admin')}
              onThemeChange={handleThemeChange}
              onAccentChange={handleAccentChange}
              onLangChange={handleLangChange}
              onImportBackup={handleImportBackup}
              onLoadSampleData={handleLoadSampleData}
              onRequestClearAll={() => setConfirmClearAll(true)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView
              user={user}
              isAdmin={isAdmin}
              authBusy={authBusy}
              lang={lang}
              year={year}
              onSignIn={handleSignIn}
              onBack={() => handleNavigateTab('settings')}
              onNotify={showToast}
            />
          )}
          {/* Subtle Creator Credit */}
          <p className="mt-6 text-center text-[11px] font-semibold tracking-wider text-slate-500/80 dark:text-slate-400/80 no-print">
            My Hisab Book Pro · Created by <span className="text-[#07318f] dark:text-amber-300 font-bold">Saddam</span>
          </p>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar matching screenshot: Royal Blue + Gold Accent (Home | Report | Settings | About) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-b from-[#0737ab] via-[#052678] to-[#031a52] border-t-2 border-amber-400/90 rounded-t-3xl shadow-[0_-8px_24px_rgba(4,25,74,0.28)] pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-16 px-2">
          {(
            [
              { id: 'balance', label: tShort(lang, 'होम', 'Home'), icon: Home, active: activeTab === 'balance', onClick: () => handleNavigateTab('balance') },
              { id: 'reports', label: tShort(lang, 'रिपोर्ट', 'Report'), icon: BarChart3, active: activeTab === 'reports' || activeTab === 'chart', onClick: () => handleNavigateTab('reports') },
              { id: 'settings', label: tShort(lang, 'सेटिंग्स', 'Settings'), icon: Settings, active: activeTab === 'settings' || activeTab === 'admin', onClick: () => handleNavigateTab('settings') },
              { id: 'about', label: tShort(lang, 'परिचय', 'About'), icon: Info, active: overlayModal === 'about', onClick: () => setOverlayModal('about') },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors cursor-pointer ${
                  item.active ? 'text-amber-300' : 'text-blue-100/90 hover:text-white'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={item.active ? 2.6 : 2} />
                <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
                {item.active && (
                  <span className="absolute bottom-1 w-10 h-0.5 rounded-full bg-amber-300" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Side Menu Drawer */}
      <SideMenuOverlay
        open={menuOpen}
        activeTab={activeTab}
        user={user}
        isAdmin={isAdmin}
        authBusy={authBusy}
        theme={theme}
        lang={lang}
        onClose={() => setMenuOpen(false)}
        onNavigateTab={handleNavigateTab}
        onOpenModal={setOverlayModal}
        onShare={() => void handleShareApp()}
        onToggleTheme={toggleTheme}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {/* Info Modals: Customer Help, Rate Us & About */}
      <InfoOverlays
        modal={overlayModal}
        lang={lang}
        onClose={() => setOverlayModal(null)}
        onNotify={showToast}
      />

      {/* Add / Edit Entry Bottom Sheet */}
      <EntrySheet
        open={sheetOpen}
        initialType={sheetType}
        editingEntry={editingEntry}
        defaultYear={year}
        defaultMonth={sheetMonth}
        defaultDate={sheetDate}
        lang={lang}
        onClose={() => {
          setSheetOpen(false);
          setSheetDate(undefined);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        onRequestDelete={(entry) => setEntryToDelete(entry)}
      />

      {/* Delete Entry Confirm Dialog */}
      <ConfirmDialog
        open={entryToDelete !== null}
        title={t(lang, 'एंट्री हटाएं?', 'Delete this entry?')}
        message={t(
          lang,
          'यह एंट्री आपके हिसाब से स्थायी रूप से हट जाएगी और कुल योग अपने-आप बदल जाएगा।',
          'This record will be permanently removed and your totals will update automatically.'
        )}
        confirmLabel={tShort(lang, 'हटाएं', 'Delete')}
        cancelLabel={tShort(lang, 'रद्द करें', 'Cancel')}
        destructive
        onConfirm={handleConfirmDeleteEntry}
        onCancel={() => setEntryToDelete(null)}
      />

      {/* Clear All Data Confirm Dialog */}
      <ConfirmDialog
        open={confirmClearAll}
        title={t(lang, 'सारा डेटा मिटाएं?', 'Clear all records?')}
        message={
          user
            ? t(
                lang,
                'इससे आपके Google अकाउंट में सेव सभी आय और खर्च की एंट्री स्थायी रूप से हट जाएंगी। पहले बैकअप डाउनलोड करना बेहतर है।',
                'This permanently deletes every income and expense record stored in your Google account. Download a backup first if needed.'
              )
            : t(
                lang,
                'इससे सभी वर्षों की आय और खर्च की एंट्री स्थायी रूप से हट जाएंगी। पहले बैकअप डाउनलोड करना बेहतर है।',
                'This permanently deletes every income and expense record on this device. Download a backup first if needed.'
              )
        }
        confirmLabel={tShort(lang, 'सब मिटाएं', 'Clear All')}
        cancelLabel={tShort(lang, 'रद्द करें', 'Cancel')}
        destructive
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAll(false)}
      />

      {/* Non-blocking Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold shadow-lg flex items-center gap-2 whitespace-nowrap max-w-[92vw] animate-toast-in no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
