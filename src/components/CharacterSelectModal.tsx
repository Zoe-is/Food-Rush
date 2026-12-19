import { useState } from 'react';
import { ArrowRight, Check, Lock, Shield, Users, X } from 'lucide-react';
import { RACERS, RACER_ORDER } from '../game/data';
import type { GameMode, PlayerProgress, RacerId, TeamId } from '../game/types';
import { RacerAvatar } from './RacerAvatar';

interface CharacterSelectModalProps {
  gameMode: GameMode;
  progress: PlayerProgress;
  onSelectRacer: (id: RacerId) => void;
  onSelectP2Racer: (id: RacerId) => void;
  onUnlockRacer: (id: RacerId) => void;
  onSetSoloOpponents: (count: number) => void;
  onSetTeam: (team: TeamId) => void;
  onSetTeamSize: (size: number) => void;
  onContinueToTracks: () => void;
  onClose: () => void;
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-7 text-[10px] font-bold tracking-wide text-slate-400">{label}</span>
      <div className="flex-1 flex gap-0.5">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className="h-1.5 flex-1 rounded-sm"
            style={{
              backgroundColor: step <= value ? color : 'rgba(255,255,255,0.12)',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function CharacterSelectModal({
  gameMode,
  progress,
  onSelectRacer,
  onSelectP2Racer,
  onUnlockRacer,
  onSetSoloOpponents,
  onSetTeam,
  onSetTeamSize,
  onContinueToTracks,
  onClose,
}: CharacterSelectModalProps) {
  const [editingPlayer, setEditingPlayer] = useState<1 | 2>(1);

  const p1Racer = RACERS[progress.selectedRacer];
  const p2Racer = RACERS[progress.p2SelectedRacer];

  const modeTitle =
    gameMode === 'solo'
      ? 'Pick Your Racer'
      : gameMode === 'multiplayer'
      ? 'Pick P1 & P2'
      : 'Pick Team & Racer';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#090818]/86"
      role="dialog"
      aria-modal="true"
      aria-labelledby="racers-modal-title"
    >
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 shrink-0">
          <h2 id="racers-modal-title" className="font-display font-bold text-2xl sm:text-3xl text-white">
            {modeTitle}
          </h2>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2 bg-[#1E1B4B] border border-[#FACC15]/40 rounded-xl px-3 py-1.5">
              <span className="w-5 h-5 rounded-full bg-[#FACC15] text-[#78350F] font-display font-bold text-xs flex items-center justify-center">
                $
              </span>
              <span className="font-mono-num font-bold text-base text-[#FEF08A]">{progress.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to menu"
              className="w-10 h-10 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Mode-Specific Compact Controls */}
          {gameMode === 'solo' && (
            <div className="flex items-center justify-between gap-3 bg-[#1E1B4B] border border-white/10 rounded-2xl px-4 py-2.5">
              <span className="font-display font-bold text-sm text-white">Rivals</span>
              <div className="flex items-center gap-2">
                {[3, 4, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onSetSoloOpponents(count)}
                    className={`px-4 py-1.5 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                      progress.soloOpponents === count
                        ? 'bg-[#FACC15] text-[#0F172A]'
                        : 'bg-[#28225A] text-slate-200 hover:bg-[#3730A3]'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameMode === 'multiplayer' && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditingPlayer(1)}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  editingPlayer === 1
                    ? 'bg-[#1E293B] border-[#38BDF8]'
                    : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                }`}
              >
                <div className="w-16 h-16 rounded-xl bg-[#161333] border border-[#38BDF8]/40 overflow-hidden shrink-0">
                  <RacerAvatar racerId={progress.selectedRacer} size={64} fillParent />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#38BDF8]">P1 · WASD</div>
                  <div className="font-display font-bold text-lg text-white truncate">
                    {p1Racer.name}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setEditingPlayer(2)}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  editingPlayer === 2
                    ? 'bg-[#2A173B] border-[#F472B6]'
                    : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                }`}
              >
                <div className="w-16 h-16 rounded-xl bg-[#161333] border border-[#F472B6]/40 overflow-hidden shrink-0">
                  <RacerAvatar racerId={progress.p2SelectedRacer} size={64} fillParent />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#F472B6]">P2 · ARROWS</div>
                  <div className="font-display font-bold text-lg text-white truncate">
                    {p2Racer.name}
                  </div>
                </div>
              </button>
            </div>
          )}

          {gameMode === 'team' && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1E1B4B] border border-white/10 rounded-2xl px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onSetTeam('red')}
                  className={`px-4 py-1.5 rounded-xl border-2 font-display font-bold text-sm transition-colors cursor-pointer ${
                    progress.selectedTeam === 'red'
                      ? 'bg-[#DC2626] border-[#FCA5A5] text-white'
                      : 'bg-[#450A0A]/70 border-white/10 text-rose-200 hover:border-[#EF4444]'
                  }`}
                >
                  RED
                </button>
                <button
                  type="button"
                  onClick={() => onSetTeam('blue')}
                  className={`px-4 py-1.5 rounded-xl border-2 font-display font-bold text-sm transition-colors cursor-pointer ${
                    progress.selectedTeam === 'blue'
                      ? 'bg-[#2563EB] border-[#93C5FD] text-white'
                      : 'bg-[#172554]/70 border-white/10 text-sky-200 hover:border-[#3B82F6]'
                  }`}
                >
                  BLUE
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                {[2, 3, 4].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onSetTeamSize(size)}
                    className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer ${
                      progress.teamSize === size
                        ? 'bg-[#FACC15] text-[#0F172A]'
                        : 'bg-[#28225A] text-slate-200 hover:bg-[#3730A3]'
                    }`}
                  >
                    {size}v{size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hero 5-Column Character Grid — Big Uncropped Art + Tiny Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {RACER_ORDER.map((id) => {
              const racer = RACERS[id];
              const isPartyMode = gameMode === 'multiplayer';
              const isUnlocked = isPartyMode || progress.unlockedRacers.includes(id);
              const isSelectedP1 = progress.selectedRacer === id;
              const isSelectedP2 = gameMode === 'multiplayer' && progress.p2SelectedRacer === id;
              const isActiveForPicker =
                gameMode === 'multiplayer'
                  ? editingPlayer === 1
                    ? isSelectedP1
                    : isSelectedP2
                  : isSelectedP1;
              const canAfford = progress.coins >= racer.unlockCost;

              const handlePick = () => {
                if (!isUnlocked) return;
                if (gameMode === 'multiplayer' && editingPlayer === 2) {
                  onSelectP2Racer(id);
                } else {
                  onSelectRacer(id);
                }
              };

              return (
                <div
                  key={id}
                  onClick={handlePick}
                  className={`flex flex-col rounded-3xl p-2.5 sm:p-3 border-2 transition-all ${
                    isUnlocked ? 'cursor-pointer' : ''
                  } ${
                    isActiveForPicker
                      ? 'bg-[#241E54] border-[#FACC15] shadow-[0_0_0_2px_rgba(250,204,21,0.25)]'
                      : 'bg-[#1A163D] border-white/10 hover:border-white/30'
                  }`}
                >
                  {/* Large Full-Bleed Uncropped Character Image */}
                  <div className="relative aspect-square w-full rounded-2xl bg-[#161333] overflow-hidden mb-2.5 border border-white/10">
                    <RacerAvatar
                      racerId={id}
                      size={240}
                      fillParent
                      className={isUnlocked ? '' : 'opacity-75'}
                    />

                    {gameMode === 'multiplayer' && (isSelectedP1 || isSelectedP2) && (
                      <div className="absolute top-2 left-2 flex gap-1">
                        {isSelectedP1 && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#38BDF8] text-[#082F49] font-display font-bold text-[11px] shadow">
                            P1
                          </span>
                        )}
                        {isSelectedP2 && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#F472B6] text-[#0F172A] font-display font-bold text-[11px] shadow">
                            P2
                          </span>
                        )}
                      </div>
                    )}

                    {!isUnlocked && (
                      <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-[#0F172A]/90 border border-amber-300/60 flex items-center justify-center shadow">
                        <Lock className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  {/* Name */}
                  <h3 className="font-display font-bold text-lg text-white text-center leading-tight truncate mb-2">
                    {racer.name}
                  </h3>

                  {/* Compact Stat Strip */}
                  <div className="space-y-1 px-1 mb-3">
                    <MiniStat label="SPD" value={racer.stats.topSpeed} color="#FACC15" />
                    <MiniStat label="ACC" value={racer.stats.accel} color="#38BDF8" />
                    <MiniStat label="HND" value={racer.stats.handling} color="#4ADE80" />
                  </div>

                  {/* Action Button */}
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePick();
                      }}
                      className={`mt-auto w-full py-2 px-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isActiveForPicker
                          ? 'bg-[#FACC15] text-[#0F172A]'
                          : 'bg-[#312B78] hover:bg-[#4338CA] text-white'
                      }`}
                    >
                      {isActiveForPicker && <Check className="w-4 h-4" aria-hidden="true" />}
                      <span>
                        {isActiveForPicker
                          ? gameMode === 'multiplayer'
                            ? `P${editingPlayer}`
                            : 'Picked'
                          : 'Pick'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockRacer(id);
                      }}
                      className={`mt-auto w-full py-2 px-3 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                        canAfford
                          ? 'bg-[#10B981] hover:bg-[#059669] text-[#052E16] cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>${racer.unlockCost}</span>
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
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white font-display font-semibold text-sm cursor-pointer"
          >
            Back
          </button>

          <button
            type="button"
            onClick={onContinueToTracks}
            className="px-6 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Tracks</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
