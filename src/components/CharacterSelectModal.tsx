import { useState } from 'react';
import { ArrowRight, Check, Info, Lock, Shield, Users, X } from 'lucide-react';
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

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 text-slate-300 font-semibold">{label}</span>
      <div className="flex-1 flex gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className="h-2 flex-1 rounded-sm"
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
      ? 'Solo Race · Choose Your Racer'
      : gameMode === 'multiplayer'
      ? '2P Split-Screen · Choose Both Racers'
      : 'Team Race · Choose Squad & Racer';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-[#090818]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="racers-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Step 1 of 2 · Racer &amp; Squad Setup
            </div>
            <h2 id="racers-modal-title" className="font-display font-bold text-2xl sm:text-3xl text-white">
              {modeTitle}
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
              aria-label="Back to game mode menu"
              className="w-10 h-10 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Mode-Specific Top Configuration */}
          {gameMode === 'solo' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1E1B4B] border border-white/10 rounded-2xl p-4">
              <div>
                <div className="font-display font-bold text-base text-white">
                  Computer Opponents
                </div>
                <p className="text-xs text-slate-300">
                  Race against 3 to 5 AI food racers on the circuit.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {[3, 4, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onSetSoloOpponents(count)}
                    className={`px-4 py-2 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                      progress.soloOpponents === count
                        ? 'bg-[#FACC15] text-[#0F172A]'
                        : 'bg-[#28225A] text-slate-200 hover:bg-[#3730A3]'
                    }`}
                  >
                    {count} Rivals
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameMode === 'multiplayer' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(1)}
                  className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                    editingPlayer === 1
                      ? 'bg-[#1E293B] border-[#38BDF8]'
                      : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="w-14 h-14 rounded-xl bg-[#0F172A] border border-[#38BDF8]/40 flex items-center justify-center shrink-0">
                    <RacerAvatar racerId={progress.selectedRacer} size={50} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#38BDF8]">PLAYER 1 · WASD + E / L-SHIFT</div>
                    <div className="font-display font-bold text-lg text-white truncate">
                      {p1Racer.name}
                    </div>
                    <div className="text-xs text-slate-300">
                      {editingPlayer === 1 ? 'Picking now below' : 'Click to change'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingPlayer(2)}
                  className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                    editingPlayer === 2
                      ? 'bg-[#2A173B] border-[#F472B6]'
                      : 'bg-[#1E1B4B] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="w-14 h-14 rounded-xl bg-[#0F172A] border border-[#F472B6]/40 flex items-center justify-center shrink-0">
                    <RacerAvatar racerId={progress.p2SelectedRacer} size={50} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#F472B6]">PLAYER 2 · ARROWS + ENTER / R-SHIFT</div>
                    <div className="font-display font-bold text-lg text-white truncate">
                      {p2Racer.name}
                    </div>
                    <div className="text-xs text-slate-300">
                      {editingPlayer === 2 ? 'Picking now below' : 'Click to change'}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-start gap-2.5 bg-[#0F172A]/85 border border-[#38BDF8]/30 rounded-xl px-4 py-2.5 text-xs text-slate-300">
                <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-white">Local Split-Screen Ready:</strong> All 5 characters are open for P1 &amp; P2 on one keyboard. Want to race friends on separate phones or computers? Choose <strong className="text-[#4ADE80]">Online Race</strong> from the Main Menu!
                </span>
              </div>
            </div>
          )}

          {gameMode === 'team' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Team Picker */}
              <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4">
                <div className="font-display font-bold text-base text-white mb-2.5 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                  <span>Select Your Team</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSetTeam('red')}
                    className={`py-3 px-4 rounded-xl border-2 font-display font-bold text-base transition-colors cursor-pointer ${
                      progress.selectedTeam === 'red'
                        ? 'bg-[#DC2626] border-[#FCA5A5] text-white'
                        : 'bg-[#450A0A]/70 border-white/10 text-rose-200 hover:border-[#EF4444]'
                    }`}
                  >
                    RED TEAM
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTeam('blue')}
                    className={`py-3 px-4 rounded-xl border-2 font-display font-bold text-base transition-colors cursor-pointer ${
                      progress.selectedTeam === 'blue'
                        ? 'bg-[#2563EB] border-[#93C5FD] text-white'
                        : 'bg-[#172554]/70 border-white/10 text-sky-200 hover:border-[#3B82F6]'
                    }`}
                  >
                    BLUE TEAM
                  </button>
                </div>
              </div>

              {/* Team Size Picker */}
              <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
                <div className="font-display font-bold text-base text-white mb-2.5 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>Racers Per Team</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[2, 3, 4].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onSetTeamSize(size)}
                      className={`py-3 px-3 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer ${
                        progress.teamSize === size
                          ? 'bg-[#FACC15] text-[#0F172A]'
                          : 'bg-[#28225A] text-slate-200 hover:bg-[#3730A3]'
                      }`}
                    >
                      {size} vs {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Character Cards Grid */}
          <div className="flex flex-wrap justify-center gap-4">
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

              return (
                <div
                  key={id}
                  className={`w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)] flex flex-col justify-between rounded-2xl p-4 border-2 transition-colors ${
                    isActiveForPicker
                      ? 'bg-[#28225A] border-[#FACC15]'
                      : 'bg-[#1E1B4B] border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3.5 mb-3">
                      <div className="w-20 h-20 rounded-2xl bg-[#13112B] border border-white/10 flex items-center justify-center shrink-0">
                        <RacerAvatar racerId={id} size={74} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-xl text-white leading-tight">
                          {racer.name}
                        </h3>
                        <div className="text-xs font-semibold text-amber-300 mt-0.5">
                          {racer.nickname}
                        </div>
                        {gameMode === 'multiplayer' && (isSelectedP1 || isSelectedP2) && (
                          <div className="text-[11px] font-bold mt-1 text-[#38BDF8]">
                            {isSelectedP1 && isSelectedP2
                              ? 'Picked by P1 & P2'
                              : isSelectedP1
                              ? 'Player 1 Active'
                              : 'Player 2 Active'}
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">{racer.tagline}</p>

                    <div className="space-y-1.5 mb-4">
                      <StatBar label="Speed" value={racer.stats.topSpeed} color="#FACC15" />
                      <StatBar label="Accel" value={racer.stats.accel} color="#38BDF8" />
                      <StatBar label="Handling" value={racer.stats.handling} color="#4ADE80" />
                    </div>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (gameMode === 'multiplayer' && editingPlayer === 2) {
                          onSelectP2Racer(id);
                        } else {
                          onSelectRacer(id);
                        }
                      }}
                      className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        isActiveForPicker
                          ? 'bg-[#FACC15] text-[#0F172A]'
                          : 'bg-[#3730A3] hover:bg-[#4338CA] text-white'
                      }`}
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isActiveForPicker
                          ? gameMode === 'multiplayer'
                            ? `P${editingPlayer} Selected`
                            : 'Selected'
                          : gameMode === 'multiplayer'
                          ? `Pick for P${editingPlayer}`
                          : `Select ${racer.name}`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockRacer(id)}
                      className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                        canAfford
                          ? 'bg-[#10B981] hover:bg-[#059669] text-[#052E16] cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>Unlock · {racer.unlockCost} Coins</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Footer CTA */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#13112B] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white font-display font-semibold text-sm cursor-pointer"
          >
            Back to Modes
          </button>

          <button
            type="button"
            onClick={onContinueToTracks}
            className="px-6 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Continue to Tracks</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
