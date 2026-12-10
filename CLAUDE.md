# CLAUDE.md — SkillBridge Handoff & Working Guide

This file provides essential project context, architecture decisions, and user workflow rules for working on **SkillBridge** (`D:\mubeen\HCI_lab_project`).

---

## 1. Project Snapshot
- **App:** SkillBridge — Peer-to-peer Community Skill-Sharing & Learning mobile application (HCI Semester Lab Project).
- **Repo:** `https://github.com/mubeen200/SkillBridge.git`
- **Actual Shipped Stack:**
  - **Frontend (`frontend/`):** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion (`motion/react`) + Lucide Icons + **Capacitor** (`android/` & `ios/`, `@capacitor/haptics`, `@capacitor/status-bar`).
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
- **Navigation (`navigation/RootNavigator.tsx`):**
  - Uses a **locked `100dvh` viewport shell** (`height: 100dvh; overflow: hidden`) with an internal `overflow-y-auto` scroll container so `BottomTabBar` (`position: absolute; bottom: 0`) stays pinned on **iOS Safari** without jumping or drifting to the bottom of the document.
  - Persistent `BottomTabBar` stays visible on the 4 main tabs and browse/profile sub-pages (`renderWithTabBar`), and hides on Auth, `SkillDetail`, `ChatThread`, and focused forms.
  - Lazy-loaded screens use **`DeferredSkeleton`** (`components/PageSkeletons.tsx`, 110ms delay) with route-matched shimmer skeletons + background idle preloading so fast transitions never flash loaders.
- **3-Way Theme System (`theme/tokens.ts`, `context/AccessibilityContext.tsx`, `index.css`):**
  - **Light:** Apple Porcelain (`#F5F6F8` canvas, `#FFFFFF` cards, `#0F172A` ink, `#0A6C67` deep emerald, `#E45745` coral).
  - **Dark:** Deep Obsidian (`#0D0F0E` canvas, `#161918` cards, `#F8FAFC` ink, `#14B8A6` teal).
  - **High-Contrast (`html.hc-mode`):** WCAG AAA `#FFFFFF` canvas, `#000000` ink, `#0B4642` primary, `2px solid #000000` borders, **zero shadows, zero blur, zero glass**.
  - **Typography:** `Plus Jakarta Sans` for all UI & headings (`-0.025em`); `Fraunces` reserved exclusively for `.font-wordmark`.
- **iOS 26 Crystal Liquid Glass System (`index.css`):**
  - Applied **only** to floating chrome & overlays (never main content cards) in **Light & Dark modes only**:
    - `.sb-liquid-glass` + `.sb-liquid-lens` (Bottom Tab Bar, `SkillDetail` floating CTA dock, `ChatThread` floating composer dock; single `backdrop-filter` layer for iOS WebKit safety; progressive SVG `<feDisplacementMap>` edge refraction guarded strictly to Chromium; scroll-reactive `--sb-glass-scroll` caustics).
    - `.sb-glass-pill` (Explore search pill, Notifications bell, Profile theme toggle, `TopBar` & `SignIn` Back buttons, Sort pill, Chat icebreakers, Messages `Notes (You)` pill).
    - `.sb-glass-photo` / `.sb-glass-photo-dark` (`SkillDetail` hero buttons & `SkillCard` corner badges).
    - `.sb-glass-popover` (Community Circles Sort popover & global Toasts).
    - `.sb-glass-segment-track` + `.sb-glass-segment-thumb` (Segmented controls).
- **Signature Touch Gestures:**
  - `BottomTabBar` (`Primitives.tsx`): continuous finger-drag lens tracking + haptic ticks + spring snap + tap-active-tab scroll-to-top.
  - `DraggableSegmentedControl` (`Primitives.tsx`): used on `CommunityCirclesScreen` and `MySessionsScreen`.
  - `ExploreHomeScreen` category strip (`ExploreScreens.tsx`): quick swipe scrolls natively, tap selects, **230ms press-and-hold** locks scroll (`touchmove` non-passive guard) and scrubs across visible categories.
  - `CommunityCirclesScreen` Sort popover: vertical finger-drag selection with gliding pill + Framer Motion `layout` card reordering.

---

## 4. Non-Negotiable Rules & User Preferences
1. **Always Include a Scoped Commit Message:** After every code change, automatically provide a ready-to-paste Git commit message covering **only** the latest uncommitted change (never repeat previously committed features).
2. **Accessibility Is Non-Negotiable:**
   - **High-Contrast Mode (`html.hc-mode`)** must ALWAYS stay 100% solid/opaque (`#FFFFFF`/`#0B4642`, `2px solid #000000`, `backdrop-filter: none`, `::before/::after` disabled).
   - **Text Scaling (`1.0x / 1.2x / 1.4x`)** via `scaled()` and **Reduce Motion (`settings.reduceMotion`)** must remain intact on every new UI element.
3. **iOS Safari WebKit Safety:**
   - Never nest `backdrop-filter` inside another `backdrop-filter` element (WebKit drops/clips fixed/floating layers).
   - Never put `url(#svg-filter)` into default CSS `backdrop-filter` (Safari invalidates the whole property); guard SVG refraction strictly to Chromium.
4. **Do Not Modify Screens 1–5 in `STITCH_PROMPTS.md`:** Those were already generated in Google Stitch.
5. **Communication Style:** Keep replies concise, clear, and scannable. Run `npm run lint` (and `npm run cap:sync` for frontend changes or `npm run build` for backend changes) before finishing edits.
