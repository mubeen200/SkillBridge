# SkillBridge — Project Context & Specification

## 1. Project Overview
- **Project Name:** SkillBridge
- **Type:** Mobile Application (HCI Semester Lab Project)
- **Topic:** Community Skill-Sharing and Learning Platform
- **Repository:** `https://github.com/mubeen200/SkillBridge.git`
- **Local Workspace:** `D:\mubeen\HCI_lab_project`
- **Agent Handoff Guide:** See `CLAUDE.md` for architecture notes, ports, and workflow guardrails.

### Core Concept
SkillBridge is a peer-to-peer mobile app where community members **teach skills they know** and **learn skills they want**, either through direct 1-on-1 skill swaps, free community sessions, or small-group **Community Circles**.

---

## 2. Finalized & Shipped Tech Stack
- **Mobile / Web Frontend (`frontend/`):** Vite 8 + React 19 + TypeScript + Ionic React 9 (iOS mode, react-router 7) + Tailwind CSS v4 + Framer Motion (`motion/react`) + Lucide Icons + **Capacitor** (`android/` & `ios/` native shells with `@capacitor/haptics` and `@capacitor/status-bar`). Runs on **`http://localhost:5174`** (proxying `/api` → `http://localhost:4000`).
- **Backend (`backend/`):** NestJS (TypeScript) + Prisma ORM v6 + JWT Auth + Swagger API docs (`/api/docs`). Runs on **`http://localhost:4000/api`**.
- **Database (`docker-compose.yml`):** PostgreSQL 16 (`skillbridge-postgres`) mapped to **`localhost:5433`** with persistent volume `skillbridge_pgdata`. Demo login: `mubeen@skillbridge.app` / `SkillBridge123`.
- **UI Design Artifacts:** `DESIGN.md` & `STITCH_PROMPTS.md` (Screens 0–31; note: Screens 1–5 are already generated in Google Stitch and should not be modified).

---

## 3. Implemented Features

### Core & Flagship Features
1. **Onboarding, Welcome Showcase & Guest Browse**
   - Animated custom 2-arch sculptural SVG logo (`SkillBridgeLogo`) on Splash Screen
   - 3-slide `WelcomeShowcaseScreen` + Guest Browse mode (prompts sign-in only on write actions)
   - Sign up / Sign in / Forgot Password + 2-step Onboarding with live mutual-swap match counter
2. **Home Feed, Mutual-Swap Match Engine & Skill Discovery**
   - Personalized feed ranking mentors by live mutual-swap compatibility (`utils/matching.ts`)
   - App Store-style full-bleed Hero Match Card, horizontal peek carousels, and minimalist photo-first `SkillCard`
   - iOS large-title Explore header (collapses on scroll), search field, filter sheet `ExploreFilterModal`, and a pinned icon-over-label category strip; your own listings are never recommended
3. **Community Circles Hub (Full-Stack Small-Group Micro-Workshops)**
   - Dedicated `CommunityCirclesScreen` accessible from Explore (`See all →`) and Profile (`My Community Circles`)
   - Finger-draggable `Discover / My Joined / Hosting` segmented tabs, search, category chips, vertical finger-drag Sort popover (`Soonest`, `Most Joined`, `Open Seats`, `A – Z`) with animated `layout` card reordering
   - Full CRUD (`GET/POST/PATCH/DELETE /api/workshops`, 1-tap `POST /api/workshops/:id/rsvp`), `.ics` calendar export, and 1-tap Message Host
