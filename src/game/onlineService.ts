import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  generateRoomCode,
  normalizeRoomCode,
  ONLINE_MAX_PLAYERS,
  pickBalancedTeam,
  sanitizeUsername,
  validateRoomCodeFormat,
  validateRoomJoinable,
} from './onlineRules';
import type {
  LevelId,
  OnlineChatMessage,
  OnlinePlayer,
  OnlineRaceResultRecord,
  OnlineRaceType,
  OnlineRoom,
  OnlineTelemetryPayload,
  RacerId,
  TeamId,
  TrackId,
} from './types';

function requireDb() {
  if (!db) {
    throw new Error('Online multiplayer database is not configured.');
  }
  return db;
}

function requireUid(): string {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google before joining an online room.');
  }
  return user.uid;
}

function mapRoomDoc(roomCode: string, data: Record<string, unknown>): OnlineRoom {
  return {
    roomCode: typeof data.roomCode === 'string' ? data.roomCode : roomCode,
    hostUid: String(data.hostUid ?? ''),
    hostName: String(data.hostName ?? 'Host'),
    status: (data.status as OnlineRoom['status']) ?? 'lobby',
    raceType: (data.raceType as OnlineRaceType) ?? 'ffa',
    trackId: (data.trackId as TrackId) ?? 'candy',
    levelId: Number(data.levelId ?? 2) as LevelId,
    aiCount: Number(data.aiCount ?? 0),
    maxPlayers: Number(data.maxPlayers ?? ONLINE_MAX_PLAYERS),
    playerCount: Number(data.playerCount ?? 1),
    trackSeed: Number(data.trackSeed ?? 1),
    raceStartAtMs: Number(data.raceStartAtMs ?? 0),
    winnerUid: String(data.winnerUid ?? ''),
    winnerName: String(data.winnerName ?? ''),
    winningTeam: (data.winningTeam as TeamId | 'none') ?? 'none',
  };
}

function mapPlayerDoc(uid: string, data: Record<string, unknown>): OnlinePlayer {
  return {
    uid: typeof data.uid === 'string' ? data.uid : uid,
    username: String(data.username ?? 'Racer'),
    racerId: (data.racerId as RacerId) ?? 'burger',
    team: (data.team as TeamId) ?? 'red',
    ready: Boolean(data.ready),
    connected: Boolean(data.connected ?? true),
    joinedAtMs: Number(data.joinedAtMs ?? 0),
    lastSeenAtMs: Number(data.lastSeenAtMs ?? 0),
    distance: Number(data.distance ?? 0),
    laneOffset: Number(data.laneOffset ?? 0),
    speed: Number(data.speed ?? 0),
    lateralVel: Number(data.lateralVel ?? 0),
    boostTimer: Number(data.boostTimer ?? 0),
    hitTimer: Number(data.hitTimer ?? 0),
    leanAngle: Number(data.leanAngle ?? 0),
    finished: Boolean(data.finished),
    finishTimeMs: Number(data.finishTimeMs ?? 0),
    raceCoins: Number(data.raceCoins ?? 0),
    recentCoinIdsCsv: String(data.recentCoinIdsCsv ?? ''),
    aiSnapshotCsv: String(data.aiSnapshotCsv ?? ''),
  };
}

