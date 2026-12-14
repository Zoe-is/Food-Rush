export type RacerId = 'burger' | 'pizza' | 'hotdog' | 'donut' | 'fries';

export type TrackId =
  | 'candy'
  | 'city'
  | 'dessert'
  | 'kitchen'
  | 'icecream'
  | 'volcano'
  | 'chocolate'
  | 'neon';

export type LevelId = 1 | 2 | 3 | 4 | 5;

export type GameMode = 'solo' | 'multiplayer' | 'team' | 'online';

export type TeamId = 'red' | 'blue';

export type OnlineRaceType = 'ffa' | 'team';

export type OnlineRoomStatus = 'lobby' | 'countdown' | 'racing' | 'finished';

export type TrackSelectionMode = 'manual' | 'random';

export type WeatherKind = 'none' | 'sprinkles' | 'snow' | 'embers' | 'sand' | 'steam' | 'neon_rain' | 'cocoa_mist';

export type ScreenState =
  | 'title'
  | 'characters'
  | 'tracks'
  | 'online-hub'
  | 'online-lobby'
  | 'playing'
  | 'paused'
  | 'gameover';

export interface RacerDef {
  id: RacerId;
  name: string;
  nickname: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  flameColor: string;
  unlockCost: number;
  stats: {
    topSpeed: number; // 1..5
    accel: number; // 1..5
    handling: number; // 1..5
  };
}

export interface TrackTheme {
  id: TrackId;
  name: string;
  subtitle: string;
  description: string;
  unlockCost: number;
  baseLength: number; // world units (px)
  roadHalfWidth: number;
  skyBg: string;
  grassColorA: string;
  grassColorB: string;
  roadColor: string;
  roadStripeColor: string;
  curbColorA: string;
  curbColorB: string;
  accentColor: string;
  curveAmp: number;
  curveFreq: number;
  defaultWeather: WeatherKind;
  slipperyFactor: number; // 0 = normal grip, 0.65 = icy drift
  musicTheme: 'candy' | 'city' | 'dessert' | 'kitchen' | 'icecream' | 'volcano' | 'chocolate' | 'neon';
  obstacleLabels: {
    puddle: string;
    solid: string;
    moving: string;
  };
}

export interface DifficultyLevel {
  id: LevelId;
  name: string;
  aiSpeedMultiplier: number;
  aiSkill: number; // 0..1 obstacle avoidance & boost frequency
  obstacleDensity: number; // multiplier
  rewardMultiplier: number;
  trackLengthMultiplier: number;
  accentColor: string;
}

export interface RacerEntity {
  slotId: string; // unique entity ID e.g. 'p1', 'p2', 'ai-1', or remote uid
  id: RacerId;
  name: string;
  isPlayer: boolean;
  isRemote?: boolean;
  disconnected?: boolean;
  playerIndex: 0 | 1 | null; // 0 = local P1, 1 = local P2, null = AI or remote human
  team: TeamId | null;
  laneOffset: number; // lateral offset relative to road center (-roadHalfWidth..+roadHalfWidth)
  worldX: number; // actual world X = roadCenter(distance) + laneOffset
  distance: number; // forward distance along track (0..trackLength)
  speed: number; // forward px/sec
  lateralVel: number;
  boostCharge: number; // 0..100
  boostTimer: number; // remaining turbo seconds
  hitTimer: number; // slowdown/invulnerability recovery timer
  hitFlash: number; // white hit-flash timer
  leanAngle: number; // visual tilt in radians
  squashX: number;
  squashY: number;
  animPhase: number; // distance-synced leg/wheel cycle
  finished: boolean;
  finishTime: number | null;
  aiTargetOffset: number;
  aiAggression: number;
  aiBoostCooldown: number;
  // Remote interpolation targets
  targetDistance?: number;
  targetLaneOffset?: number;
  targetSpeed?: number;
  targetLeanAngle?: number;
  lastRemoteSyncMs?: number;
}

export type ObstacleKind = 'puddle' | 'solid' | 'moving';

export interface TrackObstacle {
  id: number;
  distance: number;
  laneOffset: number;
  baseLaneOffset: number;
  radius: number;
  kind: ObstacleKind;
  variant: number;
  movePhase: number;
  moveSpeed: number;
  moveAmp: number;
}

export interface TrackCoin {
  id: number;
  distance: number;
  laneOffset: number;
  collected: boolean;
  bobPhase: number;
}

export interface BoostPad {
  id: number;
  distance: number;
  laneOffset: number;
  width: number;
  length: number;
}

