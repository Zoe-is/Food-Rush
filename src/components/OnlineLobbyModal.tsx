import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Link2,
  LogOut,
  MessageSquare,
  Play,
  Send,
  Shield,
  Users,
  WifiOff,
} from 'lucide-react';
import { LEVELS, LEVEL_ORDER, RACERS, RACER_ORDER, TRACKS, TRACK_ORDER } from '../game/data';
import {
  buildInviteUrl,
  isPlayerStale,
  QUICK_CHAT_PRESETS,
} from '../game/onlineRules';
import type {
  LevelId,
  OnlineChatMessage,
  OnlinePlayer,
  OnlineRaceType,
  OnlineRoom,
  RacerId,
  TeamId,
  TrackId,
} from '../game/types';
import { RacerAvatar } from './RacerAvatar';

interface OnlineLobbyModalProps {
  room: OnlineRoom;
  players: OnlinePlayer[];
  messages: OnlineChatMessage[];
  localUid: string;
  connectionIssue: boolean;
  isStartingRace: boolean;
  onUpdateSettings: (
    updates: Partial<Pick<OnlineRoom, 'trackId' | 'levelId' | 'aiCount' | 'raceType'>>
  ) => void;
  onUpdateLocalPlayer: (
    updates: Partial<Pick<OnlinePlayer, 'racerId' | 'team' | 'ready'>>
  ) => void;
  onSendChat: (text: string) => void;
  onStartRace: () => void;
  onLeaveRoom: () => void;
}

