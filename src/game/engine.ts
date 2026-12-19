import { soundEngine } from './audio';
import { LEVELS, RACERS, RACER_ORDER, TRACKS } from './data';
import { renderRaceFrame } from './renderer';
import {
  COIN_PICKUP_RADIUS,
  RACER_RADIUS,
  calculateCameraZoom,
  calculateRaceRewards,
  calculateRoadCenterX,
  calculateTeamStandings,
  checkCircleOverlap,
  getRacerPhysics,
  getTeamPointsForPosition,
  getTrackLength,
  isObstaclePlacementFair,
  pickRaceWeather,
  rankRacers,
} from './rules';
import {
  appendRecentCoinId,
  computeOnlineCountdownState,
  decodeAiSnapshot,
  encodeAiSnapshot,
  isPlayerStale,
  parseCoinIdsCsv,
  pickOnlineAiRacers,
} from './onlineRules';
import type {
  BoostPad,
  FloatingCallout,
  GameMode,
  HudSnapshot,
  LevelId,
  OnlinePlayer,
  OnlineRaceLaunchConfig,
  OnlineRoom,
  OnlineTelemetryPayload,
  Particle,
  PlayerHudMetrics,
  RaceLaunchConfig,
  RaceResult,
  RacerEntity,
  RacerId,
  TeamId,
  TrackCoin,
  TrackDecoration,
  TrackId,
  TrackObstacle,
  WeatherKind,
} from './types';

export interface TouchInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boostQueued: boolean;
}

interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onFinish: (result: RaceResult) => void;
  onPauseRequest: () => void;
  onMuteToggle: () => void;
  onOnlineLocalFinish?: (payload: {
    finishTimeMs: number;
    distance: number;
    raceCoins: number;
  }) => void;
}

