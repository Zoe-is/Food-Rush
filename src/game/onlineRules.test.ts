import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendRecentCoinId,
  buildInviteUrl,
  computeOnlineCountdownState,
  decodeAiSnapshot,
  encodeAiSnapshot,
  generateRoomCode,
  isPlayerStale,
  normalizeRoomCode,
  parseCoinIdsCsv,
  parseRoomParamFromSearch,
  pickBalancedTeam,
  pickOnlineAiRacers,
  sanitizeUsername,
  validateRoomCodeFormat,
  validateRoomJoinable,
} from './onlineRules';
import type { OnlineRoom, RacerEntity } from './types';

function makeRoom(overrides: Partial<OnlineRoom> = {}): OnlineRoom {
  return {
    roomCode: 'FR842K',
    hostUid: 'host-1',
    hostName: 'ChefMax',
    status: 'lobby',
    raceType: 'ffa',
    trackId: 'candy',
    levelId: 2,
    aiCount: 2,
    maxPlayers: 8,
    playerCount: 2,
    trackSeed: 12345,
    raceStartAtMs: 0,
    winnerUid: '',
    winnerName: '',
    winningTeam: 'none',
    ...overrides,
  };
}

test('room code generation, normalization, validation, and invite URLs work cleanly', () => {
  const code = generateRoomCode(() => 0.42);
  assert.equal(code.length, 6);
  assert.equal(validateRoomCodeFormat(code), true);
  assert.equal(normalizeRoomCode(' fr-842k! '), 'FR842K');
  assert.equal(validateRoomCodeFormat('ab12'), false);
  assert.equal(validateRoomCodeFormat('FR842K'), true);

  const url = buildInviteUrl('https://foodrush.vercel.app/', 'fr842k');
  assert.equal(url, 'https://foodrush.vercel.app/?room=FR842K');
  assert.equal(parseRoomParamFromSearch('?room=fr842k'), 'FR842K');
  assert.equal(parseRoomParamFromSearch('?room=bad'), null);
  assert.equal(sanitizeUsername('   Chef   Mia  '), 'Chef Mia');
  assert.equal(sanitizeUsername('   ', 'Guest'), 'Guest');
});

test('validateRoomJoinable enforces full rooms, closed rooms, and reconnects', () => {
  assert.deepEqual(validateRoomJoinable(null, 'u2', false), {
    ok: false,
    reason: 'Room not found. Double-check the 6-character code.',
  });

  assert.deepEqual(validateRoomJoinable(makeRoom({ playerCount: 8, maxPlayers: 8 }), 'u2', false), {
    ok: false,
    reason: 'Room is full (8/8 players).',
  });

  assert.deepEqual(validateRoomJoinable(makeRoom({ status: 'racing' }), 'u2', false), {
    ok: false,
    reason: 'Race is already in progress. Ask the host for a new lobby.',
  });

  // Existing member can reconnect into an active race
  assert.deepEqual(validateRoomJoinable(makeRoom({ status: 'racing' }), 'u2', true), {
    ok: true,
    reconnect: true,
  });

  assert.deepEqual(validateRoomJoinable(makeRoom({ status: 'lobby', playerCount: 3 }), 'u2', false), {
    ok: true,
    reconnect: false,
  });
});

test('team balancing and online countdown synchronization behave accurately', () => {
  assert.equal(pickBalancedTeam([]), 'red');
  assert.equal(pickBalancedTeam([{ team: 'red' }]), 'blue');
  assert.equal(pickBalancedTeam([{ team: 'red' }, { team: 'blue' }]), 'red');

  const startMs = 10000;
  assert.deepEqual(computeOnlineCountdownState(startMs, 7500), { started: false, step: 3 });
  assert.deepEqual(computeOnlineCountdownState(startMs, 8500), { started: false, step: 2 });
  assert.deepEqual(computeOnlineCountdownState(startMs, 9500), { started: false, step: 1 });
  assert.deepEqual(computeOnlineCountdownState(startMs, 9900), { started: false, step: 0 });
  assert.deepEqual(computeOnlineCountdownState(startMs, 10050), { started: true, step: -1 });
});

test('coin csv and AI snapshot serialization round-trips safely', () => {
  let csv = '';
  for (let i = 1; i <= 18; i++) {
    csv = appendRecentCoinId(csv, i, 15);
  }
  const parsed = parseCoinIdsCsv(csv);
  assert.equal(parsed.length, 15);
  assert.equal(parsed[0], 4);
  assert.equal(parsed[14], 18);

  const ai: RacerEntity = {
    slotId: 'ai-1',
    id: 'pizza',
    name: 'Pizza',
    isPlayer: false,
    isRemote: false,
    playerIndex: null,
    team: 'blue',
    laneOffset: -42.4,
    worldX: 0,
    distance: 1450.7,
    speed: 520.2,
    lateralVel: 0,
    boostCharge: 40,
    boostTimer: 0.6,
    hitTimer: 0,
    hitFlash: 0,
    leanAngle: 0,
    squashX: 1,
    squashY: 1,
    animPhase: 0,
    finished: false,
    finishTime: null,
    aiTargetOffset: 0,
    aiAggression: 0.8,
    aiBoostCooldown: 1,
  };

  const snap = encodeAiSnapshot([ai]);
  assert.deepEqual(decodeAiSnapshot(snap), [
    {
      slotId: 'ai-1',
      distance: 1451,
      laneOffset: -42,
      speed: 520,
      isBoosting: true,
      finished: false,
    },
  ]);

  assert.equal(pickOnlineAiRacers([{ racerId: 'burger' }], 2).length, 2);
  assert.equal(isPlayerStale(1000, 15000), true);
  assert.equal(isPlayerStale(10000, 15000), false);
});
