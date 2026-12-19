import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Download,
  Lock,
  LogIn,
  Megaphone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  getCategoryById,
  type LanguageMode,
  type LedgerEntry,
} from '../types/ledger';
import {
  deleteEntryAsAdmin,
  fetchAllUsers,
  fetchGlobalAppConfig,
  fetchUserEntriesForAdmin,
  saveGlobalAppConfig,
  type AdminUserRecord,
} from '../utils/adminSync';
import { downloadCSV, formatINR, formatShortDate } from '../utils/format';
import { getCategoryLabel, getPaymentLabel, t, tShort } from '../utils/i18n';
import { CategoryIcon } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  authBusy: boolean;
  lang: LanguageMode;
  year: number;
  onSignIn: () => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

type EntryFilter = 'all' | 'income' | 'expense';

export function AdminView({
  user,
  isAdmin,
  authBusy,
  lang,
  year,
  onSignIn,
  onBack,
  onNotify,
}: AdminViewProps) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserUid, setSelectedUserUid] = useState<string | null>(null);

  const [selectedEntries, setSelectedEntries] = useState<LedgerEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [entryFilter, setEntryFilter] = useState<EntryFilter>('all');
  const [entryToDelete, setEntryToDelete] = useState<LedgerEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Global notice state
  const [noticeEnabled, setNoticeEnabled] = useState(false);
  const [noticeText, setNoticeText] = useState('');
  const [savingNotice, setSavingNotice] = useState(false);
  const [loadingError, setLoadingError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    setLoadingError(null);
    try {
      const [fetchedUsers, config] = await Promise.all([
        fetchAllUsers(100),
        fetchGlobalAppConfig(),
      ]);
      setUsers(fetchedUsers);
      if (config) {
        setNoticeEnabled(config.noticeEnabled);
        setNoticeText(config.noticeText);
      }
      setSelectedUserUid((prev) => {
        if (prev && fetchedUsers.some((u) => u.uid === prev)) return prev;
        return fetchedUsers[0]?.uid ?? null;
      });
    } catch (err) {
      console.error('Admin load error:', err);
      setLoadingError(
        t(lang, 'एडमिन डेटा लोड नहीं हो सका।', 'Could not load admin dashboard data.')
      );
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, lang]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const loadSelectedEntries = useCallback(
    async (targetUid: string | null) => {
      if (!isAdmin || !targetUid) {
        setSelectedEntries([]);
        return;
      }
      setLoadingEntries(true);
      try {
        const list = await fetchUserEntriesForAdmin(targetUid, 200);
        setSelectedEntries(list);
      } catch (err) {
        console.error('Admin entries load error:', err);
        onNotify(t(lang, 'यूज़र की एंट्री लोड नहीं हुईं', 'Could not load user entries'));
      } finally {
        setLoadingEntries(false);
      }
    },
    [isAdmin, lang, onNotify]
  );

  useEffect(() => {
    void loadSelectedEntries(selectedUserUid);
  }, [selectedUserUid, loadSelectedEntries]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const selectedUser = useMemo(
    () => users.find((u) => u.uid === selectedUserUid) ?? null,
    [users, selectedUserUid]
  );

  const yearStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let totalCount = selectedEntries.length;
    for (const e of selectedEntries) {
      if (e.year !== year) continue;
      if (e.type === 'income') income += e.amount;
      else expense += e.amount;
    }
    return {
      income,
      expense,
      balance: income - expense,
      totalCount,
    };
  }, [selectedEntries, year]);

  const visibleEntries = useMemo(() => {
    return selectedEntries.filter((e) => {
      if (entryFilter === 'income' && e.type !== 'income') return false;
      if (entryFilter === 'expense' && e.type !== 'expense') return false;
      return true;
    });
  }, [selectedEntries, entryFilter]);

  const handleSaveNotice = async () => {
    if (!user || !isAdmin) return;
    setSavingNotice(true);
    try {
      await saveGlobalAppConfig(user.uid, noticeEnabled, noticeText);
      onNotify(
        noticeEnabled
          ? t(lang, 'नोटिस सभी यूज़र्स के लिए लाइव हो गया!', 'Announcement published live!')
          : t(lang, 'नोटिस बैनर बंद कर दिया गया', 'Announcement banner disabled')
      );
    } catch (err) {
      console.error('Save notice failed:', err);
      onNotify(t(lang, 'नोटिस सेव नहीं हो सका', 'Could not save announcement'));
    } finally {
      setSavingNotice(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedUserUid || !entryToDelete) return;
    setDeleting(true);
    try {
      await deleteEntryAsAdmin(selectedUserUid, entryToDelete.id);
      setSelectedEntries((prev) => prev.filter((item) => item.id !== entryToDelete.id));
      onNotify(t(lang, 'एंट्री एडमिन द्वारा हटा दी गई', 'Entry deleted by admin'));
    } catch (err) {
      console.error('Admin delete failed:', err);
      onNotify(t(lang, 'एंट्री हटाने में समस्या आई', 'Could not delete entry'));
    } finally {
      setDeleting(false);
      setEntryToDelete(null);
    }
  };

  const handleExportSelectedCSV = () => {
    if (!selectedEntries.length) {
      onNotify(t(lang, 'एक्सपोर्ट करने के लिए कोई डेटा नहीं है', 'No records to export'));
      return;
    }
    const targetYear = selectedEntries[0]?.year || year;
    downloadCSV(selectedEntries, targetYear);
    onNotify(t(lang, 'यूज़र रिपोर्ट CSV डाउनलोड हो गई', 'User CSV report downloaded'));
  };

  // Locked screen for signed-out or non-admin users
  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{tShort(lang, 'वापस', 'Back')}</span>
        </button>

        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#07318f] text-amber-300 flex items-center justify-center mb-4 shadow-md">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {t(lang, 'एडमिन पैनल लॉक है', 'Admin Access Restricted')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            {user
              ? t(
                  lang,
                  `आपका अकाउंट (${user.email || 'Unknown'}) एडमिन के रूप में अधिकृत नहीं है। केवल वेरिफ़ाइड एडमिन ID से ही यह पैनल खुलता है।`,
                  `Your account (${user.email || 'Unknown'}) is not authorized as an admin. Sign in with the verified admin Gmail ID.`
                )
              : t(
                  lang,
                  'एडमिन पैनल खोलने के लिए कृपया अपनी वेरिफ़ाइड एडमिन Google ID से लॉगिन करें।',
                  'Please sign in with your verified admin Google ID to access the Admin Panel.'
                )}
          </p>

          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="mt-6 w-full min-h-[50px] px-5 rounded-2xl bg-[#07318f] hover:bg-[#093aa8] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-5 h-5 text-amber-300" />
              <span>
                {authBusy
                  ? tShort(lang, 'लॉगिन हो रहा है...', 'Signing in...')
                  : t(lang, 'Google ID से लॉगिन करें', 'Sign in with Google')}
              </span>
            </button>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#062770] via-[#0838a3] to-[#04194a] border border-amber-400/45 text-white p-5 sm:p-6 shadow-lg shadow-blue-950/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#04194a] flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
                {tShort(lang, 'एडमिन पैनल', 'Admin Panel')}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 truncate">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadDashboard();
              void loadSelectedEntries(selectedUserUid);
            }}
            disabled={loadingUsers || loadingEntries}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#04194a] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
            <span>{tShort(lang, 'रिफ्रेश', 'Refresh')}</span>
          </button>
        </div>
      </section>

      {loadingError && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
          {loadingError}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tShort(lang, 'कुल यूज़र्स', 'Total Users')}
            </span>
            <Users className="w-4 h-4 text-[#07318f] dark:text-amber-300" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {users.length}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tShort(lang, 'यूज़र एंट्री', 'User Entries')}
            </span>
            <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {yearStats.totalCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tShort(lang, `${year} आय`, `${year} Income`)}
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums truncate">
            {formatINR(yearStats.income)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tShort(lang, `${year} बैलेंस`, `${year} Balance`)}
            </span>
            <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p
            className={`text-xl sm:text-2xl font-extrabold tabular-nums truncate ${
              yearStats.balance >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatINR(yearStats.balance)}
          </p>
        </div>
      </section>

      {/* Live App Announcement Banner Editor */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'लाइव ऐप नोटिस बैनर', 'Live App Announcement')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                  lang,
                  'सभी यूज़र्स के होम स्क्रीन पर तुरंत सूचना दिखाएं',
                  'Show a live notice banner at the top of the app for all users'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={noticeEnabled}
            onClick={() => setNoticeEnabled((prev) => !prev)}
            className={`min-h-[44px] px-4 rounded-xl border text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              noticeEnabled
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                noticeEnabled ? 'bg-white' : 'bg-slate-400'
              }`}
            />
            <span>
              {noticeEnabled
                ? tShort(lang, 'नोटिस चालू', 'Notice ON')
                : tShort(lang, 'नोटिस बंद', 'Notice OFF')}
            </span>
          </button>
        </div>

        <textarea
          value={noticeText}
          onChange={(e) => setNoticeText(e.target.value.slice(0, 240))}
          maxLength={240}
          rows={2}
          placeholder={t(
            lang,
            'उदाहरण: आज शाम 8 बजे से नया अपडेट उपलब्ध होगा...',
            'Example: New daily income backup update available today...'
          )}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#07318f] dark:focus:ring-amber-400 resize-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {noticeText.length}/240
          </span>
          <button
            type="button"
            onClick={() => void handleSaveNotice()}
            disabled={savingNotice}
            className="min-h-[44px] px-5 rounded-xl bg-[#07318f] hover:bg-[#093aa8] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Megaphone className="w-4 h-4 text-amber-300" />
            <span>
              {savingNotice
                ? tShort(lang, 'सेव हो रहा है...', 'Publishing...')
                : tShort(lang, 'नोटिस पब्लिश करें', 'Publish Notice')}
            </span>
          </button>
        </div>
      </section>

      {/* Users Directory + Selected User Ledger Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Registered Users Directory */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#07318f] dark:text-amber-300" />
              <span>{tShort(lang, 'रजिस्टर्ड यूज़र्स', 'Registered Users')}</span>
            </h2>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredUsers.length}
            </span>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={tShort(lang, 'नाम या ईमेल खोजें...', 'Search name or email...')}
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#07318f] dark:focus:ring-amber-400"
            />
          </div>

          {loadingUsers ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, 'यूज़र्स लोड हो रहे हैं...', 'Loading users...')}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, 'कोई यूज़र नहीं मिला', 'No matching users found')}
            </div>
          ) : (
            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              {filteredUsers.map((u) => {
                const active = u.uid === selectedUserUid;
                return (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => setSelectedUserUid(u.uid)}
                    className={`w-full min-h-[60px] p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'border-[#07318f] dark:border-amber-400 bg-blue-50/80 dark:bg-[#071c4a]'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-blue-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="w-9 h-9 rounded-full bg-[#07318f] text-amber-300 text-sm font-extrabold flex items-center justify-center shrink-0">
                      {(u.displayName || u.email || 'U').slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {u.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {u.email || u.uid}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Selected User Ledger Inspector */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {selectedUser
                  ? `${selectedUser.displayName}`
                  : tShort(lang, 'यूज़र खाता बही', 'Ledger Inspector')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {selectedUser?.email ||
                  t(lang, 'देखने के लिए किसी यूज़र को चुनें', 'Select a user from the list to inspect records')}
              </p>
            </div>

            {selectedUser && (
              <button
                type="button"
                onClick={handleExportSelectedCSV}
                disabled={selectedEntries.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>{tShort(lang, 'CSV एक्सपोर्ट', 'Export CSV')}</span>
              </button>
            )}
          </div>

          {selectedUser && (
            <>
              <div className="grid grid-cols-3 gap-2.5 mb-4">
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-900 px-3 py-2.5">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    {tShort(lang, 'आय', 'Income')} ({year})
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums truncate">
                    {formatINR(yearStats.income)}
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200/70 dark:border-rose-900 px-3 py-2.5">
                  <p className="text-[11px] font-bold text-rose-700 dark:text-rose-400">
                    {tShort(lang, 'खर्च', 'Expense')} ({year})
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-rose-800 dark:text-rose-300 tabular-nums truncate">
                    {formatINR(yearStats.expense)}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/70 dark:border-blue-900 px-3 py-2.5">
                  <p className="text-[11px] font-bold text-[#07318f] dark:text-amber-300">
                    {tShort(lang, 'बैलेंस', 'Balance')} ({year})
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
                    {formatINR(yearStats.balance)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                {(
                  [
                    { id: 'all', label: tShort(lang, 'सभी', 'All') },
                    { id: 'income', label: tShort(lang, 'आय', 'Income') },
                    { id: 'expense', label: tShort(lang, 'खर्च', 'Expense') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEntryFilter(tab.id)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      entryFilter === tab.id
                        ? 'bg-[#07318f] border-[#07318f] text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {loadingEntries ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, 'एंट्री लोड हो रही हैं...', 'Loading user entries...')}
            </div>
          ) : !selectedUser ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, 'कोई यूज़र चुना नहीं गया है', 'No user selected')}
            </div>
          ) : visibleEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, 'इस यूज़र की कोई एंट्री नहीं मिली', 'No entries found for this user')}
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {visibleEntries.map((entry) => {
                const cat = getCategoryById(entry.category);
                const isIncome = entry.type === 'income';
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 px-3 py-2.5 flex items-center gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <CategoryIcon categoryId={entry.category} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {getCategoryLabel(cat, entry.category, lang)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {formatShortDate(entry.date)} · {getPaymentLabel(entry.paymentMode, lang)}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                          isIncome
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatINR(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEntryToDelete(entry)}
                        aria-label="Delete entry"
                        className="min-w-[38px] min-h-[38px] rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={entryToDelete !== null}
        title={t(lang, 'यूज़र की एंट्री हटाएं?', 'Delete user entry?')}
        message={t(
          lang,
          'यह एंट्री इस यूज़र के क्लाउड खाते से स्थायी रूप से हट जाएगी।',
          'This record will be permanently removed from this user’s cloud ledger.'
        )}
        confirmLabel={deleting ? tShort(lang, 'हटा रहा है...', 'Deleting...') : tShort(lang, 'हटाएं', 'Delete')}
        cancelLabel={tShort(lang, 'रद्द करें', 'Cancel')}
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setEntryToDelete(null);
        }}
      />
    </div>
  );
}
