import { RACER_ORDER } from './data';
import type {
  OnlinePlayer,
  OnlineRoom,
  RacerEntity,
  RacerId,
  TeamId,
} from './types';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ONLINE_MAX_PLAYERS = 8;
export const STALE_PLAYER_MS = 10000;

export const QUICK_CHAT_PRESETS = [
  'Good luck!',
  "Let's race!",
  'Ready up!',
  'Watch out!',
  'Turbo time!',
  'Nice move!',
  'GG!',
  'Rematch?',
] as const;

export function generateRoomCode(randomFn: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.min(
      ROOM_CODE_CHARS.length - 1,
      Math.floor(randomFn() * ROOM_CODE_CHARS.length)
    );
    code += ROOM_CODE_CHARS[idx];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function validateRoomCodeFormat(raw: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizeRoomCode(raw));
}

export function sanitizeUsername(raw: string, fallback = 'Racer'): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return cleaned.length >= 1 ? cleaned : fallback;
}

export function parseRoomParamFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('room');
    if (!raw) return null;
    const normalized = normalizeRoomCode(raw);
    return validateRoomCodeFormat(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function buildInviteUrl(origin: string, roomCode: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/?room=${normalizeRoomCode(roomCode)}`;
}

export function validateRoomJoinable(
  room: OnlineRoom | null,
  uid: string,
  alreadyMember: boolean
): { ok: true; reconnect: boolean } | { ok: false; reason: string } {
  if (!room) {
    return { ok: false, reason: 'Room not found. Double-check the 6-character code.' };
  }

  if (alreadyMember) {
    if (room.status === 'finished') {
      return { ok: false, reason: 'That race has already ended.' };
    }
    return { ok: true, reconnect: true };
  }

  if (room.status !== 'lobby') {
    return {
      ok: false,
      reason:
        room.status === 'finished'
          ? 'This room has closed.'
          : 'Race is already in progress. Ask the host for a new lobby.',
    };
  }

  if (room.playerCount >= room.maxPlayers) {
    return {
      ok: false,
      reason: `Room is full (${room.playerCount}/${room.maxPlayers} players).`,
    };
  }

  void uid;
  return { ok: true, reconnect: false };
}

export function pickBalancedTeam(players: Array<Pick<OnlinePlayer, 'team'>>): TeamId {
  let red = 0;
  let blue = 0;
  for (const p of players) {
    if (p.team === 'red') red += 1;
    else blue += 1;
  }
  return red <= blue ? 'red' : 'blue';
}

export function isPlayerStale(lastSeenAtMs: number, nowMs: number): boolean {
  if (!lastSeenAtMs) return false;
  return nowMs - lastSeenAtMs > STALE_PLAYER_MS;
}

export function computeOnlineCountdownState(
  raceStartAtMs: number,
  nowMs: number
): { started: boolean; step: number } {
  const remainingMs = raceStartAtMs - nowMs;
  if (remainingMs <= 0) {
    return { started: true, step: -1 };
  }
  if (remainingMs > 2200) return { started: false, step: 3 };
  if (remainingMs > 1200) return { started: false, step: 2 };
  if (remainingMs > 250) return { started: false, step: 1 };
  return { started: false, step: 0 };
}

export function appendRecentCoinId(csv: string, coinId: number, maxItems = 15): string {
  const existing = parseCoinIdsCsv(csv);
  if (!existing.includes(coinId)) {
    existing.push(coinId);
  }
  const sliced = existing.slice(-maxItems);
  return sliced.join(',');
}

export function parseCoinIdsCsv(csv: string): number[] {
  if (!csv) return [];
  return csv
    .split(',')
    .map((part) => Number.parseInt(part, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
}

export interface SyncedAiState {
  slotId: string;
  distance: number;
  laneOffset: number;
  speed: number;
  isBoosting: boolean;
  finished: boolean;
}

export function encodeAiSnapshot(racers: RacerEntity[]): string {
  const aiRacers = racers.filter((r) => !r.isPlayer && !r.isRemote);
  if (aiRacers.length === 0) return '';
  return aiRacers
    .map((r) =>
      [
        r.slotId,
        Math.round(r.distance),
        Math.round(r.laneOffset),
        Math.round(r.speed),
        r.boostTimer > 0 ? 1 : 0,
        r.finished ? 1 : 0,
      ].join(':')
    )
    .join(';')
    .slice(0, 395);
}

export function decodeAiSnapshot(csv: string): SyncedAiState[] {
  if (!csv) return [];
  const entries: SyncedAiState[] = [];
  for (const chunk of csv.split(';')) {
    if (!chunk) continue;
    const parts = chunk.split(':');
    if (parts.length < 6) continue;
    const distance = Number(parts[1]);
    const laneOffset = Number(parts[2]);
    const speed = Number(parts[3]);
    if (!Number.isFinite(distance) || !Number.isFinite(laneOffset) || !Number.isFinite(speed)) {
      continue;
    }
    entries.push({
      slotId: parts[0],
      distance,
      laneOffset,
      speed,
      isBoosting: parts[4] === '1',
      finished: parts[5] === '1',
    });
  }
  return entries;
}

export function pickOnlineAiRacers(
  players: Array<Pick<OnlinePlayer, 'racerId'>>,
  aiCount: number
): RacerId[] {
  const used = new Set(players.map((p) => p.racerId));
  const unused = RACER_ORDER.filter((id) => !used.has(id));
  const pool = unused.length > 0 ? unused : RACER_ORDER;
  const result: RacerId[] = [];
  for (let i = 0; i < aiCount; i++) {
    result.push(pool[i % pool.length]);
  }
  return result;
}
