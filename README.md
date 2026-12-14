# FOOD RUSH!

Fast-paced arcade food racing game with Solo Mode, Local 2-Player Split-Screen, Team Mode, and Real-Time Online Multiplayer (2–8 players across devices).

## Game Modes

- **Solo Race**: Race against 3–5 AI rivals across 8 themed tracks, earn coins, and unlock racers and circuits.
- **2P Split-Screen**: Local 2-player showdown on one keyboard (P1 `WASD` + `E` / `L-Shift`, P2 `Arrows` + `Enter` / `R-Shift`).
- **Team Race**: Red Team vs Blue Team squad racing with live team scores.
- **Online Race**: Create or join 6-character rooms over the internet, share invitation links (`/?room=CODE`), quick-chat in the lobby and mid-race, and play Free-For-All or Online Red vs Blue Team Mode with responsive desktop & mobile touch controls.

## Online Multiplayer Backend Setup (Firebase + Vercel)

Online Multiplayer uses **Firebase Authentication (Google Sign-In)** and **Cloud Firestore** real-time listeners—no custom localhost WebSocket server is required, so it deploys directly to **Vercel**.

### 1. Environment Variables

Copy `.env.example` to `.env` locally (or configure these in **Vercel → Project → Settings → Environment Variables**):

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_DATABASE_ID=(default)
```

> **Security**: Never add Firebase Admin SDK credentials or private service-role keys to frontend environment variables (`VITE_*`). All access control is enforced by `firestore.rules`.

### 2. Firebase Console Configuration for Vercel

1. Deploy `firestore.rules` to your Firebase project so room creation, atomic joins, host permissions, and immutable race results are enforced server-side.
2. Enable **Google** sign-in under **Firebase Console → Authentication → Sign-in method**.
3. Add your Vercel production and preview domains (e.g., `your-app.vercel.app`) under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on your live site.

## Local Development & Production Build

```bash
npm install
npm run dev
npm run lint
npm run build
```
