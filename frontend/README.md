# SkillBridge Frontend

React 19 + Vite 8 + Tailwind CSS v4 + Capacitor 9 web and mobile client for **SkillBridge**.

## Running Locally

1. Ensure the PostgreSQL database and NestJS backend (`http://localhost:4000`) are running (see root [README.md](../README.md)).
2. Install dependencies and start the Vite dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5174`. Vite automatically proxies `/api/*` requests to `http://localhost:4000`.

## Scripts

- `npm run dev` — Start dev server on port `5174`
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` / `npm start` — Preview production build with `/api` proxy on port `5174`
- `npm run lint` — Run TypeScript typecheck (`tsc --noEmit`)
- `npm test` — Run unit tests (`src/utils/logic.test.ts`)
- `npm run cap:sync` — Build and sync assets to Android & iOS Capacitor projects
- `npm run cap:android` / `npm run cap:ios` — Open native project in Android Studio / Xcode

## Native Mobile Configuration

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to your machine's LAN IP or deployed backend URL before running `npm run cap:sync`:
```env
VITE_API_BASE_URL="http://192.168.1.10:4000/api"
```
