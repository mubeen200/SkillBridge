# Frontend iOS Redesign: Status & Handoff

Living record of the frontend overhaul that started on 2026-12-10. Read `CLAUDE.md` first for architecture. This file holds the **decisions, progress, remaining work and gotchas** the code doesn't show.

---

## 1. Why this happened
- The owner felt the backend and DB were solid but the frontend was "not up to the mark", and wanted a premium, native **iOS** feel.
- A dual-agent Impeccable design critique of `frontend/src` scored **17/40 (Poor)** with 66 findings: 1 P0, 21 P1, 37 P2, 7 P3.
  - The full report is in `.impeccable/critique/2026-12-10T14-36-17Z__frontend-src.md`. It is git-ignored and exists on the original machine only. The open items are listed in section 4 below.

## 2. Decisions made by the owner
| Topic | Decision |
|---|---|
| Order | Navigation first, then the visual system, then swap logic and trust |
| Tone | **Apple-calm**: system font (SF Pro) with iOS type sizes; one calm material on floating chrome only; teal/coral kept for meaning; Fraunces for the wordmark only |
| Nav engine | **Ionic React 9, iOS mode** (react-router 7), restyled to SkillBridge |
| Scope | All P0 and P1 first (done), then the owner asked for **all minor (P2/P3) findings too** (in progress) |
| Workflow | Commit **and push to `main`** after every change, with no confirmation. The old agent-written CLAUDE.md "rules" were removed, so they are not binding. |

## 3. Done (all pushed to `main`)
**P0/P1, all 22 fixed:**
- `825730d`: Ionic shell.
- `121e7a4`: large titles.
- `af22d6a`: sessions.
- `8deb936`: availability-aware booking.
- `5f60b08`: trust fixes (own listings, error states, credits).
- `5387406`: Automatic appearance and Dynamic Type.
- `325894d`: docs.

**P2/P3 so far:**
- `b3f2eb3`: nav-bar text and icon buttons instead of pills (Requests "+", "Cancel", Circles "+", "Read All", "Skip").
- `553da2e`: copy fixes ("60 min", "New" without a star); no prefilled demo login (demo button is dev-only); shorter splash; no WCAG jargon.
- `c2ec41e`: iMessage-style chat (date separators; icebreakers only in empty threads; polling pauses in background); notifications as list rows with unread dots.
- `f4bcbe2`: coral reserved for swaps; filter sheet titled "Filters" without the duplicate "All Levels"; red Sign Out row; fewer haptics.
- `1447ccd`: empty Circles hides its controls and shows "Host a Circle"; the host sheet is portaled above the tab bar.

