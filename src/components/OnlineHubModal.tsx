import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Globe,
  LogIn,
  LogOut,
  PlusCircle,
  Shield,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { LEVELS, LEVEL_ORDER, RACERS, RACER_ORDER, TRACKS, TRACK_ORDER } from '../game/data';
import { normalizeRoomCode, sanitizeUsername, validateRoomCodeFormat } from '../game/onlineRules';
import type { LevelId, OnlineRaceType, PlayerProgress, RacerId, TrackId } from '../game/types';
import { RacerAvatar } from './RacerAvatar';

interface OnlineHubModalProps {
  isConfigured: boolean;
  authUser: User | null;
  authLoading: boolean;
  progress: PlayerProgress;
  initialRoomCode: string | null;
  busyAction: 'signin' | 'create' | 'join' | null;
  errorMessage: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateUsername: (name: string) => void;
  onSelectRacer: (racerId: RacerId) => void;
  onCreateRoom: (opts: {
    username: string;
    racerId: RacerId;
    trackId: TrackId;
    levelId: LevelId;
    aiCount: number;
    raceType: OnlineRaceType;
  }) => void;
  onJoinRoom: (opts: { roomCode: string; username: string; racerId: RacerId }) => void;
  onClearError: () => void;
  onClose: () => void;
}

function TinyStatDots({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-[9px] font-bold text-slate-400 w-6">{label}</span>
      <div className="flex gap-0.5 flex-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-sm"
            style={{ backgroundColor: i <= value ? color : 'rgba(255,255,255,0.12)' }}
          />
        ))}
      </div>
    </div>
  );
}

