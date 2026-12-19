import { useEffect, useState } from 'react';
import { BRAND_LOGO_URL } from '../types/ledger';

interface SplashScreenProps {
  onComplete: () => void;
}

const CALC_STEPS = [
  '₹20,000',
  '20K - 8K',
  '= ₹12,000',
];

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const cycleTimer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % CALC_STEPS.length);
    }, 820);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2800);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 3220);

    return () => {
      window.clearInterval(cycleTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      onClick={handleSkip}
      role="dialog"
      aria-label="My Hisab Book Pro loading screen"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-10 select-none cursor-pointer overflow-hidden bg-gradient-to-b from-[#041b54] via-[#07318f] to-[#021238] text-white ${
        exiting ? 'animate-splash-exit pointer-events-none' : ''
      }`}
    >
      {/* Subtle Ambient Gold & Royal Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blue-400/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/4 w-80 h-80 rounded-full bg-sky-400/20 blur-3xl" />

      {/* Top micro brand pill */}
      <div className="relative z-10 flex items-center gap-2.5 pt-2">
        <span className="w-9 h-9 rounded-xl overflow-hidden ring-2 ring-amber-300/90 shadow-lg bg-[#04194a]">
          <img
            src={BRAND_LOGO_URL}
            alt="Hisab Book Pro"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </span>
        <span className="text-xs font-bold tracking-[0.18em] uppercase text-blue-100/90">
          Smart Accounting
        </span>
      </div>

      {/* Center Stage: Working Calculator + Writing Pen on Ledger Book */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        <div className="relative w-72 h-52 sm:w-80 sm:h-56 flex items-center justify-center animate-splash-float">
          <svg
            viewBox="0 0 320 210"
            className="w-full h-full drop-shadow-[0_18px_32px_rgba(2,12,40,0.65)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="spGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="spBookCover" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#072263" />
              </linearGradient>
              <linearGradient id="spCalcBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="spScreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="100%" stopColor="#a3e635" />
              </linearGradient>
              <linearGradient id="spPage" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
            </defs>

            {/* Soft golden halo ring behind book & calculator */}
            <circle cx="160" cy="108" r="82" fill="url(#spGold)" opacity="0.14" />
            <circle cx="160" cy="108" r="72" stroke="url(#spGold)" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.55" />

            {/* Open Hisab Book (Right / Center-Right) */}
            <g transform="translate(118, 34)">
              {/* Book Shadow */}
              <rect x="4" y="14" width="150" height="122" rx="14" fill="#020b24" opacity="0.4" />
              {/* Blue Leather Cover */}
              <rect x="0" y="6" width="152" height="122" rx="13" fill="url(#spBookCover)" stroke="url(#spGold)" strokeWidth="2.5" />
              {/* White Ledger Page */}
              <rect x="12" y="16" width="128" height="100" rx="7" fill="url(#spPage)" />
              {/* Top Heading Bar */}
              <rect x="22" y="26" width="54" height="6" rx="3" fill="#07318f" opacity="0.85" />
              <rect x="92" y="26" width="38" height="6" rx="3" fill="#059669" opacity="0.8" />
              {/* Ruled Guidelines */}
              <line x1="22" y1="44" x2="130" y2="44" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="22" y1="58" x2="130" y2="58" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="22" y1="72" x2="130" y2="72" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="22" y1="86" x2="130" y2="86" stroke="#cbd5e1" strokeWidth="1" />
              {/* Animated Ink Lines being written */}
              <rect className="animate-ledger-line-1" x="22" y="40" width="84" height="4" rx="2" fill="#059669" />
              <rect className="animate-ledger-line-2" x="22" y="54" width="96" height="4" rx="2" fill="#e11d48" />
              <rect className="animate-ledger-line-3" x="22" y="68" width="76" height="4" rx="2" fill="#07318f" />
              {/* Bottom Total Row */}
              <rect x="22" y="96" width="108" height="12" rx="4" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1" />
              <text x="30" y="105" fill="#07318f" fontSize="8" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                BALANCE
              </text>
              <text x="122" y="105" textAnchor="end" fill="#047857" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                ₹12K
              </text>
              {/* Red Bookmark Ribbon */}
              <path d="M126 116V138L132 133L138 138V116H126Z" fill="#ef4444" />
            </g>

            {/* Animated Fountain Pen Writing on the Book */}
            <g className="animate-pen-write" transform="translate(154, 48)">
              {/* Pen Nib Glow */}
              <circle cx="0" cy="48" r="5" fill="#fbbf24" opacity="0.45" />
              <g transform="rotate(35 0 48)">
                {/* Pen Barrel */}
                <rect x="-5" y="-12" width="10" height="44" rx="3" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.2" />
                {/* Gold Clip & Band */}
                <rect x="-5.5" y="16" width="11" height="4.5" rx="1" fill="url(#spGold)" />
                <rect x="5" y="-6" width="2.2" height="22" rx="1" fill="url(#spGold)" />
                {/* Gold Cap Top */}
                <path d="M-5 -12C-5 -17 5 -17 5 -12H-5Z" fill="url(#spGold)" />
                {/* Nib Cone */}
                <path d="M-4.5 32L0 48L4.5 32H-4.5Z" fill="url(#spGold)" />
                <line x1="0" y1="36" x2="0" y2="48" stroke="#78350f" strokeWidth="1" />
              </g>
            </g>

            {/* Working Calculator (Left Foreground) */}
            <g transform="translate(30, 56)">
              {/* Shadow */}
              <rect x="4" y="10" width="96" height="120" rx="14" fill="#020b24" opacity="0.55" />
              {/* Calculator Body */}
              <rect x="0" y="0" width="98" height="122" rx="14" fill="url(#spCalcBody)" stroke="#60a5fa" strokeWidth="2" />
              {/* Solar Strip */}
              <rect x="56" y="8" width="30" height="6" rx="2" fill="#475569" />
              <circle cx="16" cy="11" r="2.5" fill="#22c55e" />
              {/* Glowing LCD Display */}
              <rect x="10" y="20" width="78" height="28" rx="6" fill="url(#spScreen)" stroke="#3f6212" strokeWidth="1.2" />
              <text
                x="82"
                y="39"
                textAnchor="end"
                fill="#14532d"
                fontSize="12.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {CALC_STEPS[stepIdx]}
              </text>

              {/* Keypad Rows (4x4) with animated key presses */}
              {/* Row 1 */}
              <rect className="animate-calc-key-1" x="11" y="56" width="16" height="12" rx="3" fill="#e2e8f0" />
              <rect x="31" y="56" width="16" height="12" rx="3" fill="#e2e8f0" />
              <rect className="animate-calc-key-3" x="51" y="56" width="16" height="12" rx="3" fill="#e2e8f0" />
              <rect x="71" y="56" width="16" height="12" rx="3" fill="#f59e0b" />
              {/* Row 2 */}
              <rect x="11" y="72" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect className="animate-calc-key-2" x="31" y="72" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect x="51" y="72" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect className="animate-calc-key-4" x="71" y="72" width="16" height="12" rx="3" fill="#22c55e" />
              {/* Row 3 */}
              <rect x="11" y="88" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect x="31" y="88" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect x="51" y="88" width="16" height="12" rx="3" fill="#cbd5e1" />
              <rect x="71" y="88" width="16" height="28" rx="3" fill="#f97316" />
              {/* Row 4 */}
              <rect x="11" y="104" width="36" height="12" rx="3" fill="#cbd5e1" />
              <rect x="51" y="104" width="16" height="12" rx="3" fill="#ef4444" />
              <text x="79" y="106" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">
                =
              </text>
            </g>

            {/* Floating Gold Rupee Coin Badge */}
            <g transform="translate(260, 44)">
              <circle cx="0" cy="0" r="18" fill="url(#spGold)" stroke="#fef3c7" strokeWidth="2" />
              <text x="0" y="6" textAnchor="middle" fill="#78350f" fontSize="18" fontWeight="900">
                ₹
              </text>
            </g>
          </svg>
        </div>

        {/* App Title */}
        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
          My Hisab Book{' '}
          <span className="text-amber-300 italic">Pro</span>
        </h1>
        <p className="mt-1.5 text-sm font-medium text-blue-100/95 tracking-wide">
          Apne Hisab Par Puri Nazar
        </p>
        <div className="mt-2 h-0.5 w-32 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-transparent" />

        {/* Smooth Gold Progress Bar */}
        <div className="mt-7 w-52 h-1.5 rounded-full bg-white/20 overflow-hidden shadow-inner">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 animate-splash-progress" />
        </div>
        <p className="mt-2.5 text-[11px] font-semibold tracking-wider text-blue-200/80">
          CALCULATING &amp; OPENING...
        </p>
      </div>

      {/* Bottom Creator Credit */}
      <div className="relative z-10 text-center pb-1">
        <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-blue-100/75">
          Created by <span className="text-amber-300 font-bold">Saddam</span>
        </p>
      </div>
    </div>
  );
}