export async function createOnlineRoom(opts: {
  username: string;
  racerId: RacerId;
  trackId: TrackId;
  levelId: LevelId;
  aiCount: number;
  raceType: OnlineRaceType;
}): Promise<string> {
  const firestore = requireDb();
  const uid = requireUid();
  const cleanName = sanitizeUsername(opts.username, 'Host');

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomCode = generateRoomCode();
    const roomRef = doc(firestore, 'rooms', roomCode);
    const playerRef = doc(firestore, 'rooms', roomCode, 'players', uid);

    try {
      const created = await runTransaction(firestore, async (tx) => {
        const existing = await tx.get(roomRef);
        if (existing.exists()) {
          return false;
        }
        const nowMs = Date.now();
        tx.set(roomRef, {
          roomCode,
          hostUid: uid,
          hostName: cleanName,
          status: 'lobby',
          raceType: opts.raceType,
          trackId: opts.trackId,
          levelId: opts.levelId,
          aiCount: Math.max(0, Math.min(4, Math.round(opts.aiCount))),
          maxPlayers: ONLINE_MAX_PLAYERS,
          playerCount: 1,
          trackSeed: Math.floor(Math.random() * 2147483647),
          raceStartAtMs: 0,
          winnerUid: '',
          winnerName: '',
          winningTeam: 'none',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(playerRef, {
          uid,
          username: cleanName,
          racerId: opts.racerId,
          team: 'red',
          ready: true,
          connected: true,
          joinedAtMs: nowMs,
          lastSeenAtMs: nowMs,
          distance: 0,
          laneOffset: 0,
          speed: 0,
          lateralVel: 0,
          boostTimer: 0,
          hitTimer: 0,
          leanAngle: 0,
          finished: false,
          finishTimeMs: 0,
          raceCoins: 0,
          recentCoinIdsCsv: '',
          aiSnapshotCsv: '',
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (created) {
        return roomCode;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rooms/${roomCode}`);
    }
  }

  throw new Error('Could not generate a unique room code. Please try again.');
}

export async function inspectOnlineRoom(rawCode: string): Promise<{
  room: OnlineRoom | null;
  alreadyMember: boolean;
}> {
  const firestore = requireDb();
  const uid = requireUid();
  const roomCode = normalizeRoomCode(rawCode);
  if (!validateRoomCodeFormat(roomCode)) {
    return { room: null, alreadyMember: false };
  }

  try {
    const roomSnap = await getDoc(doc(firestore, 'rooms', roomCode));
    if (!roomSnap.exists()) {
      return { room: null, alreadyMember: false };
    }
    const playerSnap = await getDoc(doc(firestore, 'rooms', roomCode, 'players', uid));
    return {
      room: mapRoomDoc(roomCode, roomSnap.data()),
      alreadyMember: playerSnap.exists(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${roomCode}`);
  }
}

export async function joinOnlineRoom(opts: {
  roomCode: string;
  username: string;
  racerId: RacerId;
  preferredTeam?: TeamId;
}): Promise<{ roomCode: string; reconnected: boolean }> {
  const firestore = requireDb();
  const uid = requireUid();
  const roomCode = normalizeRoomCode(opts.roomCode);
  if (!validateRoomCodeFormat(roomCode)) {
    throw new Error('Enter a valid 6-character room code.');
  }

  const cleanName = sanitizeUsername(opts.username, 'Racer');
  const roomRef = doc(firestore, 'rooms', roomCode);
  const playerRef = doc(firestore, 'rooms', roomCode, 'players', uid);

  let assignedTeam: TeamId = opts.preferredTeam ?? 'blue';
  try {
    const existingMemberSnap = await getDoc(playerRef);
    if (!existingMemberSnap.exists()) {
      // Check room availability first with a clean get
      const roomCheckSnap = await getDoc(roomRef);
      const roomCheck = roomCheckSnap.exists()
        ? mapRoomDoc(roomCode, roomCheckSnap.data())
        : null;
      const check = validateRoomJoinable(roomCheck, uid, false);
      if (!check.ok) {
        throw new Error(check.reason);
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `rooms/${roomCode}`);
  }

  try {
    const result = await runTransaction(firestore, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      const room = roomSnap.exists() ? mapRoomDoc(roomCode, roomSnap.data()) : null;
      const playerSnap = await tx.get(playerRef);
      const alreadyMember = playerSnap.exists();

      const check = validateRoomJoinable(room, uid, alreadyMember);
      if (!check.ok || !room) {
        throw new Error(check.ok ? 'Room unavailable.' : check.reason);
      }

      const nowMs = Date.now();
      if (alreadyMember) {
        tx.update(playerRef, {
          username: cleanName,
          racerId: opts.racerId,
          connected: true,
          lastSeenAtMs: nowMs,
          updatedAt: serverTimestamp(),
        });
        return { roomCode, reconnected: true };
      }

      tx.update(roomRef, {
        playerCount: room.playerCount + 1,
        updatedAt: serverTimestamp(),
      });

      tx.set(playerRef, {
        uid,
        username: cleanName,
        racerId: opts.racerId,
        team: assignedTeam,
        ready: false,
        connected: true,
        joinedAtMs: nowMs,
        lastSeenAtMs: nowMs,
        distance: 0,
        laneOffset: 0,
        speed: 0,
        lateralVel: 0,
        boostTimer: 0,
        hitTimer: 0,
        leanAngle: 0,
        finished: false,
        finishTimeMs: 0,
        raceCoins: 0,
        recentCoinIdsCsv: '',
        aiSnapshotCsv: '',
        updatedAt: serverTimestamp(),
      });

      return { roomCode, reconnected: false };
    });

    // Balance team gently after join if no preference was explicitly picked
    if (!result.reconnected && !opts.preferredTeam) {
      try {
        const playersSnap = await getDocs(
          query(collection(firestore, 'rooms', roomCode, 'players'), limit(10))
        );
        const others = playersSnap.docs
          .filter((d) => d.id !== uid)
          .map((d) => mapPlayerDoc(d.id, d.data()));
        const balanced = pickBalancedTeam(others);
        if (balanced !== assignedTeam) {
          await updateDoc(playerRef, {
            team: balanced,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-critical team balancing
      }
    }

    if (!result.reconnected) {
      void sendOnlineChatMessage(roomCode, cleanName, opts.racerId, 'Joined the lobby!');
    }

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomCode}`);
  }
}

export async function leaveOnlineRoom(
  roomCode: string,
  players: OnlinePlayer[],
  localUsername: string,
  localRacerId: RacerId
): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  const roomRef = doc(firestore, 'rooms', roomCode);
  const playerRef = doc(firestore, 'rooms', roomCode, 'players', uid);

  try {
    if (players.length > 1) {
      try {
        await sendOnlineChatMessage(roomCode, localUsername, localRacerId, 'Left the room.');
      } catch {
        // Best-effort leave notice
      }
    }

    await runTransaction(firestore, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;
      const room = mapRoomDoc(roomCode, roomSnap.data());
      const playerSnap = await tx.get(playerRef);
      if (!playerSnap.exists()) return;

      const remaining = players.filter((p) => p.uid !== uid && p.connected);
      const fallbackRemaining = remaining.length > 0 ? remaining : players.filter((p) => p.uid !== uid);

      tx.delete(playerRef);

      if (room.playerCount <= 1 || fallbackRemaining.length === 0) {
        if (room.hostUid === uid && room.status === 'finished') {
          tx.delete(roomRef);
        } else {
          tx.update(roomRef, {
            status: 'finished',
            playerCount: 0,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (room.hostUid === uid) {
        const nextHost = fallbackRemaining[0];
        tx.update(roomRef, {
          hostUid: nextHost.uid,
          hostName: nextHost.username,
          playerCount: Math.max(1, room.playerCount - 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(roomRef, {
          playerCount: Math.max(0, room.playerCount - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomCode}`);
  }
}

export async function updateOnlineLobbySettings(
  roomCode: string,
  updates: Partial<Pick<OnlineRoom, 'trackId' | 'levelId' | 'aiCount' | 'raceType' | 'maxPlayers'>>
): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}`);
  }
}

export async function updateLocalLobbyPlayer(
  roomCode: string,
  updates: Partial<Pick<OnlinePlayer, 'username' | 'racerId' | 'team' | 'ready' | 'connected'>>
): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode, 'players', uid), {
      ...updates,
      lastSeenAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}/players/${uid}`);
  }
}

export async function startOnlineCountdown(roomCode: string): Promise<void> {
  const firestore = requireDb();
  const roomRef = doc(firestore, 'rooms', roomCode);
  const trackSeed = Math.floor(Math.random() * 2147483647);
  const raceStartAtMs = Date.now() + 3400;

  try {
    // Clear any old results & reset local host telemetry first
    const oldResults = await getDocs(
      query(collection(firestore, 'rooms', roomCode, 'results'), limit(20))
    );
    if (!oldResults.empty) {
      const batch = writeBatch(firestore);
      oldResults.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    await updateDoc(roomRef, {
      status: 'countdown',
      trackSeed,
      raceStartAtMs,
      winnerUid: '',
      winnerName: '',
      winningTeam: 'none',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}`);
  }
}

export async function markOnlineRoomRacing(roomCode: string): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode), {
      status: 'racing',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore if already transitioned
  }
}

export async function resetLocalPlayerForRace(roomCode: string): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode, 'players', uid), {
      connected: true,
      lastSeenAtMs: Date.now(),
      distance: 0,
      laneOffset: 0,
      speed: 0,
      lateralVel: 0,
      boostTimer: 0,
      hitTimer: 0,
      leanAngle: 0,
      finished: false,
      finishTimeMs: 0,
      raceCoins: 0,
      recentCoinIdsCsv: '',
      aiSnapshotCsv: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}/players/${uid}`);
  }
}

export async function publishOnlineTelemetry(
  roomCode: string,
  payload: OnlineTelemetryPayload
): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode, 'players', uid), {
      connected: true,
      lastSeenAtMs: Date.now(),
      distance: Math.round(payload.distance * 10) / 10,
      laneOffset: Math.round(payload.laneOffset * 10) / 10,
      speed: Math.round(payload.speed * 10) / 10,
      lateralVel: Math.round(payload.lateralVel * 10) / 10,
      boostTimer: Math.max(0, Math.min(9.9, Math.round(payload.boostTimer * 100) / 100)),
      hitTimer: Math.max(0, Math.min(9.9, Math.round(payload.hitTimer * 100) / 100)),
      leanAngle: Math.max(-1.9, Math.min(1.9, Math.round(payload.leanAngle * 100) / 100)),
      finished: payload.finished,
      finishTimeMs: Math.max(0, Math.round(payload.finishTimeMs)),
      raceCoins: Math.max(0, Math.round(payload.raceCoins)),
      recentCoinIdsCsv: payload.recentCoinIdsCsv,
      aiSnapshotCsv: payload.aiSnapshotCsv,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Telemetry updates should be resilient to transient network drops; heartbeat handles reconnect
  }
}

export async function submitOnlineRaceResult(
  roomCode: string,
  record: OnlineRaceResultRecord
): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  const ref = doc(firestore, 'rooms', roomCode, 'results', uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    await setDoc(ref, {
      uid,
      username: sanitizeUsername(record.username),
      racerId: record.racerId,
      team: record.team,
      finished: record.finished,
      finishTimeMs: Math.max(0, Math.round(record.finishTimeMs)),
      distance: Math.max(0, Math.round(record.distance)),
      raceCoins: Math.max(0, Math.round(record.raceCoins)),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if already submitted
  }
}

export async function lockOnlineRoomWinner(
  roomCode: string,
  winnerUid: string,
  winnerName: string,
  winningTeam: TeamId | 'none'
): Promise<void> {
  const firestore = requireDb();
  const roomRef = doc(firestore, 'rooms', roomCode);
  try {
    await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const room = mapRoomDoc(roomCode, snap.data());
      if (room.winnerUid) return;
      if (room.status !== 'countdown' && room.status !== 'racing') return;

      tx.update(roomRef, {
        status: 'finished',
        winnerUid: winnerUid.slice(0, 128),
        winnerName: sanitizeUsername(winnerName, 'Winner'),
        winningTeam,
        updatedAt: serverTimestamp(),
      });
    });
  } catch {
    // Another player may have locked the winner concurrently
  }
}

export async function resetOnlineRoomToLobby(roomCode: string): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'rooms', roomCode), {
      status: 'lobby',
      raceStartAtMs: 0,
      winnerUid: '',
      winnerName: '',
      winningTeam: 'none',
      updatedAt: serverTimestamp(),
    });
    await resetLocalPlayerForRace(roomCode);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}`);
  }
}

export async function sendOnlineChatMessage(
  roomCode: string,
  username: string,
  racerId: RacerId,
  text: string
): Promise<void> {
  const firestore = requireDb();
  const uid = requireUid();
  const cleanText = text.trim().slice(0, 80);
  if (!cleanText) return;
  const msgId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(firestore, 'rooms', roomCode, 'messages', msgId), {
      uid,
      username: sanitizeUsername(username),
      racerId,
      text: cleanText,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomCode}/messages/${msgId}`);
  }
}

