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

  const recentLabels = progress.recentTracks
    .slice(-4)
    .map((id) => TRACKS[id]?.name)
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-[#090818]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracks-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Step 2 of 2 · Track &amp; Race Rules
            </div>
            <h2 id="tracks-modal-title" className="font-display font-bold text-2xl sm:text-3xl text-white">
              Choose Circuit &amp; Difficulty
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-[#1E1B4B] border border-[#FACC15]/40 rounded-xl px-3.5 py-1.5">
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

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* RANDOM TRACK Rotation Banner */}
          <div
            className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
              isRandomMode
                ? 'bg-[#28225A] border-[#FACC15]'
                : 'bg-[#1E1B4B] border-white/15'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Shuffle className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                <h3 className="font-display font-bold text-xl text-white">
                  RANDOM TRACK ROTATION
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-300">
                Automatically picks a fresh track before each race without repeating the previous circuit.
                {recentLabels.length > 0 && (
                  <span className="block text-amber-200/90 mt-1">
                    Recently raced: {recentLabels.join(' · ')}
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onSelectRandomMode}
              className={`px-5 py-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap ${
                isRandomMode
                  ? 'bg-[#FACC15] text-[#0F172A]'
                  : 'bg-[#3730A3] hover:bg-[#4338CA] text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              <span>{isRandomMode ? 'Random Track Active' : 'Use Random Track'}</span>
            </button>
          </div>

          {/* Difficulty or Multiplayer AI Rivals */}
          {gameMode === 'multiplayer' ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1E1B4B] border border-white/10 rounded-2xl p-4">
              <div>
                <div className="font-display font-bold text-base text-white">
                  Traffic &amp; AI Challengers
                </div>
                <p className="text-xs text-slate-300">
                  Race pure 1v1 or add computer racers to the split-screen showdown.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { count: 0, label: '1v1 Pure' },
                  { count: 2, label: '+2 AI' },
                  { count: 4, label: '+4 AI' },
                ].map((opt) => (
                  <button
                    key={opt.count}
                    type="button"
                    onClick={() => onSetMultiplayerAiCount(opt.count)}
                    className={`px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer whitespace-nowrap ${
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
            <div>
              <h3 className="font-display font-bold text-lg text-white mb-2.5">
                Difficulty Level
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {LEVEL_ORDER.map((lvlId) => {
                  const lvl = LEVELS[lvlId];
                  const active = progress.selectedLevel === lvlId;
                  return (
                    <button
                      key={lvlId}
                      type="button"
                      onClick={() => onSelectLevel(lvlId)}
                      className={`p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#28225A] border-[#FACC15]'
                          : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-num text-xs font-bold text-slate-300">
                          LVL {lvl.id}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: lvl.accentColor }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="font-display font-bold text-base text-white mt-0.5">
                        {lvl.name}
                      </div>
                      <div className="text-xs font-semibold text-amber-300 mt-1">
                        {lvl.rewardMultiplier}x Coins
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* All 8 Unique Tracks */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h3 className="font-display font-bold text-lg text-white">
                All 8 Racing Environments
              </h3>
              <span className="text-xs text-slate-300">
                {isPartyMode
                  ? 'All 8 tracks open in party mode'
                  : `${progress.unlockedTracks.length} of 8 tracks unlocked`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {TRACK_ORDER.map((id) => {
                const track = TRACKS[id];
                const isUnlocked = isPartyMode || progress.unlockedTracks.includes(id);
                const isSelected = !isRandomMode && progress.selectedTrack === id;
                const canAfford = progress.coins >= track.unlockCost;

                return (
                  <div
                    key={id}
                    className={`rounded-2xl p-3.5 border-2 flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#28225A] border-[#FACC15]'
                        : 'bg-[#1E1B4B] border-white/10'
                    }`}
                  >
                    <div>
                      {/* Mini Track Environment Preview */}
                      <div
                        className="h-14 rounded-xl mb-2.5 relative overflow-hidden border border-white/10 flex items-center justify-center"
                        style={{ backgroundColor: track.grassColorA }}
                      >
                        {id === 'chocolate' && (
                          <div className="absolute inset-y-0 left-2 right-2 flex justify-between pointer-events-none">
                            <div className="w-3 h-full bg-[#3E1B08]" />
                            <div className="w-3 h-full bg-[#3E1B08]" />
                          </div>
                        )}
                        <div
                          className="w-16 h-full border-x-[6px]"
                          style={{
                            backgroundColor: track.roadColor,
                            borderColor: track.curbColorA,
                          }}
                        >
                          <div
                            className="w-1 h-full mx-auto opacity-85"
                            style={{ backgroundColor: track.roadStripeColor }}
                          />
                        </div>
                      </div>

                      <h4 className="font-display font-bold text-lg text-white leading-tight">
                        {track.name}
                      </h4>
                      <div className="text-[11px] font-semibold text-amber-300 mt-0.5">
                        {track.subtitle}
                        {track.slipperyFactor > 0.3 && ' · Icy Drift'}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1.5 mb-3">
                        {track.description}
                      </p>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectTrack(id)}
                        className={`w-full py-2 px-3 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#FACC15] text-[#0F172A]'
                            : 'bg-[#3730A3] hover:bg-[#4338CA] text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isSelected ? 'Selected' : 'Pick Track'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockTrack(id)}
                        className={`w-full py-2 px-3 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                          canAfford
                            ? 'bg-[#10B981] hover:bg-[#059669] text-[#052E16] cursor-pointer'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Unlock · {track.unlockCost}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#13112B] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToCharacters}
            className="px-4 py-2.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white font-display font-semibold text-sm cursor-pointer"
          >
            Back to Racers
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onStartRace}
            className="px-7 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>{isRandomMode ? 'START RANDOM RACE' : `RACE ${TRACKS[progress.selectedTrack].name.toUpperCase()}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
