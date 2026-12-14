import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { OnlineHubModal } from './components/OnlineHubModal';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { PauseModal } from './components/PauseModal';
import { RaceHud } from './components/RaceHud';
import { TitleOverlay } from './components/TitleOverlay';
import { TrackSelectModal } from './components/TrackSelectModal';
import { WinnerModal } from './components/WinnerModal';
import {
  auth,
  isFirebaseConfigured,
  signInWithGoogleAccount,
  signOutAccount,
} from './firebase';
import { soundEngine } from './game/audio';
import { TRACK_ORDER } from './game/data';
import { RaceEngine, type TouchInputState } from './game/engine';
import { parseRoomParamFromSearch, sanitizeUsername } from './game/onlineRules';
import {
  createOnlineRoom,
  joinOnlineRoom,
  leaveOnlineRoom,
  lockOnlineRoomWinner,
  markOnlineRoomRacing,
  publishOnlineTelemetry,
  resetLocalPlayerForRace,
  resetOnlineRoomToLobby,
  sendOnlineChatMessage,
  startOnlineCountdown,
  submitOnlineRaceResult,
  subscribeOnlineRoom,
  updateLocalLobbyPlayer,
  updateOnlineLobbySettings,
} from './game/onlineService';
import { applyUnlockRacer, applyUnlockTrack, pickNextRandomTrack } from './game/rules';
import { loadProgress, saveProgress } from './game/storage';
import type {
  GameMode,
  HudSnapshot,
  LevelId,
  OnlineChatMessage,
  OnlinePlayer,
  OnlineRaceType,
  OnlineRoom,
  PlayerProgress,
  RaceLaunchConfig,
  RaceResult,
  RacerId,
  ScreenState,
  TeamId,
  TrackId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameMode: 'solo',
  trackId: 'candy',
  weather: 'sprinkles',
  wasRandomTrack: false,
  countdownValue: 3,
  position: 1,
  totalRacers: 5,
  speedKmh: 0,
  progress: 0,
  boostCharge: 100,
  isBoosting: false,
  raceCoins: 0,
  elapsedSeconds: 0,
  players: [],
  teamSummary: null,
  racerProgresses: [],
};