export function subscribeOnlineRoom(
  roomCode: string,
  callbacks: {
    onRoom: (room: OnlineRoom | null, fromCache: boolean) => void;
    onPlayers: (players: OnlinePlayer[], fromCache: boolean) => void;
    onMessages: (messages: OnlineChatMessage[]) => void;
    onConnectionIssue: (hasIssue: boolean) => void;
    onError: (err: unknown) => void;
  }
): () => void {
  const firestore = requireDb();
  const unsubs: Unsubscribe[] = [];

  const roomRef = doc(firestore, 'rooms', roomCode);
  unsubs.push(
    onSnapshot(
      roomRef,
      { includeMetadataChanges: true },
      (snap) => {
        callbacks.onConnectionIssue(snap.metadata.fromCache && !navigator.onLine);
        if (!snap.exists()) {
          callbacks.onRoom(null, snap.metadata.fromCache);
          return;
        }
        callbacks.onRoom(mapRoomDoc(roomCode, snap.data()), snap.metadata.fromCache);
      },
      (err) => {
        callbacks.onConnectionIssue(true);
        callbacks.onError(err);
      }
    )
  );

  const playersQuery = query(
    collection(firestore, 'rooms', roomCode, 'players'),
    orderBy('joinedAtMs', 'asc'),
    limit(12)
  );
  unsubs.push(
    onSnapshot(
      playersQuery,
      { includeMetadataChanges: true },
      (snap) => {
        callbacks.onConnectionIssue(snap.metadata.fromCache && !navigator.onLine);
        const list = snap.docs.map((d) => mapPlayerDoc(d.id, d.data()));
        callbacks.onPlayers(list, snap.metadata.fromCache);
      },
      (err) => {
        callbacks.onConnectionIssue(true);
        callbacks.onError(err);
      }
    )
  );

  const messagesQuery = query(
    collection(firestore, 'rooms', roomCode, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(30)
  );
  unsubs.push(
    onSnapshot(
      messagesQuery,
      (snap) => {
        const list: OnlineChatMessage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: String(data.uid ?? ''),
            username: String(data.username ?? 'Racer'),
            racerId: (data.racerId as RacerId) ?? 'burger',
            text: String(data.text ?? ''),
            createdAtMs: Number(data.createdAtMs ?? 0),
          };
        });
        callbacks.onMessages(list);
      },
      (err) => {
        callbacks.onError(err);
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function clearRemotePlayerOnUnmount(roomCode: string): Promise<void> {
  if (!db || !auth?.currentUser) return;
  try {
    await deleteDoc(doc(db, 'rooms', roomCode, 'players', auth.currentUser.uid));
  } catch {
    // Best-effort cleanup
  }
}
