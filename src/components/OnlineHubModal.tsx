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
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-[#090818]/84"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-hub-title"
    >
      <div className="w-full max-w-5xl max-h-[93vh] flex flex-col bg-[#161333] border-2 border-white/15 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0F172A] border border-[#4ADE80]/50 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#4ADE80] uppercase tracking-wider">
                2–8 Players · Cross-Device Online Racing
              </div>
              <h2
                id="online-hub-title"
                className="font-display font-bold text-xl sm:text-3xl text-white truncate"
              >
                Online Multiplayer Hub
              </h2>
            </div>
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

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {!isConfigured ? (
            <div className="bg-[#450A0A]/80 border-2 border-[#FB7185]/60 rounded-2xl p-5 space-y-3 text-left">
              <div className="flex items-center gap-2.5 text-[#FCA5A5] font-display font-bold text-xl">
                <WifiOff className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>Online Multiplayer Backend Not Configured</span>
              </div>
              <p className="text-sm text-rose-100 leading-relaxed">
                Real-time online rooms require Firebase Authentication and Firestore environment
                variables. Configure the following public client variables in your{' '}
                <code className="px-1.5 py-0.5 rounded bg-black/40 text-amber-200">.env</code> or
                Vercel Project Settings before using Online Multiplayer:
              </p>
              <div className="bg-[#0F172A] border border-white/10 rounded-xl p-3 font-mono text-xs text-slate-200 space-y-1">
                <div>VITE_FIREBASE_API_KEY</div>
                <div>VITE_FIREBASE_AUTH_DOMAIN</div>
                <div>VITE_FIREBASE_PROJECT_ID</div>
                <div>VITE_FIREBASE_APP_ID</div>
                <div>VITE_FIREBASE_DATABASE_ID</div>
              </div>
            </div>
          ) : (
            <>
              {/* Invitation Banner if opened from ?room= link */}
              {initialRoomCode && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#1E3A8A]/60 border-2 border-[#38BDF8]/60 rounded-2xl px-4 py-2 text-xs sm:text-sm">
                  <div className="text-sky-100">
                    <span className="font-display font-bold text-white">Room Invite Detected! </span>
                    Code <span className="font-mono-num font-bold text-[#FACC15]">{initialRoomCode}</span> is ready to join below.
                  </div>
                </div>
              )}

              {/* Account / Google Sign-In Gate */}
              <div className="bg-[#1E1B4B] border border-white/15 rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {authLoading ? (
                  <div className="text-sm text-slate-300 font-semibold">
                    Checking online racer account...
                  </div>
                ) : !authUser ? (
                  <>
                    <div>
                      <div className="font-display font-bold text-lg text-white">
                        Sign in to Race Online
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300">
                        Connect with your Google account to create rooms, join friends by room code,
                        and chat in real time.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === 'signin'}
                      onClick={onSignIn}
                      data-testid="online-signin-btn"
                      className="px-5 py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-sm shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>{busyAction === 'signin' ? 'Signing In...' : 'Sign In with Google'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#0F172A] border border-[#4ADE80]/50 flex items-center justify-center shrink-0">
                        <RacerAvatar racerId={progress.selectedRacer} size={38} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#4ADE80] uppercase">
                          Connected Online Racer
                        </div>
                        <div className="font-display font-bold text-base text-white truncate">
                          {authUser.email ?? authUser.displayName ?? 'Verified Player'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <label className="flex items-center gap-2 bg-[#13112B] border border-white/15 rounded-xl px-3 py-1.5">
                        <span className="text-xs font-bold text-slate-300 whitespace-nowrap">
                          Racer Name
                        </span>
                        <input
                          type="text"
                          maxLength={24}
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value)}
                          onBlur={handleUsernameBlur}
                          placeholder="Your Name"
                          data-testid="online-username-input"
                          className="w-32 sm:w-36 bg-transparent text-sm font-bold text-white focus:outline-none"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={onSignOut}
                        className="px-3.5 py-2 rounded-xl bg-[#272356] hover:bg-[#3730A3] text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {authUser && !authUser.emailVerified && (
                <div className="flex items-start gap-2.5 bg-[#450A0A]/85 border border-[#FB7185] rounded-2xl px-4 py-3 text-xs sm:text-sm text-rose-100">
                  <AlertCircle className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Your Google account email is not marked verified. Please sign in with a verified
                    Google account to join online rooms.
                  </span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  data-testid="online-error-banner"
                  className="flex items-center justify-between gap-3 bg-[#450A0A]/90 border-2 border-[#EF4444] rounded-2xl px-4 py-3 text-sm text-rose-100"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#FCA5A5] shrink-0" aria-hidden="true" />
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

              {/* Food Character Picker */}
              <div className="bg-[#1E1B4B] border border-white/10 rounded-2xl p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-display font-bold text-base text-white">
                      Select Your Food Character
                    </h3>
                    <p className="text-xs text-slate-300">
                      All 5 racers are ready for online matches.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#FACC15]">
                    {RACERS[progress.selectedRacer].name}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {RACER_ORDER.map((id) => {
                    const racer = RACERS[id];
                    const selected = progress.selectedRacer === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectRacer(id)}
                        className={`flex items-center sm:flex-col gap-2 sm:gap-1 p-2 rounded-xl border-2 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#28225A] border-[#FACC15]'
                            : 'bg-[#13112B] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <RacerAvatar racerId={id} size={40} />
                        <div className="text-left sm:text-center min-w-0">
                          <div className="font-display font-bold text-[11px] sm:text-sm text-white whitespace-nowrap">
                            {racer.name}
                          </div>
                          <div className="text-[10px] text-amber-300 whitespace-nowrap">
                            SPD {racer.stats.topSpeed} · ACC {racer.stats.accel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Tabs for Create vs Join */}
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
                  Create Room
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
                  Join Room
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
                      <h3 className="font-display font-bold text-xl text-white">CREATE ROOM</h3>
                    </div>

                    {/* Race Mode: FFA vs Red vs Blue Team */}
                    <div>
                      <div className="text-xs font-bold text-slate-300 uppercase mb-1.5">
                        Race Format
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
                          <span>Free-For-All</span>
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
                          <span>Red vs Blue Team</span>
                        </button>
                      </div>
                    </div>

                    {/* Track Picker */}
                    <div>
                      <div className="text-xs font-bold text-slate-300 uppercase mb-1.5">
                        Starting Track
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
                              className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-1.5 cursor-pointer ${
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
                    </div>

                    {/* Difficulty & AI Opponents */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-300 uppercase mb-1.5">
                          Computer Opponents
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
                        <div className="text-xs font-bold text-slate-300 uppercase mb-1.5">
                          Difficulty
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
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PlusCircle className="w-5 h-5" aria-hidden="true" />
                    <span>{busyAction === 'create' ? 'Creating Room...' : 'CREATE ONLINE ROOM'}</span>
                  </button>
                </div>

                {/* JOIN ROOM */}
                <div
                  className={`bg-[#1E1B4B] border-2 border-[#38BDF8]/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4 ${
                    activeTab === 'join' ? 'block' : 'hidden md:flex'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
                      <h3 className="font-display font-bold text-xl text-white">JOIN A ROOM</h3>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Enter the 6-character room code shared by your friend or open their invitation
                      link directly. Up to 8 online players can race together!
                    </p>

                    <div>
                      <label
                        htmlFor="room-code-input"
                        className="block text-xs font-bold text-slate-300 uppercase mb-1.5"
                      >
                        Room Code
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
                        placeholder="E.G. FR842K"
                        data-testid="join-room-code-input"
                        className="w-full px-4 py-3.5 rounded-2xl bg-[#0F172A] border-2 border-white/20 focus:border-[#38BDF8] text-center font-mono-num font-bold text-2xl tracking-[0.25em] text-[#FACC15] uppercase focus:outline-none"
                      />
                      <div className="mt-1.5 text-xs text-slate-400">
                        {normalizedCode.length === 0
                          ? '6 letters or numbers (case-insensitive)'
                          : isCodeValid
                          ? 'Code format looks good!'
                          : `${6 - normalizedCode.length} more character(s) needed`}
                      </div>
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
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#082F49] font-display font-bold text-base shadow-[0_4px_0_#0369A1] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    <span>{busyAction === 'join' ? 'Joining Lobby...' : 'JOIN ROOM'}</span>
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
