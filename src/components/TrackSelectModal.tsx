import { Check, Lock, Play, Shuffle, X } from 'lucide-react';
import { LEVELS, LEVEL_ORDER, TRACKS, TRACK_ORDER } from '../game/data';
import type { GameMode, LevelId, PlayerProgress, TrackId } from '../game/types';

interface TrackSelectModalProps {
  gameMode: GameMode;
  progress: PlayerProgress;
  onSelectTrack: (id: TrackId) => void;
  onSelectRandomMode: () => void;
  onUnlockTrack: (id: TrackId) => void;
  onSelectLevel: (id: LevelId) => void;
  onSetMultiplayerAiCount: (count: number) => void;
  onBackToCharacters: () => void;
  onStartRace: () => void;
  onClose: () => void;
}

function TrackPreviewSvg({ id }: { id: TrackId }) {
  const track = TRACKS[id];
  return (
    <svg viewBox="0 0 220 96" className="w-full h-full" aria-hidden="true">
      {/* Ground */}
      <rect width="220" height="96" fill={track.grassColorA} />

      {/* Track-specific ground accents */}
      {id === 'candy' && (
        <>
          <circle cx="28" cy="24" r="11" fill="#F472B6" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="192" cy="70" r="13" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="38" cy="74" r="8" fill="#FACC15" />
          <circle cx="186" cy="22" r="9" fill="#FFFFFF" opacity="0.55" />
        </>
      )}
      {id === 'city' && (
        <>
          <rect x="8" y="8" width="32" height="80" fill="#64748B" rx="3" />
          <rect x="14" y="16" width="8" height="10" fill="#FEF08A" />
          <rect x="26" y="34" width="8" height="10" fill="#FEF08A" />
          <rect x="180" y="10" width="32" height="76" fill="#475569" rx="3" />
          <rect x="188" y="20" width="8" height="10" fill="#38BDF8" />
          <rect x="198" y="48" width="8" height="10" fill="#FEF08A" />
        </>
      )}
      {id === 'dessert' && (
        <>
          <ellipse cx="26" cy="30" rx="22" ry="12" fill="#FDE68A" opacity="0.6" />
          <ellipse cx="194" cy="68" rx="26" ry="14" fill="#FBCFE8" opacity="0.55" />
          <circle cx="34" cy="72" r="12" fill="#F472B6" stroke="#78350F" strokeWidth="2" />
          <circle cx="34" cy="72" r="4" fill="#FEF3C7" />
        </>
      )}
      {id === 'kitchen' && (
        <>
          <rect x="0" y="0" width="28" height="28" fill="#CBD5E1" opacity="0.4" />
          <rect x="28" y="28" width="28" height="28" fill="#CBD5E1" opacity="0.4" />
          <rect x="164" y="0" width="28" height="28" fill="#CBD5E1" opacity="0.4" />
          <rect x="192" y="28" width="28" height="28" fill="#CBD5E1" opacity="0.4" />
          <circle cx="30" cy="70" r="13" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
        </>
      )}
      {id === 'icecream' && (
        <>
          <ellipse cx="32" cy="24" rx="20" ry="12" fill="#FFFFFF" opacity="0.7" />
          <ellipse cx="188" cy="68" rx="24" ry="14" fill="#BAE6FD" opacity="0.8" />
          <polygon points="184,22 200,22 192,42" fill="#F59E0B" />
          <circle cx="192" cy="18" r="9" fill="#F472B6" />
        </>
      )}
      {id === 'volcano' && (
        <>
          <ellipse cx="30" cy="64" rx="20" ry="10" fill="#F97316" stroke="#FEF08A" strokeWidth="2" />
          <ellipse cx="190" cy="28" rx="22" ry="11" fill="#EF4444" stroke="#FACC15" strokeWidth="2" />
          <circle cx="184" cy="74" r="6" fill="#FACC15" opacity="0.85" />
        </>
      )}
      {id === 'chocolate' && (
        <>
          <rect x="14" y="0" width="22" height="96" fill="#3E1B08" />
          <rect x="184" y="0" width="22" height="96" fill="#3E1B08" />
          <path d="M22 0 Q28 24 22 48 T22 96" fill="none" stroke="#92400E" strokeWidth="3" />
          <path d="M192 0 Q198 24 192 48 T192 96" fill="none" stroke="#92400E" strokeWidth="3" />
        </>
      )}
      {id === 'neon' && (
        <>
          {[24, 48, 72].map((y) => (
            <line key={y} x1="0" y1={y} x2="220" y2={y} stroke="#22D3EE" strokeWidth="1" opacity="0.25" />
          ))}
          {[40, 180].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="96" stroke="#E879F9" strokeWidth="1" opacity="0.3" />
          ))}
        </>
      )}

      {/* Wide Sweeping 4-Lane Road */}
      <path
        d="M52 100 C 56 62, 130 48, 128 -4 L 182 -4 C 178 48, 114 62, 118 100 Z"
        fill={track.curbColorA}
      />
      <path
        d="M58 100 C 62 62, 134 48, 132 -4 L 176 -4 C 172 48, 108 62, 112 100 Z"
        fill={track.roadColor}
      />
      {/* 4-lane dashed dividers */}
      <path
        d="M85 98 C 88 62, 152 48, 154 0"
        fill="none"
        stroke={track.roadStripeColor}
        strokeWidth="3"
        strokeDasharray="8 7"
      />
      <path
        d="M71 98 C 75 62, 143 48, 143 0"
        fill="none"
        stroke={track.roadStripeColor}
        strokeWidth="1.5"
        strokeDasharray="5 7"
        opacity="0.5"
      />
      <path
        d="M99 98 C 101 62, 162 48, 165 0"
        fill="none"
        stroke={track.roadStripeColor}
        strokeWidth="1.5"
        strokeDasharray="5 7"
        opacity="0.5"
      />
    </svg>
  );
}

