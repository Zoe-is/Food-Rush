import { Globe, Play, Shield, Trophy, User, Users, Volume2, VolumeX } from 'lucide-react';
import { RACERS } from '../game/data';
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

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto pointer-events-none">
      {/* Top Bar: Coins, Active Racer, Quick Race, Mute */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="pointer-events-auto flex items-center gap-2.5 bg-[#161333]/94 border-2 border-[#FACC15]/50 rounded-2xl px-3.5 py-2 shadow-lg">
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FACC15] text-[#78350F] font-display font-bold text-sm border border-[#92400E]"
            aria-hidden="true"
          >
            $
          </span>
          <span className="font-mono-num font-bold text-lg text-[#FEF08A]" data-testid="total-coins">
            {progress.coins}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2.5 bg-[#161333]/94 border-2 border-white/15 rounded-2xl pl-1.5 pr-3.5 py-1 shadow-lg">
            <div className="w-10 h-10 rounded-xl bg-[#161333] overflow-hidden border border-white/10">
              <RacerAvatar racerId={progress.selectedRacer} size={40} fillParent />
            </div>
            <span className="font-display font-bold text-sm text-white">{selectedRacer.name}</span>
          </div>

          {progress.wins > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 bg-[#161333]/94 border-2 border-white/15 rounded-2xl px-3 py-2 shadow-lg">
              <Trophy className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
              <span className="font-mono-num text-sm font-bold text-white">{progress.wins}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onQuickPlaySolo}
            data-start="true"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] active:translate-y-0.5 text-[#0F172A] font-display font-bold text-sm shadow-[0_3px_0_#B45309] transition-transform cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Quick Race</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-xl bg-[#161333]/94 border-2 border-white/20 text-white hover:border-[#FACC15] hover:bg-[#28225A] transition-colors flex items-center justify-center shadow-lg cursor-pointer"
          >
            {progress.muted ? (
              <VolumeX className="w-5 h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-300" />
            )}
          </button>
        </div>
      </div>

      {/* Center Stage: Title Emblem + 4 Visual Mode Cards */}
      <div className="my-auto py-3 w-full max-w-6xl mx-auto flex flex-col items-center gap-5">
        {/* Crisp SVG Title Emblem */}
        <div className="pointer-events-auto flex flex-col items-center">
          <svg
            viewBox="0 0 430 120"
            className="w-72 sm:w-[360px] h-auto drop-shadow-[0_8px_0_rgba(15,23,42,0.85)]"
            role="img"
            aria-label="FOOD RUSH!"
          >
            <path d="M8 24 L94 24 L78 42 L0 42 Z" fill="#EF4444" />
            <path d="M18 48 L86 48 L72 64 L10 64 Z" fill="#FACC15" />
            <path d="M28 72 L80 72 L68 86 L20 86 Z" fill="#38BDF8" />
            <g transform="translate(342, 16) rotate(8)">
              <rect x="0" y="0" width="60" height="44" rx="7" fill="#0F172A" stroke="#FACC15" strokeWidth="3.5" />
              <rect x="6" y="6" width="11" height="10" fill="#FFFFFF" />
              <rect x="28" y="6" width="11" height="10" fill="#FFFFFF" />
              <rect x="17" y="16" width="11" height="10" fill="#FFFFFF" />
              <rect x="39" y="16" width="11" height="10" fill="#FFFFFF" />
              <rect x="6" y="26" width="11" height="10" fill="#FFFFFF" />
              <rect x="28" y="26" width="11" height="10" fill="#FFFFFF" />
            </g>
            <text
              x="98"
              y="58"
              fill="#FACC15"
              stroke="#0F172A"
              strokeWidth="11"
              paintOrder="stroke fill"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="60"
              letterSpacing="1"
            >
              FOOD
            </text>
            <text
              x="104"
              y="108"
              fill="#FFFFFF"
              stroke="#EF4444"
              strokeWidth="11"
              paintOrder="stroke fill"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="62"
              letterSpacing="1.5"
            >
              RUSH!
            </text>
          </svg>
        </div>

        {/* 4 Clean Mode Cards */}
        <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
          {/* SOLO */}
          <button
            type="button"
            onClick={() => onSelectMode('solo')}
            className="group text-left bg-[#161333]/94 hover:bg-[#1E1A44] border-2 border-[#FACC15]/50 hover:border-[#FACC15] rounded-3xl p-4 shadow-2xl flex flex-col justify-between transition-all cursor-pointer"
          >
            <div className="aspect-[16/11] w-full rounded-2xl bg-[#14122B] border border-white/10 mb-3 overflow-hidden flex items-center justify-center relative">
              <div className="w-full h-full group-hover:scale-105 transition-transform duration-200 flex items-center justify-center">
                <RacerAvatar racerId={progress.selectedRacer} size={220} fillParent fit="cover" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span className="font-display font-bold text-xl text-white">SOLO</span>
              </div>
              <span className="text-xs font-bold text-amber-200/90">3–5 Rivals</span>
            </div>
            <div className="w-full py-3 px-4 rounded-2xl bg-[#FACC15] group-hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2">
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Play</span>
            </div>
          </button>

          {/* 2P LOCAL */}
          <button
            type="button"
            onClick={() => onSelectMode('multiplayer')}
            className="group text-left bg-[#161333]/94 hover:bg-[#1E1A44] border-2 border-[#38BDF8]/50 hover:border-[#38BDF8] rounded-3xl p-4 shadow-2xl flex flex-col justify-between transition-all cursor-pointer"
          >
            <div className="aspect-[16/11] w-full rounded-2xl bg-[#14122B] border border-white/10 mb-3 overflow-hidden grid grid-cols-2 relative">
              <div className="overflow-hidden border-r-2 border-[#FACC15]/70 group-hover:scale-105 transition-transform duration-200">
                <RacerAvatar racerId="burger" size={160} fillParent fit="cover" />
              </div>
              <div className="overflow-hidden group-hover:scale-105 transition-transform duration-200">
                <RacerAvatar racerId="pizza" size={160} fillParent fit="cover" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span className="font-display font-bold text-xl text-white">2P LOCAL</span>
              </div>
              <span className="text-xs font-bold text-sky-200/90">Split-Screen</span>
            </div>
            <div className="w-full py-3 px-4 rounded-2xl bg-[#38BDF8] group-hover:bg-[#7DD3FC] text-[#082F49] font-display font-bold text-base shadow-[0_4px_0_#0369A1] flex items-center justify-center gap-2">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Play</span>
            </div>
          </button>

          {/* TEAM */}
          <button
            type="button"
            onClick={() => onSelectMode('team')}
            className="group text-left bg-[#161333]/94 hover:bg-[#1E1A44] border-2 border-[#FB7185]/50 hover:border-[#FB7185] rounded-3xl p-4 shadow-2xl flex flex-col justify-between transition-all cursor-pointer"
          >
            <div className="aspect-[16/11] w-full rounded-2xl bg-[#161333] border border-white/10 mb-3 overflow-hidden relative flex items-center justify-center">
              <svg viewBox="0 0 240 165" className="w-full h-full group-hover:scale-105 transition-transform duration-200" aria-hidden="true">
                <rect width="120" height="165" fill="#450A0A" />
                <rect x="120" y="0" width="120" height="165" fill="#172554" />
                <path d="M128 0 L112 165" stroke="#FACC15" strokeWidth="5" />
                <g transform="translate(62, 82)">
                  <path d="M0 -42 L38 -26 V12 C38 34 0 50 0 50 C0 50 -38 34 -38 12 V-26 Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="4" />
                  <text x="0" y="10" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="20">RED</text>
                </g>
                <circle cx="120" cy="82" r="21" fill="#0F172A" stroke="#FACC15" strokeWidth="3.5" />
                <text x="120" y="89" textAnchor="middle" fill="#FACC15" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="16">VS</text>
                <g transform="translate(178, 82)">
                  <path d="M0 -42 L38 -26 V12 C38 34 0 50 0 50 C0 50 -38 34 -38 12 V-26 Z" fill="#3B82F6" stroke="#93C5FD" strokeWidth="4" />
                  <text x="0" y="10" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="18">BLUE</text>
                </g>
              </svg>
            </div>
            <div className="flex items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#FB7185] shrink-0" aria-hidden="true" />
                <span className="font-display font-bold text-xl text-white">TEAM</span>
              </div>
              <span className="text-xs font-bold text-rose-200/90">Red vs Blue</span>
            </div>
            <div className="w-full py-3 px-4 rounded-2xl bg-[#F43F5E] group-hover:bg-[#FB7185] text-white font-display font-bold text-base shadow-[0_4px_0_#9F1239] flex items-center justify-center gap-2">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Play</span>
            </div>
          </button>

          {/* ONLINE */}
          <button
            type="button"
            data-testid="select-online-mode-btn"
            onClick={() => onSelectMode('online')}
            className="group text-left bg-[#161333]/94 hover:bg-[#1E1A44] border-2 border-[#4ADE80]/50 hover:border-[#4ADE80] rounded-3xl p-4 shadow-2xl flex flex-col justify-between transition-all cursor-pointer"
          >
            <div className="aspect-[16/11] w-full rounded-2xl bg-[#161333] border border-white/10 mb-3 overflow-hidden flex items-center justify-center">
              <svg viewBox="0 0 240 165" className="w-full h-full group-hover:scale-105 transition-transform duration-200" aria-hidden="true">
                <rect width="240" height="165" fill="#0F172A" />
                <circle cx="120" cy="82" r="56" fill="#064E3B" stroke="#4ADE80" strokeWidth="3.5" />
                <ellipse cx="120" cy="82" rx="26" ry="56" fill="none" stroke="#34D399" strokeWidth="2.5" />
                <line x1="64" y1="82" x2="176" y2="82" stroke="#34D399" strokeWidth="2.5" />
                <circle cx="44" cy="44" r="16" fill="#FACC15" stroke="#0F172A" strokeWidth="2.5" />
                <circle cx="196" cy="44" r="16" fill="#38BDF8" stroke="#0F172A" strokeWidth="2.5" />
                <circle cx="196" cy="122" r="16" fill="#FB7185" stroke="#0F172A" strokeWidth="2.5" />
                <line x1="58" y1="54" x2="86" y2="70" stroke="#FACC15" strokeWidth="3" strokeDasharray="5 4" />
                <line x1="182" y1="54" x2="154" y2="70" stroke="#38BDF8" strokeWidth="3" strokeDasharray="5 4" />
                <line x1="182" y1="114" x2="154" y2="96" stroke="#FB7185" strokeWidth="3" strokeDasharray="5 4" />
                <rect x="78" y="66" width="84" height="32" rx="10" fill="#0F172A" stroke="#FACC15" strokeWidth="2.5" />
                <text x="120" y="88" textAnchor="middle" fill="#FACC15" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="16">
                  2–8 LIVE
                </text>
              </svg>
            </div>
            <div className="flex items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                <span className="font-display font-bold text-xl text-white">ONLINE</span>
              </div>
              <span className="text-xs font-bold text-emerald-200/90">2–8 Players</span>
            </div>
            <div className="w-full py-3 px-4 rounded-2xl bg-[#10B981] group-hover:bg-[#34D399] text-[#052E16] font-display font-bold text-base shadow-[0_4px_0_#047857] flex items-center justify-center gap-2">
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>Play</span>
            </div>
          </button>
        </div>
      </div>

      {/* Minimal Control Line */}
      <div className="flex justify-center shrink-0">
        <p className="text-xs font-semibold text-white/90 bg-[#0F172A]/88 px-3.5 py-1.5 rounded-lg text-center">
          WASD / Arrows + Space Boost · 2P: E / Enter · P Pause
        </p>
      </div>
    </div>
  );
}
