import { useState } from 'react';
import {
  BarChart3,
  Check,
  FileText,
  Headphones,
  Home,
  Info,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  Settings,
  Share2,
  ShieldCheck,
  Star,
  Sun,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BRAND_LOGO_URL,
  type LanguageMode,
  type NavTab,
  type ThemeMode,
} from '../types/ledger';
import { t, tShort } from '../utils/i18n';

export type OverlayModal = 'help' | 'rate' | 'about' | null;

interface SideMenuProps {
  open: boolean;
  activeTab: NavTab;
  user: User | null;
  isAdmin: boolean;
  authBusy: boolean;
  theme: ThemeMode;
  lang: LanguageMode;
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenModal: (modal: OverlayModal) => void;
  onShare: () => void;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function SideMenuOverlay({
  open,
  activeTab,
  user,
  isAdmin,
  authBusy,
  theme,
  lang,
  onClose,
  onNavigateTab,
  onOpenModal,
  onShare,
  onToggleTheme,
  onSignIn,
  onSignOut,
}: SideMenuProps) {
  if (!open) return null;

  const items = [
    { id: 'home', label: tShort(lang, 'होम', 'Home'), icon: Home, onClick: () => { onNavigateTab('balance'); onClose(); }, active: activeTab === 'balance' },
    { id: 'report', label: tShort(lang, 'मासिक रिपोर्ट', 'Monthly Report'), icon: FileText, onClick: () => { onNavigateTab('reports'); onClose(); }, active: activeTab === 'reports' },
    { id: 'chart', label: tShort(lang, 'चार्ट और ग्राफ़', 'View Charts'), icon: BarChart3, onClick: () => { onNavigateTab('chart'); onClose(); }, active: activeTab === 'chart' },
    { id: 'settings', label: tShort(lang, 'सेटिंग्स', 'Settings'), icon: Settings, onClick: () => { onNavigateTab('settings'); onClose(); }, active: activeTab === 'settings' },
    ...(isAdmin
      ? [{ id: 'admin', label: tShort(lang, 'एडमिन पैनल', 'Admin Panel'), icon: ShieldCheck, onClick: () => { onNavigateTab('admin'); onClose(); }, active: activeTab === 'admin' }]
      : []),
    { id: 'share', label: tShort(lang, 'ऐप शेयर करें', 'Share App'), icon: Share2, onClick: () => { onShare(); onClose(); }, active: false },
    { id: 'help', label: tShort(lang, 'मदद / सहायता', 'Customer Help'), icon: Headphones, onClick: () => { onOpenModal('help'); onClose(); }, active: false },
    { id: 'rate', label: tShort(lang, 'रेटिंग दें', 'Rate Us'), icon: Star, onClick: () => { onOpenModal('rate'); onClose(); }, active: false },
    { id: 'about', label: tShort(lang, 'ऐप के बारे में', 'About App'), icon: Info, onClick: () => { onOpenModal('about'); onClose(); }, active: false },
  ];

  return (
    <div className="fixed inset-0 z-50 flex no-print">
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] animate-backdrop-in"
        onClick={onClose}
      />
      <aside className="relative w-72 max-w-[82vw] h-full bg-gradient-to-b from-[#062770] via-[#07318f] to-[#04194a] text-white shadow-2xl flex flex-col justify-between overflow-y-auto animate-modal-in">
        <div>
          {/* Top Brand Header */}
          <div className="p-5 border-b border-white/15 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden ring-2 ring-amber-400 shrink-0 bg-[#04194a]">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Hisab Book Pro"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-base font-extrabold tracking-tight text-white truncate">
                  Hisab Book <span className="text-amber-300 italic">Pro</span>
                </p>
                <p className="text-[11px] text-blue-200 truncate">
                  Apne Hisab Par Puri Nazar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="min-w-[38px] min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Account Box */}
          <div className="p-4 border-b border-white/10">
            {user ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-amber-300 shrink-0"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-amber-400 text-[#04194a] text-sm font-extrabold flex items-center justify-center shrink-0">
                      {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {user.displayName || 'Account'}
                    </p>
                    <p className="text-[11px] text-blue-200 truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  aria-label="Sign out"
                  className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4 text-amber-200" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSignIn();
                  onClose();
                }}
                disabled={authBusy}
                className="w-full min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#04194a] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{tShort(lang, 'Google लॉगिन', 'Sign in with Google')}</span>
              </button>
            )}
          </div>

          {/* Menu Items */}
          <nav className="p-3 space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-all cursor-pointer ${
                    item.active
                      ? 'bg-amber-400 text-[#04194a] font-extrabold shadow-sm'
                      : 'text-blue-50 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/15 space-y-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-300" />
                <span>{tShort(lang, 'लाइट मोड', 'Light Mode')}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-amber-200" />
                <span>{tShort(lang, 'डार्क मोड', 'Dark Mode')}</span>
              </>
            )}
          </button>
          <p className="text-center text-[11px] font-semibold tracking-wider text-blue-200/80">
            Created by <span className="text-amber-300">Saddam</span>
          </p>
        </div>
      </aside>
    </div>
  );
}

