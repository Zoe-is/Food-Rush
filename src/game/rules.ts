import { LEVELS, RACERS, TRACKS, TRACK_ORDER } from './data';
import type {
  LevelId,
  PlayerProgress,
  RacerEntity,
  RacerId,
  TeamId,
  TrackId,
  TrackObstacle,
  WeatherKind,
} from './types';

export const RACER_RADIUS = 26;
export const COIN_PICKUP_RADIUS = 34;

export function getTrackLength(trackId: TrackId, levelId: LevelId): number {
  const track = TRACKS[trackId];
  const level = LEVELS[levelId];
  return Math.round(track.baseLength * level.trackLengthMultiplier);
}

/**
 * Deterministic curved road center X offset for any forward distance.
 * Straightens out cleanly near the start grid (0..550) and finish line.
 */
export function calculateRoadCenterX(distance: number, trackId: TrackId, totalLength = 10000): number {
  const track = TRACKS[trackId];
  const startFade = Math.min(1, Math.max(0, (distance - 220) / 480));
  const endFade = Math.min(1, Math.max(0, (totalLength - distance - 180) / 480));
  const envelope = startFade * endFade;

  const primary = Math.sin(distance * track.curveFreq) * track.curveAmp;
  const secondary = Math.sin(distance * track.curveFreq * 2.1 + 1.3) * (track.curveAmp * 0.35);
  const result = (primary + secondary) * envelope;
  return result === 0 ? 0 : result;
}

/**
 * Computes racer performance parameters from character stats.
 */
export function getRacerPhysics(racerId: RacerId): {
  maxSpeed: number;
  boostMaxSpeed: number;
  accel: number;
  brakeDecel: number;
  coastDecel: number;
  lateralSpeed: number;
} {
  const stats = RACERS[racerId].stats;
  const maxSpeed = 485 + stats.topSpeed * 26; // 563 .. 615 px/s
  return {
    maxSpeed,
    boostMaxSpeed: maxSpeed * 1.44,
    accel: 420 + stats.accel * 55,
    brakeDecel: 660,
    coastDecel: 230,
    lateralSpeed: 290 + stats.handling * 42,
  };
}

/**
 * Sorts racers into 1st..Nth place.
 * Finished racers rank ahead of unfinished racers, sorted by lower finishTime.
 * Unfinished racers sort by greater forward distance.
 */
export function rankRacers(racers: RacerEntity[]): RacerEntity[] {
  return [...racers].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distance - a.distance;
  });
}

export function getPlayerPosition(racers: RacerEntity[], slotId?: string): number {
  const ranked = rankRacers(racers);
  const idx = slotId
    ? ranked.findIndex((r) => r.slotId === slotId)
    : ranked.findIndex((r) => r.isPlayer);
  return idx >= 0 ? idx + 1 : ranked.length;
}

/**
 * Calculates Team Mode points for a given finishing position.
 * Higher finish yields higher points, plus a 2-point bonus for 1st place.
 */
export function getTeamPointsForPosition(position: number, totalRacers: number): number {
  const base = Math.max(1, totalRacers + 1 - position);
  return position === 1 ? base + 2 : base;
}

/**
 * Computes Red vs Blue team totals from current racer rankings.
 */
export function calculateTeamStandings(racers: RacerEntity[]): {
  redScore: number;
  blueScore: number;
  leadingTeam: TeamId | 'tie';
  redRacers: number;
  blueRacers: number;
} {
  const ranked = rankRacers(racers);
  let redScore = 0;
  let blueScore = 0;
  let redRacers = 0;
  let blueRacers = 0;
  let redBestPos = Infinity;
  let blueBestPos = Infinity;

  ranked.forEach((r, idx) => {
    const pos = idx + 1;
    const pts = getTeamPointsForPosition(pos, ranked.length);
    if (r.team === 'red') {
      redScore += pts;
      redRacers += 1;
      redBestPos = Math.min(redBestPos, pos);
    } else if (r.team === 'blue') {
      blueScore += pts;
      blueRacers += 1;
      blueBestPos = Math.min(blueBestPos, pos);
    }
  });

  let leadingTeam: TeamId | 'tie' = 'tie';
  if (redScore > blueScore) {
    leadingTeam = 'red';
  } else if (blueScore > redScore) {
    leadingTeam = 'blue';
  } else if (redBestPos < blueBestPos) {
    leadingTeam = 'red';
  } else if (blueBestPos < redBestPos) {
    leadingTeam = 'blue';
  }

  return { redScore, blueScore, leadingTeam, redRacers, blueRacers };
}

/**
 * Random Track Rotation System:
 * - Never selects `lastTrackId` twice in a row (if pool has >= 2 tracks).
 * - Tracks recently played tracks (`recentTracks`) so all tracks in `availablePool`
 *   are visited before repeating a cycle.
 */
export function pickNextRandomTrack(
  availablePool: TrackId[],
  recentTracks: TrackId[],
  lastTrackId: TrackId | null,
  randomFn: () => number = Math.random
): { nextTrack: TrackId; updatedRecent: TrackId[] } {
  const validPool = availablePool.length > 0 ? [...availablePool] : [...TRACK_ORDER];
  if (validPool.length === 1) {
    const only = validPool[0];
    return { nextTrack: only, updatedRecent: [only] };
  }

  // Filter out tracks already played in this rotation cycle, and always exclude lastTrackId
  let candidates = validPool.filter((id) => id !== lastTrackId && !recentTracks.includes(id));

  // If the current rotation cycle is exhausted, start a fresh cycle (still excluding lastTrackId!)
  let cycleReset = false;
  if (candidates.length === 0) {
    cycleReset = true;
    candidates = validPool.filter((id) => id !== lastTrackId);
  }

  const pickIdx = Math.min(candidates.length - 1, Math.floor(randomFn() * candidates.length));
  const nextTrack = candidates[pickIdx];

  const baseRecent = cycleReset ? (lastTrackId ? [lastTrackId] : []) : [...recentTracks];
  const updatedRecent = [...baseRecent.filter((id) => id !== nextTrack), nextTrack];

  return { nextTrack, updatedRecent };
}