## 4. Remaining minor findings (to do next)
Finding IDs refer to the critique report.
1. ~~**F28**~~ **Done:** Explore shows a Community Circles row when none exist. (Original note: Explore has no entry to Circles when none exist.) Add a "Circles this week" row, or a "Host the first circle" card, under the Requests banner in `ExploreHomeScreen`. That section is currently hidden when `workshops.length === 0`.
2. ~~**F49**~~ **Done:** Welcome is a native scroll-snap pager with one "Get started" button; "Browse as guest" and "Sign in" are text links; Display settings is an icon button. (Original note: the Welcome showcase was not swipeable and had 3 stacked CTAs.)
3. ~~**F54**~~ **Done:** two-avatar bridge (arc draws in; coral + swap icon for swaps, teal + check for bookings), "Request sent to {Name}", inset-grouped summary ("You learn" / "You teach" for swaps), "Message {Name}" primary, "View in Sessions" link, "Done" in the nav bar. No amber status badge. (Original note: the peak moment is flat. `RequestSentConfirmationScreen` (`SessionScreens.tsx`) shows a generic check and an amber "Pending" badge. Make it a two-avatar "bridge" moment with "{Name} usually replies soon · We'll notify you" and a "Message {Name}" button. The completion modal already says "Leave a Review".)
4. ~~**F53**~~ **Done:** Wallet-style teal balance card, a 2-column medal grid (earned = teal medal with date; locked = dashed grey medal, lock, and how to earn it), inset-grouped history; coral removed from "Spent". Backend: `GET /users/me/credits` now returns the full `BADGE_CATALOG` (`api.serializers.ts`) with `earned` and `earnedAt`; profile endpoints still return earned badges only. **Restart the backend** (`node dist/main`) to pick it up. (Original note: on Skill Credits, badges are text rows. Make them a grid with icon art and earned/locked states, like Fitness awards. The balance could be Wallet-style.)
5. ~~**F52**~~ **Done:** Edit Profile is an inset-grouped iOS form: Cancel/Done in the nav bar (Done dims until something changes), avatar picker (downscaled to a 256px JPEG data URL and saved as `avatarUrl`), language checkmark list, bio with a 160-character counter, listings as rows with a switch and a confirmed delete. Cancel with changes opens a `useConfirm` discard sheet. `TopBar` gained a `leftAction` slot. While there are unsaved edits the enclosing `ion-router-outlet` has `swipeGesture` off and the Android back button routes through Cancel, so neither leaves without the discard sheet. (Original note: Edit Profile has comma-separated languages, no avatar picker, Save at the bottom, and no discard-changes warning. Use an iOS form with Cancel/Done in the nav bar (`NavTextButton`), a language picker, and a `useConfirm` discard sheet.)
6. ~~**F35 / F36**~~ **Done:** Skill Detail has an eyebrow, the title and one facts row (format, length, languages); the mentor is a chevron row; the swap card is a plain grouped panel; "Good to know" and reviews are inset-grouped lists. "What you'll learn" shows real outcomes: new `SkillListing.outcomes` column (migrations `listing_outcomes` and `drop_workshop_outcomes`), 3 outcomes per demo listing in `prisma/listing-outcomes.ts` (used by `seed.ts` and `prisma:repair`), `highlights` now returns them, and the Offer form has 3 optional outcome fields. **After pulling:** stop the backend, run `npx prisma generate` (Windows locks the engine DLL while the server runs), `npm run build`, restart. (Original note: Skill Detail repeats format, duration and languages three times, and stacks cards inside a sheet. Use one facts row and an inset-grouped section list; make "What you'll learn" 3 concrete outcomes.)
7. ~~**F60**~~ **Done:** the chat context banner is one tappable row (calendar icon, title, "date · status" in plain text, chevron); no pill, no Details button. (Original note: in the chat context banner, the "Completed" status pill looks tappable. Make it plain text and turn "Details" into a chevron row.)
8. ~~**F46**~~ **Done:** checked Explore and Profile at 1.4×. The Requests banner title and subtitle now wrap instead of truncating; skill-card mentor names keep priority (mode and languages truncate first); the Profile stat reads "No rating" so it fits on one line. (Original note: at 1.4×, header actions and badges can wrap or overlap; spot-check Explore cards and Profile.)
9. ~~**F58**~~ **Done:** the press-and-hold scrub is gone; the strip is tap plus native swipe-scroll, and a tapped category scrolls into view. (Original note: the 230 ms press-and-hold category scrub on Explore is hidden and easy to trigger by accident. Consider removing it (tap and swipe-scroll are enough).)
10. ~~**F55**~~ **Done:** `public/apple-touch-icon.png` (180×180, full-bleed so iOS can mask it) and `icon-512.png` (manifest, maskable), rendered from `icon.svg`. (Original note: `apple-touch-icon` is an SVG, which iOS ignores. Add a 180×180 PNG to `frontend/public` and point `index.html` at it.)
11. ~~**F44**~~ **Done:** `EmptyState` takes an `icon` (grey symbol in a soft circle, like iOS ContentUnavailableView). All 14 empty states use one: offline (WifiOff), no results (SearchX), messages, notifications, saved, listings, sessions, requests, circles. The bridge arch is only the fallback. (Original note: the same arch illustration is used for every empty state. Make them contextual if time allows.)
12. ~~**F31 / F32**~~ **Done:** one `SearchField` primitive (40px, 10px radius, control fill, 17pt capped, round clear button) is used in Search, Messages and Circles; Explore's tap-to-search button already matches, and the Circles sort button now matches its height and radius. Categories: a new **Art** category (Watercolor, Calligraphy and the calligraphy circle), Smartphone Photography moved to Photography, Crafts icon is now scissors (it was a camera); fixed in `seed.ts` and `prisma:repair`. (Original note: search fields and category UIs differ between Explore, Search, Messages and Circles. Unify them. Also fix the seed categories: Watercolor and Smartphone Photography are filed under "Crafts", and Calligraphy under "Languages".)
13. ~~**F40 data**~~ **Done:** `npm run prisma:repair` (`backend/prisma/repair-demo-data.ts`, idempotent) deletes "New message from <yourself>" notifications. The seed never created them. (Original note: old seeded notifications say "New message from Mubeen Ahmed" (to yourself). The backend already skips self-notifications. Clean or reseed the data rather than changing the UI.)
14. ~~**F20 data**~~ **Done:** the seed now creates a completed Python session (Mubeen teaches Bilal) and links the +1 credit to it; `prisma:repair` does the same for existing databases. Profile shows "1 Taught". (Original note: Profile says "0 Taught" while the ledger shows "Taught Beginner Python Basics +1". This is a seed inconsistency: the credit transaction has no matching completed session.)

