import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  MessageSquare,
  Pause,
  Shield,
  Volume2,
  VolumeX,
  WifiOff,
  Zap,
} from 'lucide-react';
import { TRACKS } from '../game/data';
import type { TouchInputState } from '../game/engine';
import { QUICK_CHAT_PRESETS } from '../game/onlineRules';
import { formatOrdinal, formatRaceTime } from '../game/rules';
import type { HudSnapshot, OnlineChatMessage, WeatherKind } from '../game/types';

interface RaceHudProps {
  hud: HudSnapshot;
  muted: boolean;
  connectionIssue?: boolean;
  onlineMessages?: OnlineChatMessage[];
  onSendOnlineChat?: (text: string) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchChange: (key: keyof Omit<TouchInputState, 'boostQueued'>, pressed: boolean) => void;
  onTouchBoost: () => void;
}

const WEATHER_LABELS: Record<WeatherKind, string> = {
  none: 'Clear Skies',
  sprinkles: 'Sugar Sprinkles',
  snow: 'Snow Flurries',
  embers: 'Volcanic Embers',
  sand: 'Sugar Sand Wind',
  steam: 'Kitchen Steam',
  neon_rain: 'Cyber Neon Rain',
  cocoa_mist: 'Marshmallow Mist',
};

export function RaceHud({
  hud,
  muted,
  connectionIssue = false,
  onlineMessages = [],
  onSendOnlineChat,
  onToggleMute,
  onPause,
  onTouchChange,
  onTouchBoost,
}: RaceHudProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const countdownText =
    hud.countdownValue === 3
      ? '3'
      : hud.countdownValue === 2
      ? '2'
      : hud.countdownValue === 1
      ? '1'
      : hud.countdownValue === 0
      ? 'GO!'
      : null;

  const track = TRACKS[hud.trackId];

  // MULTIPLAYER SPLIT-SCREEN HUD
  if (hud.gameMode === 'multiplayer' && hud.players.length >= 2) {
    const p1 = hud.players[0];
    const p2 = hud.players[1];

    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
        {/* Top Row: P1 HUD | Center Progress + Controls | P2 HUD */}
        <div className="grid grid-cols-1 md:grid-cols-3 items-start gap-2.5">
          {/* P1 HUD Cluster */}
          <div className="flex items-center justify-between gap-2.5 bg-[#0F172A]/92 border-2 border-[#38BDF8]/65 rounded-2xl px-3.5 py-2 shadow-lg">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-[#38BDF8] uppercase">
                P1 · {p1.name.replace(/^P1\s+/, '')}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-bold text-2xl text-[#FACC15]" data-testid="hud-p1-position">
                  {formatOrdinal(p1.position)}
                  <span className="text-xs text-slate-300">/{hud.totalRacers}</span>
                </span>
                <span className="font-mono-num text-sm font-bold text-white">
                  {p1.speedKmh} KM/H
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono-num text-xs font-bold text-[#FEF08A]">
                +${p1.raceCoins}
              </div>
              <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10 mt-1">
                <div
                  className="h-full"
                  style={{
                    width: `${p1.boostCharge}%`,
                    backgroundColor: p1.isBoosting ? '#38BDF8' : p1.boostCharge >= 30 ? '#FACC15' : '#64748B',
                  }}
                />
              </div>
              <div className="text-[9px] font-bold text-slate-300 mt-0.5">WASD · E/SHIFT</div>
            </div>
          </div>

          {/* Center Shared Race Progress & Controls */}
          <div className="flex items-center gap-2 justify-center">
            <div className="flex-1 max-w-xs bg-[#0F172A]/92 border-2 border-white/15 rounded-2xl px-3.5 py-2 shadow-lg">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-300 mb-1">
                <span className="truncate">{track.name}</span>
                <span className="font-mono-num text-white">{formatRaceTime(hud.elapsedSeconds)}</span>
              </div>
              <div className="relative w-full h-2.5 bg-slate-800 rounded-full border border-white/10">
                {hud.racerProgresses.map((rp) => (
                  <div
                    key={rp.slotId}
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full border border-[#0F172A]"
                    style={{
                      left: `${Math.min(100, Math.max(0, rp.progress * 100))}%`,
                      width: rp.isPlayer ? 13 : 8,
                      height: rp.isPlayer ? 13 : 8,
                      backgroundColor:
                        rp.playerIndex === 0
                          ? '#38BDF8'
                          : rp.playerIndex === 1
                          ? '#F472B6'
                          : rp.color,
                      zIndex: rp.isPlayer ? 10 : 5,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="w-10 h-10 rounded-xl bg-[#0F172A]/90 border-2 border-white/15 hover:border-[#FACC15] text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause race"
                className="w-10 h-10 rounded-xl bg-[#0F172A]/90 border-2 border-white/15 hover:border-[#FACC15] text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* P2 HUD Cluster */}
          <div className="flex items-center justify-between gap-2.5 bg-[#0F172A]/92 border-2 border-[#F472B6]/65 rounded-2xl px-3.5 py-2 shadow-lg">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-[#F472B6] uppercase">
                P2 · {p2.name.replace(/^P2\s+/, '')}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-bold text-2xl text-[#FACC15]" data-testid="hud-p2-position">
                  {formatOrdinal(p2.position)}
                  <span className="text-xs text-slate-300">/{hud.totalRacers}</span>
                </span>
                <span className="font-mono-num text-sm font-bold text-white">
                  {p2.speedKmh} KM/H
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono-num text-xs font-bold text-[#FEF08A]">
                +${p2.raceCoins}
              </div>
              <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10 mt-1">
                <div
                  className="h-full"
                  style={{
                    width: `${p2.boostCharge}%`,
                    backgroundColor: p2.isBoosting ? '#F472B6' : p2.boostCharge >= 30 ? '#FACC15' : '#64748B',
                  }}
                />
              </div>
              <div className="text-[9px] font-bold text-slate-300 mt-0.5">ARROWS · ENTER</div>
            </div>
          </div>
        </div>

        {/* Center Countdown & Pre-Race Track Banner */}
        {countdownText !== null && (
          <div className="my-auto flex flex-col items-center justify-center gap-3">
            <div className="bg-[#0F172A]/92 border-2 border-[#FACC15]/70 rounded-2xl px-5 py-2.5 text-center shadow-xl">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {hud.wasRandomTrack ? 'Random Track Selected' : 'Selected Circuit'} · {WEATHER_LABELS[hud.weather]}
              </div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-white">
                {track.name}
              </div>
            </div>
            <div
              key={countdownText}
              className="animate-countdown-pop font-display font-bold text-7xl sm:text-8xl tracking-wider select-none"
              style={{
                color: countdownText === 'GO!' ? '#4ADE80' : '#FACC15',
                WebkitTextStroke: '4px #0F172A',
                textShadow: '0 8px 0 #0F172A',
              }}
            >
              {countdownText}
            </div>
          </div>
        )}

        {/* Finished Indicator Banners if one player finishes first */}
        {countdownText === null && (p1.finished || p2.finished) && (
          <div className="my-auto grid grid-cols-2 gap-6 px-6">
            <div className="flex justify-center">
              {p1.finished && (
                <div className="bg-[#0F172A]/92 border-2 border-[#38BDF8] rounded-2xl px-5 py-2.5 text-center shadow-xl">
                  <div className="font-display font-bold text-xl text-[#38BDF8]">
                    P1 FINISHED {formatOrdinal(p1.position)}!
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-center">
              {p2.finished && (
                <div className="bg-[#0F172A]/92 border-2 border-[#F472B6] rounded-2xl px-5 py-2.5 text-center shadow-xl">
                  <div className="font-display font-bold text-xl text-[#F472B6]">
                    P2 FINISHED {formatOrdinal(p2.position)}!
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="h-2" />
      </div>
    );
  }

  // SOLO, TEAM, & ONLINE MODE HUD
  const boostReady = hud.boostCharge >= 30;
  const teamSummary = hud.teamSummary;
  const isTeamRace = Boolean(teamSummary && (hud.gameMode === 'team' || hud.isOnlineTeam));
  const localFinished = Boolean(hud.players[0]?.finished);
  const latestMsg =
    onlineMessages.length > 0 ? onlineMessages[onlineMessages.length - 1] : null;
  const showRecentToast =
    hud.gameMode === 'online' &&
    latestMsg &&
    Date.now() - latestMsg.createdAtMs < 6500;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter HUD Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Position & Speed + Online Live Leaderboard */}
        <div className="flex flex-col gap-2 items-start">
          <div className="flex items-center gap-3 bg-[#0F172A]/90 border-2 border-white/15 rounded-2xl px-3.5 py-2 shadow-lg">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">POS</div>
              <div className="font-display font-bold text-2xl sm:text-3xl leading-none text-[#FACC15]" data-testid="hud-position">
                {formatOrdinal(hud.position)}
                <span className="text-sm text-slate-300 font-semibold">/{hud.totalRacers}</span>
              </div>
            </div>
            <div className="w-px h-8 bg-white/15" />
            <div>
              <div className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">SPEED</div>
              <div className="font-mono-num font-bold text-lg sm:text-xl leading-none text-white" data-testid="hud-speed">
                {hud.speedKmh} <span className="text-xs text-slate-300">KM/H</span>
              </div>
            </div>
          </div>

          {hud.gameMode === 'online' && hud.leaderboard && hud.leaderboard.length > 0 && (
            <div
              className="hidden sm:flex flex-col gap-1 bg-[#0F172A]/88 border border-white/15 rounded-2xl px-3 py-2 shadow-lg w-52"
              data-testid="online-live-leaderboard"
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                <span>Live Standings</span>
                {hud.roomCode && <span className="font-mono-num text-slate-300">{hud.roomCode}</span>}
              </div>
              {hud.leaderboard.map((row) => (
                <div
                  key={row.slotId}
                  className={`flex items-center justify-between gap-2 text-[11px] px-1.5 py-0.5 rounded ${
                    row.isLocalPlayer ? 'bg-[#312E81] text-white font-bold' : 'text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono-num text-[#FACC15] w-4 shrink-0">{row.position}.</span>
                    {row.team && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          row.team === 'red' ? 'bg-[#EF4444]' : 'bg-[#3B82F6]'
                        }`}
                      />
                    )}
                    <span className="truncate">{row.name}</span>
                  </div>
                  <span className="font-mono-num text-[10px] shrink-0">
                    {row.disconnected ? (
                      <span className="text-rose-400 font-bold">DC</span>
                    ) : row.finished ? (
                      <span className="text-[#4ADE80] font-bold">FIN</span>
                    ) : (
                      `${Math.round(row.progress * 100)}%`
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top-Center: Track Progress + Live Team Scoreboard + Reconnecting Banner */}
        <div className="hidden md:flex flex-col items-center gap-2">
          <div className="w-64 lg:w-80 bg-[#0F172A]/90 border-2 border-white/15 rounded-2xl px-4 py-2 shadow-lg">
            <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1.5">
              <span className="truncate max-w-[140px] text-white">{track.name}</span>
              <span className="font-mono-num">{formatRaceTime(hud.elapsedSeconds)}</span>
              <span className="font-mono-num text-[#38BDF8]">{Math.round(hud.progress * 100)}%</span>
            </div>
            <div className="relative w-full h-3 bg-slate-800 rounded-full border border-white/10">
              <div
                className="h-full bg-[#38BDF8] rounded-full"
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
              {hud.racerProgresses.map((rp) => (
                <div
                  key={rp.slotId}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full border border-[#0F172A]"
                  style={{
                    left: `${Math.min(100, Math.max(0, rp.progress * 100))}%`,
                    width: rp.isPlayer ? 14 : 9,
                    height: rp.isPlayer ? 14 : 9,
                    backgroundColor: rp.isPlayer ? '#FACC15' : rp.color,
                    zIndex: rp.isPlayer ? 10 : 5,
                  }}
                />
              ))}
              <Flag
                className="w-3.5 h-3.5 text-[#FACC15] absolute -right-1 -top-3.5"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Live Team Leaderboard */}
          {isTeamRace && teamSummary && (
            <div
              className="flex items-center gap-3 bg-[#0F172A]/92 border-2 border-white/15 rounded-xl px-4 py-1.5 shadow-lg text-xs"
              data-testid="team-live-scoreboard"
            >
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#EF4444] fill-current" aria-hidden="true" />
                <span className="font-display font-bold text-[#FCA5A5]">RED</span>
                <span className="font-mono-num font-bold text-base text-white">
                  {teamSummary.redScore}
                </span>
              </div>
              <span className="text-slate-400 font-bold">vs</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num font-bold text-base text-white">
                  {teamSummary.blueScore}
                </span>
                <span className="font-display font-bold text-[#93C5FD]">BLUE</span>
                <Shield className="w-3.5 h-3.5 text-[#3B82F6] fill-current" aria-hidden="true" />
              </div>
            </div>
          )}

          {hud.gameMode === 'online' && connectionIssue && (
            <div className="flex items-center gap-2 bg-[#7F1D1D]/95 border border-[#FCA5A5]/60 rounded-xl px-3.5 py-1.5 text-xs font-bold text-rose-100 shadow-lg">
              <WifiOff className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
              <span>Reconnecting to live race...</span>
            </div>
          )}
        </div>

        {/* Top-Right: Race Coins & Utility Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="flex items-center gap-2 bg-[#0F172A]/90 border-2 border-[#FACC15]/40 rounded-xl px-3 py-2 shadow-lg">
            <span className="w-5 h-5 rounded-full bg-[#FACC15] text-[#78350F] font-display font-bold text-xs flex items-center justify-center">
              $
            </span>
            <span className="font-mono-num font-bold text-base text-[#FEF08A]" data-testid="hud-coins">
              +{hud.raceCoins}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 rounded-xl bg-[#0F172A]/90 border-2 border-white/15 hover:border-[#FACC15] text-white flex items-center justify-center shadow-lg cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-amber-300" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause race"
            className="w-10 h-10 rounded-xl bg-[#0F172A]/90 border-2 border-white/15 hover:border-[#FACC15] text-white flex items-center justify-center shadow-lg cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Slim Progress Strip + Mobile Team Score */}
      <div className="flex md:hidden flex-col items-center gap-1.5">
        <div className="flex items-center gap-2 bg-[#0F172A]/88 border border-white/15 rounded-xl px-3 py-1.5 shadow-md w-full max-w-[260px]">
          <span className="font-mono-num text-[11px] font-bold text-slate-200">
            {formatRaceTime(hud.elapsedSeconds)}
          </span>
          <div className="relative flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#38BDF8] rounded-full"
              style={{ width: `${Math.round(hud.progress * 100)}%` }}
            />
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#38BDF8]">
            {Math.round(hud.progress * 100)}%
          </span>
        </div>

        {isTeamRace && teamSummary && (
          <div className="flex items-center gap-3 bg-[#0F172A]/90 border border-white/15 rounded-xl px-3 py-1 text-xs font-bold">
            <span className="text-[#FCA5A5]">RED {teamSummary.redScore}</span>
            <span className="text-slate-400">-</span>
            <span className="text-[#93C5FD]">BLUE {teamSummary.blueScore}</span>
          </div>
        )}

        {hud.gameMode === 'online' && connectionIssue && (
          <div className="flex items-center gap-1.5 bg-[#7F1D1D]/95 border border-[#FCA5A5]/60 rounded-xl px-3 py-1 text-[11px] font-bold text-rose-100">
            <WifiOff className="w-3 h-3 animate-pulse" aria-hidden="true" />
            <span>Reconnecting...</span>
          </div>
        )}
      </div>

      {/* Transient Center Countdown & Track Reveal Overlay */}
      {countdownText !== null && (
        <div className="my-auto flex flex-col items-center justify-center gap-3">
          <div className="bg-[#0F172A]/92 border-2 border-[#FACC15]/70 rounded-2xl px-5 py-2.5 text-center shadow-xl">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              {hud.wasRandomTrack ? 'Random Track Selected' : 'Selected Circuit'} · {WEATHER_LABELS[hud.weather]}
            </div>
            <div className="font-display font-bold text-2xl sm:text-3xl text-white" data-testid="countdown-track-name">
              {track.name}
            </div>
          </div>

          <div
            key={countdownText}
            className="animate-countdown-pop font-display font-bold text-7xl sm:text-8xl tracking-wider select-none"
            style={{
              color: countdownText === 'GO!' ? '#4ADE80' : '#FACC15',
              WebkitTextStroke: '4px #0F172A',
              textShadow: '0 8px 0 #0F172A',
            }}
          >
            {countdownText}
          </div>
        </div>
      )}

      {/* Online Finished Waiting Banner */}
      {countdownText === null && hud.gameMode === 'online' && localFinished && (
        <div className="my-auto flex justify-center">
          <div className="bg-[#0F172A]/92 border-2 border-[#4ADE80] rounded-2xl px-5 py-2.5 text-center shadow-xl">
            <div className="font-display font-bold text-xl text-[#4ADE80]">
              FINISHED {formatOrdinal(hud.position)}!
            </div>
            <div className="text-xs text-slate-200">
              Waiting for remaining online racers...
            </div>
          </div>
        </div>
      )}

      {/* Incoming Online Quick Chat Toast */}
      {showRecentToast && latestMsg && (
        <div className="mx-auto mb-2 bg-[#0F172A]/92 border border-[#38BDF8]/50 rounded-xl px-3.5 py-1.5 text-xs shadow-lg max-w-xs truncate">
          <span className="font-bold text-[#FACC15]">{latestMsg.username}: </span>
          <span className="text-white">{latestMsg.text}</span>
        </div>
      )}

      {/* Bottom Perimeter: Boost Meter + Responsive Touch Controls */}
      <div className="flex items-end justify-between gap-2 sm:gap-4 mt-auto">
        <div className="flex flex-col gap-2">
          <div className="flex lg:hidden items-center gap-2 pointer-events-auto">
            <button
              type="button"
              aria-label="Steer left"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchChange('left', true);
              }}
              onPointerUp={() => onTouchChange('left', false)}
              onPointerCancel={() => onTouchChange('left', false)}
              className="w-13 h-13 rounded-2xl bg-[#0F172A]/85 active:bg-[#312E81] border-2 border-white/25 text-white flex items-center justify-center shadow-lg"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="Steer right"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchChange('right', true);
              }}
              onPointerUp={() => onTouchChange('right', false)}
              onPointerCancel={() => onTouchChange('right', false)}
              className="w-13 h-13 rounded-2xl bg-[#0F172A]/85 active:bg-[#312E81] border-2 border-white/25 text-white flex items-center justify-center shadow-lg"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-end gap-2">
            <div className="bg-[#0F172A]/90 border-2 border-white/15 rounded-2xl px-3 py-2 w-36 sm:w-52 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="flex items-center gap-1 text-slate-200">
                  <Zap className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                  <span>
                    BOOST <span className="hidden sm:inline">[SPACE]</span>
                  </span>
                </span>
                <span className={hud.isBoosting ? 'text-[#38BDF8]' : boostReady ? 'text-[#4ADE80]' : 'text-slate-400'}>
                  {hud.isBoosting ? 'TURBO' : boostReady ? 'READY' : `${hud.boostCharge}%`}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full"
                  style={{
                    width: `${hud.boostCharge}%`,
                    backgroundColor: hud.isBoosting ? '#38BDF8' : boostReady ? '#FACC15' : '#64748B',
                  }}
                />
              </div>
            </div>

            {hud.gameMode === 'online' && onSendOnlineChat && (
              <div className="relative pointer-events-auto">
                {chatOpen && (
                  <div className="absolute bottom-12 left-0 w-60 bg-[#0F172A]/95 border-2 border-[#38BDF8]/50 rounded-2xl p-2.5 shadow-2xl flex flex-wrap gap-1.5">
                    {QUICK_CHAT_PRESETS.map((msg) => (
                      <button
                        key={msg}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSendOnlineChat(msg);
                          setChatOpen(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-[11px] font-semibold text-white cursor-pointer"
                      >
                        {msg}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setChatOpen((v) => !v);
                  }}
                  aria-label="Toggle quick chat"
                  className="h-11 px-3 rounded-2xl bg-[#0F172A]/90 border-2 border-white/20 hover:border-[#38BDF8] text-white flex items-center gap-1.5 shadow-lg cursor-pointer text-xs font-bold"
                >
                  <MessageSquare className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span className="hidden sm:inline">Chat</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex lg:hidden items-end gap-2 pointer-events-auto">
          <button
            type="button"
            aria-label="Activate boost"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchBoost();
            }}
            disabled={!boostReady}
            className={`w-12 h-12 rounded-2xl border-2 font-display font-bold text-[10px] flex flex-col items-center justify-center shadow-lg ${
              boostReady
                ? 'bg-[#FACC15] border-[#FEF08A] text-[#0F172A]'
                : 'bg-[#0F172A]/75 border-white/15 text-slate-400'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>BOOST</span>
          </button>

          <button
            type="button"
            aria-label="Slow down"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onTouchChange('down', true);
            }}
            onPointerUp={() => onTouchChange('down', false)}
            onPointerCancel={() => onTouchChange('down', false)}
            className="w-12 h-12 rounded-2xl bg-[#0F172A]/85 active:bg-rose-900 border-2 border-white/25 text-white flex items-center justify-center shadow-lg"
          >
            <ArrowDown className="w-6 h-6" />
          </button>

          <button
            type="button"
            aria-label="Accelerate"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onTouchChange('up', true);
            }}
            onPointerUp={() => onTouchChange('up', false)}
            onPointerCancel={() => onTouchChange('up', false)}
            className="w-14 h-14 rounded-2xl bg-[#10B981] active:bg-[#059669] border-2 border-[#A7F3D0] text-[#052E16] flex items-center justify-center shadow-lg"
          >
            <ArrowUp className="w-7 h-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