/**
 * Picks weather for a race: usually the track's signature weather,
 * with occasional varied conditions so each race feels fresh.
 */
export function pickRaceWeather(trackId: TrackId, rng: () => number): WeatherKind {
  const track = TRACKS[trackId];
  const roll = rng();
  if (roll < 0.7) {
    return track.defaultWeather;
  }
  const alternatesByTrack: Record<TrackId, WeatherKind[]> = {
    candy: ['sprinkles', 'none'],
    city: ['none', 'neon_rain', 'steam'],
    dessert: ['sand', 'none'],
    kitchen: ['steam', 'none'],
    icecream: ['snow', 'none'],
    volcano: ['embers', 'steam'],
    chocolate: ['cocoa_mist', 'snow'],
    neon: ['neon_rain', 'none'],
  };
  const alts = alternatesByTrack[trackId];
  return alts[Math.floor(rng() * alts.length)] ?? track.defaultWeather;
}

/**
 * Ensures generated obstacles along a slice never block the full width of the road
 * so every race remains fair and navigable.
 */
export function isObstaclePlacementFair(
  candidateDist: number,
  candidateLane: number,
  candidateRadius: number,
  existing: TrackObstacle[],
  roadHalfWidth: number
): boolean {
  const nearby = existing.filter((o) => Math.abs(o.distance - candidateDist) < 120);
  if (nearby.length === 0) return true;

  // Prevent stacking directly on top of a nearby obstacle or blocking all lanes
  for (const o of nearby) {
    if (Math.abs(o.laneOffset - candidateLane) < o.radius + candidateRadius + 46) {
      return false;
    }
  }

  // Check there is at least a 95px clear corridor somewhere across [-maxLane, +maxLane]
  const maxLane = roadHalfWidth - 40;
  const allNearby = [
    ...nearby,
    { laneOffset: candidateLane, radius: candidateRadius },
  ];

  let clearSlotFound = false;
  for (let sample = -maxLane; sample <= maxLane; sample += 24) {
    const blocked = allNearby.some(
      (o) => Math.abs(o.laneOffset - sample) < o.radius + RACER_RADIUS + 14
    );
    if (!blocked) {
      clearSlotFound = true;
      break;
    }
  }
  return clearSlotFound;
}

/**
 * Calculates coins earned after completing a race.
 */
export function calculateRaceRewards(
  playerPosition: number,
  levelId: LevelId,
  coinsCollectedOnTrack: number,
  bonusMultiplier = 1
): {
  positionBonus: number;
  difficultyBonus: number;
  coinsCollected: number;
  totalCoinsEarned: number;
} {
  const level = LEVELS[levelId];
  const baseByPlace: Record<number, number> = {
    1: 90,
    2: 55,
    3: 35,
    4: 22,
    5: 16,
    6: 12,
    7: 10,
    8: 8,
  };
  const base = Math.round((baseByPlace[playerPosition] ?? 10) * bonusMultiplier);
  const positionBonus = base;
  const difficultyBonus = Math.round(base * (level.rewardMultiplier - 1));
  const coinsCollected = Math.max(0, Math.round(coinsCollectedOnTrack));
  return {
    positionBonus,
    difficultyBonus,
    coinsCollected,
    totalCoinsEarned: positionBonus + difficultyBonus + coinsCollected,
  };
}

export function checkCircleOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rSum = ar + br;
  return dx * dx + dy * dy <= rSum * rSum;
}

export function canAffordUnlock(coins: number, cost: number, isUnlocked: boolean): boolean {
  if (isUnlocked) return false;
  return coins >= cost;
}

export function applyUnlockRacer(progress: PlayerProgress, racerId: RacerId): PlayerProgress {
  const racer = RACERS[racerId];
  if (progress.unlockedRacers.includes(racerId)) {
    return { ...progress, selectedRacer: racerId };
  }
  if (progress.coins < racer.unlockCost) {
    return progress;
  }
  return {
    ...progress,
    coins: progress.coins - racer.unlockCost,
    unlockedRacers: [...progress.unlockedRacers, racerId],
    selectedRacer: racerId,
  };
}

export function applyUnlockTrack(progress: PlayerProgress, trackId: TrackId): PlayerProgress {
  const track = TRACKS[trackId];
  if (progress.unlockedTracks.includes(trackId)) {
    return { ...progress, selectedTrack: trackId, trackSelectionMode: 'manual' };
  }
  if (progress.coins < track.unlockCost) {
    return progress;
  }
  return {
    ...progress,
    coins: progress.coins - track.unlockCost,
    unlockedTracks: [...progress.unlockedTracks, trackId],
    selectedTrack: trackId,
    trackSelectionMode: 'manual',
  };
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}TH`;
  switch (n % 10) {
    case 1:
      return `${n}ST`;
    case 2:
      return `${n}ND`;
    case 3:
      return `${n}RD`;
    default:
      return `${n}TH`;
  }
}

export function formatRaceTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}