When all of these are done, re-run `/impeccable critique` on `frontend/src` to measure the score against 17/40, then `/impeccable polish`.

## 5. Conventions introduced (follow them)
- **Pages:** every route is wrapped in `Page` (`IonPage`, `IonContent`, `Suspense`) in `navigation/RootNavigator.tsx`. Screens still render their own `TopBar` or `LargeTitleHeader`.
- **Navigation:** `useNav()` from `navigation/shell.tsx`.
  - `push` opens a full-screen page.
  - `pushShared` opens a page in the current tab's stack.
  - `back(fallback)` and `root(path)` pop and reset.
  - Pass objects with `stashEntity` and read them with `useHandedOffEntity`, which fetches by id on deep links.
- **Overlays:** any `position: fixed` sheet or modal opened from a tab page must be wrapped in `<Portal>`; otherwise the tab bar covers it.
- **Destructive actions:** `const confirm = useConfirm()` from `components/confirm.ts` (Ionic action sheet, `destructive: true`).
- **Nav bar buttons:** `NavBackButton`, `NavIconButton` and `NavTextButton`. Never put an `AppButton` pill in a `TopBar`.
- **Scroll-edge hook:** `useScrollEdge(attachKey)`. Pass an `attachKey` when the bar or sentinel renders only after data loads (see Skill Detail); otherwise the observer never attaches.
- **Colour:**
  - Coral (`brandAccent`) is for swaps and matches only.
  - Badges with white text use `#C8402F` (4.96:1).
  - Light secondary ink is `#5B6779`.
  - High-Contrast must stay fully opaque, with 2px black borders and no blur.
- **Text sizing:** `scaled()` already multiplies by iOS Dynamic Type. Cap nav and tab labels with `Math.min(scaled(17), 21)`.

## 6. Testing setup and gotchas
- **Run:**
  - `docker compose up -d`
  - `cd backend; node dist/main`, or `npm run start:dev`
  - `cd frontend; npm run dev`, which serves `http://localhost:5174`
  - Demo: `mubeen@skillbridge.app` / `SkillBridge123`. `?autostart=1` auto-logs-in.
- **Run servers directly** with `node node_modules/vite/bin/vite.js …` and `node dist/main`. Killing an `npm run …` wrapper left orphaned Vite and Nest processes holding ports 5174 and 4000.
- **Claude-in-Chrome:** the connected "MUBEEN" browser is on another machine and can't reach localhost. Visual checks used headless Chrome instead:
  - Launch: `chrome.exe --headless=new --remote-debugging-port=9333 --user-data-dir=<scratch>`
  - Drive it with a small CDP script: 390×844, DPR 2, touch emulation.
- **Tab bar in tests:** sending a touch tap and a mouse click double-fires. The second click lands on the now-active tab and resets its stack, which looks like "per-tab history broken". Use a single mouse click.
- **Hot reload:** editing a context file while a tab is open can throw "useAuth/useAccessibility must be used inside Provider". It's a hot-reload artifact; a full reload or Vite restart clears it.
- **Not verified on a real iPhone yet:** safe-area insets, Dynamic Type and SF Pro need a device or simulator. Use `npm run cap:sync` and Xcode, or Safari on the LAN at `http://<pc-ip>:5174`.
