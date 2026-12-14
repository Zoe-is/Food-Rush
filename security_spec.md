# Food Rush! Online Multiplayer Security Specification

## Data Invariants
1. A room (`rooms/{roomCode}`) can only be created by an authenticated, email-verified user who sets `hostUid == request.auth.uid`, `status == 'lobby'`, `playerCount == 1`, and atomically creates their own player doc (`rooms/{roomCode}/players/{uid}`).
2. Players cannot join rooms that are full (`playerCount >= maxPlayers`, max 8) or no longer in `'lobby'` status.
3. A player can only create/update their own `players/{uid}` document (`uid == request.auth.uid`), and cannot spoof another player's state, coins, or finish time.
4. Only the room host (`hostUid == request.auth.uid`) can update track/AI/mode settings, start the countdown, or reset a finished room back to `'lobby'`.
5. Rooms cannot be listed (`allow list: if false`) to prevent scraping active room codes; players access rooms strictly via explicit room code lookup (`allow get`).
6. Subcollections (`players`, `messages`, `results`) are restricted to verified room members via `exists(.../players/$(request.auth.uid))`.
7. Winner outcomes on `rooms/{roomCode}` are locked once set (`existing().winnerUid == ''`), and `results/{uid}` records are immutable once created.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read or write to `rooms/FR842K`.
2. Unverified-email user attempting to create a room.
3. Room creation with `hostUid` spoofed to another user's UID.
4. Room creation with `playerCount: 5` or `status: 'racing'` or `maxPlayers: 20`.
5. Listing `/rooms` collection directly (`list` query).
6. Joining a room whose `status` is `'racing'` or `'finished'`.
7. Joining a room where `playerCount == maxPlayers` (8/8).
8. Joining a room by creating `players/{uid}` without atomically incrementing `playerCount` on the parent room.
9. Shadow field injection (`{ ...validRoom, isAdmin: true }`) on create or update.
10. Non-host player attempting to change `trackId` or trigger `status: 'countdown'`.
11. Player A attempting to update Player B's `players/{uidB}` position or `finished: true`.
12. Overwriting `winnerUid` after `existing().winnerUid` has already been recorded.
