# CLAUDE.md — SkillBridge Handoff & Working Guide

This file provides essential project context and architecture notes for working on **SkillBridge** (`D:\mubeen\HCI_lab_project`).

> **Frontend redesign in progress:** read `FRONTEND_REDESIGN.md` for owner decisions, what is done, the remaining findings, conventions and testing gotchas.

---

## 1. Project Snapshot
- **App:** SkillBridge — Peer-to-peer Community Skill-Sharing & Learning mobile application (HCI Semester Lab Project).
- **Repo:** `https://github.com/mubeen200/SkillBridge.git`
- **Actual Shipped Stack:**
  - **Frontend (`frontend/`):** Vite 8 + React 19 + TypeScript + **Ionic React 9 (iOS mode) + react-router 7** + Tailwind CSS v4 + Framer Motion (`motion/react`) + Lucide Icons + **Capacitor** (`android/` & `ios/`, `@capacitor/haptics`, `@capacitor/status-bar`).
  - **Backend (`backend/`):** NestJS (TypeScript) + Prisma ORM v6 + JWT Auth + Swagger UI (`/api/docs`).
  - **Database (`docker-compose.yml`):** PostgreSQL 16 (`skillbridge-postgres`, persistent volume `skillbridge_pgdata`).

## 2. Local Dev Setup & Custom Ports (Do Not Change)
Custom ports are intentional to avoid clashing with other local apps:
- **PostgreSQL:** `localhost:5433` (`docker compose up -d` from repo root)
- **Backend API:** `http://localhost:4000/api` (`cd backend; npm run start:dev`)
- **Swagger Docs:** `http://localhost:4000/api/docs`
- **Frontend Dev Server:** `http://localhost:5174` (`cd frontend; npm run dev` — proxies `/api` → `http://localhost:4000`)
- **Demo Login:** `mubeen@skillbridge.app` / `SkillBridge123`

### Verification Commands (Windows PowerShell)
- **Frontend type-check:** `cd frontend; npm run lint` (`tsc --noEmit`)
- **Frontend build & Capacitor sync:** `cd frontend; npm run cap:sync` (`vite build && cap sync`)
- **Backend build:** `cd backend; npm run build` (`nest build`)
- **DB migrations / seed:** `cd backend; npx prisma migrate dev` / `npm run prisma:seed`

---

## 3. Architecture & Key Implementation Details

### Backend (`backend/src/`)
10 NestJS modules backed by 15 Prisma models (`backend/prisma/schema.prisma`):
`auth`, `users`, `skills`, `requests`, `sessions`, `messages`, `reviews`, `notifications`, `safety`, `workshops`.
- **Serializers:** `backend/src/common/serializers/api.serializers.ts` aligns DB models to `frontend/src/types/api.ts` (flattened mentor/session fields, nested `accessibility` object, `read` vs `isRead`, `mentorLearnSkills`).
- **Community Circles (`workshops`):** Full CRUD (`GET/POST /api/workshops`, `PATCH/DELETE /api/workshops/:id` with host-ownership + `maxSeats >= seatsTaken` guard, `POST /api/workshops/:id/rsvp`).
- **Self-Messaging (`messages`):** `MessagesService` allows `senderId === receiverId` for personal **Notes (You)** / to-dos; self-messages are marked `isRead: true` immediately and skip self-notifications & block checks.

### Frontend (`frontend/src/`)
- **Navigation shell: Ionic React 9 in iOS mode** (`navigation/RootNavigator.tsx`, `navigation/shell.tsx`; `setupIonicReact({ mode: 'ios' })` in `main.tsx`):
  - `IonReactRouter` (react-router 7) + root `IonRouterOutlet` for full-screen pages (auth, `/skill/:id`, `/skill/:id/request`, `/mentor/:id`, `/chat/:userId`, `/offer`, `/request-sent/:id`, `/session/:id/reschedule|review`), and `IonTabs` at `/tabs/*` with four tabs (`explore`, `sessions`, `messages`, `profile`).
  - Native push/pop transitions, **edge swipe-back**, a separate history per tab, and tapping the active tab pops to its root, then scrolls to top.
  - Shared sub-pages (`search`, `requests`, `circles`, `notifications`, `session/:id`, `saved`, `edit-profile`, `accessibility`, `safety`, `credits`) are registered under every tab **and** at the root; `useNav().pushShared()` keeps them in the current tab's stack.
  - Every route renders inside `Page` (`IonPage` + `IonContent` + `Suspense` with `DeferredSkeleton`). Objects pass between pages through `stashEntity`/`useHandedOffEntity`, which falls back to fetching by id on deep links or reloads.
  - `ShellProvider`: tab badges, Explore filters. `useRequireAuth()` gates writes for guests; guest tabs show a sign-in prompt.
  - Full-screen overlays (sheets, modals) must render through `<Portal>` so they sit above the tab bar. Destructive actions confirm via `useConfirm()` (`components/confirm.ts`, Ionic action sheet). Swipe actions use `components/SwipeRow.tsx` (Messages and Sessions rows); every swipe action must also exist as a button somewhere, since screen readers can't swipe.
- **iOS chrome (`components/Primitives.tsx`):** `TopBar` (chevron + "Back", centred 17pt title, material only after scrolling), `LargeTitleHeader` (34pt large title that collapses into the bar; `accessory` scrolls away, `pinnedAccessory` sticks), `useScrollEdge`, `NavBackButton`, `NavIconButton`, and a tap-only segmented control (`DraggableSegmentedControl`, name kept). Bars pad for `env(safe-area-inset-top)`.
- **Themes (`theme/tokens.ts`, `context/AccessibilityContext.tsx`, `index.css`):**
  - Appearance preference: **Automatic** (the default; follows system Dark Mode and switches to High Contrast when Increase Contrast is on), Light, Dark, High Contrast.
  - **Light:** `#F5F6F8` canvas, `#FFFFFF` cards, `#0F172A` ink, `#5B6779` secondary ink, `#0A6C67` teal, `#E45745` coral (badges with white text use `#C8402F`).
  - **Dark:** `#0D0F0E` canvas, `#161918` cards, `#F8FAFC` ink, `#14B8A6` teal.
  - **High-Contrast (`html.hc-mode`):** `#FFFFFF` canvas, `#000000` ink, `#0B4642` primary, `2px solid #000000` borders, no shadows, blur or translucency.
  - **Text:** `scaled()` = in-app 1.0/1.2/1.4× × iOS Dynamic Type (WebKit `-apple-system-body`). Nav and tab labels are capped so they don't grow past their bars.
  - **Typography:** the iOS system font (SF Pro on Apple devices); `Fraunces` (bundled via `@fontsource`) is for `.font-wordmark` only.
- **Material (`index.css`):** one calm material (`--sb-material`, 24px blur, high tint), used only on floating chrome: the tab bar, nav bars once scrolled, the CTA dock, popovers and toasts. `.sb-glass-pill` is now a plain control fill, and `.sb-glass-photo` / `.sb-photo-chip` are dark scrim chips with white text over photos. Never nest one `backdrop-filter` element inside another.
- **Product logic surfaced in UI:** Skill Detail has a "Your swap" card (built on `utils/matching.ts`), and its main button follows the match ("Propose swap" vs "Book · 1 credit"). The request form only offers time slots from the mentor's availability. Sessions are grouped by time ("Needs wrap-up" for accepted sessions that have already started). The credits ledger shows the welcome grant. Your own listings never appear in Explore or Search.
