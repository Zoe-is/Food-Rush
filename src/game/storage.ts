import { LEVELS, RACERS, TRACKS } from './data';
import type {
  LevelId,
  PlayerProgress,
  RacerId,
  TeamId,
  TrackId,
  TrackSelectionMode,
} from './types';

const STORAGE_KEY = 'food_rush_progress_v2';
const LEGACY_STORAGE_KEY = 'food_rush_progress_v1';

export const DEFAULT_TRACK_STARTERS: TrackId[] = ['candy', 'city', 'dessert', 'kitchen'];

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 80,
  unlockedRacers: ['burger'],
  unlockedTracks: [...DEFAULT_TRACK_STARTERS],
  selectedRacer: 'burger',
  p2SelectedRacer: 'pizza',
  selectedTrack: 'candy',
  trackSelectionMode: 'random',
  recentTracks: [],
  selectedLevel: 2,
  soloOpponents: 4,
  multiplayerAiCount: 2,
  selectedTeam: 'red',
  teamSize: 3,
  muted: false,
  racesCompleted: 0,
  wins: 0,
  onlineUsername: '',
};

function sanitizeProgress(raw: unknown): PlayerProgress {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROGRESS };
  }
  const obj = raw as Record<string, unknown>;

  const coins =
    typeof obj.coins === 'number' && Number.isFinite(obj.coins) && obj.coins >= 0
      ? Math.floor(obj.coins)
      : DEFAULT_PROGRESS.coins;

  const unlockedRacersRaw = Array.isArray(obj.unlockedRacers)
    ? obj.unlockedRacers.filter((id): id is RacerId => typeof id === 'string' && id in RACERS)
    : ['burger' as RacerId];
  const unlockedRacers: RacerId[] = unlockedRacersRaw.includes('burger')
    ? unlockedRacersRaw
    : ['burger', ...unlockedRacersRaw];

  const unlockedTracksRaw = Array.isArray(obj.unlockedTracks)
    ? obj.unlockedTracks.filter((id): id is TrackId => typeof id === 'string' && id in TRACKS)
    : [...DEFAULT_TRACK_STARTERS];
  const unlockedSet = new Set<TrackId>([...DEFAULT_TRACK_STARTERS, ...unlockedTracksRaw]);
  const unlockedTracks = Array.from(unlockedSet);

  const selectedRacer: RacerId =
    typeof obj.selectedRacer === 'string' && unlockedRacers.includes(obj.selectedRacer as RacerId)
      ? (obj.selectedRacer as RacerId)
      : 'burger';

  const p2SelectedRacer: RacerId =
    typeof obj.p2SelectedRacer === 'string' && obj.p2SelectedRacer in RACERS
      ? (obj.p2SelectedRacer as RacerId)
      : 'pizza';

  const selectedTrack: TrackId =
    typeof obj.selectedTrack === 'string' && unlockedTracks.includes(obj.selectedTrack as TrackId)
      ? (obj.selectedTrack as TrackId)
      : 'candy';

  const trackSelectionMode: TrackSelectionMode =
    obj.trackSelectionMode === 'manual' || obj.trackSelectionMode === 'random'
      ? obj.trackSelectionMode
      : 'random';

  const recentTracks: TrackId[] = Array.isArray(obj.recentTracks)
    ? obj.recentTracks.filter((id): id is TrackId => typeof id === 'string' && id in TRACKS)
    : [];

  const selectedLevel: LevelId =
    typeof obj.selectedLevel === 'number' && obj.selectedLevel in LEVELS
      ? (obj.selectedLevel as LevelId)
      : DEFAULT_PROGRESS.selectedLevel;

  const soloOpponents =
    typeof obj.soloOpponents === 'number' && obj.soloOpponents >= 3 && obj.soloOpponents <= 5
      ? Math.round(obj.soloOpponents)
      : DEFAULT_PROGRESS.soloOpponents;

  const multiplayerAiCount =
    typeof obj.multiplayerAiCount === 'number' &&
    (obj.multiplayerAiCount === 0 || obj.multiplayerAiCount === 2 || obj.multiplayerAiCount === 4)
      ? obj.multiplayerAiCount
      : DEFAULT_PROGRESS.multiplayerAiCount;

  const selectedTeam: TeamId =
    obj.selectedTeam === 'red' || obj.selectedTeam === 'blue' ? obj.selectedTeam : 'red';

  const teamSize =
    typeof obj.teamSize === 'number' && obj.teamSize >= 2 && obj.teamSize <= 4
      ? Math.round(obj.teamSize)
      : DEFAULT_PROGRESS.teamSize;

  const muted = typeof obj.muted === 'boolean' ? obj.muted : false;
  const racesCompleted =
    typeof obj.racesCompleted === 'number' && obj.racesCompleted >= 0
      ? Math.floor(obj.racesCompleted)
      : 0;
  const wins = typeof obj.wins === 'number' && obj.wins >= 0 ? Math.floor(obj.wins) : 0;
  const onlineUsername =
    typeof obj.onlineUsername === 'string' ? obj.onlineUsername.slice(0, 24) : '';

  return {
    coins,
    unlockedRacers,
    unlockedTracks,
    selectedRacer,
    p2SelectedRacer,
    selectedTrack,
    trackSelectionMode,
    recentTracks,
    selectedLevel,
    soloOpponents,
    multiplayerAiCount,
    selectedTeam,
    teamSize,
    muted,
    racesCompleted,
    wins,
    onlineUsername,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota or storage restriction errors cleanly
  }
}