export function OnlineHubModal({
  isConfigured,
  authUser,
  authLoading,
  progress,
  initialRoomCode,
  busyAction,
  errorMessage,
  onSignIn,
  onSignOut,
  onUpdateUsername,
  onSelectRacer,
  onCreateRoom,
  onJoinRoom,
  onClearError,
  onClose,
}: OnlineHubModalProps) {
  const defaultName =
    progress.onlineUsername ||
    (authUser?.displayName ? sanitizeUsername(authUser.displayName, 'Racer') : 'Racer');

  const [usernameInput, setUsernameInput] = useState(defaultName);
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode ?? '');
  const [raceType, setRaceType] = useState<OnlineRaceType>('ffa');
  const [trackId, setTrackId] = useState<TrackId>(progress.selectedTrack);
  const [levelId, setLevelId] = useState<LevelId>(progress.selectedLevel);
  const [aiCount, setAiCount] = useState<number>(2);
  const [activeTab, setActiveTab] = useState<'join' | 'create'>(initialRoomCode ? 'join' : 'create');

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCodeInput(initialRoomCode);
      setActiveTab('join');
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (!progress.onlineUsername && authUser?.displayName) {
      setUsernameInput(sanitizeUsername(authUser.displayName, 'Racer'));
    }
  }, [authUser?.displayName, progress.onlineUsername]);

  const cleanUsername = sanitizeUsername(usernameInput, 'Racer');
  const normalizedCode = normalizeRoomCode(roomCodeInput);
  const isCodeValid = validateRoomCodeFormat(normalizedCode);

  const handleUsernameBlur = () => {
    const clean = sanitizeUsername(usernameInput, 'Racer');
    setUsernameInput(clean);
    onUpdateUsername(clean);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#090818]/86"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-hub-title"
    >
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F172A] border border-[#4ADE80]/50 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
            </div>
            <h2
              id="online-hub-title"
              className="font-display font-bold text-xl sm:text-2xl text-white truncate"
            >
              Online Race
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Back to main menu"
            className="w-10 h-10 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-2.5">
          {!isConfigured ? (
            <div className="bg-[#450A0A]/80 border-2 border-[#FB7185]/60 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-[#FCA5A5] font-display font-bold text-lg">
                <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Online Unavailable</span>
              </div>
              <p className="text-xs text-rose-100">
                Missing Firebase environment configuration.
              </p>
            </div>
          ) : (
            <>
              {initialRoomCode && (
                <div className="bg-[#1E3A8A]/60 border-2 border-[#38BDF8]/60 rounded-2xl px-4 py-1.5 text-xs sm:text-sm text-sky-100">
                  Invite code <span className="font-mono-num font-bold text-[#FACC15]">{initialRoomCode}</span> ready.
                </div>
              )}

              {/* Account Bar */}
              <div className="bg-[#1E1B4B] border border-white/15 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {authLoading ? (
                  <div className="text-sm text-slate-300 font-semibold">Loading account...</div>
                ) : !authUser ? (
                  <>
                    <div className="font-display font-bold text-sm sm:text-base text-white">
                      Sign in with Google to play online
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === 'signin'}
                      onClick={onSignIn}
                      data-testid="online-signin-btn"
                      className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-sm shadow-[0_3px_0_#B45309] flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>{busyAction === 'signin' ? 'Signing In...' : 'Sign In'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#161333] border border-[#4ADE80]/50 overflow-hidden shrink-0">
                        <RacerAvatar racerId={progress.selectedRacer} size={40} fillParent />
                      </div>
                      <div className="font-display font-bold text-sm text-white truncate">
                        {authUser.displayName ?? authUser.email ?? 'Player'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        onBlur={handleUsernameBlur}
                        placeholder="Name"
                        aria-label="Racer name"
                        data-testid="online-username-input"
                        className="w-36 bg-[#13112B] border border-white/15 rounded-xl px-3 py-1.5 text-sm font-bold text-white focus:border-[#38BDF8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="px-3 py-1.5 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {authUser && !authUser.emailVerified && (
                <div className="flex items-center gap-2 bg-[#450A0A]/85 border border-[#FB7185] rounded-2xl px-4 py-2 text-xs text-rose-100">
                  <AlertCircle className="w-4 h-4 text-[#FB7185] shrink-0" aria-hidden="true" />
                  <span>Verified Google email required.</span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  data-testid="online-error-banner"
                  className="flex items-center justify-between gap-3 bg-[#450A0A]/90 border-2 border-[#EF4444] rounded-2xl px-4 py-2 text-sm text-rose-100"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onClearError}
                    className="text-xs font-bold text-rose-200 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Big Visual Food Character Picker */}
              <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <span className="font-display font-bold text-sm text-white">Racer</span>
                  <span className="text-xs font-bold text-[#FACC15]">
                    {RACERS[progress.selectedRacer].name}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {RACER_ORDER.map((id) => {
                    const racer = RACERS[id];
                    const selected = progress.selectedRacer === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectRacer(id)}
                        className={`flex flex-col p-1.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#28225A] border-[#FACC15]'
                            : 'bg-[#14122B] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="w-full max-w-[116px] mx-auto aspect-square rounded-xl bg-[#14122B] overflow-hidden mb-1">
                          <RacerAvatar racerId={id} size={116} fillParent />
                        </div>
                        <div className="font-display font-bold text-xs text-white text-center truncate mb-1">
                          {racer.name}
                        </div>
                        <div className="space-y-0.5 px-1">
                          <TinyStatDots label="SPD" value={racer.stats.topSpeed} color="#FACC15" />
                          <TinyStatDots label="ACC" value={racer.stats.accel} color="#38BDF8" />
                          <TinyStatDots label="HND" value={racer.stats.handling} color="#4ADE80" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Tabs */}
              <div className="grid grid-cols-2 gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className={`py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                    activeTab === 'create'
                      ? 'bg-[#FACC15] text-[#0F172A]'
                      : 'bg-[#1E1B4B] text-slate-300'
                  }`}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('join')}
                  className={`py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer ${
                    activeTab === 'join'
                      ? 'bg-[#38BDF8] text-[#082F49]'
                      : 'bg-[#1E1B4B] text-slate-300'
                  }`}
                >
                  Join
                </button>
              </div>

              {/* Create & Join Panels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* CREATE ROOM */}
                <div
                  className={`bg-[#1E1B4B] border-2 border-[#FACC15]/40 rounded-2xl p-4 flex flex-col justify-between space-y-3 ${
                    activeTab === 'create' ? 'block' : 'hidden md:flex'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <PlusCircle className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                      <h3 className="font-display font-bold text-lg text-white">CREATE ROOM</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRaceType('ffa')}
                        className={`py-2 px-3 rounded-xl border-2 font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                          raceType === 'ffa'
                            ? 'bg-[#FACC15] border-[#FEF08A] text-[#0F172A]'
                            : 'bg-[#13112B] border-white/10 text-slate-200'
                        }`}
                      >
                        <Users className="w-4 h-4" aria-hidden="true" />
                        <span>FFA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRaceType('team')}
                        className={`py-2 px-3 rounded-xl border-2 font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                          raceType === 'team'
                            ? 'bg-[#F43F5E] border-[#FCA5A5] text-white'
                            : 'bg-[#13112B] border-white/10 text-slate-200'
                        }`}
                      >
                        <Shield className="w-4 h-4" aria-hidden="true" />
                        <span>Teams</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {TRACK_ORDER.map((id) => {
                        const t = TRACKS[id];
                        const active = trackId === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTrackId(id)}
                            className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-1 cursor-pointer ${
                              active
                                ? 'bg-[#28225A] border-[#FACC15] text-white'
                                : 'bg-[#13112B] border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <span className="truncate">{t.name}</span>
                            {active && <Check className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] font-bold text-slate-300 uppercase mb-1">
                          Bots
                        </div>
                        <div className="flex gap-1">
                          {[0, 1, 2, 3, 4].map((count) => (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setAiCount(count)}
                              className={`flex-1 py-1.5 rounded-lg font-mono-num font-bold text-xs cursor-pointer ${
                                aiCount === count
                                  ? 'bg-[#38BDF8] text-[#082F49]'
                                  : 'bg-[#13112B] text-slate-300'
                              }`}
                            >
                              {count}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-bold text-slate-300 uppercase mb-1">
                          Level
                        </div>
                        <div className="flex gap-1">
                          {LEVEL_ORDER.map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              title={LEVELS[lvl].name}
                              onClick={() => setLevelId(lvl)}
                              className={`flex-1 py-1.5 rounded-lg font-mono-num font-bold text-xs cursor-pointer ${
                                levelId === lvl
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
                  </div>

                  <button
                    type="button"
                    disabled={!authUser || !authUser.emailVerified || busyAction !== null}
                    data-testid="create-room-btn"
                    onClick={() => {
                      onUpdateUsername(cleanUsername);
                      onCreateRoom({
                        username: cleanUsername,
                        racerId: progress.selectedRacer,
                        trackId,
                        levelId,
                        aiCount,
                        raceType,
                      });
                    }}
                    className="w-full py-3 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PlusCircle className="w-5 h-5" aria-hidden="true" />
                    <span>{busyAction === 'create' ? 'Creating...' : 'CREATE ROOM'}</span>
                  </button>
                </div>

                {/* JOIN ROOM */}
                <div
                  className={`bg-[#1E1B4B] border-2 border-[#38BDF8]/40 rounded-2xl p-4 flex flex-col justify-between space-y-4 ${
                    activeTab === 'join' ? 'block' : 'hidden md:flex'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
                      <h3 className="font-display font-bold text-lg text-white">JOIN ROOM</h3>
                    </div>

                    <div className="pt-2">
                      <label
                        htmlFor="room-code-input"
                        className="block text-[11px] font-bold text-slate-300 uppercase mb-1.5"
                      >
                        6-Character Code
                      </label>
                      <input
                        id="room-code-input"
                        type="text"
                        maxLength={6}
                        value={roomCodeInput}
                        onChange={(e) => {
                          onClearError();
                          setRoomCodeInput(normalizeRoomCode(e.target.value));
                        }}
                        placeholder="FR842K"
                        data-testid="join-room-code-input"
                        className="w-full px-4 py-4 rounded-2xl bg-[#0F172A] border-2 border-white/20 focus:border-[#38BDF8] text-center font-mono-num font-bold text-2xl tracking-[0.25em] text-[#FACC15] uppercase focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={
                      !authUser || !authUser.emailVerified || !isCodeValid || busyAction !== null
                    }
                    data-testid="join-room-btn"
                    onClick={() => {
                      onUpdateUsername(cleanUsername);
                      onJoinRoom({
                        roomCode: normalizedCode,
                        username: cleanUsername,
                        racerId: progress.selectedRacer,
                      });
                    }}
                    className="w-full py-3 px-5 rounded-2xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#082F49] font-display font-bold text-base shadow-[0_4px_0_#0369A1] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    <span>{busyAction === 'join' ? 'Joining...' : 'JOIN ROOM'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
