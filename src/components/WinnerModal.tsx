import { useEffect, useRef } from 'react';
import { FastForward, Home, RotateCcw, Shield, Trophy } from 'lucide-react';
import { LEVELS, TRACKS } from '../game/data';
import { formatOrdinal, formatRaceTime } from '../game/rules';
import type { RaceResult } from '../game/types';
import { RacerAvatar } from './RacerAvatar';

interface WinnerModalProps {
  result: RaceResult;
  onReturnToOnlineLobby?: () => void;
  onNextRace: () => void;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export function WinnerModal({
  result,
  onReturnToOnlineLobby,
  onNextRace,
  onPlayAgain,
  onMainMenu,
}: WinnerModalProps) {
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const isTeamResult = result.gameMode === 'team' || (result.gameMode === 'online' && Boolean(result.isOnlineTeam));
  const wonSolo = result.playerPosition === 1;
  const wonTeam = isTeamResult && result.winningTeam === result.playerTeam;
  const isVictory = isTeamResult
    ? wonTeam
    : result.gameMode === 'multiplayer'
    ? result.winnerPlayerIndex !== null
    : wonSolo;

  useEffect(() => {
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors =
      isTeamResult && result.winningTeam === 'red'
        ? ['#EF4444', '#FCA5A5', '#FACC15', '#FFFFFF']
        : isTeamResult && result.winningTeam === 'blue'
        ? ['#3B82F6', '#93C5FD', '#FACC15', '#FFFFFF']
        : ['#FACC15', '#EF4444', '#38BDF8', '#4ADE80', '#F472B6', '#FFFFFF'];

    const pieces = Array.from({ length: isVictory ? 120 : 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      vy: 140 + Math.random() * 190,
      vx: (Math.random() - 0.5) * 90,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of pieces) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(frame);
    };
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isVictory, isTeamResult, result.winningTeam]);

  const track = TRACKS[result.trackId];
  const level = LEVELS[result.levelId];

  let headline = '';
  if (isTeamResult && result.winningTeam) {
    headline =
      result.winningTeam === 'red' ? 'RED TEAM WINS!' : 'BLUE TEAM WINS!';
  } else if (result.gameMode === 'multiplayer') {
    headline =
      result.winnerPlayerIndex === 0
        ? 'PLAYER 1 WINS!'
        : result.winnerPlayerIndex === 1
        ? 'PLAYER 2 WINS!'
        : `${result.winnerName} Wins!`;
  } else if (result.gameMode === 'online') {
    headline = wonSolo ? '1st Place Online Victory!' : `${result.winnerName} Wins!`;
  } else {
    headline = wonSolo
      ? '1st Place Victory!'
      : `${formatOrdinal(result.playerPosition)} Place Finish!`;
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#090818]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-modal-title"
    >
      <canvas
        ref={confettiRef}
        className="fixed inset-0 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#161333] border-2 border-[#FACC15]/50 rounded-3xl p-6 sm:p-7 shadow-2xl">
        {/* Top Trophy & Headline */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
            <Trophy className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
            <span>
              {track.name} ·{' '}
              {result.gameMode === 'multiplayer'
                ? '2P Split-Screen'
                : result.gameMode === 'online'
                ? `Online Room ${result.roomCode ?? ''}`
                : level.name}
            </span>
          </div>

          <h2 id="winner-modal-title" className="font-display font-bold text-3xl sm:text-4xl text-white">
            {headline}
          </h2>

          {/* Team Score Banner in Team Mode */}
          {isTeamResult && result.teamScores && (
            <div className="mt-4 w-full grid grid-cols-2 gap-3">
              <div
                className={`rounded-2xl p-3 border-2 ${
                  result.winningTeam === 'red'
                    ? 'bg-[#7F1D1D] border-[#FCA5A5]'
                    : 'bg-[#450A0A]/70 border-white/10'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#FCA5A5]">
                  <Shield className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>RED TEAM {result.playerTeam === 'red' ? '(YOU)' : ''}</span>
                </div>
                <div className="font-mono-num font-bold text-3xl text-white mt-0.5">
                  {result.teamScores.red} <span className="text-xs text-rose-200">PTS</span>
                </div>
              </div>

              <div
                className={`rounded-2xl p-3 border-2 ${
                  result.winningTeam === 'blue'
                    ? 'bg-[#1E3A8A] border-[#93C5FD]'
                    : 'bg-[#172554]/70 border-white/10'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#93C5FD]">
                  <Shield className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>BLUE TEAM {result.playerTeam === 'blue' ? '(YOU)' : ''}</span>
                </div>
                <div className="font-mono-num font-bold text-3xl text-white mt-0.5">
                  {result.teamScores.blue} <span className="text-xs text-sky-200">PTS</span>
                </div>
              </div>
            </div>
          )}

          {/* Individual Race Winner Card */}
          <div className="mt-4 flex items-center gap-4 bg-[#1E1B4B] border border-white/15 rounded-2xl px-5 py-3">
            <RacerAvatar racerId={result.winnerId} size={72} />
            <div className="text-left">
              <div className="text-xs font-semibold text-slate-300 uppercase">Fastest Racer</div>
              <div className="font-display font-bold text-2xl text-[#FACC15]">
                {result.winnerName}
              </div>
              <div className="font-mono-num text-xs text-slate-300 mt-0.5">
                {result.gameMode === 'multiplayer'
                  ? `Winning Time: ${formatRaceTime(result.standings[0]?.finishTime ?? result.finishTime)}`
                  : `Your Time: ${formatRaceTime(result.finishTime)}`}
              </div>
            </div>
          </div>
        </div>

        {/* Coins Breakdown */}
        <div className="grid grid-cols-3 gap-2.5 mb-5 text-center">
          <div className="bg-[#1E1B4B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[11px] font-semibold text-slate-300">Track Coins</div>
            <div className="font-mono-num font-bold text-lg text-[#FEF08A]">
              +{result.coinsCollected}
            </div>
          </div>
          <div className="bg-[#1E1B4B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[11px] font-semibold text-slate-300">Finish Bonus</div>
            <div className="font-mono-num font-bold text-lg text-[#38BDF8]">
              +{result.positionBonus + result.difficultyBonus}
            </div>
          </div>
          <div className="bg-[#28225A] border border-[#FACC15]/50 rounded-xl p-2.5">
            <div className="text-[11px] font-semibold text-amber-200">Total Earned</div>
            <div className="font-mono-num font-bold text-lg text-[#FACC15]" data-testid="coins-earned">
              +{result.totalCoinsEarned}
            </div>
          </div>
        </div>

        {/* Standings List */}
        <div className="bg-[#13112B] border border-white/10 rounded-2xl p-3 mb-5 space-y-1.5">
          {result.standings.map((entry) => (
            <div
              key={entry.slotId}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-sm ${
                entry.isPlayer ? 'bg-[#312E81] text-white font-bold' : 'text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono-num w-8 text-[#FACC15] font-bold">
                  {formatOrdinal(entry.position)}
                </span>
                {entry.team && (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      entry.team === 'red' ? 'bg-[#EF4444]' : 'bg-[#3B82F6]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{entry.name}</span>
                {entry.playerIndex === 0 && result.gameMode !== 'multiplayer' && (
                  <span className="text-xs text-[#38BDF8]">(You)</span>
                )}
                {entry.disconnected && (
                  <span className="text-[10px] font-bold text-rose-400">(DC)</span>
                )}
              </div>
              <div className="flex items-center gap-3 font-mono-num text-xs">
                {isTeamResult && (
                  <span className="text-amber-300 font-bold">+{entry.teamPoints} pts</span>
                )}
                <span>
                  {entry.finishTime !== null
                    ? formatRaceTime(entry.finishTime)
                    : `${Math.round(entry.progress * 100)}%`}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        {result.gameMode === 'online' ? (
          <div className="flex flex-col gap-2.5">
            {onReturnToOnlineLobby && (
              <button
                type="button"
                data-start="true"
                onClick={onReturnToOnlineLobby}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
                <span>RETURN TO ONLINE LOBBY</span>
              </button>
            )}
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-3 px-4 rounded-xl bg-[#1E1B4B] hover:bg-[#28225A] border border-white/15 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Leave Room / Main Menu</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onNextRace}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer"
            >
              <FastForward className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>NEXT RACE (NEW TRACK)</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onPlayAgain}
                className="w-full py-3 px-4 rounded-xl bg-[#312E81] hover:bg-[#3730A3] border border-white/15 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Replay {track.name}</span>
              </button>

              <button
                type="button"
                onClick={onMainMenu}
                className="w-full py-3 px-4 rounded-xl bg-[#1E1B4B] hover:bg-[#28225A] border border-white/15 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