export function OnlineLobbyModal({
  room,
  players,
  messages,
  localUid,
  connectionIssue,
  isStartingRace,
  onUpdateSettings,
  onUpdateLocalPlayer,
  onSendChat,
  onStartRace,
  onLeaveRoom,
}: OnlineLobbyModalProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [chatText, setChatText] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 2000);
    return () => window.clearInterval(timer);
  }, []);

  const isHost = room.hostUid === localUid;
  const localPlayer = players.find((p) => p.uid === localUid) ?? null;
  const selectedTrack = TRACKS[room.trackId];
  const selectedLevel = LEVELS[room.levelId];
  const canStart = players.length >= 2 || room.aiCount >= 1;
  const readyCount = players.filter((p) => p.ready).length;

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType((cur) => (cur === type ? null : cur)), 2000);
    } catch {
      // Clipboard blocked in restricted iframe: fallback promptless select if needed
    }
  };

  const inviteUrl =
    typeof window !== 'undefined' ? buildInviteUrl(window.location.origin, room.roomCode) : '';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#090818]/86"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-lobby-title"
    >
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Top Lobby Bar: Room Code, Copy Link, Player Count */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 bg-[#13112B] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-[11px] font-bold text-[#4ADE80] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {players.length < 2
                    ? 'WAITING FOR PLAYERS...'
                    : `${readyCount}/${players.length} PLAYERS READY`}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-0.5">
                <h2 id="online-lobby-title" className="font-display font-bold text-xl sm:text-2xl text-white">
                  ROOM{' '}
                  <span
                    className="font-mono-num text-[#FACC15] tracking-widest"
                    data-testid="lobby-room-code"
                  >
                    {room.roomCode}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => copyText(room.roomCode, 'code')}
                  className="px-2.5 py-1 rounded-lg bg-[#272356] hover:bg-[#3730A3] text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  {copiedType === 'code' ? (
                    <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedType === 'code' ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="px-3 py-1.5 rounded-xl bg-[#1E1B4B] border border-white/15 text-xs font-bold text-white flex items-center gap-1.5"
              data-testid="lobby-player-count"
            >
              <Users className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>
                {players.length} / {room.maxPlayers} Connected
              </span>
            </div>

            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'link')}
              data-testid="copy-invite-link-btn"
              className="px-4 py-2 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#082F49] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedType === 'link' ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Link2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedType === 'link' ? 'Invite Link Copied!' : 'Copy Invitation Link'}</span>
            </button>
          </div>
        </div>

        {/* Reconnecting Banner */}
        {connectionIssue && (
          <div className="px-5 py-2 bg-[#7F1D1D] border-b border-[#FCA5A5]/40 text-xs sm:text-sm font-bold text-rose-100 flex items-center justify-center gap-2 shrink-0">
            <WifiOff className="w-4 h-4 animate-pulse" aria-hidden="true" />
            <span>Connection unstable — Reconnecting to lobby...</span>
          </div>
        )}

        {/* Main Body: Left = Players + Your Setup | Right = Track/Settings + Quick Chat */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Connected Players & Personal Controls */}
          <div className="lg:col-span-7 space-y-4">
            {/* Connected Players List */}
            <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display font-bold text-lg text-white">Connected Racers</h3>
                <span className="text-xs text-slate-300">
                  {room.raceType === 'team' ? 'Red vs Blue Teams' : 'Free-For-All'}
                </span>
              </div>

              <div className="space-y-2">
                {players.map((p) => {
                  const isMe = p.uid === localUid;
                  const isRoomHost = p.uid === room.hostUid;
                  const stale = !p.connected || isPlayerStale(p.lastSeenAtMs, nowMs);
                  const teamBorder =
                    room.raceType === 'team'
                      ? p.team === 'red'
                        ? 'border-l-4 border-l-[#EF4444]'
                        : 'border-l-4 border-l-[#3B82F6]'
                      : '';

                  return (
                    <div
                      key={p.uid}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${teamBorder} ${
                        isMe
                          ? 'bg-[#28225A] border-[#FACC15]/60'
                          : 'bg-[#13112B] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#0F172A] border border-white/10 flex items-center justify-center shrink-0">
                          <RacerAvatar racerId={p.racerId} size={40} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display font-bold text-base text-white truncate">
                              {p.username}
                            </span>
                            {isMe && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#38BDF8]/20 text-[#38BDF8]">
                                YOU
                              </span>
                            )}
                            {isRoomHost && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FACC15]/20 text-[#FACC15]">
                                <Crown className="w-3 h-3" aria-hidden="true" />
                                HOST
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-300 flex items-center gap-2">
                            <span>{RACERS[p.racerId].name}</span>
                            {room.raceType === 'team' && (
                              <span
                                className={`font-bold ${
                                  p.team === 'red' ? 'text-[#FCA5A5]' : 'text-[#93C5FD]'
                                }`}
                              >
                                · {p.team === 'red' ? 'RED TEAM' : 'BLUE TEAM'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {stale ? (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-950 border border-rose-500/40 text-[11px] font-bold text-rose-200">
                            Reconnecting
                          </span>
                        ) : p.ready ? (
                          <span className="px-2.5 py-1 rounded-lg bg-[#064E3B] border border-[#34D399]/50 text-[11px] font-bold text-[#6EE7B7]">
                            READY
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-white/10 text-[11px] font-bold text-slate-300">
                            NOT READY
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Your Racer & Team Switcher */}
            {localPlayer && (
              <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display font-bold text-base text-white">
                    Your Character &amp; Status
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateLocalPlayer({ ready: !localPlayer.ready })}
                    data-testid="toggle-ready-btn"
                    className={`px-4 py-2 rounded-xl font-display font-bold text-xs cursor-pointer ${
                      localPlayer.ready
                        ? 'bg-[#10B981] text-[#052E16]'
                        : 'bg-[#FACC15] text-[#0F172A]'
                    }`}
                  >
                    {localPlayer.ready ? 'Ready! (Click to Unready)' : 'Mark as Ready'}
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {RACER_ORDER.map((id: RacerId) => {
                    const active = localPlayer.racerId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateLocalPlayer({ racerId: id })}
                        className={`flex flex-col items-center p-2 rounded-xl border-2 cursor-pointer ${
                          active
                            ? 'bg-[#28225A] border-[#FACC15]'
                            : 'bg-[#13112B] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <RacerAvatar racerId={id} size={36} />
                        <span className="text-[10px] font-bold text-white mt-1 truncate max-w-full">
                          {RACERS[id].name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {room.raceType === 'team' && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {(['red', 'blue'] as TeamId[]).map((team) => {
                      const active = localPlayer.team === team;
                      return (
                        <button
                          key={team}
                          type="button"
                          onClick={() => onUpdateLocalPlayer({ team })}
                          className={`py-2.5 px-3 rounded-xl border-2 font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                            team === 'red'
                              ? active
                                ? 'bg-[#DC2626] border-[#FCA5A5] text-white'
                                : 'bg-[#450A0A]/70 border-white/10 text-rose-200'
                              : active
                              ? 'bg-[#2563EB] border-[#93C5FD] text-white'
                              : 'bg-[#172554]/70 border-white/10 text-sky-200'
                          }`}
                        >
                          <Shield className="w-4 h-4 fill-current" aria-hidden="true" />
                          <span>{team === 'red' ? 'JOIN RED TEAM' : 'JOIN BLUE TEAM'}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Track/Match Settings + Quick Chat */}
          <div className="lg:col-span-5 space-y-4 flex flex-col">
            {/* Race Settings (Editable by Host, Read-Only for Guests) */}
            <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-white">
                  Track &amp; Race Setup
                </h3>
                <span className="text-[11px] font-bold text-amber-300">
                  {isHost ? 'Host Controls' : `Host: ${room.hostName}`}
                </span>
              </div>

              {isHost ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'ffa', label: 'Free-For-All' },
                        { id: 'team', label: 'Red vs Blue' },
                      ] as Array<{ id: OnlineRaceType; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ raceType: opt.id })}
                        className={`py-2 px-3 rounded-xl border text-xs font-display font-bold cursor-pointer ${
                          room.raceType === opt.id
                            ? 'bg-[#FACC15] border-[#FEF08A] text-[#0F172A]'
                            : 'bg-[#13112B] border-white/10 text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {TRACK_ORDER.map((id: TrackId) => {
                      const t = TRACKS[id];
                      const active = room.trackId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUpdateSettings({ trackId: id })}
                          className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold truncate cursor-pointer ${
                            active
                              ? 'bg-[#28225A] border-[#FACC15] text-white'
                              : 'bg-[#13112B] border-white/10 text-slate-300'
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] font-bold text-slate-300 mb-1">AI Racers</div>
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onUpdateSettings({ aiCount: c })}
                            className={`flex-1 py-1.5 rounded-lg font-mono-num text-xs font-bold cursor-pointer ${
                              room.aiCount === c
                                ? 'bg-[#38BDF8] text-[#082F49]'
                                : 'bg-[#13112B] text-slate-300'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold text-slate-300 mb-1">Difficulty</div>
                      <div className="flex gap-1">
                        {LEVEL_ORDER.map((lvl: LevelId) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => onUpdateSettings({ levelId: lvl })}
                            className={`flex-1 py-1.5 rounded-lg font-mono-num text-xs font-bold cursor-pointer ${
                              room.levelId === lvl
                                ? 'bg-[#FACC15] text-[#0F172A]'
                                : 'bg-[#13112B] text-slate-300'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-[#13112B] border border-white/10 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Selected Track</span>
                    <span className="font-bold text-white">{selectedTrack.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mode</span>
                    <span className="font-bold text-amber-300">
                      {room.raceType === 'team' ? 'Red vs Blue Team' : 'Free-For-All'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Difficulty · AI Rivals</span>
                    <span className="font-bold text-white">
                      {selectedLevel.name} · {room.aiCount} Bot{room.aiCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Chat Panel */}
            <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-4 flex-1 flex flex-col min-h-[230px]">
              <div className="flex items-center gap-2 mb-2.5">
                <MessageSquare className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <h3 className="font-display font-bold text-sm text-white">Quick Chat</h3>
              </div>

              <div className="flex-1 max-h-40 overflow-y-auto bg-[#13112B] border border-white/10 rounded-xl p-2.5 space-y-1.5 mb-2.5 text-xs">
                {messages.length === 0 ? (
                  <div className="text-slate-400 text-center py-6">
                    Say hello or share a quick chat message!
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="leading-snug">
                      <span className="font-bold text-[#FACC15]">{m.username}: </span>
                      <span className="text-slate-100">{m.text}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {QUICK_CHAT_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSendChat(preset)}
                    className="px-2.5 py-1 rounded-lg bg-[#28225A] hover:bg-[#3730A3] text-[11px] font-semibold text-slate-100 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = chatText.trim();
                  if (!clean) return;
                  onSendChat(clean);
                  setChatText('');
                }}
              >
                <input
                  type="text"
                  maxLength={80}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#13112B] border border-white/15 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="px-3 py-2 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#082F49] font-bold cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Footer: Leave Room & Host-Only Start Race */}
        <div className="px-4 sm:px-6 py-4 border-t border-white/10 bg-[#13112B] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onLeaveRoom}
            data-testid="leave-room-btn"
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-slate-200 font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Leave Room</span>
          </button>

          {isHost ? (
            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-3">
              {!canStart && (
                <span className="text-xs text-amber-200 text-center">
                  Invite 1+ friend or add 1+ AI rival to start
                </span>
              )}
              <button
                type="button"
                disabled={!canStart || isStartingRace}
                data-testid="host-start-race-btn"
                onClick={onStartRace}
                className="w-full sm:w-auto px-7 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>{isStartingRace ? 'Starting Race...' : 'START RACE'}</span>
              </button>
            </div>
          ) : (
            <div className="text-xs sm:text-sm font-bold text-amber-300 text-center">
              Waiting for host ({room.hostName}) to press START RACE...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
