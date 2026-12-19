import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, TRACK_ORDER } from './data';
import {
  applyUnlockRacer,
  applyUnlockTrack,
  calculateCameraZoom,
  calculateRaceRewards,
  calculateRoadCenterX,
  calculateTeamStandings,
  checkCircleOverlap,
  formatOrdinal,
  formatRaceTime,
  getPlayerPosition,
  getRacerPhysics,
  getTrackLength,
  isObstaclePlacementFair,
  pickNextRandomTrack,
  rankRacers,
} from './rules';
import { DEFAULT_PROGRESS } from './storage';
import type { PlayerProgress, RacerEntity, TrackId, TrackObstacle } from './types';

function makeRacer(overrides: Partial<RacerEntity>): RacerEntity {
  return {
    slotId: 'ai-1',
    id: 'burger',
    name: 'Burger',
    isPlayer: false,
    playerIndex: null,
    team: null,
    laneOffset: 0,
    worldX: 0,
    distance: 0,
    speed: 0,
    lateralVel: 0,
    boostCharge: 100,
    boostTimer: 0,
    hitTimer: 0,
    hitFlash: 0,
    leanAngle: 0,
    squashX: 1,
    squashY: 1,
    animPhase: 0,
    finished: false,
    finishTime: null,
    aiTargetOffset: 0,
    aiAggression: 0.5,
    aiBoostCooldown: 0,
    ...overrides,
  };
}

test('all 8 unique tracks exist and calculateRoadCenterX straightens at start and finish', () => {
  assert.equal(TRACK_ORDER.length, 8);
  for (const id of TRACK_ORDER) {
    const totalLen = 10000;
    assert.equal(calculateRoadCenterX(0, id, totalLen), 0);
    assert.equal(calculateRoadCenterX(200, id, totalLen), 0);
    assert.equal(calculateRoadCenterX(totalLen, id, totalLen), 0);
    assert.notEqual(calculateRoadCenterX(3500, id, totalLen), 0);
  }
});

test('rankRacers prioritizes finished racers by earliest finishTime, then unfinished by distance', () => {
  const r1 = makeRacer({ slotId: 'ai-1', id: 'pizza', distance: 10000, finished: true, finishTime: 24.5 });
  const r2 = makeRacer({ slotId: 'p1', id: 'burger', isPlayer: true, playerIndex: 0, distance: 10000, finished: true, finishTime: 22.1 });
  const r3 = makeRacer({ slotId: 'ai-2', id: 'hotdog', distance: 9200, finished: false });
  const r4 = makeRacer({ slotId: 'ai-3', id: 'donut', distance: 8700, finished: false });

  const ranked = rankRacers([r4, r1, r3, r2]);
  assert.deepEqual(
    ranked.map((r) => r.id),
    ['burger', 'pizza', 'hotdog', 'donut']
  );
  assert.equal(getPlayerPosition([r4, r1, r3, r2]), 1);
});

test('pickNextRandomTrack never repeats the last track and cycles through all 8 tracks', () => {
  let recent: TrackId[] = [];
  let last: TrackId | null = null;
  const seen = new Set<TrackId>();

  for (let i = 0; i < 8; i++) {
    const res = pickNextRandomTrack(TRACK_ORDER, recent, last, () => 0.37);
    assert.notEqual(res.nextTrack, last);
    assert.equal(seen.has(res.nextTrack), false);
    seen.add(res.nextTrack);
    recent = res.updatedRecent;
    last = res.nextTrack;
  }

  assert.equal(seen.size, 8);

  // Next pick after full cycle still never repeats the immediately previous track
  const nextCycle = pickNextRandomTrack(TRACK_ORDER, recent, last, () => 0.1);
  assert.notEqual(nextCycle.nextTrack, last);
});

test('calculateTeamStandings computes Red vs Blue scores accurately', () => {
  const racers: RacerEntity[] = [
    makeRacer({ slotId: 'p1', id: 'burger', team: 'red', distance: 10000, finished: true, finishTime: 20.0 }),
    makeRacer({ slotId: 'ai-1', id: 'pizza', team: 'blue', distance: 10000, finished: true, finishTime: 20.5 }),
    makeRacer({ slotId: 'ai-2', id: 'hotdog', team: 'blue', distance: 9800 }),
    makeRacer({ slotId: 'ai-3', id: 'donut', team: 'red', distance: 9100 }),
  ];

  // 1st (red): 4+2=6 pts, 2nd (blue): 3 pts, 3rd (blue): 2 pts, 4th (red): 1 pt
  // Red = 7, Blue = 5 -> Red leads!
  const summary = calculateTeamStandings(racers);
  assert.equal(summary.redScore, 7);
  assert.equal(summary.blueScore, 5);
  assert.equal(summary.leadingTeam, 'red');
});