export interface TrackDecoration {
  id: number;
  distance: number;
  side: -1 | 1;
  offsetFromCurb: number;
  variant: number;
  scale: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'star' | 'rect';
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlayerHudMetrics {
  slotId: string;
  racerId: RacerId;
  name: string;
  position: number;
  speedKmh: number;
  progress: number;
  boostCharge: number;
  isBoosting: boolean;
  raceCoins: number;
  finished: boolean;
  team: TeamId | null;
}

export interface TeamScoreSummary {
  redScore: number;
  blueScore: number;
  leadingTeam: TeamId | 'tie';
  redRacers: number;
  blueRacers: number;
}

export interface LeaderboardEntry {
  slotId: string;
  racerId: RacerId;
  name: string;
  position: number;
  progress: number;
  isLocalPlayer: boolean;
  isRemoteHuman: boolean;
  isAi: boolean;
  team: TeamId | null;
  finished: boolean;
  finishTime: number | null;
  disconnected: boolean;
}

export interface HudSnapshot {
  gameMode: GameMode;
  isOnlineTeam?: boolean;
  roomCode?: string;
  trackId: TrackId;
  weather: WeatherKind;
  wasRandomTrack: boolean;
  countdownValue: number; // 3, 2, 1, 0 (GO!), -1 (racing)
  position: number;
  totalRacers: number;
  speedKmh: number;
  progress: number; // 0..1
  boostCharge: number; // 0..100
  isBoosting: boolean;
  raceCoins: number;
  elapsedSeconds: number;
  players: PlayerHudMetrics[]; // 1 entry in solo/team/online, 2 entries in local 2P
  teamSummary: TeamScoreSummary | null;
  leaderboard?: LeaderboardEntry[];
  racerProgresses: Array<{
    slotId: string;
    id: RacerId;
    progress: number;
    isPlayer: boolean;
    playerIndex: 0 | 1 | null;
    team: TeamId | null;
    color: string;
  }>;
}

export interface StandingEntry {
  slotId: string;
  id: RacerId;
  name: string;
  isPlayer: boolean;
  isRemote?: boolean;
  playerIndex: 0 | 1 | null;
  team: TeamId | null;
  position: number;
  finishTime: number | null;
  progress: number;
  teamPoints: number;
  disconnected?: boolean;
}

export interface RaceResult {
  gameMode: GameMode;
  isOnlineTeam?: boolean;
  roomCode?: string;
  winnerId: RacerId;
  winnerSlotId: string;
  winnerName: string;
  winnerPlayerIndex: 0 | 1 | null;
  winningTeam: TeamId | null;
  teamScores: { red: number; blue: number } | null;
  playerTeam: TeamId | null;
  playerId: RacerId;
  playerPosition: number;
  totalRacers: number;
  finishTime: number;
  coinsCollected: number;
  positionBonus: number;
  difficultyBonus: number;
  totalCoinsEarned: number;
  trackId: TrackId;
  levelId: LevelId;
  weather: WeatherKind;
  standings: StandingEntry[];
}

export interface RaceLaunchConfig {
  gameMode: GameMode;
  trackId: TrackId;
  wasRandomTrack: boolean;
  levelId: LevelId;
  p1Racer: RacerId;
  p2Racer: RacerId;
  soloOpponents: number; // 3..5
  multiplayerAiCount: number; // 0, 2, 4
  playerTeam: TeamId;
  teamSize: number; // 2..4 per team
}

export interface OnlineRoom {
  roomCode: string;
  hostUid: string;
  hostName: string;
  status: OnlineRoomStatus;
  raceType: OnlineRaceType;
  trackId: TrackId;
  levelId: LevelId;
  aiCount: number;
  maxPlayers: number;
  playerCount: number;
  trackSeed: number;
  raceStartAtMs: number;
  winnerUid: string;
  winnerName: string;
  winningTeam: TeamId | 'none';
}

export interface OnlinePlayer {
  uid: string;
  username: string;
  racerId: RacerId;
  team: TeamId;
  ready: boolean;
  connected: boolean;
  joinedAtMs: number;
  lastSeenAtMs: number;
  distance: number;
  laneOffset: number;
  speed: number;
  lateralVel: number;
  boostTimer: number;
  hitTimer: number;
  leanAngle: number;
  finished: boolean;
  finishTimeMs: number;
  raceCoins: number;
  recentCoinIdsCsv: string;
  aiSnapshotCsv: string;
}

export interface OnlineChatMessage {
  id: string;
  uid: string;
  username: string;
  racerId: RacerId;
  text: string;
  createdAtMs: number;
}

export interface OnlineRaceResultRecord {
  uid: string;
  username: string;
  racerId: RacerId;
  team: TeamId | 'none';
  finished: boolean;
  finishTimeMs: number;
  distance: number;
  raceCoins: number;
}

export interface OnlineRaceLaunchConfig {
  roomCode: string;
  localUid: string;
  isHost: boolean;
  raceType: OnlineRaceType;
  trackId: TrackId;
  levelId: LevelId;
  aiCount: number;
  trackSeed: number;
  raceStartAtMs: number;
  players: OnlinePlayer[];
}

export interface OnlineTelemetryPayload {
  distance: number;
  laneOffset: number;
  speed: number;
  lateralVel: number;
  boostTimer: number;
  hitTimer: number;
  leanAngle: number;
  finished: boolean;
  finishTimeMs: number;
  raceCoins: number;
  recentCoinIdsCsv: string;
  aiSnapshotCsv: string;
}

export interface PlayerProgress {
  coins: number;
  unlockedRacers: RacerId[];
  unlockedTracks: TrackId[];
  selectedRacer: RacerId;
  p2SelectedRacer: RacerId;
  selectedTrack: TrackId;
  trackSelectionMode: TrackSelectionMode;
  recentTracks: TrackId[];
  selectedLevel: LevelId;
  soloOpponents: number;
  multiplayerAiCount: number;
  selectedTeam: TeamId;
  teamSize: number;
  muted: boolean;
  racesCompleted: number;
  wins: number;
  onlineUsername: string;
}
