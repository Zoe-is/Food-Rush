import { Globe, Play, Shield, Trophy, User, Users, Volume2, VolumeX } from 'lucide-react';
import { LEVELS, RACERS, TRACKS } from '../game/data';
import type { GameMode, PlayerProgress } from '../game/types';
import { RacerAvatar } from './RacerAvatar';

interface TitleOverlayProps {
  progress: PlayerProgress;
  onSelectMode: (mode: GameMode) => void;
  onQuickPlaySolo: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  progress,
  onSelectMode,
  onQuickPlaySolo,
  onToggleMute,
}: TitleOverlayProps) {
  const selectedRacer = RACERS[progress.selectedRacer];
  const selectedTrack = TRACKS[progress.selectedTrack];
  const selectedLevel = LEVELS[progress.selectedLevel];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7 overflow-y-auto pointer-events-none">
      {/* Top Bar: Coin Bank, Active Setup & Mute */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="pointer-events-auto flex items-center gap-3 bg-[#1E1B4B]/92 border-2 border-[#FACC15]/50 rounded-2xl px-4 py-2 shadow-lg">
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FACC15] text-[#78350F] font-display font-bold text-sm border border-[#92400E]"
            aria-hidden="true"
          >
            $
          </span>
          <span className="font-mono-num font-bold text-lg text-[#FEF08A]" data-testid="total-coins">
            {progress.coins}
          </span>
          <span className="text-xs font-semibold text-amber-200/80">COINS</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-2.5 bg-[#1E1B4B]/92 border-2 border-white/15 rounded-2xl px-3.5 py-1.5 shadow-lg">
            <RacerAvatar racerId={progress.selectedRacer} size={32} />
            <div className="text-xs leading-tight">
              <div className="font-display font-bold text-white">{selectedRacer.name}</div>
              <div className="text-amber-200/90">
                {progress.trackSelectionMode === 'random' ? 'Random Track' : selectedTrack.name} · Lvl {selectedLevel.id}
              </div>
            </div>
          </div>

          {progress.wins > 0 && (
            <div className="hidden sm:flex items-center gap-2 bg-[#1E1B4B]/92 border-2 border-white/15 rounded-2xl px-3.5 py-2 shadow-lg">
              <Trophy className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
              <span className="font-mono-num text-sm font-bold text-white">{progress.wins}</span>
              <span className="text-xs text-slate-300 font-medium">Wins</span>
            </div>
          )}

          <button
            type="button"
            onClick={onQuickPlaySolo}
            data-start="true"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-sm shadow-[0_3px_0_#B45309] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Quick Race</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-xl bg-[#1E1B4B]/92 border-2 border-white/20 text-white hover:border-[#FACC15] hover:bg-[#312E81] transition-colors flex items-center justify-center shadow-lg cursor-pointer"
          >
            {progress.muted ? (
              <VolumeX className="w-5 h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-300" />
            )}
          </button>
        </div>
      </div>

      {/* Center Stage: Title Lockup + 3 Large Game Mode Cards */}
      <div className="my-auto py-4 w-full max-w-6xl mx-auto flex flex-col items-center">
        {/* Bespoke SVG Title Emblem */}
        <div className="pointer-events-auto mb-5 bg-[#13112B]/90 border-2 border-white/15 rounded-3xl px-7 py-4 shadow-2xl flex flex-col sm:flex-row items-center gap-4 sm:gap-7">
          <svg
            viewBox="0 0 420 112"
            className="w-64 sm:w-72 h-auto drop-shadow-[0_5px_0_rgba(15,23,42,0.85)]"
            role="img"
            aria-label="FOOD RUSH!"
          >
            <path d="M8 22 L92 22 L76 40 L0 40 Z" fill="#EF4444" />
            <path d="M18 46 L84 46 L70 62 L10 62 Z" fill="#FACC15" />
            <path d="M28 70 L78 70 L66 84 L20 84 Z" fill="#38BDF8" />
            <g transform="translate(334, 14) rotate(8)">
              <rect x="0" y="0" width="58" height="42" rx="7" fill="#0F172A" stroke="#FACC15" strokeWidth="3" />
              <rect x="6" y="6" width="11" height="10" fill="#FFFFFF" />
              <rect x="28" y="6" width="11" height="10" fill="#FFFFFF" />
              <rect x="17" y="16" width="11" height="10" fill="#FFFFFF" />
              <rect x="39" y="16" width="11" height="10" fill="#FFFFFF" />
              <rect x="6" y="26" width="11" height="10" fill="#FFFFFF" />
              <rect x="28" y="26" width="11" height="10" fill="#FFFFFF" />
            </g>
            <text
              x="98"
              y="55"
              fill="#FACC15"
              stroke="#0F172A"
              strokeWidth="10"
              paintOrder="stroke fill"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="56"
              letterSpacing="1"
            >
              FOOD
            </text>
            <text
              x="104"
              y="102"
              fill="#FFFFFF"
              stroke="#EF4444"
              strokeWidth="10"
              paintOrder="stroke fill"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="58"
              letterSpacing="1.5"
            >
              RUSH!
            </text>
          </svg>
          <div className="text-center sm:text-left">
            <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
              Choose Your Game Mode
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-sm">
              8 themed tracks, local split-screen, online rooms with friends, and Red vs Blue team championships.
            </p>
          </div>
        </div>

        {/* Four Game Mode Options */}
        <div className="pointer-events-auto grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
          {/* 1. SOLO RACE */}
          <div className="bg-[#13112B]/94 border-2 border-[#FACC15]/45 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              {/* Custom SVG Illustration: Solo Grand Prix */}
              <div className="h-32 rounded-2xl bg-[#1E1B4B] border border-white/10 mb-4 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
                  <rect width="240" height="120" fill="#1E1B4B" />
                  <path d="M25 120 L75 0 L165 0 L215 120 Z" fill="#312E81" />
                  <line x1="120" y1="8" x2="120" y2="112" stroke="#FACC15" strokeWidth="4" strokeDasharray="12 10" />
                  {/* Speed streaks */}
                  <rect x="44" y="42" width="38" height="6" rx="3" fill="#38BDF8" opacity="0.8" />
                  <rect x="160" y="34" width="36" height="6" rx="3" fill="#F472B6" opacity="0.8" />
                  {/* Burger Racer Icon */}
                  <g transform="translate(120, 62)">
                    <ellipse cx="0" cy="24" rx="28" ry="8" fill="#0F172A" opacity="0.5" />
                    <rect x="-22" y="6" width="44" height="12" rx="6" fill="#D97706" stroke="#451A03" strokeWidth="2.5" />
                    <rect x="-24" y="-2" width="48" height="10" rx="5" fill="#78350F" stroke="#451A03" strokeWidth="2.5" />
                    <path d="M-23 -2 L-10 7 L0 -1 L10 7 L23 -2 Z" fill="#FACC15" stroke="#451A03" strokeWidth="2" />
                    <path d="M-23 -6 C-23 -28, 23 -28, 23 -6 Z" fill="#F59E0B" stroke="#451A03" strokeWidth="2.5" />
                    <circle cx="-7" cy="-10" r="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
                    <circle cx="7" cy="-10" r="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
                    <circle cx="-7" cy="-10" r="1.5" fill="#0F172A" />
                    <circle cx="7" cy="-10" r="1.5" fill="#0F172A" />
                  </g>
                  {/* Gold Trophy Corner */}
                  <g transform="translate(194, 24)">
                    <circle cx="0" cy="0" r="16" fill="#FACC15" opacity="0.18" />
                    <path d="M-8 -8 H8 V0 C8 6 -8 6 -8 0 Z" fill="#FACC15" />
                    <rect x="-2.5" y="4" width="5" height="6" fill="#FACC15" />
                    <rect x="-7" y="10" width="14" height="4" rx="2" fill="#F59E0B" />
                  </g>
                </svg>
              </div>

              <div className="flex items-center gap-2 mb-1.5">
                <User className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                <h2 className="font-display font-bold text-2xl text-white">SOLO RACE</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                Challenge 3 to 5 computer rivals, pick your difficulty level, rotate through 8 tracks, and earn coins.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('solo')}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] active:translate-y-0.5 text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] transition-transform flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Play Solo Race</span>
            </button>
          </div>

          {/* 2. MULTIPLAYER */}
          <div className="bg-[#13112B]/94 border-2 border-[#38BDF8]/45 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              {/* Custom SVG Illustration: Split-Screen 2P */}
              <div className="h-32 rounded-2xl bg-[#1E1B4B] border border-white/10 mb-4 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
                  <rect x="0" y="0" width="118" height="120" fill="#0F172A" />
                  <rect x="122" y="0" width="118" height="120" fill="#1E1B4B" />
                  <rect x="118" y="0" width="4" height="120" fill="#FACC15" />
                  {/* P1 Lane */}
                  <rect x="26" y="0" width="66" height="120" fill="#1E293B" />
                  <line x1="59" y1="0" x2="59" y2="120" stroke="#38BDF8" strokeWidth="3" strokeDasharray="10 10" />
                  <text x="16" y="22" fill="#38BDF8" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="14">P1</text>
                  <circle cx="59" cy="68" r="18" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.5" />
                  <text x="59" y="73" textAnchor="middle" fill="#0F172A" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="13">W</text>
                  {/* P2 Lane */}
                  <rect x="148" y="0" width="66" height="120" fill="#312E81" />
                  <line x1="181" y1="0" x2="181" y2="120" stroke="#F472B6" strokeWidth="3" strokeDasharray="10 10" />
                  <text x="206" y="22" fill="#F472B6" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="14">P2</text>
                  <polygon points="181,46 200,82 162,82" fill="#FDE047" stroke="#DC2626" strokeWidth="2.5" />
                  <circle cx="181" cy="70" r="4" fill="#DC2626" />
                </svg>
              </div>

              <div className="flex items-center gap-2 mb-1.5">
                <Users className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
                <h2 className="font-display font-bold text-2xl text-white">MULTIPLAYER</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                2-player split-screen showdown on one device! Player 1 uses WASD and Player 2 uses Arrow Keys.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('multiplayer')}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#38BDF8] hover:bg-[#7DD3FC] active:translate-y-0.5 text-[#082F49] font-display font-bold text-lg shadow-[0_4px_0_#0369A1] transition-transform flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Users className="w-5 h-5" aria-hidden="true" />
              <span>Play 2P Split-Screen</span>
            </button>
          </div>

          {/* 3. TEAM RACE */}
          <div className="bg-[#13112B]/94 border-2 border-[#FB7185]/45 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              {/* Custom SVG Illustration: Red vs Blue Team */}
              <div className="h-32 rounded-2xl bg-[#1E1B4B] border border-white/10 mb-4 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
                  <rect width="120" height="120" fill="#450A0A" />
                  <rect x="120" y="0" width="120" height="120" fill="#172554" />
                  <path d="M128 0 L112 120" stroke="#FACC15" strokeWidth="4" />
                  {/* Red Team Shield */}
                  <g transform="translate(64, 58)">
                    <path d="M0 -30 L28 -18 V8 C28 24 0 36 0 36 C0 36 -28 24 -28 8 V-18 Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="3" />
                    <text x="0" y="7" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="14">RED</text>
                  </g>
                  {/* VS Badge */}
                  <circle cx="120" cy="60" r="16" fill="#0F172A" stroke="#FACC15" strokeWidth="2.5" />
                  <text x="120" y="65" textAnchor="middle" fill="#FACC15" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="13">VS</text>
                  {/* Blue Team Shield */}
                  <g transform="translate(176, 58)">
                    <path d="M0 -30 L28 -18 V8 C28 24 0 36 0 36 C0 36 -28 24 -28 8 V-18 Z" fill="#3B82F6" stroke="#93C5FD" strokeWidth="3" />
                    <text x="0" y="7" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="13">BLUE</text>
                  </g>
                </svg>
              </div>

              <div className="flex items-center gap-2 mb-1.5">
                <Shield className="w-5 h-5 text-[#FB7185]" aria-hidden="true" />
                <h2 className="font-display font-bold text-2xl text-white">TEAM RACE</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                Lead Red Team or Blue Team in 2v2–4v4 squad battles with live team scoring and victory celebrations.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('team')}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#F43F5E] hover:bg-[#FB7185] active:translate-y-0.5 text-white font-display font-bold text-lg shadow-[0_4px_0_#9F1239] transition-transform flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-5 h-5" aria-hidden="true" />
              <span>Play Team Race</span>
            </button>
          </div>

          {/* 4. ONLINE RACE */}
          <div className="bg-[#13112B]/94 border-2 border-[#4ADE80]/50 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              {/* Custom SVG Illustration: Online Room & Global Grid */}
              <div className="h-32 rounded-2xl bg-[#1E1B4B] border border-white/10 mb-4 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
                  <rect width="240" height="120" fill="#0F172A" />
                  <circle cx="120" cy="60" r="42" fill="#064E3B" stroke="#4ADE80" strokeWidth="3" />
                  <ellipse cx="120" cy="60" rx="20" ry="42" fill="none" stroke="#34D399" strokeWidth="2" />
                  <line x1="78" y1="60" x2="162" y2="60" stroke="#34D399" strokeWidth="2" />
                  <circle cx="48" cy="36" r="14" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
                  <circle cx="192" cy="36" r="14" fill="#38BDF8" stroke="#0F172A" strokeWidth="2" />
                  <circle cx="192" cy="88" r="14" fill="#FB7185" stroke="#0F172A" strokeWidth="2" />
                  <line x1="60" y1="42" x2="86" y2="54" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="4 3" />
                  <line x1="180" y1="42" x2="154" y2="54" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="4 3" />
                  <line x1="180" y1="82" x2="154" y2="68" stroke="#FB7185" strokeWidth="2.5" strokeDasharray="4 3" />
                  <rect x="86" y="48" width="68" height="24" rx="8" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
                  <text x="120" y="64" textAnchor="middle" fill="#FACC15" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="13">
                    2-8P LIVE
                  </text>
                </svg>
              </div>

              <div className="flex items-center gap-2 mb-1.5">
                <Globe className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
                <h2 className="font-display font-bold text-2xl text-white">ONLINE RACE</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                Create a room code, invite 2–8 friends across any device, quick chat, and race online or in Teams!
              </p>
            </div>

            <button
              type="button"
              data-testid="select-online-mode-btn"
              onClick={() => onSelectMode('online')}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#10B981] hover:bg-[#34D399] active:translate-y-0.5 text-[#052E16] font-display font-bold text-lg shadow-[0_4px_0_#047857] transition-transform flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-5 h-5" aria-hidden="true" />
              <span>Play Online Race</span>
            </button>
          </div>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="flex justify-center shrink-0">
        <p className="text-xs sm:text-sm font-semibold text-white/95 bg-[#0F172A]/88 px-4 py-1.5 rounded-lg text-center">
          Solo / Team: WASD or Arrows + Space Boost · 2P Split-Screen: P1 WASD + E / P2 Arrows + Enter · P / Esc Pause
        </p>
      </div>
    </div>
  );
}