export function TrackSelectModal({
  gameMode,
  progress,
  onSelectTrack,
  onSelectRandomMode,
  onUnlockTrack,
  onSelectLevel,
  onSetMultiplayerAiCount,
  onBackToCharacters,
  onStartRace,
  onClose,
}: TrackSelectModalProps) {
  const isRandomMode = progress.trackSelectionMode === 'random';
  const isPartyMode = gameMode === 'multiplayer' || gameMode === 'team';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#090818]/86"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracks-modal-title"
    >
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 shrink-0">
          <h2 id="tracks-modal-title" className="font-display font-bold text-2xl sm:text-3xl text-white">
            Pick Track
          </h2>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSelectRandomMode}
              className={`px-3.5 py-2 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-2 transition-colors ${
                isRandomMode
                  ? 'bg-[#FACC15] border-[#FEF08A] text-[#0F172A]'
                  : 'bg-[#1E1B4B] border-white/15 text-slate-200 hover:border-[#FACC15]'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              <span>Random</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 bg-[#1E1B4B] border border-[#FACC15]/40 rounded-xl px-3 py-1.5">
              <span className="w-5 h-5 rounded-full bg-[#FACC15] text-[#78350F] font-display font-bold text-xs flex items-center justify-center">
                $
              </span>
              <span className="font-mono-num font-bold text-base text-[#FEF08A]">{progress.coins}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close track selection"
              className="w-10 h-10 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Difficulty or 2P AI Row */}
          {gameMode === 'multiplayer' ? (
            <div className="flex items-center justify-between gap-3 bg-[#1E1B4B] border border-white/10 rounded-2xl px-4 py-2.5">
              <span className="font-display font-bold text-sm text-white">AI Rivals</span>
              <div className="flex items-center gap-2">
                {[
                  { count: 0, label: '1v1' },
                  { count: 2, label: '+2 AI' },
                  { count: 4, label: '+4 AI' },
                ].map((opt) => (
                  <button
                    key={opt.count}
                    type="button"
                    onClick={() => onSetMultiplayerAiCount(opt.count)}
                    className={`px-4 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer whitespace-nowrap ${
                      progress.multiplayerAiCount === opt.count
                        ? 'bg-[#38BDF8] text-[#082F49]'
                        : 'bg-[#28225A] text-slate-200 hover:bg-[#3730A3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {LEVEL_ORDER.map((lvlId) => {
                const lvl = LEVELS[lvlId];
                const active = progress.selectedLevel === lvlId;
                return (
                  <button
                    key={lvlId}
                    type="button"
                    onClick={() => onSelectLevel(lvlId)}
                    className={`px-2.5 py-2 rounded-xl border-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#28225A] border-[#FACC15]'
                        : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: lvl.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="font-display font-bold text-xs sm:text-sm text-white truncate">
                        {lvl.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num font-bold text-amber-300 mt-0.5">
                      {lvl.rewardMultiplier}x
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 8 Distinct Visual Track Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {TRACK_ORDER.map((id) => {
              const track = TRACKS[id];
              const isUnlocked = isPartyMode || progress.unlockedTracks.includes(id);
              const isSelected = !isRandomMode && progress.selectedTrack === id;
              const canAfford = progress.coins >= track.unlockCost;

              return (
                <div
                  key={id}
                  onClick={() => {
                    if (isUnlocked) onSelectTrack(id);
                  }}
                  className={`rounded-2xl p-2.5 sm:p-3 border-2 flex flex-col justify-between transition-all ${
                    isUnlocked ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'bg-[#241E54] border-[#FACC15]'
                      : 'bg-[#1A163D] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div>
                    <div className="aspect-[220/96] w-full rounded-xl mb-2.5 overflow-hidden border border-white/10 relative">
                      <TrackPreviewSvg id={id} />
                      {!isUnlocked && (
                        <div className="absolute inset-0 bg-[#090818]/45 flex items-center justify-center">
                          <Lock className="w-6 h-6 text-amber-300" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2 px-0.5 mb-2.5">
                      <h4 className="font-display font-bold text-sm sm:text-base text-white truncate">
                        {track.name}
                      </h4>
                      <span className="text-[10px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                        {track.slipperyFactor > 0.3 ? 'Icy' : track.subtitle}
                      </span>
                    </div>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTrack(id);
                      }}
                      className={`w-full py-2 px-3 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FACC15] text-[#0F172A]'
                          : 'bg-[#312B78] hover:bg-[#4338CA] text-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{isSelected ? 'Selected' : 'Pick'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockTrack(id);
                      }}
                      className={`w-full py-2 px-3 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                        canAfford
                          ? 'bg-[#10B981] hover:bg-[#059669] text-[#052E16] cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>${track.unlockCost}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-[#13112B] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToCharacters}
            className="px-4 py-2.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white font-display font-semibold text-sm cursor-pointer"
          >
            Back
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onStartRace}
            className="px-7 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>{isRandomMode ? 'START RANDOM' : 'START RACE'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