function formatOnlineError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed. Please try again.';
  }
  if (raw.includes('unauthorized-domain')) {
    return 'This website domain is not yet added to Firebase Authorized Domains.';
  }
  if (raw.startsWith('{')) {
    return 'Connection or permission issue while reaching the room. Please verify your room code and try again.';
  }
  return raw || 'Unable to complete online action.';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [activeMode, setActiveMode] = useState<GameMode>('solo');
  const [screen, setScreen] = useState<ScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<RaceResult | null>(null);
  const [lastPlayedTrack, setLastPlayedTrack] = useState<TrackId | null>(null);

  // Firebase Auth & Online Multiplayer State
  const [authUser, setAuthUser] = useState<User | null>(() => auth?.currentUser ?? null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(auth));
  const [initialRoomCode, setInitialRoomCode] = useState<string | null>(null);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoom | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [onlineMessages, setOnlineMessages] = useState<OnlineChatMessage[]>([]);
  const [onlineBusyAction, setOnlineBusyAction] = useState<'signin' | 'create' | 'join' | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [isStartingOnlineRace, setIsStartingOnlineRace] = useState(false);
  const [networkOffline, setNetworkOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [firestoreIssue, setFirestoreIssue] = useState(false);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const activeModeRef = useRef(activeMode);
  activeModeRef.current = activeMode;

  const screenRef = useRef(screen);
  screenRef.current = screen;

  const lastPlayedTrackRef = useRef(lastPlayedTrack);
  lastPlayedTrackRef.current = lastPlayedTrack;

  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;

  const activeRoomCodeRef = useRef(activeRoomCode);
  activeRoomCodeRef.current = activeRoomCode;

  const onlineRoomRef = useRef(onlineRoom);
  onlineRoomRef.current = onlineRoom;

  const onlinePlayersRef = useRef(onlinePlayers);
  onlinePlayersRef.current = onlinePlayers;

  const launchedRaceKeyRef = useRef<string | null>(null);
  const sawRoomDocOnceRef = useRef(false);

  useEffect(() => {
    saveProgress(progress);
    soundEngine.setMuted(progress.muted);
  }, [progress]);

  useEffect(() => {
    const mapped =
      screen === 'playing'
        ? 'playing'
        : screen === 'paused'
        ? 'paused'
        : screen === 'gameover'
        ? 'gameover'
        : 'title';
    document.body.dataset.state = mapped;
    engineRef.current?.setPaused(
      screen === 'paused' ||
        screen === 'characters' ||
        screen === 'tracks' ||
        screen === 'online-hub' ||
        screen === 'online-lobby' ||
        screen === 'gameover'
    );
  }, [screen]);

  // Monitor browser online/offline connectivity
  useEffect(() => {
    const onOnline = () => setNetworkOffline(false);
    const onOffline = () => setNetworkOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Subscribe to Firebase Auth changes
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (user?.displayName && !progressRef.current.onlineUsername) {
        const clean = sanitizeUsername(user.displayName, 'Racer');
        setProgress((prev) =>
          prev.onlineUsername ? prev : { ...prev, onlineUsername: clean }
        );
      }
    });
    return () => unsub();
  }, []);

  // Parse ?room=CODE invite link on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return;
    const roomParam = parseRoomParamFromSearch(window.location.search);
    if (roomParam) {
      setInitialRoomCode(roomParam);
      setActiveMode('online');
      setScreen('online-hub');
    }
  }, []);

  const launchRace = useCallback(
    (opts?: {
      mode?: GameMode;
      forceRandomDifferentTrack?: boolean;
      overrideTrack?: TrackId;
    }) => {
      const current = progressRef.current;
      const mode = opts?.mode ?? activeModeRef.current;

      let chosenTrack: TrackId = opts?.overrideTrack ?? current.selectedTrack;
      let wasRandom = false;
      let nextRecent = current.recentTracks;

      const availablePool =
        mode === 'multiplayer' || mode === 'team' ? TRACK_ORDER : current.unlockedTracks;

      if (
        opts?.forceRandomDifferentTrack ||
        (!opts?.overrideTrack && current.trackSelectionMode === 'random')
      ) {
        const excludeTrack = lastPlayedTrackRef.current ?? current.selectedTrack;
        const pick = pickNextRandomTrack(availablePool, current.recentTracks, excludeTrack);
        chosenTrack = pick.nextTrack;
        nextRecent = pick.updatedRecent;
        wasRandom = true;
      } else {
        nextRecent = [...current.recentTracks.filter((id) => id !== chosenTrack), chosenTrack];
      }

      setLastPlayedTrack(chosenTrack);
      setProgress((prev) => ({
        ...prev,
        selectedTrack: prev.unlockedTracks.includes(chosenTrack) ? chosenTrack : prev.selectedTrack,
        recentTracks: nextRecent,
      }));

      const config: RaceLaunchConfig = {
        gameMode: mode,
        trackId: chosenTrack,
        wasRandomTrack: wasRandom,
        levelId: current.selectedLevel,
        p1Racer: current.selectedRacer,
        p2Racer: current.p2SelectedRacer,
        soloOpponents: current.soloOpponents,
        multiplayerAiCount: current.multiplayerAiCount,
        playerTeam: current.selectedTeam,
        teamSize: current.teamSize,
      };

      soundEngine.unlock();
      soundEngine.playClick();
      soundEngine.startMusic(chosenTrack);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setLastResult(null);
      setScreen('playing');
      engineRef.current?.startRace(config);
    },
    []
  );

  const handlePause = useCallback(() => {
    if (screenRef.current === 'playing') {
      if (activeModeRef.current !== 'online') {
        engineRef.current?.setPaused(true);
        soundEngine.stopMusic();
      } else {
        engineRef.current?.clearInputs();
      }
      setScreen('paused');
    } else if (screenRef.current === 'paused') {
      engineRef.current?.setPaused(false);
      if (activeModeRef.current !== 'online') {
        soundEngine.startMusic(lastPlayedTrackRef.current ?? progressRef.current.selectedTrack);
      }
      setScreen('playing');
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RaceEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onOnlineLocalFinish: ({ finishTimeMs, distance, raceCoins }) => {
        const roomCode = activeRoomCodeRef.current;
        const user = authUserRef.current;
        const room = onlineRoomRef.current;
        if (!roomCode || !user) return;
        const localDoc = onlinePlayersRef.current.find((p) => p.uid === user.uid);
        const team = room?.raceType === 'team' ? localDoc?.team ?? 'red' : 'none';
        const username =
          localDoc?.username ||
          progressRef.current.onlineUsername ||
          sanitizeUsername(user.displayName ?? 'Racer');
        const racerId = localDoc?.racerId ?? progressRef.current.selectedRacer;

        const telemetry = engineRef.current?.getLocalOnlineTelemetry();
        if (telemetry) {
          void publishOnlineTelemetry(roomCode, telemetry);
        }
        void submitOnlineRaceResult(roomCode, {
          uid: user.uid,
          username,
          racerId,
          team,
          finished: true,
          finishTimeMs,
          distance,
          raceCoins,
        });
      },
      onFinish: (result) => {
        soundEngine.stopMusic();
        setLastResult(result);
        setLastPlayedTrack(result.trackId);

        const isTeamWin =
          result.gameMode === 'team' ||
          (result.gameMode === 'online' && Boolean(result.isOnlineTeam));
        const isWin = isTeamWin
          ? result.winningTeam === result.playerTeam
          : result.playerPosition === 1;

        setProgress((prev) => ({
          ...prev,
          coins: prev.coins + result.totalCoinsEarned,
          racesCompleted: prev.racesCompleted + 1,
          wins: prev.wins + (isWin ? 1 : 0),
        }));

        if (result.gameMode === 'online' && activeRoomCodeRef.current) {
          const topWinner = result.standings[0];
          if (topWinner) {
            void lockOnlineRoomWinner(
              activeRoomCodeRef.current,
              topWinner.slotId,
              topWinner.name,
              result.isOnlineTeam ? result.winningTeam ?? 'none' : 'none'
            );
          }
        }

        setScreen('gameover');
      },
      onPauseRequest: () => {
        handlePause();
      },
      onMuteToggle: () => {
        handleToggleMute();
      },
    });

    engineRef.current = engine;
    engine.startLoop();

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const p = progressRef.current;
      const startTrack = p.unlockedTracks[0] ?? 'candy';
      setLastPlayedTrack(startTrack);
      setScreen('playing');
      engine.startRace({
        gameMode: 'solo',
        trackId: startTrack,
        wasRandomTrack: false,
        levelId: p.selectedLevel,
        p1Racer: p.selectedRacer,
        p2Racer: p.p2SelectedRacer,
        soloOpponents: p.soloOpponents,
        multiplayerAiCount: p.multiplayerAiCount,
        playerTeam: p.selectedTeam,
        teamSize: p.teamSize,
      });
    }

    return () => {
      soundEngine.stopMusic();
      engine.destroy();
      engineRef.current = null;
    };
  }, [handlePause, handleToggleMute]);

  // Subscribe to active Firestore online room
  useEffect(() => {
    if (!activeRoomCode || !authUser) return;
    sawRoomDocOnceRef.current = false;

    const unsub = subscribeOnlineRoom(activeRoomCode, {
      onRoom: (room) => {
        if (room) {
          sawRoomDocOnceRef.current = true;
          setOnlineRoom(room);
          if (room.status === 'lobby') {
            launchedRaceKeyRef.current = null;
          }
        } else if (sawRoomDocOnceRef.current && screenRef.current === 'online-lobby') {
          setActiveRoomCode(null);
          setOnlineRoom(null);
          setOnlinePlayers([]);
          setOnlineMessages([]);
          setOnlineError('This online room was closed.');
          setScreen('online-hub');
        }
      },
      onPlayers: (players) => {
        setOnlinePlayers(players);
      },
      onMessages: (messages) => {
        setOnlineMessages(messages);
      },
      onConnectionIssue: (issue) => {
        setFirestoreIssue(issue);
      },
      onError: (err) => {
        console.error('Online subscription error:', err);
      },
    });

    return () => {
      unsub();
    };
  }, [activeRoomCode, authUser]);

  // Sync live online telemetry into active RaceEngine & trigger countdown/race launch
  useEffect(() => {
    if (!activeRoomCode || !onlineRoom || !authUser) return;

    if (screenRef.current === 'playing' || screenRef.current === 'paused') {
      engineRef.current?.syncOnlineState(onlinePlayers, onlineRoom);
    }

    if (
      (onlineRoom.status === 'countdown' || onlineRoom.status === 'racing') &&
      onlinePlayers.length > 0
    ) {
      const raceKey = `${onlineRoom.roomCode}:${onlineRoom.trackSeed}:${onlineRoom.raceStartAtMs}`;
      if (launchedRaceKeyRef.current !== raceKey) {
        launchedRaceKeyRef.current = raceKey;
        setIsStartingOnlineRace(false);
        setActiveMode('online');
        setLastResult(null);
        setLastPlayedTrack(onlineRoom.trackId);

        const localDoc = onlinePlayers.find((p) => p.uid === authUser.uid);
        if (
          onlineRoom.status === 'countdown' &&
          localDoc &&
          (localDoc.distance > 0 || localDoc.finished)
        ) {
          void resetLocalPlayerForRace(onlineRoom.roomCode);
        }

        soundEngine.unlock();
        soundEngine.startMusic(onlineRoom.trackId);
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setScreen('playing');
        engineRef.current?.startOnlineRace({
          roomCode: onlineRoom.roomCode,
          localUid: authUser.uid,
          isHost: onlineRoom.hostUid === authUser.uid,
          raceType: onlineRoom.raceType,
          trackId: onlineRoom.trackId,
          levelId: onlineRoom.levelId,
          aiCount: onlineRoom.aiCount,
          trackSeed: onlineRoom.trackSeed,
          raceStartAtMs: onlineRoom.raceStartAtMs,
          players: onlinePlayers,
        });
      }
    }
  }, [activeRoomCode, authUser, onlinePlayers, onlineRoom]);

  // Host transitions countdown -> racing when shared raceStartAtMs arrives
  useEffect(() => {
    if (!activeRoomCode || !onlineRoom || !authUser) return;
    if (onlineRoom.hostUid !== authUser.uid || onlineRoom.status !== 'countdown') return;

    const delayMs = Math.max(0, onlineRoom.raceStartAtMs - Date.now() + 60);
    const timer = window.setTimeout(() => {
      void markOnlineRoomRacing(onlineRoom.roomCode);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [activeRoomCode, authUser, onlineRoom]);

  // Heartbeat in lobby + 110ms real-time telemetry publisher during online race
  useEffect(() => {
    if (!activeRoomCode || !authUser) return;

    if (screen === 'online-lobby') {
      const timer = window.setInterval(() => {
        void updateLocalLobbyPlayer(activeRoomCode, { connected: true }).catch(() => {});
      }, 3500);
      return () => window.clearInterval(timer);
    }

    if ((screen === 'playing' || screen === 'paused') && activeMode === 'online') {
      const timer = window.setInterval(() => {
        const payload = engineRef.current?.getLocalOnlineTelemetry();
        if (payload) {
          void publishOnlineTelemetry(activeRoomCode, payload);
        }
      }, 110);
      return () => window.clearInterval(timer);
    }
  }, [activeMode, activeRoomCode, authUser, screen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        if (e.code === 'Escape' || e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      if (e.repeat) return;
      const isPauseKey =
        e.code === 'Escape' ||
        e.key === 'Escape' ||
        e.code === 'KeyP' ||
        e.key.toLowerCase() === 'p';
      const isMuteKey = e.code === 'KeyM' || e.key.toLowerCase() === 'm';

      if (
        isMuteKey &&
        screenRef.current !== 'characters' &&
        screenRef.current !== 'tracks' &&
        screenRef.current !== 'online-hub' &&
        screenRef.current !== 'online-lobby'
      ) {
        handleToggleMute();
        return;
      }

      if (screenRef.current === 'title') {
        if (
          activeTag !== 'BUTTON' &&
          activeTag !== 'A' &&
          (e.code === 'Enter' || e.code === 'Space' || e.key === 'Enter' || e.key === ' ')
        ) {
          e.preventDefault();
          launchRace({ mode: 'solo' });
        }
      } else if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        if (isPauseKey) {
          e.preventDefault();
          handlePause();
        }
      } else if (
        screenRef.current === 'characters' ||
        screenRef.current === 'tracks' ||
        screenRef.current === 'online-hub'
      ) {
        if (e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          setScreen('title');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePause, handleToggleMute, launchRace]);

  const handleLeaveOnlineRoom = useCallback(async () => {
    soundEngine.playClick();
    soundEngine.stopMusic();
    const roomCode = activeRoomCodeRef.current;
    const user = authUserRef.current;
    const players = onlinePlayersRef.current;
    const localDoc = user ? players.find((p) => p.uid === user.uid) : null;
    const username =
      localDoc?.username ||
      progressRef.current.onlineUsername ||
      sanitizeUsername(user?.displayName ?? 'Racer');
    const racerId = localDoc?.racerId ?? progressRef.current.selectedRacer;

    setActiveRoomCode(null);
    setOnlineRoom(null);
    setOnlinePlayers([]);
    setOnlineMessages([]);
    launchedRaceKeyRef.current = null;
    setIsStartingOnlineRace(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.startDemo(
      progressRef.current.selectedTrack,
      progressRef.current.selectedRacer
    );
    setScreen('title');

    if (roomCode && user) {
      await leaveOnlineRoom(roomCode, players, username, racerId).catch(() => {});
    }
  }, []);

  const handleReturnToTitle = useCallback(() => {
    if (activeRoomCodeRef.current) {
      void handleLeaveOnlineRoom();
      return;
    }
    soundEngine.playClick();
    soundEngine.stopMusic();
    engineRef.current?.setPaused(false);
    engineRef.current?.startDemo(
      progressRef.current.selectedTrack,
      progressRef.current.selectedRacer
    );
    setScreen('title');
  }, [handleLeaveOnlineRoom]);

  const handleSelectMode = useCallback((mode: GameMode) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setActiveMode(mode);
    if (mode === 'online') {
      setOnlineError(null);
      setScreen('online-hub');
      return;
    }
    setScreen('characters');
  }, []);

  const handleSelectRacer = useCallback((id: RacerId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => {
      const next = { ...prev, selectedRacer: id };
      engineRef.current?.startDemo(next.selectedTrack, next.selectedRacer);
      return next;
    });
  }, []);

  const handleSelectP2Racer = useCallback((id: RacerId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, p2SelectedRacer: id }));
  }, []);

  const handleUnlockRacer = useCallback((id: RacerId) => {
    soundEngine.unlock();
    setProgress((prev) => {
      const next = applyUnlockRacer(prev, id);
      if (next !== prev) {
        soundEngine.playUnlock();
        engineRef.current?.startDemo(next.selectedTrack, next.selectedRacer);
      }
      return next;
    });
  }, []);

  const handleSelectTrack = useCallback((id: TrackId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => {
      const next = { ...prev, selectedTrack: id, trackSelectionMode: 'manual' as const };
      engineRef.current?.startDemo(id, next.selectedRacer);
      return next;
    });
  }, []);

  const handleSelectRandomMode = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, trackSelectionMode: 'random' }));
  }, []);

  const handleUnlockTrack = useCallback((id: TrackId) => {
    soundEngine.unlock();
    setProgress((prev) => {
      const next = applyUnlockTrack(prev, id);
      if (next !== prev) {
        soundEngine.playUnlock();
        engineRef.current?.startDemo(next.selectedTrack, next.selectedRacer);
      }
      return next;
    });
  }, []);

  const handleSelectLevel = useCallback((id: LevelId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, selectedLevel: id }));
  }, []);

  const handleSetSoloOpponents = useCallback((count: number) => {
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, soloOpponents: count }));
  }, []);

  const handleSetMultiplayerAiCount = useCallback((count: number) => {
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, multiplayerAiCount: count }));
  }, []);

  const handleSetTeam = useCallback((team: TeamId) => {
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, selectedTeam: team }));
  }, []);

  const handleSetTeamSize = useCallback((size: number) => {
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, teamSize: size }));
  }, []);

  const handleTouchChange = useCallback(
    (key: keyof Omit<TouchInputState, 'boostQueued'>, pressed: boolean) => {
      if (engineRef.current) {
        engineRef.current.touchInput[key] = pressed;
      }
    },
    []
  );

  const handleTouchBoost = useCallback(() => {
    engineRef.current?.queueTouchBoost();
  }, []);

  const handleOnlineSignIn = useCallback(async () => {
    setOnlineError(null);
    setOnlineBusyAction('signin');
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      setOnlineError(formatOnlineError(err));
    } finally {
      setOnlineBusyAction(null);
    }
  }, []);

  const handleOnlineSignOut = useCallback(async () => {
    setOnlineError(null);
    await signOutAccount().catch(() => {});
  }, []);

  const handleCreateOnlineRoom = useCallback(
    async (opts: {
      username: string;
      racerId: RacerId;
      trackId: TrackId;
      levelId: LevelId;
      aiCount: number;
      raceType: OnlineRaceType;
    }) => {
      setOnlineError(null);
      setOnlineBusyAction('create');
      try {
        const roomCode = await createOnlineRoom(opts);
        launchedRaceKeyRef.current = null;
        setActiveRoomCode(roomCode);
        setScreen('online-lobby');
      } catch (err) {
        setOnlineError(formatOnlineError(err));
      } finally {
        setOnlineBusyAction(null);
      }
    },
    []
  );

  const handleJoinOnlineRoom = useCallback(
    async (opts: { roomCode: string; username: string; racerId: RacerId }) => {
      setOnlineError(null);
      setOnlineBusyAction('join');
      try {
        const res = await joinOnlineRoom(opts);
        launchedRaceKeyRef.current = null;
        setActiveRoomCode(res.roomCode);
        setScreen('online-lobby');
      } catch (err) {
        setOnlineError(formatOnlineError(err));
      } finally {
        setOnlineBusyAction(null);
      }
    },
    []
  );

  const handleSendOnlineChat = useCallback((text: string) => {
    const roomCode = activeRoomCodeRef.current;
    const user = authUserRef.current;
    if (!roomCode || !user) return;
    const localDoc = onlinePlayersRef.current.find((p) => p.uid === user.uid);
    const username =
      localDoc?.username ||
      progressRef.current.onlineUsername ||
      sanitizeUsername(user.displayName ?? 'Racer');
    const racerId = localDoc?.racerId ?? progressRef.current.selectedRacer;
    void sendOnlineChatMessage(roomCode, username, racerId, text).catch(() => {});
  }, []);

  const handleStartOnlineRace = useCallback(async () => {
    const roomCode = activeRoomCodeRef.current;
    if (!roomCode) return;
    setIsStartingOnlineRace(true);
    try {
      await resetLocalPlayerForRace(roomCode);
      await startOnlineCountdown(roomCode);
    } catch (err) {
      setIsStartingOnlineRace(false);
      setOnlineError(formatOnlineError(err));
    }
  }, []);

  const handleReturnToOnlineLobby = useCallback(async () => {
    const roomCode = activeRoomCodeRef.current;
    const room = onlineRoomRef.current;
    const user = authUserRef.current;
    if (!roomCode || !user) {
      handleReturnToTitle();
      return;
    }
    soundEngine.playClick();
    soundEngine.stopMusic();
    launchedRaceKeyRef.current = null;
    setLastResult(null);
    setScreen('online-lobby');

    if (room && room.hostUid === user.uid) {
      await resetOnlineRoomToLobby(roomCode).catch(() => {});
    } else {
      await resetLocalPlayerForRace(roomCode).catch(() => {});
    }
  }, [handleReturnToTitle]);

  const connectionIssue = networkOffline || firestoreIssue;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#18122B]">
      <canvas
        ref={canvasRef}
        data-testid="race-canvas"
        className="block w-full h-full"
      />

      {screen === 'title' && (
        <TitleOverlay
          progress={progress}
          onSelectMode={handleSelectMode}
          onQuickPlaySolo={() => launchRace({ mode: 'solo' })}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'characters' && (
        <CharacterSelectModal
          gameMode={activeMode}
          progress={progress}
          onSelectRacer={handleSelectRacer}
          onSelectP2Racer={handleSelectP2Racer}
          onUnlockRacer={handleUnlockRacer}
          onSetSoloOpponents={handleSetSoloOpponents}
          onSetTeam={handleSetTeam}
          onSetTeamSize={handleSetTeamSize}
          onContinueToTracks={() => {
            soundEngine.playClick();
            setScreen('tracks');
          }}
          onClose={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'tracks' && (
        <TrackSelectModal
          gameMode={activeMode}
          progress={progress}
          onSelectTrack={handleSelectTrack}
          onSelectRandomMode={handleSelectRandomMode}
          onUnlockTrack={handleUnlockTrack}
          onSelectLevel={handleSelectLevel}
          onSetMultiplayerAiCount={handleSetMultiplayerAiCount}
          onBackToCharacters={() => {
            soundEngine.playClick();
            setScreen('characters');
          }}
          onStartRace={() => launchRace({ mode: activeMode })}
          onClose={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'online-hub' && (
        <OnlineHubModal
          isConfigured={isFirebaseConfigured}
          authUser={authUser}
          authLoading={authLoading}
          progress={progress}
          initialRoomCode={initialRoomCode}
          busyAction={onlineBusyAction}
          errorMessage={onlineError}
          onSignIn={() => void handleOnlineSignIn()}
          onSignOut={() => void handleOnlineSignOut()}
          onUpdateUsername={(name) =>
            setProgress((prev) => ({ ...prev, onlineUsername: name }))
          }
          onSelectRacer={(id) =>
            setProgress((prev) => ({ ...prev, selectedRacer: id }))
          }
          onCreateRoom={(opts) => void handleCreateOnlineRoom(opts)}
          onJoinRoom={(opts) => void handleJoinOnlineRoom(opts)}
          onClearError={() => setOnlineError(null)}
          onClose={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'online-lobby' && onlineRoom && authUser && (
        <OnlineLobbyModal
          room={onlineRoom}
          players={onlinePlayers}
          messages={onlineMessages}
          localUid={authUser.uid}
          connectionIssue={connectionIssue}
          isStartingRace={isStartingOnlineRace}
          onUpdateSettings={(updates) => {
            void updateOnlineLobbySettings(onlineRoom.roomCode, updates).catch(() => {});
          }}
          onUpdateLocalPlayer={(updates) => {
            if (updates.racerId) {
              setProgress((prev) => ({ ...prev, selectedRacer: updates.racerId! }));
            }
            void updateLocalLobbyPlayer(onlineRoom.roomCode, updates).catch(() => {});
          }}
          onSendChat={handleSendOnlineChat}
          onStartRace={() => void handleStartOnlineRace()}
          onLeaveRoom={() => void handleLeaveOnlineRoom()}
        />
      )}

      {screen === 'playing' && (
        <RaceHud
          hud={hud}
          muted={progress.muted}
          connectionIssue={connectionIssue}
          onlineMessages={onlineMessages}
          onSendOnlineChat={activeMode === 'online' ? handleSendOnlineChat : undefined}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onTouchChange={handleTouchChange}
          onTouchBoost={handleTouchBoost}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          isOnline={activeMode === 'online'}
          onResume={handlePause}
          onRestart={() =>
            launchRace({
              mode: activeMode,
              overrideTrack: lastPlayedTrack ?? progress.selectedTrack,
            })
          }
          onMainMenu={handleReturnToTitle}
        />
      )}

      {screen === 'gameover' && lastResult && (
        <WinnerModal
          result={lastResult}
          onReturnToOnlineLobby={
            lastResult.gameMode === 'online'
              ? () => void handleReturnToOnlineLobby()
              : undefined
          }
          onNextRace={() =>
            launchRace({
              mode: lastResult.gameMode,
              forceRandomDifferentTrack: true,
            })
          }
          onPlayAgain={() =>
            launchRace({
              mode: lastResult.gameMode,
              overrideTrack: lastResult.trackId,
            })
          }
          onMainMenu={handleReturnToTitle}
        />
      )}
    </main>
  );
}