test('isObstaclePlacementFair keeps a clear driving lane on every slice', () => {
  const existing: TrackObstacle[] = [
    {
      id: 1,
      distance: 1000,
      laneOffset: -120,
      baseLaneOffset: -120,
      radius: 26,
      kind: 'solid',
      variant: 0,
      movePhase: 0,
      moveSpeed: 0,
      moveAmp: 0,
    },
  ];
  assert.equal(isObstaclePlacementFair(1010, -110, 24, existing, 340), false);
  assert.equal(isObstaclePlacementFair(1010, 120, 24, existing, 340), true);
  assert.equal(isObstaclePlacementFair(1010, -110, 24, existing, 210), false);
});

test('calculateRaceRewards scales with position, level multiplier, and track coins', () => {
  const beginnerFirst = calculateRaceRewards(1, 1, 25);
  assert.equal(beginnerFirst.positionBonus, 90);
  assert.equal(beginnerFirst.difficultyBonus, 0);
  assert.equal(beginnerFirst.coinsCollected, 25);
  assert.equal(beginnerFirst.totalCoinsEarned, 115);

  const extremeFirst = calculateRaceRewards(1, 5, 40);
  assert.equal(extremeFirst.positionBonus, 90);
  assert.ok(extremeFirst.difficultyBonus > 100);
  assert.equal(
    extremeFirst.totalCoinsEarned,
    extremeFirst.positionBonus + extremeFirst.difficultyBonus + 40
  );
});

test('unlock economy deducts coins and prevents unaffordable unlocks', () => {
  const initial: PlayerProgress = {
    ...DEFAULT_PROGRESS,
    coins: 150,
    unlockedRacers: ['burger'],
    unlockedTracks: ['candy', 'city', 'dessert', 'kitchen'],
  };

  // Unlock Pizza (120 coins)
  const afterPizza = applyUnlockRacer(initial, 'pizza');
  assert.equal(afterPizza.coins, 30);
  assert.deepEqual(afterPizza.unlockedRacers, ['burger', 'pizza']);
  assert.equal(afterPizza.selectedRacer, 'pizza');

  // Cannot afford Hot Dog (200 coins) with 30 coins left
  const failHotdog = applyUnlockRacer(afterPizza, 'hotdog');
  assert.equal(failHotdog.coins, 30);
  assert.deepEqual(failHotdog.unlockedRacers, ['burger', 'pizza']);

  // Unlock Ice Cream Island (80 coins) from initial state
  const afterIceCream = applyUnlockTrack(initial, 'icecream');
  assert.equal(afterIceCream.coins, 70);
  assert.ok(afterIceCream.unlockedTracks.includes('icecream'));
  assert.equal(afterIceCream.selectedTrack, 'icecream');
});

test('checkCircleOverlap detections and physics helpers work cleanly', () => {
  assert.equal(checkCircleOverlap(0, 0, 20, 30, 0, 15), true);
  assert.equal(checkCircleOverlap(0, 0, 20, 40, 0, 15), false);

  const donut = getRacerPhysics('donut');
  const fries = getRacerPhysics('fries');
  assert.ok(fries.maxSpeed > donut.maxSpeed);
  assert.ok(donut.lateralSpeed > fries.lateralSpeed);
  assert.ok(getTrackLength('neon', 5) > getTrackLength('candy', 1));

  assert.equal(formatOrdinal(1), '1ST');
  assert.equal(formatOrdinal(2), '2ND');
  assert.equal(formatOrdinal(3), '3RD');
  assert.equal(formatOrdinal(4), '4TH');
  assert.equal(formatRaceTime(64.35), '1:04.3');
});

test('tracks are significantly wider and longer with responsive camera zoom', () => {
  for (const id of TRACK_ORDER) {
    const track = TRACKS[id];
    assert.ok(track.roadHalfWidth >= 320, `${id} should have wide 4-lane roadHalfWidth >= 320`);
    assert.ok(track.baseLength >= 17000, `${id} should have longer baseLength >= 17000`);
    assert.ok(track.curveFreq <= 0.0006, `${id} should have smooth sweeping curves`);
  }

  const desktopZoom = calculateCameraZoom(1440, 900, 345, false);
  const boostZoom = calculateCameraZoom(1440, 900, 345, true);
  const mobileZoom = calculateCameraZoom(390, 844, 345, false);
  const splitZoom = calculateCameraZoom(720, 900, 345, false);

  assert.ok(desktopZoom >= 0.6 && desktopZoom <= 0.86);
  assert.ok(boostZoom < desktopZoom, 'boost should zoom out slightly to show more road ahead');
  assert.ok(mobileZoom < desktopZoom, 'mobile should zoom out so full wide track stays visible');
  assert.ok(splitZoom < desktopZoom, 'split-screen should zoom out for both players');
});