4. **Skill Listings, Session Booking & Swap Celebrations**
   - Full-bleed `SkillDetail` with an inline nav bar that fades in after the hero, a "Your swap" match card, and a match-driven CTA dock ("Propose swap" / "Book · 1 credit")
   - Availability-aware request form (slots from the mentor's days/times, swap-skill picker, supported formats only)
   - Live 5-day date picker + time-slot grid on `RequestSession` & `RescheduleSession`
   - `MySessionsScreen` with draggable `Pending / Upcoming / Past` segmented tabs, calendar date tiles, `.ics` export, and Milestone Celebration Modal
5. **In-App Messaging & Personal Saved Notes**
   - 3-second live polling inbox & chat threads (`ChatThreadScreen`) with a floating composer dock and 1-tap icebreaker chips
   - **Self-Messaging (`Notes (You)`):** Users can message themselves as a personal to-do / study notes thread (marked read immediately, skips self-notifications)
6. **Profile, Skill Credits, Notifications & Safety**
   - Profile with Skill Credits wallet, earned badges, Saved Skills, Edit Profile & Listings, Notifications feed, and Report / Block Safety Center

---

## 4. Visual System, HCI & Inclusive Design

### Appearance & iOS Navigation System
- **Light Theme (Apple Porcelain):** `#F5F6F8` canvas, `#FFFFFF` cards, `#0F172A` ink, `#0A6C67` deep emerald, `#E45745` coral.
- **Dark Theme (Deep Obsidian):** `#0D0F0E` canvas, `#161918` cards, `#F8FAFC` ink, `#14B8A6` teal.
- **High-Contrast Mode (WCAG AAA):** `#FFFFFF` canvas, `#000000` ink, `#0B4642` primary, `2px solid #000000` borders, **zero blur, zero transparency, zero shadows**.
- **Native iOS shell (Ionic React):** real push/pop transitions with edge swipe-back, a separate history per tab, a floating capsule tab bar, large titles that collapse into an inline nav bar, action-sheet confirmations for destructive actions, and safe-area handling for the notch and Dynamic Island.
- **Automatic appearance:** follows the iPhone Light/Dark setting and Increase Contrast; text follows iOS Dynamic Type on top of the in-app 1.0/1.2/1.4x setting.
- **Calm material:** one heavy-blur, high-tint material only on floating chrome (tab bar, scrolled nav bars, CTA dock, popovers, toasts); none in High-Contrast.
- **Deferred Page-Matched Skeletons (`PageSkeletons.tsx`):** Route-aware custom shimmer skeletons delayed by 110ms + background idle preloading so fast transitions never flash generic loaders.

### Inclusive & Universal Design Pillars
1. **Visually Impaired & Color-Blind Users:** Color + icon + label pairing, **1.0x / 1.2x / 1.4x Text Scaling**, and strict **WCAG AAA High-Contrast Mode**.
2. **Deaf & Hard-of-Hearing Users:** Communication accessibility tags (*Captioned Video*, *Text-Chat Friendly*, *Flexible Pacing*, *Screen-Reader Friendly*, *Audio-Only Option*) and 100% text/visual booking.
3. **Older Adults & Low Digital-Literacy Users:** Minimum `48px` touch targets, persistent bottom navigation across browse/profile sub-pages, and clear plain-language copy.
4. **Neurodivergent & Motion-Sensitive Users:** Global **Reduce Motion** mode disabling springs, animations, and parallax/shimmer sweeps.
5. **Linguistic Diversity & Safety:** Multi-language tags/filters, Online vs. In-Person filters, verified badges, reviews, and Report / Block controls.

---

## 5. Completed Milestones
- [x] Finalize Tech Stack, `DESIGN.md`, `STITCH_PROMPTS.md` (32 screens), and `API_CONTRACT.md`
- [x] Build NestJS Backend (10 modules, 15 Prisma models, Swagger `/api/docs`) & PostgreSQL Docker setup (`:5433`)
- [x] Build & integrate Vite + React 19 + Capacitor (`android/` & `ios/`) frontend (`:5174`)
- [x] Ship Releases A–D (3-way themes, iOS switches, native Share, Guest Browse, Mutual-Swap Match Engine, Community Circles, `.ics` export, Celebrations, Capacitor native Haptics/StatusBar)
- [x] Ship iOS 26 Crystal Liquid Glass floating chrome, locked `100dvh` iOS viewport shell, finger-draggable controls (BottomTabBar, Segmented Controls, Sort Popover, press-and-hold Category Strip), Community Circles CRUD Hub, Deferred Page-Matched Skeletons, and Self-Messaging Notes
- [x] Frontend iOS overhaul after a design critique (scored 17/40): Ionic iOS navigation shell, large titles, calm material, time-aware sessions, availability-aware booking, reconciled credits, system appearance and Dynamic Type
- [ ] Finish remaining Google Stitch screens & Figma prototype export (if required for final course submission)