interface InfoOverlaysProps {
  modal: OverlayModal;
  lang: LanguageMode;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function InfoOverlays({ modal, lang, onClose, onNotify }: InfoOverlaysProps) {
  const [stars, setStars] = useState(5);
  const [feedback, setFeedback] = useState('');

  if (!modal) return null;

  const handleSubmitRating = () => {
    try {
      localStorage.setItem(
        'hisab_book_pro_rating_v1',
        JSON.stringify({ stars, feedback: feedback.trim(), at: Date.now() })
      );
    } catch {
      // ignore storage errors
    }
    onNotify(t(lang, 'आपकी रेटिंग और सुझाव के लिए धन्यवाद!', 'Thank you for your feedback!'));
    setFeedback('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] animate-backdrop-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-modal-in"
      >
        {/* Top Modal Header */}
        <div className="bg-gradient-to-r from-[#062770] to-[#0838a3] px-5 py-4 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {modal === 'help' && <Headphones className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'rate' && <Star className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'about' && <Info className="w-5 h-5 text-amber-300 shrink-0" />}
            <h2 className="text-base font-extrabold truncate">
              {modal === 'help' && tShort(lang, 'कस्टमर सहायता', 'Customer Help')}
              {modal === 'rate' && tShort(lang, 'रेटिंग और सुझाव', 'Rate Us')}
              {modal === 'about' && tShort(lang, 'ऐप के बारे में', 'About Hisab Book Pro')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {modal === 'help' && (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t(
                  lang,
                  'Hisab Book Pro में किसी भी मदद, बैकअप या अकाउंट समस्या के लिए नीचे दिए गए विकल्पों का उपयोग करें:',
                  'Need help with entries, cloud backup, or your account? Use these quick tips or reach out:'
                )}
              </p>
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-blue-50/70 dark:bg-slate-800 border border-blue-200/70 dark:border-slate-700 p-3.5 flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-[#07318f] dark:text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {tShort(lang, 'क्लाउड बैकअप', 'Sync on Mobile')}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {t(lang, 'सेटिंग्स में जाकर Google ID से लॉगिन करें ताकि आपका डेटा हर फ़ोन में दिखे।', 'Sign in with Google inside Settings to keep records synced on every device.')}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 p-3.5 flex items-start gap-3">
                  <Mail className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {tShort(lang, 'संपर्क ईमेल', 'Support Email')}
                    </p>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 truncate mt-0.5">
                      saddam.20042@gmail.com
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[46px] rounded-xl bg-[#07318f] hover:bg-[#093aa8] text-white text-sm font-bold cursor-pointer"
              >
                {tShort(lang, 'ठीक है', 'Got It')}
              </button>
            </>
          )}

          {modal === 'rate' && (
            <>
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t(lang, 'आपको My Hisab Book Pro कैसा लगा?', 'How do you like My Hisab Book Pro?')}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setStars(num)}
                      aria-label={`${num} stars`}
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          num <= stars
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value.slice(0, 240))}
                placeholder={t(lang, 'अपना सुझाव लिखें (वैकल्पिक)...', 'Write your feedback (optional)...')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#07318f] resize-none"
              />

              <button
                type="button"
                onClick={handleSubmitRating}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#062770] to-[#093aa8] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 text-amber-300" />
                <span>{tShort(lang, 'रेटिंग भेजें', 'Submit Feedback')}</span>
              </button>
            </>
          )}

          {modal === 'about' && (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden ring-2 ring-amber-400 shadow-lg bg-[#04194a]">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Hisab Book Pro"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  My Hisab Book <span className="text-[#07318f] dark:text-amber-300 italic">Pro</span>
                </h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                  Apne Hisab Par Puri Nazar · Version 2.0
                </p>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t(
                  lang,
                  'दैनिक, मासिक और वार्षिक आय-खर्च का सुरक्षित डिजिटल खाता बही — चार्ट, CSV रिपोर्ट और Google क्लाउड सिंक के साथ।',
                  'Your secure digital ledger for daily, monthly, and yearly income & expense tracking with charts, reports, and Google Cloud sync.'
                )}
              </p>
              <div className="rounded-2xl bg-gradient-to-r from-[#062770] to-[#0838a3] border border-amber-400/50 py-3 px-4 text-white">
                <p className="text-[11px] uppercase tracking-[0.18em] text-blue-200 font-semibold">
                  Designed &amp; Built With Care
                </p>
                <p className="text-sm font-extrabold text-amber-300 mt-0.5">
                  Created by Saddam
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-sm font-bold cursor-pointer"
              >
                {tShort(lang, 'बंद करें', 'Close')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