const PARTICLE_POOL_SIZE = 220;
const CALLOUT_POOL_SIZE = 24;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class RaceEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = false;
  private mode: 'demo' | 'race' = 'demo';

  private gameMode: GameMode = 'solo';
  private trackId: TrackId = 'candy';
  private wasRandomTrack = false;
  private levelId: LevelId = 2;
  private weather: WeatherKind = 'sprinkles';
  private launchConfig: RaceLaunchConfig = {
    gameMode: 'solo',
    trackId: 'candy',
    wasRandomTrack: false,
    levelId: 2,
    p1Racer: 'burger',
    p2Racer: 'pizza',
    soloOpponents: 4,
    multiplayerAiCount: 2,
    playerTeam: 'red',
    teamSize: 3,
  };
  private trackLength = 10000;

  private racers: RacerEntity[] = [];
  private obstacles: TrackObstacle[] = [];
  private coins: TrackCoin[] = [];
  private boostPads: BoostPad[] = [];
  private decorations: TrackDecoration[] = [];

  private particles: Particle[] = [];
  private particleCursor = 0;
  private callouts: FloatingCallout[] = [];
  private calloutCursor = 0;

  private time = 0;
  private raceElapsed = 0;
  private countdownTimer = 0;
  private lastCountdownStep = -99;
  private raceStarted = false;
  private finishHoldTimer = -1;
  private multiplayerGraceTimer = -1;
  private hitstopTimer = 0;

  private traumaP1 = 0;
  private traumaP2 = 0;
  private cameraDistanceP1 = 0;
  private cameraXP1 = 0;
  private cameraDistanceP2 = 0;
  private cameraXP2 = 0;
  private cameraZoomP1 = 0.82;
  private cameraZoomP2 = 0.82;

  private playerCoins = [0, 0];
  private coinCombo = [0, 0];
  private coinComboTimer = [0, 0];
  private hudEmitAccum = 0;

  private heldKeys = new Set<string>();
  private p1BoostJustPressed = false;
  private p2BoostJustPressed = false;
  public touchInput: TouchInputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    boostQueued: false,
  };

  private width = 1280;
  private height = 720;
  private resizeObserver: ResizeObserver | null = null;

  // Online Multiplayer State
  private onlineRoomCode = '';
  private onlineLocalUid = '';
  private isOnlineHost = false;
  private isOnlineTeam = false;
  private onlineRaceStartAtMs = 0;
  private localRecentCoinIdsCsv = '';
  private seenRemoteCoinIds = new Set<number>();
  private lastHostAiSyncMs = 0;
  private onlineWinnerOverride: { winnerUid: string; winnerName: string; winningTeam: TeamId | 'none' } | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#FACC15',
        shape: 'circle',
      });
    }

    for (let i = 0; i < CALLOUT_POOL_SIZE; i++) {
      this.callouts.push({
        active: false,
        x: 0,
        y: 0,
        vy: 0,
        text: '',
        color: '#FFFFFF',
        life: 0,
        maxLife: 1,
      });
    }

    this.bindInputListeners();
    this.setupResizeObserver();
    this.startDemo(this.trackId, 'burger');
  }

  private setupResizeObserver(): void {
    const updateSize = () => {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (w !== this.width || h !== this.height || this.canvas.width !== Math.floor(w * dpr)) {
        this.width = w;
        this.height = h;
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    updateSize();
    this.resizeObserver = new ResizeObserver(updateSize);
    this.resizeObserver.observe(this.canvas);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.mode === 'race' && !this.paused) {
        e.preventDefault();
      }
    }

    if (this.mode === 'race' && !this.paused && !e.repeat) {
      if (this.gameMode === 'multiplayer') {
        if (code === 'KeyE' || code === 'ShiftLeft') {
          this.p1BoostJustPressed = true;
        }
        if (code === 'Enter' || code === 'ShiftRight' || code === 'Slash') {
          this.p2BoostJustPressed = true;
        }
      } else if (code === 'Space' || code === 'KeyE' || code === 'ShiftLeft') {
        this.p1BoostJustPressed = true;
      }
    }

    this.heldKeys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = () => {
    this.clearInputs();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  public clearInputs(): void {
    this.heldKeys.clear();
    this.p1BoostJustPressed = false;
    this.p2BoostJustPressed = false;
    this.touchInput.up = false;
    this.touchInput.down = false;
    this.touchInput.left = false;
    this.touchInput.right = false;
    this.touchInput.boostQueued = false;
  }

  private bindInputListeners(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused || (this.mode === 'race' && this.gameMode === 'online')) {
        this.update(dt);
        this.render();
      }
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.clearInputs();
    }
  }

  public queueTouchBoost(): void {
    this.touchInput.boostQueued = true;
  }

  public startDemo(trackId: TrackId, playerRacerId: RacerId): void {
    this.mode = 'demo';
    this.gameMode = 'solo';
    this.trackId = trackId;
    this.wasRandomTrack = false;
    this.levelId = 2;
    this.launchConfig = {
      ...this.launchConfig,
      gameMode: 'solo',
      trackId,
      levelId: 2,
      p1Racer: playerRacerId,
      soloOpponents: 4,
    };
    this.buildTrackWorld(trackId.charCodeAt(0) * 1337 + 42);
    this.raceStarted = true;
    this.countdownTimer = 0;
    this.finishHoldTimer = -1;
    this.multiplayerGraceTimer = -1;
    this.cameraDistanceP1 = 220;
    this.cameraXP1 = 0;
    this.cameraZoomP1 = 0.72;
    if (this.paused) {
      this.render();
    }
  }

  public startRace(config: RaceLaunchConfig): void {
    this.mode = 'race';
    this.paused = false;
    this.launchConfig = { ...config };
    this.gameMode = config.gameMode;
    this.trackId = config.trackId;
    this.wasRandomTrack = config.wasRandomTrack;
    this.levelId = config.levelId;
    this.onlineRoomCode = '';
    this.onlineLocalUid = '';
    this.isOnlineHost = false;
    this.isOnlineTeam = false;
    this.onlineRaceStartAtMs = 0;
    this.onlineWinnerOverride = null;
    this.clearInputs();

    const randomSeed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    this.buildTrackWorld(randomSeed);

    this.raceElapsed = 0;
    this.countdownTimer = 2.6;
    this.lastCountdownStep = 4;
    this.raceStarted = false;
    this.finishHoldTimer = -1;
    this.multiplayerGraceTimer = -1;
    this.hitstopTimer = 0;
    this.traumaP1 = 0;
    this.traumaP2 = 0;
    this.playerCoins = [0, 0];
    this.coinCombo = [0, 0];
    this.coinComboTimer = [0, 0];
    this.cameraDistanceP1 = 120;
    this.cameraXP1 = 0;
    this.cameraDistanceP2 = 120;
    this.cameraXP2 = 0;
    this.cameraZoomP1 = 0.72;
    this.cameraZoomP2 = 0.72;
    this.hudEmitAccum = 0;
    this.emitHud();
  }

  public startOnlineRace(config: OnlineRaceLaunchConfig): void {
    this.mode = 'race';
    this.paused = false;
    this.gameMode = 'online';
    this.trackId = config.trackId;
    this.wasRandomTrack = false;
    this.levelId = config.levelId;
    this.onlineRoomCode = config.roomCode;
    this.onlineLocalUid = config.localUid;
    this.isOnlineHost = config.isHost;
    this.isOnlineTeam = config.raceType === 'team';
    this.onlineRaceStartAtMs = config.raceStartAtMs;
    this.localRecentCoinIdsCsv = '';
    this.seenRemoteCoinIds.clear();
    this.lastHostAiSyncMs = 0;
    this.onlineWinnerOverride = null;

    const localPlayer = config.players.find((p) => p.uid === config.localUid);
    this.launchConfig = {
      gameMode: 'online',
      trackId: config.trackId,
      wasRandomTrack: false,
      levelId: config.levelId,
      p1Racer: localPlayer?.racerId ?? 'burger',
      p2Racer: 'pizza',
      soloOpponents: config.aiCount,
      multiplayerAiCount: config.aiCount,
      playerTeam: localPlayer?.team ?? 'red',
      teamSize: 4,
    };

    this.clearInputs();
    this.buildOnlineWorld(config);

    const initialCountdown = computeOnlineCountdownState(this.onlineRaceStartAtMs, Date.now());
    this.raceElapsed = initialCountdown.started
      ? Math.max(0, (Date.now() - this.onlineRaceStartAtMs) / 1000)
      : 0;
    this.countdownTimer = 0;
    this.lastCountdownStep = initialCountdown.step;
    this.raceStarted = initialCountdown.started;
    this.finishHoldTimer = -1;
    this.multiplayerGraceTimer = -1;
    this.hitstopTimer = 0;
    this.traumaP1 = 0;
    this.traumaP2 = 0;
    this.playerCoins = [0, 0];
    this.coinCombo = [0, 0];
    this.coinComboTimer = [0, 0];
    const p1 = this.racers.find((r) => r.playerIndex === 0);
    this.cameraDistanceP1 = p1 ? p1.distance + 90 : 120;
    this.cameraXP1 = p1 ? p1.worldX : 0;
    this.cameraDistanceP2 = 120;
    this.cameraXP2 = 0;
    this.cameraZoomP1 = 0.72;
    this.cameraZoomP2 = 0.72;
    this.hudEmitAccum = 0;
    this.emitHud();
  }

  public syncOnlineState(players: OnlinePlayer[], room: OnlineRoom | null): void {
    if (this.mode !== 'race' || this.gameMode !== 'online') return;
    if (room) {
      this.isOnlineHost = room.hostUid === this.onlineLocalUid;
      if (room.raceStartAtMs > 0) {
        this.onlineRaceStartAtMs = room.raceStartAtMs;
      }
      if (room.status === 'finished' && room.winnerUid) {
        this.onlineWinnerOverride = {
          winnerUid: room.winnerUid,
          winnerName: room.winnerName,
          winningTeam: room.winningTeam,
        };
      }
    }

    const nowMs = Date.now();
    const playerMap = new Map(players.map((p) => [p.uid, p]));

    for (const r of this.racers) {
      if (r.isRemote) {
        const remote = playerMap.get(r.slotId);
        if (!remote) {
          r.disconnected = true;
          continue;
        }
        r.disconnected = !remote.connected || isPlayerStale(remote.lastSeenAtMs, nowMs);
        r.targetDistance = remote.distance;
        r.targetLaneOffset = remote.laneOffset;
        r.targetSpeed = remote.speed;
        r.targetLeanAngle = remote.leanAngle;
        r.boostTimer = remote.boostTimer;
        r.hitTimer = remote.hitTimer;
        r.lastRemoteSyncMs = nowMs;

        if (remote.finished && !r.finished) {
          r.finished = true;
          r.finishTime =
            remote.finishTimeMs > 0 ? remote.finishTimeMs / 1000 : Math.max(0.1, this.raceElapsed);
          this.spawnParticles(r.worldX, this.trackLength, 20, '#FACC15', 220, 'rect');
        }

        // Sync coins collected by remote player
        for (const coinId of parseCoinIdsCsv(remote.recentCoinIdsCsv)) {
          if (!this.seenRemoteCoinIds.has(coinId)) {
            this.seenRemoteCoinIds.add(coinId);
            const coin = this.coins.find((c) => c.id === coinId);
            if (coin && !coin.collected) {
              coin.collected = true;
              const coinWorldX =
                calculateRoadCenterX(coin.distance, this.trackId, this.trackLength) + coin.laneOffset;
              this.spawnParticles(coinWorldX, coin.distance, 6, '#FACC15', 120, 'star');
            }
          }
        }
      }
    }

    // Also sync coins from local player snapshot if reconnecting
    const localDoc = playerMap.get(this.onlineLocalUid);
    if (localDoc) {
      for (const coinId of parseCoinIdsCsv(localDoc.recentCoinIdsCsv)) {
        if (!this.seenRemoteCoinIds.has(coinId)) {
          this.seenRemoteCoinIds.add(coinId);
          const coin = this.coins.find((c) => c.id === coinId);
          if (coin && !coin.collected) coin.collected = true;
        }
      }
    }

    // Sync AI opponents simulated by host
    if (!this.isOnlineHost && room) {
      const hostDoc = playerMap.get(room.hostUid);
      if (hostDoc && hostDoc.aiSnapshotCsv && !isPlayerStale(hostDoc.lastSeenAtMs, nowMs)) {
        this.lastHostAiSyncMs = nowMs;
        const aiStates = decodeAiSnapshot(hostDoc.aiSnapshotCsv);
        for (const aiState of aiStates) {
          const aiRacer = this.racers.find((r) => r.slotId === aiState.slotId);
          if (aiRacer) {
            aiRacer.targetDistance = aiState.distance;
            aiRacer.targetLaneOffset = aiState.laneOffset;
            aiRacer.targetSpeed = aiState.speed;
            aiRacer.boostTimer = aiState.isBoosting ? Math.max(aiRacer.boostTimer, 0.35) : 0;
            if (aiState.finished && !aiRacer.finished) {
              aiRacer.finished = true;
              aiRacer.finishTime = this.raceElapsed;
            }
          }
        }
      }
    }

    // If all connected human players have finished, wrap up race promptly
    if (this.raceStarted && this.finishHoldTimer < 0) {
      const activeHumans = this.racers.filter(
        (r) => (r.isPlayer || r.isRemote) && !r.disconnected
      );
      if (activeHumans.length > 0 && activeHumans.every((r) => r.finished)) {
        this.multiplayerGraceTimer = -1;
        this.finishHoldTimer = 0.7;
      } else if (room?.status === 'finished') {
        this.multiplayerGraceTimer = -1;
        this.finishHoldTimer = 0.35;
      }
    }
  }

  public getLocalOnlineTelemetry(): OnlineTelemetryPayload | null {
    if (this.mode !== 'race' || this.gameMode !== 'online') return null;
    const p1 = this.racers.find((r) => r.playerIndex === 0);
    if (!p1) return null;
    return {
      distance: p1.distance,
      laneOffset: p1.laneOffset,
      speed: p1.speed,
      lateralVel: p1.lateralVel,
      boostTimer: p1.boostTimer,
      hitTimer: p1.hitTimer,
      leanAngle: p1.leanAngle,
      finished: p1.finished,
      finishTimeMs: p1.finishTime !== null ? Math.round(p1.finishTime * 1000) : 0,
      raceCoins: this.playerCoins[0],
      recentCoinIdsCsv: this.localRecentCoinIdsCsv,
      aiSnapshotCsv: this.isOnlineHost ? encodeAiSnapshot(this.racers) : '',
    };
  }

  private buildOnlineWorld(config: OnlineRaceLaunchConfig): void {
    const track = TRACKS[this.trackId];
    this.trackLength = getTrackLength(this.trackId, this.levelId);
    const rng = createRng(config.trackSeed);
    this.weather = pickRaceWeather(this.trackId, rng);

    for (const p of this.particles) p.active = false;
    for (const c of this.callouts) c.active = false;
    this.racers = [];

    const orderedPlayers = [...config.players].sort((a, b) =>
      a.joinedAtMs !== b.joinedAtMs ? a.joinedAtMs - b.joinedAtMs : a.uid.localeCompare(b.uid)
    );

    const aiIds = pickOnlineAiRacers(orderedPlayers, config.aiCount);
    const total = orderedPlayers.length + aiIds.length;
    const spread = Math.min(285, track.roadHalfWidth - 62);

    const gridEntries: Array<{
      slotId: string;
      id: RacerId;
      name: string;
      isPlayer: boolean;
      isRemote: boolean;
      playerIndex: 0 | null;
      team: TeamId | null;
      existingDistance?: number;
      existingLane?: number;
      existingFinished?: boolean;
      existingFinishTimeMs?: number;
    }> = [];

    orderedPlayers.forEach((p) => {
      const isLocal = p.uid === config.localUid;
      gridEntries.push({
        slotId: p.uid,
        id: p.racerId,
        name: p.username,
        isPlayer: isLocal,
        isRemote: !isLocal,
        playerIndex: isLocal ? 0 : null,
        team: config.raceType === 'team' ? p.team : null,
        existingDistance: p.distance,
        existingLane: p.laneOffset,
        existingFinished: p.finished,
        existingFinishTimeMs: p.finishTimeMs,
      });
    });

    let redCount = orderedPlayers.filter((p) => p.team === 'red').length;
    let blueCount = orderedPlayers.filter((p) => p.team === 'blue').length;

    aiIds.forEach((aiId, idx) => {
      let aiTeam: TeamId | null = null;
      if (config.raceType === 'team') {
        if (redCount <= blueCount) {
          aiTeam = 'red';
          redCount += 1;
        } else {
          aiTeam = 'blue';
          blueCount += 1;
        }
      }
      gridEntries.push({
        slotId: `ai-${idx + 1}`,
        id: aiId,
        name: `${RACERS[aiId].name} Bot`,
        isPlayer: false,
        isRemote: false,
        playerIndex: null,
        team: aiTeam,
      });
    });

    const isMidRaceReconnect = Date.now() >= config.raceStartAtMs && config.raceStartAtMs > 0;

    gridEntries.forEach((entry, idx) => {
      const defaultLane = total === 1 ? 0 : -spread + (idx / Math.max(1, total - 1)) * spread * 2;
      const defaultDist = 60 + (idx % 2) * 24;
      const startDist =
        isMidRaceReconnect && entry.existingDistance && entry.existingDistance > defaultDist
          ? entry.existingDistance
          : defaultDist;
      const startLane =
        isMidRaceReconnect &&
        entry.existingDistance &&
        entry.existingDistance > 120 &&
        entry.existingLane !== undefined
          ? entry.existingLane
          : defaultLane;

      const racer = this.createRacerEntity({
        slotId: entry.slotId,
        id: entry.id,
        name: entry.name,
        isPlayer: entry.isPlayer,
        playerIndex: entry.playerIndex,
        team: entry.team,
        laneOffset: startLane,
        distance: startDist,
        speed: 0,
        rng,
        aggressionBase: 0.78 + (idx % 3) * 0.07,
      });
      racer.isRemote = entry.isRemote;
      racer.targetDistance = startDist;
      racer.targetLaneOffset = startLane;
      racer.targetSpeed = 0;
      racer.targetLeanAngle = 0;
      if (isMidRaceReconnect && entry.existingFinished) {
        racer.finished = true;
        racer.finishTime =
          entry.existingFinishTimeMs && entry.existingFinishTimeMs > 0
            ? entry.existingFinishTimeMs / 1000
            : 1;
      }
      this.racers.push(racer);
    });

    this.generateTrackDecorationsAndHazards(rng);
  }

  private buildTrackWorld(seed: number): void {
    const track = TRACKS[this.trackId];
    const level = LEVELS[this.levelId];
    this.trackLength = getTrackLength(this.trackId, this.levelId);

    const rng = createRng(seed);
    this.weather = pickRaceWeather(this.trackId, rng);

    for (const p of this.particles) p.active = false;
    for (const c of this.callouts) c.active = false;

    this.racers = [];

    if (this.mode === 'demo') {
      const opponents = RACER_ORDER.filter((id) => id !== this.launchConfig.p1Racer);
      const gridOffsets = [-230, -115, 0, 115, 230];
      const gridIds: RacerId[] = [
        opponents[0],
        opponents[1],
        this.launchConfig.p1Racer,
        opponents[2],
        opponents[3],
      ];
      gridIds.forEach((id, idx) => {
        const startDist = 90 + idx * 125;
        this.racers.push(
          this.createRacerEntity({
            slotId: `demo-${idx}`,
            id,
            name: RACERS[id].name,
            isPlayer: false,
            playerIndex: null,
            team: null,
            laneOffset: gridOffsets[idx],
            distance: startDist,
            speed: 480,
            rng,
            aggressionBase: 0.72 + idx * 0.08,
          })
        );
      });
    } else if (this.gameMode === 'solo') {
      const totalOpponents = Math.min(5, Math.max(3, this.launchConfig.soloOpponents));
      const others = RACER_ORDER.filter((id) => id !== this.launchConfig.p1Racer);
      const aiIds: RacerId[] = [];
      for (let i = 0; i < totalOpponents; i++) {
        aiIds.push(others[i % others.length]);
      }

      const total = 1 + aiIds.length;
      const spread = Math.min(265, track.roadHalfWidth - 68);
      const centerSlot = Math.floor(total / 2);

      let aiCursor = 0;
      for (let i = 0; i < total; i++) {
        const laneOffset = total === 1 ? 0 : -spread + (i / (total - 1)) * spread * 2;
        const startDist = 60 + (i % 2) * 26;
        if (i === centerSlot) {
          this.racers.push(
            this.createRacerEntity({
              slotId: 'p1',
              id: this.launchConfig.p1Racer,
              name: RACERS[this.launchConfig.p1Racer].name,
              isPlayer: true,
              playerIndex: 0,
              team: null,
              laneOffset,
              distance: startDist,
              speed: 0,
              rng,
              aggressionBase: 0.85,
            })
          );
        } else {
          const aiRacerId = aiIds[aiCursor++];
          const suffix = aiCursor > others.length ? ' Jr.' : '';
          this.racers.push(
            this.createRacerEntity({
              slotId: `ai-${aiCursor}`,
              id: aiRacerId,
              name: `${RACERS[aiRacerId].name}${suffix}`,
              isPlayer: false,
              playerIndex: null,
              team: null,
              laneOffset,
              distance: startDist,
              speed: 0,
              rng,
              aggressionBase: 0.72 + aiCursor * 0.07,
            })
          );
        }
      }
    } else if (this.gameMode === 'multiplayer') {
      const aiCount = this.launchConfig.multiplayerAiCount;
      const total = 2 + aiCount;
      const spread = Math.min(265, track.roadHalfWidth - 68);
      const availableAi = RACER_ORDER.filter(
        (id) => id !== this.launchConfig.p1Racer && id !== this.launchConfig.p2Racer
      );
      const fallbackPool = availableAi.length > 0 ? availableAi : RACER_ORDER;

      const entries: Array<{
        slotId: string;
        id: RacerId;
        name: string;
        isPlayer: boolean;
        playerIndex: 0 | 1 | null;
      }> = [];

      entries.push({
        slotId: 'p1',
        id: this.launchConfig.p1Racer,
        name: `P1 ${RACERS[this.launchConfig.p1Racer].name}`,
        isPlayer: true,
        playerIndex: 0,
      });

      for (let i = 0; i < aiCount; i++) {
        const aiId = fallbackPool[i % fallbackPool.length];
        entries.push({
          slotId: `ai-${i + 1}`,
          id: aiId,
          name: RACERS[aiId].name,
          isPlayer: false,
          playerIndex: null,
        });
      }

      entries.push({
        slotId: 'p2',
        id: this.launchConfig.p2Racer,
        name: `P2 ${RACERS[this.launchConfig.p2Racer].name}`,
        isPlayer: true,
        playerIndex: 1,
      });

      entries.forEach((entry, i) => {
        const laneOffset = -spread + (i / Math.max(1, total - 1)) * spread * 2;
        const startDist = entry.isPlayer ? 72 : 56 + (i % 2) * 20;
        this.racers.push(
          this.createRacerEntity({
            slotId: entry.slotId,
            id: entry.id,
            name: entry.name,
            isPlayer: entry.isPlayer,
            playerIndex: entry.playerIndex,
            team: null,
            laneOffset,
            distance: startDist,
            speed: 0,
            rng,
            aggressionBase: 0.76 + (i % 3) * 0.08,
          })
        );
      });
    } else {
      // TEAM MODE: Red Team vs Blue Team (2..4 racers per team)
      const teamSize = Math.min(4, Math.max(2, this.launchConfig.teamSize));
      const playerTeam = this.launchConfig.playerTeam;
      const enemyTeam: TeamId = playerTeam === 'red' ? 'blue' : 'red';
      const total = teamSize * 2;
      const spread = Math.min(285, track.roadHalfWidth - 64);

      const otherRacers = RACER_ORDER.filter((id) => id !== this.launchConfig.p1Racer);
      const redRoster: Array<{ id: RacerId; isPlayer: boolean; name: string }> = [];
      const blueRoster: Array<{ id: RacerId; isPlayer: boolean; name: string }> = [];

      const fillTeam = (
        target: Array<{ id: RacerId; isPlayer: boolean; name: string }>,
        team: TeamId,
        hasHuman: boolean
      ) => {
        if (hasHuman) {
          target.push({
            id: this.launchConfig.p1Racer,
            isPlayer: true,
            name: `${RACERS[this.launchConfig.p1Racer].name}`,
          });
        }
        let cursor = team === 'red' ? 0 : 2;
        while (target.length < teamSize) {
          const rid = otherRacers[cursor % otherRacers.length];
          cursor += 1;
          target.push({
            id: rid,
            isPlayer: false,
            name: `${RACERS[rid].name}`,
          });
        }
      };

      fillTeam(redRoster, 'red', playerTeam === 'red');
      fillTeam(blueRoster, 'blue', playerTeam === 'blue');

      // Interleave Red & Blue racers on the starting grid
      const interleaved: Array<{
        team: TeamId;
        id: RacerId;
        isPlayer: boolean;
        name: string;
      }> = [];
      for (let i = 0; i < teamSize; i++) {
        const rItem = redRoster[i];
        const bItem = blueRoster[i];
        if (i % 2 === 0) {
          interleaved.push({ team: 'red', ...rItem });
          interleaved.push({ team: 'blue', ...bItem });
        } else {
          interleaved.push({ team: 'blue', ...bItem });
          interleaved.push({ team: 'red', ...rItem });
        }
      }

      void enemyTeam;
      interleaved.forEach((item, idx) => {
        const laneOffset = -spread + (idx / Math.max(1, total - 1)) * spread * 2;
        const startDist = 60 + (idx % 2) * 26;
        this.racers.push(
          this.createRacerEntity({
            slotId: item.isPlayer ? 'p1' : `${item.team}-${idx}`,
            id: item.id,
            name: item.name,
            isPlayer: item.isPlayer,
            playerIndex: item.isPlayer ? 0 : null,
            team: item.team,
            laneOffset,
            distance: startDist,
            speed: 0,
            rng,
            aggressionBase: 0.74 + (idx % 4) * 0.06,
          })
        );
      });
    }

    this.generateTrackDecorationsAndHazards(rng);
  }

  private generateTrackDecorationsAndHazards(rng: () => number): void {
    const track = TRACKS[this.trackId];
    const level = LEVELS[this.levelId];

    // Generate rich two-layer roadside scenery flanking the wide track
    this.decorations = [];
    let decoId = 1;
    const baseSpacing = 155 + Math.floor(rng() * 45);
    const minCurbOffset = this.trackId === 'chocolate' ? 195 : 58;
    for (let d = 0; d <= this.trackLength + 600; d += baseSpacing) {
      // Near-track layer
      if (rng() > 0.08) {
        this.decorations.push({
          id: decoId++,
          distance: d + (rng() - 0.5) * 44,
          side: -1,
          offsetFromCurb: minCurbOffset + rng() * 90,
          variant: Math.floor(rng() * 4),
          scale: 0.9 + rng() * 0.48,
        });
      }
      if (rng() > 0.08) {
        this.decorations.push({
          id: decoId++,
          distance: d + 35 + (rng() - 0.5) * 50,
          side: 1,
          offsetFromCurb: minCurbOffset + rng() * 90,
          variant: Math.floor(rng() * 4),
          scale: 0.9 + rng() * 0.48,
        });
      }
      // Outer scenic vista layer (visible with wider zoomed-out camera)
      if (rng() > 0.25) {
        this.decorations.push({
          id: decoId++,
          distance: d + 75 + (rng() - 0.5) * 60,
          side: -1,
          offsetFromCurb: minCurbOffset + 195 + rng() * 210,
          variant: Math.floor(rng() * 4),
          scale: 1.05 + rng() * 0.65,
        });
      }
      if (rng() > 0.25) {
        this.decorations.push({
          id: decoId++,
          distance: d + 95 + (rng() - 0.5) * 60,
          side: 1,
          offsetFromCurb: minCurbOffset + 195 + rng() * 210,
          variant: Math.floor(rng() * 4),
          scale: 1.05 + rng() * 0.65,
        });
      }
    }

    // Generate Boost Pads, Coins, and Fair Obstacles across 4 wide lanes
    this.obstacles = [];
    this.coins = [];
    this.boostPads = [];

    const maxOffset = track.roadHalfWidth - 54;
    let obsId = 1;
    let coinId = 1;
    let padId = 1;

    // Boost Pads spaced generously along the longer highway
    for (let d = 900 + Math.floor(rng() * 280); d < this.trackLength - 650; d += 1250 + Math.floor(rng() * 460)) {
      const lane = (rng() * 2 - 1) * (maxOffset * 0.78);
      this.boostPads.push({
        id: padId++,
        distance: d,
        laneOffset: lane,
        width: 78,
        length: 102,
      });
    }

    // Coins in graceful sweeping arcs across all 4 lanes
    for (let d = 420 + Math.floor(rng() * 160); d < this.trackLength - 420; d += 440 + Math.floor(rng() * 200)) {
      const lane = (rng() * 2 - 1) * (maxOffset * 0.8);
      const count = 4 + Math.floor(rng() * 3);
      const curveDir = rng() > 0.5 ? 1 : -1;
      for (let i = 0; i < count; i++) {
        this.coins.push({
          id: coinId++,
          distance: d + i * 66,
          laneOffset: Math.max(
            -maxOffset,
            Math.min(maxOffset, lane + Math.sin(i * 0.75) * 48 * curveDir)
          ),
          collected: false,
          bobPhase: rng() * Math.PI * 2,
        });
      }
    }

    // Well-spaced Fair Obstacles scaled by difficulty level
    const avgGap = Math.max(245, Math.round(410 / level.obstacleDensity));
    for (let d = 720; d < this.trackLength - 520; d += avgGap + Math.floor(rng() * 130)) {
      const spawnCount = level.id >= 4 && rng() > 0.62 ? 2 : 1;
      for (let k = 0; k < spawnCount; k++) {
        const roll = rng();
        const kind = roll < 0.44 ? 'puddle' : roll < 0.78 ? 'solid' : 'moving';
        const radius = kind === 'puddle' ? 30 : kind === 'moving' ? 23 : 22;

        // Try up to 6 candidate lanes to guarantee wide overtaking clearance
        for (let attempt = 0; attempt < 6; attempt++) {
          const lane = (rng() * 2 - 1) * (maxOffset * 0.84);
          if (isObstaclePlacementFair(d, lane, radius, this.obstacles, track.roadHalfWidth)) {
            this.obstacles.push({
              id: obsId++,
              distance: d + k * 24,
              laneOffset: lane,
              baseLaneOffset: lane,
              radius,
              kind,
              variant: Math.floor(rng() * 3),
              movePhase: rng() * Math.PI * 2,
              moveSpeed: (rng() > 0.5 ? 1 : -1) * (1.45 + rng() * 1.05),
              moveAmp: kind === 'moving' ? 88 : 0,
            });
            break;
          }
        }
      }
    }
  }

  private createRacerEntity(opts: {
    slotId: string;
    id: RacerId;
    name: string;
    isPlayer: boolean;
    playerIndex: 0 | 1 | null;
    team: TeamId | null;
    laneOffset: number;
    distance: number;
    speed: number;
    rng: () => number;
    aggressionBase: number;
  }): RacerEntity {
    return {
      slotId: opts.slotId,
      id: opts.id,
      name: opts.name,
      isPlayer: opts.isPlayer,
      playerIndex: opts.playerIndex,
      team: opts.team,
      laneOffset: opts.laneOffset,
      worldX:
        calculateRoadCenterX(opts.distance, this.trackId, this.trackLength) + opts.laneOffset,
      distance: opts.distance,
      speed: opts.speed,
      lateralVel: 0,
      boostCharge: 100,
      boostTimer: 0,
      hitTimer: 0,
      hitFlash: 0,
      leanAngle: 0,
      squashX: 1,
      squashY: 1,
      animPhase: opts.rng() * Math.PI * 2,
      finished: false,
      finishTime: null,
      aiTargetOffset: opts.laneOffset,
      aiAggression: opts.aggressionBase + opts.rng() * 0.14,
      aiBoostCooldown: 1.5 + opts.rng() * 3.5,
    };
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 180,
    shape: 'circle' | 'star' | 'rect' = 'circle'
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.4 + Math.random() * 0.85);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag;
      p.maxLife = 0.35 + Math.random() * 0.45;
      p.life = p.maxLife;
      p.size = 3.5 + Math.random() * 4.5;
      p.color = color;
      p.shape = shape;
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    const c = this.callouts[this.calloutCursor];
    this.calloutCursor = (this.calloutCursor + 1) % CALLOUT_POOL_SIZE;
    c.active = true;
    c.x = x;
    c.y = y;
    c.vy = 75;
    c.text = text;
    c.color = color;
    c.maxLife = 0.78;
    c.life = c.maxLife;
  }

  private addPlayerTrauma(playerIndex: 0 | 1 | null, amount: number): void {
    if (playerIndex === 1) {
      this.traumaP2 = Math.min(1, this.traumaP2 + amount);
    } else {
      this.traumaP1 = Math.min(1, this.traumaP1 + amount);
    }
  }

  private update(dt: number): void {
    this.time += dt;

    this.traumaP1 = Math.max(0, this.traumaP1 - dt * 1.9);
    this.traumaP2 = Math.max(0, this.traumaP2 - dt * 1.9);

    for (const r of this.racers) {
      r.hitFlash = Math.max(0, r.hitFlash - dt);
      r.squashX += (1 - r.squashX) * Math.min(1, dt * 12);
      r.squashY += (1 - r.squashY) * Math.min(1, dt * 12);
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    for (const c of this.callouts) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
      } else {
        c.y += c.vy * dt;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    for (const idx of [0, 1] as const) {
      if (this.coinComboTimer[idx] > 0) {
        this.coinComboTimer[idx] = Math.max(0, this.coinComboTimer[idx] - dt);
        if (this.coinComboTimer[idx] === 0) this.coinCombo[idx] = 0;
      }
    }

    // Countdown handling
    if (this.mode === 'race' && !this.raceStarted) {
      if (this.gameMode === 'online') {
        const state = computeOnlineCountdownState(this.onlineRaceStartAtMs, Date.now());
        if (state.step !== this.lastCountdownStep) {
          this.lastCountdownStep = state.step;
          if (state.step >= 0) {
            soundEngine.playCountdown(state.step === 0);
          }
          this.emitHud();
        }
        if (state.started) {
          this.raceStarted = true;
          this.lastCountdownStep = -1;
          this.emitHud();
        }
      } else {
        this.countdownTimer -= dt;
        const step =
          this.countdownTimer > 1.75
            ? 3
            : this.countdownTimer > 0.9
            ? 2
            : this.countdownTimer > 0.08
            ? 1
            : 0;
        if (step !== this.lastCountdownStep) {
          this.lastCountdownStep = step;
          soundEngine.playCountdown(step === 0);
          this.emitHud();
        }
        if (this.countdownTimer <= 0) {
          this.raceStarted = true;
          this.lastCountdownStep = -1;
          this.emitHud();
        }
      }
      if (!this.raceStarted) {
        for (const r of this.racers) {
          r.squashY = 1 + Math.sin(this.time * 12 + r.laneOffset) * 0.03;
        }
        return;
      }
    }

    if (this.mode === 'race' && this.raceStarted && this.finishHoldTimer < 0) {
      if (this.gameMode === 'online' && this.onlineRaceStartAtMs > 0) {
        this.raceElapsed = Math.max(0, (Date.now() - this.onlineRaceStartAtMs) / 1000);
      } else {
        this.raceElapsed += dt;
      }
    }

    const track = TRACKS[this.trackId];
    const maxLane = track.roadHalfWidth - 28;
    const obstacleClock = this.gameMode === 'online' ? this.raceElapsed : this.time;
    for (const obs of this.obstacles) {
      if (obs.kind === 'moving') {
        obs.laneOffset = Math.max(
          -maxLane,
          Math.min(
            maxLane,
            obs.baseLaneOffset + Math.sin(obstacleClock * obs.moveSpeed + obs.movePhase) * obs.moveAmp
          )
        );
      }
    }

    const p1 = this.racers.find((r) => r.playerIndex === 0);
    const p2 = this.racers.find((r) => r.playerIndex === 1);
    const usingHostAiSync =
      this.gameMode === 'online' &&
      !this.isOnlineHost &&
      Date.now() - this.lastHostAiSyncMs < 2500;

    for (const r of this.racers) {
      if (r.isPlayer && this.mode === 'race') {
        if (this.gameMode === 'online' && this.paused) {
          // Keep online simulation ticking, coast gently if pause overlay is open
          const phys = getRacerPhysics(r.id);
          r.speed = Math.max(0, r.speed - phys.coastDecel * dt);
          r.distance += r.speed * dt;
          r.animPhase += r.speed * dt * 0.045;
        } else {
          this.updateHumanRacer(r, dt);
        }
      } else if (r.isRemote || (!r.isPlayer && usingHostAiSync)) {
        this.updateRemoteInterpolatedRacer(r, dt);
      } else {
        this.updateAiRacer(r, dt, p1);
      }
    }

    // Racer-to-racer gentle lateral separation
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        if (Math.abs(a.distance - b.distance) < 42 && Math.abs(a.laneOffset - b.laneOffset) < 42) {
          const pushDir = a.laneOffset <= b.laneOffset ? -1 : 1;
          a.laneOffset += pushDir * 120 * dt;
          b.laneOffset -= pushDir * 120 * dt;
        }
      }
    }

    // Collectibles, Boost Pads & Obstacles
    for (const r of this.racers) {
      if (r.hitTimer > 0) r.hitTimer = Math.max(0, r.hitTimer - dt);
      if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);

      const roadX = calculateRoadCenterX(r.distance, this.trackId, this.trackLength);
      r.laneOffset = Math.max(-maxLane, Math.min(maxLane, r.laneOffset));
      r.worldX = roadX + r.laneOffset;

      if (r.boostTimer > 0 && Math.random() < 0.65) {
        this.spawnParticles(
          r.worldX + (Math.random() - 0.5) * 14,
          r.distance - 24,
          1,
          RACERS[r.id].flameColor,
          65,
          'circle'
        );
      }

      // Boost Pads
      for (const pad of this.boostPads) {
        if (
          Math.abs(r.distance - pad.distance) < pad.length * 0.55 &&
          Math.abs(r.laneOffset - pad.laneOffset) < pad.width * 0.6
        ) {
          if (r.boostTimer < 0.75) {
            r.boostTimer = 0.95;
            r.boostCharge = Math.min(100, r.boostCharge + 22);
            r.squashX = 0.84;
            r.squashY = 1.22;
            if (r.isPlayer) {
              soundEngine.playBoost();
              this.spawnCallout(r.worldX, r.distance + 45, 'TURBO PAD!', '#38BDF8');
            }
          }
        }
      }

      // Coins (local human players collect & broadcast in online mode)
      if (r.isPlayer && r.playerIndex !== null) {
        const pIdx = r.playerIndex;
        for (const coin of this.coins) {
          if (coin.collected) continue;
          const coinWorldX =
            calculateRoadCenterX(coin.distance, this.trackId, this.trackLength) + coin.laneOffset;
          if (
            checkCircleOverlap(
              r.worldX,
              r.distance,
              RACER_RADIUS,
              coinWorldX,
              coin.distance,
              COIN_PICKUP_RADIUS
            )
          ) {
            coin.collected = true;
            this.playerCoins[pIdx] += 5;
            this.coinCombo[pIdx] += 1;
            this.coinComboTimer[pIdx] = 1.4;
            r.boostCharge = Math.min(100, r.boostCharge + 18);
            if (this.gameMode === 'online') {
              this.seenRemoteCoinIds.add(coin.id);
              this.localRecentCoinIdsCsv = appendRecentCoinId(this.localRecentCoinIdsCsv, coin.id);
            }
            soundEngine.playCoin(this.coinCombo[pIdx]);
            this.spawnParticles(coinWorldX, coin.distance, 8, '#FACC15', 145, 'star');
            this.spawnCallout(
              coinWorldX,
              coin.distance + 32,
              this.gameMode === 'multiplayer' ? `P${pIdx + 1} +5` : '+5',
              '#FDE047'
            );
          }
        }
      }

      // Obstacles
      if (r.hitTimer <= 0 && !r.finished) {
        for (const obs of this.obstacles) {
          if (Math.abs(r.distance - obs.distance) > 60) continue;
          const obsWorldX =
            calculateRoadCenterX(obs.distance, this.trackId, this.trackLength) + obs.laneOffset;
          if (
            checkCircleOverlap(
              r.worldX,
              r.distance,
              RACER_RADIUS - 4,
              obsWorldX,
              obs.distance,
              obs.radius - 2
            )
          ) {
            r.hitTimer = obs.kind === 'puddle' ? 0.55 : 0.72;
            r.hitFlash = 0.16;
            r.boostTimer = 0;
            r.speed *= obs.kind === 'puddle' ? 0.56 : 0.42;
            r.squashX = 1.28;
            r.squashY = 0.74;

            if (obs.kind === 'puddle' && track.slipperyFactor > 0.3) {
              // Extra icy spin nudge on Ice Cream Island
              r.lateralVel += (r.laneOffset >= 0 ? -1 : 1) * 260;
            }

            if (r.isPlayer) {
              if (this.gameMode !== 'multiplayer') {
                this.hitstopTimer = obs.kind === 'puddle' ? 0.025 : 0.048;
              }
              this.addPlayerTrauma(r.playerIndex, obs.kind === 'puddle' ? 0.42 : 0.72);
              soundEngine.playHit();
              this.spawnParticles(r.worldX, r.distance, 16, '#F43F5E', 210, 'rect');
              this.spawnCallout(
                r.worldX,
                r.distance + 40,
                obs.kind === 'puddle' ? 'SLIP!' : 'BONK!',
                '#FB7185'
              );
            } else {
              this.spawnParticles(r.worldX, r.distance, 8, '#F97316', 140, 'circle');
            }
            break;
          }
        }
      }

      // Check finish line
      if (!r.finished && r.distance >= this.trackLength) {
        if (this.mode === 'demo') {
          this.startDemo(this.trackId, this.launchConfig.p1Racer);
          return;
        }
        r.finished = true;
        r.finishTime = this.raceElapsed;
        this.spawnParticles(r.worldX, this.trackLength, 24, '#FACC15', 260, 'rect');

        if (r.isPlayer) {
          const pos = rankRacers(this.racers).findIndex((x) => x.slotId === r.slotId) + 1;
          if (this.gameMode === 'online') {
            soundEngine.playFinish(pos === 1);
            this.spawnCallout(
              r.worldX,
              r.distance + 54,
              pos === 1 ? '1ST PLACE!' : `${pos}TH PLACE!`,
              '#FDE047'
            );
            this.callbacks.onOnlineLocalFinish?.({
              finishTimeMs: Math.round((r.finishTime ?? this.raceElapsed) * 1000),
              distance: r.distance,
              raceCoins: this.playerCoins[0],
            });
            const activeHumans = this.racers.filter(
              (x) => (x.isPlayer || x.isRemote) && !x.disconnected
            );
            if (activeHumans.length <= 1 || activeHumans.every((x) => x.finished)) {
              this.multiplayerGraceTimer = -1;
              this.finishHoldTimer = 0.75;
            } else {
              this.multiplayerGraceTimer = 7.0;
            }
          } else if (this.gameMode === 'multiplayer') {
            const humansFinished = this.racers.filter((x) => x.isPlayer && x.finished).length;
            if (humansFinished === 1) {
              soundEngine.playFinish(pos === 1);
              this.spawnCallout(r.worldX, r.distance + 54, `P${(r.playerIndex ?? 0) + 1} FINISHED!`, '#FDE047');
              this.multiplayerGraceTimer = 4.5;
            } else if (humansFinished >= 2 && this.finishHoldTimer < 0) {
              this.multiplayerGraceTimer = -1;
              this.finishHoldTimer = 0.65;
            }
          } else if (this.finishHoldTimer < 0) {
            soundEngine.playFinish(pos === 1);
            this.finishHoldTimer = 0.65;
            this.spawnCallout(
              r.worldX,
              r.distance + 54,
              pos === 1 ? '1ST PLACE!' : 'FINISHED!',
              '#FDE047'
            );
          }
        }
      }
    }

    // Multiplayer grace timer if one human lags behind after the other finishes
    if (
      this.mode === 'race' &&
      (this.gameMode === 'multiplayer' || this.gameMode === 'online') &&
      this.multiplayerGraceTimer >= 0
    ) {
      this.multiplayerGraceTimer -= dt;
      if (this.multiplayerGraceTimer <= 0 && this.finishHoldTimer < 0) {
        this.multiplayerGraceTimer = -1;
        this.finishHoldTimer = 0.55;
      }
    }

    // Smooth forward-looking camera tracking & dynamic speed zoom
    const smoothLerp = (factor: number) => Math.min(1, dt * factor);
    if (this.mode === 'demo') {
      const lead = rankRacers(this.racers)[0];
      const demoHorizontalShift = this.width >= 1024 ? -120 : 0;
      this.cameraDistanceP1 += (lead.distance + 40 - this.cameraDistanceP1) * smoothLerp(6.5);
      const targetX =
        calculateRoadCenterX(this.cameraDistanceP1 + 160, this.trackId, this.trackLength) +
        demoHorizontalShift;
      this.cameraXP1 += (targetX - this.cameraXP1) * smoothLerp(4.2);
      const targetZoom = calculateCameraZoom(this.width, this.height, track.roadHalfWidth, false);
      this.cameraZoomP1 += (targetZoom - this.cameraZoomP1) * smoothLerp(4);
    } else {
      const isSplit = this.gameMode === 'multiplayer' && Boolean(p1 && p2);
      const viewW1 = isSplit && this.width >= 768 ? this.width / 2 : this.width;
      const viewH1 = isSplit && this.width < 768 ? this.height / 2 : this.height;

      if (p1) {
        const phys1 = getRacerPhysics(p1.id);
        const speedRatio1 = Math.min(1.3, p1.speed / Math.max(1, phys1.maxSpeed));
        const forwardLead1 = 90 + speedRatio1 * 95;
        this.cameraDistanceP1 += (p1.distance + forwardLead1 - this.cameraDistanceP1) * smoothLerp(8.5);
        const targetCamX1 =
          calculateRoadCenterX(p1.distance + 220, this.trackId, this.trackLength) + p1.laneOffset * 0.24;
        this.cameraXP1 += (targetCamX1 - this.cameraXP1) * smoothLerp(6.5);
        const targetZoom1 = calculateCameraZoom(viewW1, viewH1, track.roadHalfWidth, p1.boostTimer > 0);
        this.cameraZoomP1 += (targetZoom1 - this.cameraZoomP1) * smoothLerp(4.5);
      }
      if (p2) {
        const phys2 = getRacerPhysics(p2.id);
        const speedRatio2 = Math.min(1.3, p2.speed / Math.max(1, phys2.maxSpeed));
        const forwardLead2 = 90 + speedRatio2 * 95;
        this.cameraDistanceP2 += (p2.distance + forwardLead2 - this.cameraDistanceP2) * smoothLerp(8.5);
        const targetCamX2 =
          calculateRoadCenterX(p2.distance + 220, this.trackId, this.trackLength) + p2.laneOffset * 0.24;
        this.cameraXP2 += (targetCamX2 - this.cameraXP2) * smoothLerp(6.5);
        const targetZoom2 = calculateCameraZoom(viewW1, viewH1, track.roadHalfWidth, p2.boostTimer > 0);
        this.cameraZoomP2 += (targetZoom2 - this.cameraZoomP2) * smoothLerp(4.5);
      }
    }

    if (this.mode === 'race' && this.finishHoldTimer >= 0) {
      this.finishHoldTimer -= dt;
      if (this.finishHoldTimer <= 0) {
        this.finishHoldTimer = -1;
        this.completeRace();
        return;
      }
    }

    if (this.mode === 'race') {
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.055) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
  }

  private updateHumanRacer(r: RacerEntity, dt: number): void {
    const phys = getRacerPhysics(r.id);
    const track = TRACKS[this.trackId];

    let accelHeld = false;
    let brakeHeld = false;
    let leftHeld = false;
    let rightHeld = false;
    let boostTriggered = false;

    if (this.gameMode === 'multiplayer') {
      if (r.playerIndex === 0) {
        // Player 1: W A S D + E / Left Shift
        accelHeld = this.heldKeys.has('KeyW');
        brakeHeld = this.heldKeys.has('KeyS');
        leftHeld = this.heldKeys.has('KeyA');
        rightHeld = this.heldKeys.has('KeyD');
        if (this.p1BoostJustPressed) {
          this.p1BoostJustPressed = false;
          boostTriggered = true;
        }
      } else {
        // Player 2: Arrow keys + Enter / Right Shift / Slash
        accelHeld = this.heldKeys.has('ArrowUp');
        brakeHeld = this.heldKeys.has('ArrowDown');
        leftHeld = this.heldKeys.has('ArrowLeft');
        rightHeld = this.heldKeys.has('ArrowRight');
        if (this.p2BoostJustPressed) {
          this.p2BoostJustPressed = false;
          boostTriggered = true;
        }
      }
    } else {
      // Solo & Team Mode: WASD + Arrows + Touch
      accelHeld =
        this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW') || this.touchInput.up;
      brakeHeld =
        this.heldKeys.has('ArrowDown') || this.heldKeys.has('KeyS') || this.touchInput.down;
      leftHeld =
        this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA') || this.touchInput.left;
      rightHeld =
        this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD') || this.touchInput.right;
      if (this.p1BoostJustPressed || this.touchInput.boostQueued) {
        this.p1BoostJustPressed = false;
        this.touchInput.boostQueued = false;
        boostTriggered = true;
      }
    }

    if (boostTriggered) {
      if (r.boostCharge >= 30 && r.boostTimer <= 0.1 && !r.finished) {
        const boostDuration = 0.7 + (r.boostCharge / 100) * 0.85;
        r.boostTimer = boostDuration;
        r.boostCharge = 0;
        r.squashX = 0.82;
        r.squashY = 1.24;
        this.addPlayerTrauma(r.playerIndex, 0.24);
        soundEngine.playBoost();
        this.spawnParticles(r.worldX, r.distance - 18, 14, RACERS[r.id].flameColor, 190, 'circle');
        this.spawnCallout(r.worldX, r.distance + 45, 'BOOST!', '#FDE047');
      }
    }

    if (r.boostTimer <= 0 && !r.finished) {
      r.boostCharge = Math.min(100, r.boostCharge + dt * 11.5);
    }

    const activeMaxSpeed = r.boostTimer > 0 ? phys.boostMaxSpeed : phys.maxSpeed;

    if (r.finished) {
      r.speed = Math.max(120, r.speed - phys.coastDecel * 1.4 * dt);
    } else if (r.boostTimer > 0) {
      r.speed = Math.min(activeMaxSpeed, r.speed + phys.accel * 2.1 * dt);
    } else if (accelHeld) {
      r.speed = Math.min(activeMaxSpeed, r.speed + phys.accel * dt);
    } else if (brakeHeld) {
      r.speed = Math.max(0, r.speed - phys.brakeDecel * dt);
    } else {
      r.speed = Math.max(0, r.speed - phys.coastDecel * dt);
    }

    let steerDir = 0;
    if (leftHeld) steerDir -= 1;
    if (rightHeld) steerDir += 1;

    const steerFactor = r.speed > 40 ? 1 : 0.45;
    const gripFactor = 14 * (1 - track.slipperyFactor * 0.72);
    const targetLat = steerDir * phys.lateralSpeed * steerFactor;
    r.lateralVel += (targetLat - r.lateralVel) * Math.min(1, dt * gripFactor);
    r.laneOffset += r.lateralVel * dt;

    const targetLean = steerDir * (0.22 + track.slipperyFactor * 0.08);
    r.leanAngle += (targetLean - r.leanAngle) * Math.min(1, dt * 12);

    r.distance += r.speed * dt;
    r.animPhase += r.speed * dt * 0.045;
  }

  private updateAiRacer(r: RacerEntity, dt: number, referencePlayer?: RacerEntity): void {
    const phys = getRacerPhysics(r.id);
    const level = LEVELS[this.levelId];
    const track = TRACKS[this.trackId];
    const maxLane = track.roadHalfWidth - 40;

    if (r.boostTimer <= 0) {
      r.boostCharge = Math.min(100, r.boostCharge + dt * (8 + level.aiSkill * 6));
    }

    let dangerCenter: number | null = null;
    let closestDangerDist = 420;
    for (const obs of this.obstacles) {
      const dd = obs.distance - r.distance;
      if (dd > 15 && dd < closestDangerDist) {
        if (Math.abs(obs.laneOffset - r.laneOffset) < obs.radius + RACER_RADIUS + 24) {
          closestDangerDist = dd;
          dangerCenter = obs.laneOffset;
        }
      }
    }

    if (dangerCenter !== null && Math.random() < 0.4 + level.aiSkill * 0.6) {
      const escapeRight = dangerCenter < 0 ? 1 : -1;
      r.aiTargetOffset = Math.max(-maxLane, Math.min(maxLane, dangerCenter + escapeRight * 135));
    } else {
      let foundPad = false;
      for (const pad of this.boostPads) {
        const dd = pad.distance - r.distance;
        if (dd > 30 && dd < 360 && level.aiSkill > 0.45) {
          r.aiTargetOffset = pad.laneOffset;
          foundPad = true;
          break;
        }
      }
      if (!foundPad && Math.random() < dt * 0.65) {
        r.aiTargetOffset = (Math.random() * 2 - 1) * (maxLane * 0.78);
      }
    }

    const diff = r.aiTargetOffset - r.laneOffset;
    const steer = Math.max(-1, Math.min(1, diff / 45));
    const gripFactor = 8 * (1 - track.slipperyFactor * 0.55);
    const targetLat = steer * phys.lateralSpeed * (0.65 + level.aiSkill * 0.3);
    r.lateralVel += (targetLat - r.lateralVel) * Math.min(1, dt * gripFactor);
    r.laneOffset += r.lateralVel * dt;
    r.leanAngle += (steer * 0.18 - r.leanAngle) * Math.min(1, dt * 10);

    let rubberBand = 1.0;
    if (this.mode === 'race' && referencePlayer && !referencePlayer.finished) {
      const gap = referencePlayer.distance - r.distance;
      if (gap > 550) {
        rubberBand = 1.08 + level.aiSkill * 0.06;
      } else if (gap < -520 && this.levelId <= 2) {
        rubberBand = 0.9;
      }
    }

    r.aiBoostCooldown -= dt;
    if (r.aiBoostCooldown <= 0 && r.boostCharge >= 80 && !r.finished && this.mode === 'race') {
      r.aiBoostCooldown = 3.2 - level.aiSkill * 1.4;
      if (Math.random() < 0.4 + level.aiSkill * 0.5) {
        r.boostTimer = 0.95;
        r.boostCharge = 0;
      }
    }

    const baseTarget =
      this.mode === 'demo'
        ? phys.maxSpeed * 0.85
        : phys.maxSpeed * level.aiSpeedMultiplier * r.aiAggression * rubberBand;
    const targetSpeed = r.finished ? 100 : r.boostTimer > 0 ? baseTarget * 1.32 : baseTarget;

    if (r.speed < targetSpeed) {
      r.speed = Math.min(targetSpeed, r.speed + phys.accel * 0.85 * dt);
    } else {
      r.speed = Math.max(targetSpeed, r.speed - phys.coastDecel * 1.2 * dt);
    }

    r.distance += r.speed * dt;
    r.animPhase += r.speed * dt * 0.045;
  }

  private updateRemoteInterpolatedRacer(r: RacerEntity, dt: number): void {
    const targetDist = r.targetDistance ?? r.distance;
    const targetLane = r.targetLaneOffset ?? r.laneOffset;
    const targetSpeed = r.targetSpeed ?? r.speed;
    const targetLean = r.targetLeanAngle ?? 0;

    if (r.disconnected) {
      r.speed = Math.max(0, r.speed - 280 * dt);
      r.distance += r.speed * dt;
      r.animPhase += r.speed * dt * 0.045;
      return;
    }

    r.speed += (targetSpeed - r.speed) * Math.min(1, dt * 10);
    const predicted = r.distance + r.speed * dt;
    const diff = targetDist - predicted;

    if (Math.abs(diff) > 520) {
      r.distance = targetDist;
    } else {
      r.distance = predicted + diff * Math.min(1, dt * 9);
    }

    r.laneOffset += (targetLane - r.laneOffset) * Math.min(1, dt * 11);
    r.leanAngle += (targetLean - r.leanAngle) * Math.min(1, dt * 10);
    r.animPhase += r.speed * dt * 0.045;
  }

  private emitHud(): void {
    const ranked = rankRacers(this.racers);
    const humanRacers = this.racers.filter((r) => r.isPlayer);
    const primary = humanRacers[0];
    if (!primary) return;

    const players: PlayerHudMetrics[] = humanRacers
      .sort((a, b) => (a.playerIndex ?? 0) - (b.playerIndex ?? 0))
      .map((hr) => {
        const pos = ranked.findIndex((r) => r.slotId === hr.slotId) + 1;
        const phys = getRacerPhysics(hr.id);
        const pIdx = hr.playerIndex ?? 0;
        return {
          slotId: hr.slotId,
          racerId: hr.id,
          name: hr.name,
          position: pos,
          speedKmh: Math.round((hr.speed / phys.maxSpeed) * 145),
          progress: Math.min(1, Math.max(0, hr.distance / this.trackLength)),
          boostCharge: Math.round(hr.boostCharge),
          isBoosting: hr.boostTimer > 0,
          raceCoins: this.playerCoins[pIdx],
          finished: hr.finished,
          team: hr.team,
        };
      });

    const p1Metrics = players[0];
    const isTeamRace = this.gameMode === 'team' || (this.gameMode === 'online' && this.isOnlineTeam);
    const teamSummary = isTeamRace ? calculateTeamStandings(this.racers) : null;

    this.callbacks.onHudUpdate({
      gameMode: this.gameMode,
      isOnlineTeam: this.isOnlineTeam,
      roomCode: this.onlineRoomCode || undefined,
      trackId: this.trackId,
      weather: this.weather,
      wasRandomTrack: this.wasRandomTrack,
      countdownValue: this.raceStarted ? -1 : this.lastCountdownStep,
      position: p1Metrics.position,
      totalRacers: this.racers.length,
      speedKmh: p1Metrics.speedKmh,
      progress: p1Metrics.progress,
      boostCharge: p1Metrics.boostCharge,
      isBoosting: p1Metrics.isBoosting,
      raceCoins: p1Metrics.raceCoins,
      elapsedSeconds: this.raceElapsed,
      players,
      teamSummary,
      leaderboard:
        this.gameMode === 'online'
          ? ranked.map((r, idx) => ({
              slotId: r.slotId,
              racerId: r.id,
              name: r.name,
              position: idx + 1,
              progress: Math.min(1, Math.max(0, r.distance / this.trackLength)),
              isLocalPlayer: r.isPlayer,
              isRemoteHuman: Boolean(r.isRemote),
              isAi: !r.isPlayer && !r.isRemote,
              team: r.team,
              finished: r.finished,
              finishTime: r.finishTime,
              disconnected: Boolean(r.disconnected),
            }))
          : undefined,
      racerProgresses: this.racers.map((r) => ({
        slotId: r.slotId,
        id: r.id,
        progress: Math.min(1, Math.max(0, r.distance / this.trackLength)),
        isPlayer: r.isPlayer,
        playerIndex: r.playerIndex,
        team: r.team,
        color:
          r.team === 'red'
            ? '#EF4444'
            : r.team === 'blue'
            ? '#3B82F6'
            : r.isRemote
            ? '#A855F7'
            : RACERS[r.id].primaryColor,
      })),
    });
  }

  private completeRace(): void {
    const ranked = rankRacers(this.racers);
    const winner = ranked[0];
    const playerIdx = ranked.findIndex((r) => r.playerIndex === 0);
    const playerPosition = playerIdx >= 0 ? playerIdx + 1 : ranked.length;
    const player = ranked[playerIdx];

    const isTeamRace = this.gameMode === 'team' || (this.gameMode === 'online' && this.isOnlineTeam);
    let teamScores: { red: number; blue: number } | null = null;
    let winningTeam: TeamId | null = null;
    if (isTeamRace) {
      const summary = calculateTeamStandings(this.racers);
      teamScores = { red: summary.redScore, blue: summary.blueScore };
      winningTeam = summary.leadingTeam === 'tie' ? 'red' : summary.leadingTeam;
    }

    const totalCollectedCoins =
      this.gameMode === 'multiplayer'
        ? this.playerCoins[0] + this.playerCoins[1]
        : this.playerCoins[0];

    const teamWinBonus =
      isTeamRace && winningTeam === this.launchConfig.playerTeam ? 1.25 : 1.0;

    const rewards = calculateRaceRewards(
      playerPosition,
      this.levelId,
      totalCollectedCoins,
      teamWinBonus
    );

    const resolvedWinnerName =
      this.gameMode === 'online' && this.onlineWinnerOverride?.winnerName
        ? this.onlineWinnerOverride.winnerName
        : winner.name;

    const resolvedWinningTeam =
      this.gameMode === 'online' &&
      this.isOnlineTeam &&
      this.onlineWinnerOverride?.winningTeam &&
      this.onlineWinnerOverride.winningTeam !== 'none'
        ? this.onlineWinnerOverride.winningTeam
        : winningTeam;

    const result: RaceResult = {
      gameMode: this.gameMode,
      isOnlineTeam: this.isOnlineTeam,
      roomCode: this.onlineRoomCode || undefined,
      winnerId: winner.id,
      winnerSlotId:
        this.gameMode === 'online' && this.onlineWinnerOverride?.winnerUid
          ? this.onlineWinnerOverride.winnerUid
          : winner.slotId,
      winnerName: resolvedWinnerName,
      winnerPlayerIndex: winner.playerIndex,
      winningTeam: resolvedWinningTeam,
      teamScores,
      playerTeam: isTeamRace ? this.launchConfig.playerTeam : null,
      playerId: this.launchConfig.p1Racer,
      playerPosition,
      totalRacers: ranked.length,
      finishTime: player?.finishTime ?? this.raceElapsed,
      coinsCollected: rewards.coinsCollected,
      positionBonus: rewards.positionBonus,
      difficultyBonus: rewards.difficultyBonus,
      totalCoinsEarned: rewards.totalCoinsEarned,
      trackId: this.trackId,
      levelId: this.levelId,
      weather: this.weather,
      standings: ranked.map((r, idx) => ({
        slotId: r.slotId,
        id: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        isRemote: Boolean(r.isRemote),
        playerIndex: r.playerIndex,
        team: r.team,
        position: idx + 1,
        finishTime: r.finishTime,
        progress: Math.min(1, Math.max(0, r.distance / this.trackLength)),
        teamPoints: isTeamRace ? getTeamPointsForPosition(idx + 1, ranked.length) : 0,
        disconnected: Boolean(r.disconnected),
      })),
    };

    this.mode = 'demo';
    this.callbacks.onFinish(result);
  }

  private renderViewport(
    vx: number,
    vy: number,
    vw: number,
    vh: number,
    cameraDistance: number,
    cameraX: number,
    cameraZoom: number,
    trauma: number,
    focusRacer?: RacerEntity
  ): void {
    const shakeMag = trauma * trauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;
    const phys = focusRacer ? getRacerPhysics(focusRacer.id) : null;

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(vx, vy, vw, vh);
    this.ctx.clip();
    this.ctx.translate(vx, vy);

    renderRaceFrame(this.ctx, vw, vh, {
      trackId: this.trackId,
      weather: this.weather,
      trackLength: this.trackLength,
      cameraDistance,
      cameraX,
      cameraZoom,
      shakeX,
      shakeY,
      time: this.time,
      racers: this.racers,
      obstacles: this.obstacles,
      coins: this.coins,
      boostPads: this.boostPads,
      decorations: this.decorations,
      particles: this.particles,
      callouts: this.callouts,
      playerBoosting: Boolean(focusRacer && focusRacer.boostTimer > 0),
      playerSpeedRatio: focusRacer && phys ? focusRacer.speed / phys.maxSpeed : 0,
      isTeamMode: this.gameMode === 'team' || (this.gameMode === 'online' && this.isOnlineTeam),
      isMultiplayer: this.gameMode === 'multiplayer',
    });

    this.ctx.restore();
  }

  private render(): void {
    const p1 = this.racers.find((r) => r.playerIndex === 0);
    const p2 = this.racers.find((r) => r.playerIndex === 1);

    if (this.mode === 'race' && this.gameMode === 'multiplayer' && p1 && p2) {
      const sideBySide = this.width >= 768;
      if (sideBySide) {
        const halfW = Math.floor(this.width / 2);
        this.renderViewport(
          0,
          0,
          halfW,
          this.height,
          this.cameraDistanceP1,
          this.cameraXP1,
          this.cameraZoomP1,
          this.traumaP1,
          p1
        );
        this.renderViewport(
          halfW,
          0,
          this.width - halfW,
          this.height,
          this.cameraDistanceP2,
          this.cameraXP2,
          this.cameraZoomP2,
          this.traumaP2,
          p2
        );
        // Split-screen center divider
        this.ctx.fillStyle = '#0F172A';
        this.ctx.fillRect(halfW - 4, 0, 8, this.height);
        this.ctx.fillStyle = '#FACC15';
        this.ctx.fillRect(halfW - 1, 0, 2, this.height);
      } else {
        const halfH = Math.floor(this.height / 2);
        this.renderViewport(
          0,
          0,
          this.width,
          halfH,
          this.cameraDistanceP1,
          this.cameraXP1,
          this.cameraZoomP1,
          this.traumaP1,
          p1
        );
        this.renderViewport(
          0,
          halfH,
          this.width,
          this.height - halfH,
          this.cameraDistanceP2,
          this.cameraXP2,
          this.cameraZoomP2,
          this.traumaP2,
          p2
        );
        this.ctx.fillStyle = '#0F172A';
        this.ctx.fillRect(0, halfH - 4, this.width, 8);
        this.ctx.fillStyle = '#FACC15';
        this.ctx.fillRect(0, halfH - 1, this.width, 2);
      }
    } else {
      this.renderViewport(
        0,
        0,
        this.width,
        this.height,
        this.cameraDistanceP1,
        this.cameraXP1,
        this.cameraZoomP1,
        this.traumaP1,
        p1
      );
    }
  }
}
