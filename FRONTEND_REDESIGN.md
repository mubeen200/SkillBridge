# Frontend iOS Redesign: Status & Handoff

Living record of the frontend overhaul that started on 2026-12-10. Read `CLAUDE.md` first for architecture. This file holds the **decisions, progress, remaining work and gotchas** the code doesn't show.

> **Next session: start here (updated 2026-12-12).** We are in **round 6**: fixing the 28 findings from the round-5 critique (28/40).
> - **Status:** all 28 are done and pushed, and the round-6 polish pass is done. **Next:** a fresh `/impeccable critique frontend/src` (trend 17, 27, 27, 25, 28).
> - **Details:** §10, "Round 6 progress". Earlier rounds are in §7 to §9 (history only).
> - **Workflow:** commit and push to `main` after each batch, with no confirmation. Record progress in §10 as it lands.
> - **Owner rules:** fix everything, in order; British English; coral only for swaps.
> - **Servers:**
>   - `docker compose up -d`
>   - `cd backend; npm run build; node dist/main`. The build is current; restart only if backend code changes.
>   - `cd frontend; npm run dev` (http://localhost:5174)
> - **Visual checks:** headless Chrome on CDP port 9333 (see §6 and the tips in §8).
>   - The driver script lived in a scratch folder, so recreate a small CDP script: navigate, evaluate, screenshot. For swipes, send `Input.dispatchTouchEvent` touchStart, about 12 touchMoves, then touchEnd (touch emulation on); that produces the pointer events `SwipeRow` listens for.
>   - Set `CDP_NEW_TAB=1` when sub-agents share the browser.
>   - Always restore `{"textScale":1,"highContrast":false}` and the appearance pref `system` afterwards.
> - **New shared pieces from rounds 4 to 6:**
>   - In `components/`: `useDeferredCommit` (Undo toast), `useActionMenu` and `useConfirm` (`confirm.ts`), `ListSectionHeader`, `DraggableSegmentedControl variant="choice"`, `NavTextButton disabled`, `SwipeRow` (iOS swipe actions).
>   - `ChoiceChips` (Offer form).
>   - `sessionTodoCounts` (`utils/logic.ts`, drives the tab badge).
>   - `sb-t-*` scaled text classes (`index.css`).
>   - Backend: `heldCreditsFor` (`backend/src/common/credits/held-credits.ts`), `PATCH /sessions/:id/return/missed` and `PATCH /messages/thread/:otherUserId/read` (`{ read }`).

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

## 7. Round 2: re-critique on 2026-12-11 (27/40, up from 17/40)

The owner chose: **fix everything**, starting with swap honesty, and **backend changes are allowed** for F6 (a linked return session). Work in this order, and mark each row Done here as it lands (commit and push each change):

1. Swap honesty: F1, F2, F13 (and F38 badge rule).
2. Both halves of a swap: F5, F6 (Prisma: link the return session to the request/session; optional "When you will teach" step; show both halves in Sessions and Session Detail).
3. Session status: F3, F4, F20, F21, F22.
4. High Contrast and 1.4x: F31-F34, F51-F53.
5. Remaining P2s, then all P3s.
6. `/impeccable polish`, then re-run `/impeccable critique frontend/src`.

- **Done (F1, F2, F13, F38):** `utils/matching.ts` now sets `isMutualSwap` only when the mentor wants something you teach AND the listing serves one of your goals; `canSwap` covers one-way. `score` is a sort weight only and never shown. Each card shows one quiet `hint` line ("Swap possible · wants Python", "Matches your Figma goal"); only true mutuals get the coral "Mutual swap" pill (ArrowLeftRight icon, no Sparkles). `SkillCard` computes the match itself when no `match` prop is passed, so Search, Saved and Mentor Profile follow the same rule. The Explore hero says "Mutual swap" / "Best match for you", never a percentage.

- **Done (F3, F4, F5, F6, F20, F21, F22):** A swap now has two halves. Backend: `Session.returnScheduledAt` / `returnCompletedAt` (migration `20261211210637_swap_return_half`), `returnScheduledAt` on create, `PATCH /api/sessions/:id/return` (either participant sets the time; must be future) and `PATCH /api/sessions/:id/return/complete` (only after it starts). The request form has "When you will teach {name}: Decide later / Pick a time" (shared `DayTimePicker`). Sessions builds one entry per half (`SessionEntry`): tabs are Requests / Scheduled / Past, badges count only replies to give plus wrap-ups and halves with no time, Scheduled groups are "Needs wrap-up", "Time to agree", "Coming up". Wrap-ups have real "Didn't happen" / "It happened" buttons (no fake pill); Cancel is hidden once a session has started. Session Detail is an avatar header plus inset-grouped rows and a "Your swap" group with both halves and Set a time / Change / It happened; the time sheet is a Portal bottom sheet. One status vocabulary: `sessionStatusText()` in `utils/logic.ts` (Needs your reply / Awaiting reply / Confirmed / Needs wrap-up / Completed / Declined / Cancelled), used by Sessions, Session Detail and the chat banner; `StatusBadge` takes a `tone` override.

- **Done (F7, F26, F30, F31, F32, F33, F34, F35, F36, F51, F52, F53):** Skill Detail dock: Propose swap always left, Book right, only the fill follows the match; both docks and every two-button pair (Sessions wrap-up, Session Detail) stack when `scaled(16) >= 19`; no dock outline in HC. HC tokens: every *Soft and status*Bg tint is #FFFFFF, so no pink/teal survives HC. NavIconButton has no HC border and nav trailing items have gap-2. Explore hero meta and Profile row subtitles wrap instead of truncating; Profile rows are shorter ("Edit Profile", "Display & Accessibility" matches the screen title, etc.) with teal tiles only. Tab bar unselected labels #3F4A5A light / #B4BFCD dark; `.sb-search-input::placeholder` uses secondary ink (4.6:1); photo scrim chips 0.62. Choosing Automatic appearance now also PATCHes highContrast:false. Testing tip: headless runs default to Automatic, so force HC with localStorage `skillbridge_appearance_pref_v1 = high-contrast`.

- **Done (F8, F9, F10, F12, F39, F40, F41, F47):** Request form: a deep link or reload without `?swap=` follows `match.isMutualSwap`; the submit is a docked CTA (like Skill Detail) with errors shown right above the button and a specific fallback message; a single format folds into the header line ("with Amina · 45 min · Online") and only a real choice shows the Format control; `DayTimePicker` shows the month once plus the time zone, with an edge fade. Skill Detail: description leads "What you will learn", outcomes follow; guests see the mentor wants-to-learn card; "Usually free" is now "Usually available".

- **Done (F25, F27, F28, F29):** Display & Accessibility now holds only display settings. Preferred language and default communication support moved to a new shared sub-page `learning` (`LearningPreferencesScreen`, Profile row "Learning Preferences"). The offline simulator only shows when `localStorage.skillbridge_dev_tools === "1"`. The fake "Conversational Arabic" preview card is gone (the appearance tiles preview each look). Copy says "device", not "iPhone".

- **Done (F18, F19, F23, F45, F49, F50):** Messages: the nav button is Compose (SquarePen) opening a "New Message" sheet with Notes first, then everyone you have had a session with; the self thread is pinned first and shown as "Notes" with a note icon (the chat title is "Notes" too). Chat icebreakers follow your role in the session (teacher vs learner sets); the empty-thread prompt sits just above the suggestions. Notifications: an icon per type (swap request, confirmed, review, reminder, message, credits), unread dot on the icon (no empty indent), groups Today / This Week / Earlier, "Tap to..." instructions stripped from old rows and removed from backend copy, no exclamation marks. Offline errors now say "You are offline. Reconnect, then try again." instead of promising saved data.

- **Done (F11, F14, F15, F16, F37, F46, F48):** Mentor Profile shows "{name} wants to learn" with your teachable matches marked (coral + swap icon), earned badges as the same teal medals as Skill Credits, and "–/No rating" instead of 0.0. Ratings read "New mentor"/"New" until 3 sessions (Skill Detail and cards). Cards have a shorter cover (h-36). The Requests and Circles entries on Explore share one row style; copy shortened. Filters: no "Any" chips (none selected = any, tap again to clear), check on every selection, "Both" instead of "Online & In-Person", languages and support collapse after 3 behind "More…". Search shows labelled suggestion groups (your goals, popular, languages, accessibility) and only lists results once you type.

- **Done (F17, F43):** Requests: the nav action is a labelled "Ask" (no bare "+"); the status pill only appears when it is news (Matched / Closed) or on your own request ("Yours"), and your own open request has "Close Request" (confirm sheet, sets CLOSED).

- **Done (F24, F42, F44, F54):** Edit Profile opens as a full-screen root page (`nav.push("/edit-profile")`), so the tab bar is hidden while you edit. Offer form: category starts on "Choose a category" and is required; outcome placeholders follow the category (`OUTCOME_EXAMPLES`); the title no longer repeats the step count (one labelled progress bar). Welcome: the art fills `min(48dvh, 420px)` instead of floating between empty bands, and the top-right control is a labelled "Display" button. Easing: the switch thumb and splash pop use ease-out curves, no overshoot.

- **Polish pass (2026-12-12):** removed dead imports and locals (`tsc --noUnusedLocals` is clean apart from unused `React` default imports); bottom sheets use the elevated surface in Dark mode (canvas in Light); the credits card subtitle no longer truncates. Checked Light, Dark, and High Contrast at 1.4x on Explore, Skill Detail, Sessions, Session Detail, Profile, Messages and Notifications. Next: re-run `/impeccable critique frontend/src`.

Detector false positives to ignore: `text-occlusion` from the floating tab bar (confirm the last rows can scroll clear of it), `ai-color-palette` on the teal credits card and medals, and `flat-type-hierarchy` on Credits.

### Round 2 findings
| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| ~~F1~~ Done | P1 | H2/H4 | utils/matching.ts:56,84; SkillCard; Skill Detail pill | "Mutual Swap" true for one-way matches | mutual = wantedByMentor && matchesLearnGoal; "Swap possible" for one-way |
| ~~F2~~ Done | P1 | H2 | ExploreScreens.tsx:459; matching.ts:33,80 | Fake "99%" score | Show the reason, not a percentage |
| ~~F3~~ Done | P2 | H1/H4 | Session Detail / chat banner (MessageScreens.tsx:52) / Sessions list | Accepted vs Confirmed vs Needs wrap-up | One status vocabulary |
| ~~F4~~ Done | P2 | H1 | SessionScreens.tsx:661,682 | 8-day-old session under "Upcoming", badge counts it | "Active" segment or wrap-up section; badge only actionable |
| ~~F5~~ Done | P1 | H6/H2 | Session Detail | Swap missing from detail | "You teach / You learn" inset group plus swap marker |
| ~~F6~~ Done | P1 | H6/H3 | Request form SessionScreens.tsx:242-317; Request Sent :436-445 | Return half of the swap never scheduled | Optional "when you'll teach" step plus linked session |
| ~~F7~~ Done | P2 | H4/H5 | ExploreScreens.tsx:1650-1662 | Dock buttons swap positions between listings | Fixed positions; only the fill changes |
| ~~F8~~ Done | P2 | H5 | /skill/:id/request deep link | Swap intent lost on reload | Default initialIsSwap to match.isMutualSwap |
| ~~F9~~ Done | P2 | H4 | SessionScreens.tsx:403 | Submit not docked, below the fold | Reuse the CTA dock |
| ~~F10~~ Done | P2 | H6 | Skill Detail (guest) | Guests can't see what the mentor wants | Show "wants to learn" to guests |
| ~~F11~~ Done | P2 | H6 | Mentor Profile ExploreScreens.tsx:1717-1808 | No "wants to learn" | Chip row plus propose-from-listing |
| ~~F12~~ Done | P2 | H2 | ExploreScreens.tsx:1563; SessionScreens.tsx:205 | "Usually free" reads as a price | "Usually available" |
| ~~F13~~ Done | P2 | H8 | SkillCard.tsx:125,175 | Every card badged with Sparkles | Badge true mutuals only, ArrowLeftRight icon |
| ~~F14~~ Done | P3 | H8/H7 | Explore feed | ~430pt cards, ~1.3 per screen | Shorter image or compact rows |
| ~~F15~~ Done | P3 | H4 | ExploreScreens.tsx:533 vs :713 | Two entry-card styles | One row style |
| ~~F16~~ Done | P3 | H8 | Explore circles card | Orphaned "one." | Shorter copy / text-wrap: pretty |
| ~~F17~~ Done | P2 | H6/H4 | ExploreScreens.tsx:265; ProfileScreens.tsx:232; Requests | Icon-only "+" with different meanings | Labelled "Offer" action |
| ~~F18~~ Done | P2 | H6/H4 | MessageScreens.tsx:104-106 | Notes button where Compose belongs; no new chat | Compose button; Notes as a pinned row |
| ~~F19~~ Done | P3 | H2 | Inbox | Self thread "Mubeen Ahmed (You)" | "Notes" with note icon |
| ~~F20~~ Done | P2 | H1/H4 | SessionScreens.tsx:826 | "Did it happen?" pill looks tappable | Real "Wrap up" button or plain text |
| ~~F21~~ Done | P2 | H3/H5 | Session Detail (past) | Cancel offered; no "It didn't happen" | Completed / didn't happen; hide Cancel |
| ~~F22~~ Done | P3 | H4 | Session Detail | Card layout unlike other summaries | Inset-grouped rows |
| ~~F23~~ Done | P3 | H2 | MessageScreens.tsx:217 | Learner icebreakers shown to the teacher | Role-specific sets |
| ~~F24~~ Done | P3 | H3 | Edit Profile | Tab bar visible on a Cancel/Done form | Present modally |
| ~~F25~~ Done | P3 | H2 | ProfileScreens.tsx:954 | Preview card shows a fake listing | Real or own listing |
| ~~F26~~ Done | P3 | H4 | ProfileScreens.tsx:937 vs :202 | Title vs row name mismatch | One name |
| ~~F27~~ Done | P2 | H2/H5 | ProfileScreens.tsx:1142-1168 | Dev "Offline Resilience Preview" toggle | Hide behind a dev flag |
| ~~F28~~ Done | P3 | H2 | ProfileScreens.tsx:896,969 | "iPhone" copy | "your device" |
| ~~F29~~ Done | P2 | CogLoad | Accessibility screen | ~22 controls mixing display and learning preferences | Split "Learning preferences" |
| ~~F30~~ Done | P3 | H1 | AccessibilityContext.tsx:141-148,191-213 | Automatic leaves server highContrast:true | Patch highContrast:false |
| ~~F31~~ Done | P2 | A11y | Explore nav at HC + 1.4× | "+" and bell collide | Gap ≥8pt; borderless; cap size |
| ~~F32~~ Done | P2 | A11y | Skill Detail dock at HC + 1.4× | Labels wrap; outline overlaps | Stack from 1.2×; drop dock outline in HC |
| ~~F33~~ Done | P2 | A11y | HC: Mutual match, swap tile, Circles/credits tiles | Tints survive HC | HC tokens |
| ~~F34~~ Done | P2 | A11y | Sessions row, hero meta, Profile rows at 1.4× | Truncation of key info | Two lines; role on its own line |
| ~~F35~~ Done | P3 | H8 | Profile subtitles at 1.0× | Truncated subtitles | Shorter copy |
| ~~F36~~ Done | P3 | H4 | Profile icon tiles | Coral / off-palette blue / amber | Neutral or teal tiles |
| ~~F37~~ Done | P2 | H8 | Filters sheet | 22 chips; defaults filled; "Online & In-Person" | Unselected default; "More…"; "Both" |
| ~~F38~~ Done (suggestions grouped in a later commit) | P3 | H4/H2 | Search | Mixed suggestion types; badge differs from Explore | Grouped suggestions; one badge rule |
| ~~F39~~ Done | P3 | H8 | Request form dates | "DEC" repeated; clipped chip; no time zone | Month label, edge fade, time zone |
| ~~F40~~ Done | P3 | H8 | SessionScreens.tsx:374-388 | "Format: Online only" card for a non-choice | Fold into the header line |
| ~~F41~~ Done | P2 | H9 | SessionScreens.tsx:227-240 | Error renders at top, off-screen | Inline at the field, scroll to it |
| ~~F42~~ Done | P3 | H5 | Offer form | Preselected "Design"; Python placeholders; double step count | Required choice; category-aware; one indicator |
| ~~F43~~ Done | P3 | H8 | Requests | "Open" pill on every card; no "You" marker | Status only when not open; manage own |
| ~~F44~~ Done | P3 | H8 | Welcome | Large empty bands; unlabelled accessibility glyph | Rebalance; label "Display" |
| ~~F45~~ Done | P3 | H2/H8 | Notifications | Instructions in copy; generic bells; one group | Type icons; Today/This week |
| ~~F46~~ Done | P3 | H4 | Mentor Profile vs Credits | Pills vs medals | Mini-medals |
| ~~F47~~ Done | P3 | H8 | Skill Detail | Description after outcomes, in grey | Description first |
| ~~F48~~ Done | P3 | H1 | Reviews / rating | "5.0 · 1 session" overstated; bare reviews | "New · 1 review" until 3+ |
| ~~F49~~ Done | P3 | H1 | Empty chat | Floating prompt, dead space | Anchor near icebreakers |
| ~~F50~~ Done | P2 | H9/H1 | api/client.ts:132; SessionScreens.tsx:592 | "Showing saved data" with no cache | Honest copy with Retry, or cache |
| ~~F51~~ Done | P2 | A11y | Tab bar (detector) | Unselected labels 3.6–3.7:1 over photos | Stronger tint or darker unselected ink |
| ~~F52~~ Done | P2 | A11y | SearchField placeholder (detector) | 3.2:1 (#7b7f8a on #e6e7ea) | Darker placeholder (~4.5:1) |
| ~~F53~~ Done | P3 | A11y | .sb-glass-photo-dark chips (overlay) | White on scrim 4.4:1 over bright photos | Slightly darker scrim |
| ~~F54~~ Done | P3 | Motion | Primitives.tsx:245; index.css:550 (detector) | Bounce/overshoot easing | Ease-out on the switch; keep or soften the splash |

## 8. Round 3: re-critique on 2026-12-12 (27/40, 31 findings)

Fresh isolated reviewer: the score stayed 27/40 because it judged a new, different finding set (all 54 round-2 rows were fixed). Owner decisions (2026-12-12): fix **everything**; start with wording and consistency (F1, F2, F3, F4, F7, F8, F11, F12, F13, F30); then actions (F5 bottom action dock on Session Detail, F10 **demote Book to an "or book for 1 credit" text link** under one full-width primary that follows the match, F17 confirm/undo); then help (F27 How swaps work sheet, F21 what verified means); then the rest; then `/impeccable polish` and a fresh critique. Mark rows `~~Fxx~~ Done` as they land. Tab-bar text-occlusion detector hits are false positives (tab content has 96px + safe-area bottom padding).

### Next session: start here (handoff written 2026-12-12)

- **Status (updated 2026-12-12):** all 31 round-3 findings are done and pushed. The last batch:
  - F9: the Scheduled badge still counts to-dos only, but the tab opens with "2 need you · 1 coming up" and the badge has a spoken label (`SegmentedOption.badgeLabel`).
  - F15: Search has a Recent section (localStorage `skillbridge_recent_searches_v1`, max 6, Clear). A query is saved on Return (`SearchField.onSubmit`) or when you open a result, never while typing.
  - F19: Messages has a "Your sessions" section listing pending or active session partners with no thread yet, each with a prompt about that session (who teaches whom follows the swap direction). The compose sheet reuses the same sessions fetch.
  - F23: applied filters (and the search term) are dismissible chips under the Explore search field, with "Clear all" from 2 chips. The old coral "Active filters / Reset all" block is gone.
  - F24: on Profile, credits are a quiet Settings-style row with the balance as a trailing value. The Wallet card is on the Credits screen only.
  - F25: Mentor Profile lists listings as compact rows (thumbnail, title, level · length · format, match hint).
  - F29: segment labels scale to a 19px cap, wrap to 2 lines, never break inside a word, and the badge drops below the label when it doesn't fit.
  - Also: the review star on Mentor Profile is no longer coral; the Profile captions are in sentence case.
- **Next:** run `/impeccable polish`, then `/impeccable critique frontend/src` (two isolated sub-agents, as before). Trend so far 17, 27, 27.
- **Owner to confirm:** `components/HowSwapsWorkSheet.tsx` says the verified shield means "SkillBridge has reviewed this member’s profile. It is not a background check." What verification really involves is unknown; correct it if wrong.
- **Servers:** both were down when this was written. Start with `docker compose up -d`, then `cd backend; node dist/main` (run `npm run build` first if backend code changed) and `cd frontend; npm run dev`. The local database is already migrated (swap return-half migration) and repaired (`npm run prisma:repair` is idempotent).
- **Visual testing:** headless Chrome over CDP (see section 6). Useful tricks:
  - Force High Contrast with localStorage `skillbridge_appearance_pref_v1 = "high-contrast"`.
  - For Dark, keep the pref at `"system"` and emulate `prefers-color-scheme: dark` (`Emulation.setEmulatedMedia`).
  - Set 1.4x text with `PATCH /api/users/me/accessibility {"textScale":1.4}`, and always restore `{"textScale":1,"highContrast":false}`.
  - The offline simulator toggle only shows with localStorage `skillbridge_dev_tools = "1"`.
- **Detector false positives:** `text-occlusion` from the floating tab bar (tab content has 96px plus safe-area bottom padding), `ai-color-palette` on the brand-teal credits card and medals, and `flat-type-hierarchy` on Credits.

### Round 3 findings
| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| ~~F1~~ Done | P1 | H4 | ExploreScreens.tsx:1426 vs :1746; ProfileScreens.tsx:289 | Three rating rules; star beside "New mentor" | One ratingLabel helper; no star when unrated |
| ~~F2~~ Done | P2 | H4 | ExploreScreens.tsx:1448 | "Mutual match" vs "Mutual swap" | "Mutual swap" everywhere |
| ~~F3~~ Done | P1 | H2 | SessionScreens.tsx:925 | "Swap: the other half of …" | "In return, X teaches you Y" |
| ~~F4~~ Done | P2 | H2 | SessionScreens.tsx:824 | "Time to agree" + no visible action | "Pick a time" + inline action |
| ~~F5~~ Done | P1 | H1/H8 | SessionScreens.tsx:1410-1424 | Wrap-up below the fold | Bottom action dock / under header |
| ~~F6~~ Done | P2 | H4 | Sessions list | "Needs wrap-up" header + same badge | Drop badge inside that section |
| ~~F7~~ Done | P2 | H4 | Many buttons | Title Case vs sentence case | Sentence case throughout |
| ~~F8~~ Done | P2 | H4 | Credits ledger, notifications | One skill, three names | Render listing/session title |
| ~~F9~~ Done | P3 | H1 | SessionScreens.tsx:843 | Badge 2 over 3 items | Clarify as to-do count |
| ~~F10~~ Done | P1 | H8/H5 | Skill Detail dock | Two equal CTAs | Full-width primary + text link |
| ~~F11~~ Done | P2 | H6 | SessionScreens.tsx:410, :439 | Two "when" questions | "When Amina teaches you"; learn first |
| ~~F12~~ Done | P3 | H2 | ProfileScreens.tsx:1116 | "1.0x / 1.2x / 1.4x" | Default / Large / Larger |
| ~~F13~~ Done | P3 | H4 | SkillCard.tsx:196 | "New" reads as new listing | "New mentor" or omit |
| ~~F14~~ Done | P3 | H1 | ExploreScreens.tsx:1021 | "Show Results" without count | "Show 6 skills"; disable at 0 |
| ~~F15~~ Done | P2 | H6/H7 | Search | No recent searches | Recent section with clear |
| ~~F16~~ Done | P2 | H5 | Filters → Format | "Both" ambiguous | Segmented Any/Online/In person |
| ~~F17~~ Done | P2 | H3 | Sessions list wrap-up | No confirm/undo for "Didn't happen" | Confirm or undo toast |
| ~~F18~~ Done | P3 | H3 | Circles empty | Segments over empty state | Hide when total is 0 |
| ~~F19~~ Done | P2 | H6 | Messages | Active swap partners missing from list | Show them with a session prompt |
| ~~F20~~ Done | P2 | H4/H5 | AccessibilityContext.tsx:141-148 | Explicit HC pref overridden by server flag | Explicit pref wins |
| ~~F21~~ Done | P2 | H2/H10 | Welcome, shield icon | "Verified" unexplained | Explain sheet or soften claim |
| ~~F23~~ Done | P3 | H7 | Explore | No visible active-filter chips under search | Dismissible chips |
| ~~F24~~ Done | P2 | H8 | Profile credits card | Saturated block outweighs identity | Quiet row; Wallet only on Credits |
| ~~F25~~ Done | P3 | H8 | Mentor Profile cards | Repeats mentor name | Compact listing row |
| ~~F26~~ Done | P3 | H8 | Empty chat | Chips truncated mid-word | Wrap or stack chips |
| ~~F27~~ Done | P2 | H10 | Profile / Your swap | No "How swaps work" help | Help row + info sheet |
| ~~F28~~ Done | P3 | H4 | Chat nav bar | Unlabeled flag | "…" menu: Report or block |
| ~~F29~~ Done | P3 | H8 | Request form at 1.4× | Segment labels don't scale | Scale with cap |
| ~~F30~~ Done | P3 | H4 | Learning Preferences | Title Case, jargon headers | Plain sentence-case labels |
| ~~D1~~ Done | P2 | A11y | Tab bar selected label (RootNavigator.tsx:784) | 3.9:1 over photos | Stronger material or drop grey fill behind selected tab |

(F22 "no Mark all read" dropped: Notifications has "Read All" whenever something is unread.)

## 9. Round 4: re-critique on 2026-12-12 (25/40, 41 findings)

Polish pass `6dc7d3a` ran first (no eyebrow on Skill Detail, Star icons, calm toasts, sentence case, F12 labels actually rendered). Then a dual-agent critique scored **25/40** (trend 17, 27, 27, 25): 0 P0, 4 P1, 19 P2, 18 P3. The full table is in `.impeccable/critique/2026-12-12T08-28-14Z__frontend-src.md` (git-ignored, this machine only). The detector found nothing beyond the known false positives.

Top issues, verified in code:
- **F1 (P1):** "Didn't happen" on a swap's teach-back half calls `completeReturn` (`SessionScreens.tsx` `handleWrapUp`), so it is recorded as done.
- **F2, F3, F22 (P1/P2):** teach/learn skills are only set in onboarding, which preselects Figma UI / Python Basics / Conversational Arabic; Edit Profile can't change them.
- **F4 (P1):** in an empty chat the hello text overlaps the first icebreaker chip (fixed `pb-36`).
- **F18, F19, F20 (P2):** Book selectable at 0 credits; one credit can book many sessions (checked at booking, taken at completion); "It happened" has no undo.
- **F5, F6 (P2):** review form prefilled with 5 coral stars and 2 tags.

Owner decisions (2026-12-12): fix **everything** in order: correctness and trust first (F1, F18, F19, F20, F5, F6), then skills and onboarding (F2, F3, F21, F22), then the remaining P1/P2s (F4, F7-F17, F40), then all P3s, then polish and a fresh critique. **Backend change approved for F19:** hold a credit when a booking is made, release it on decline or cancel, and show it as held in the ledger.

### Round 4 progress (2026-12-12)
- **Done:** F1 (`2fa3d2c`, new `PATCH /sessions/:id/return/missed`), F5, F6, F18, F19, F20 (`3600648`, derived credit hold in `backend/src/common/credits/held-credits.ts`, `heldCredits` on users and the credits summary, `useDeferredCommit` Undo toast), F2, F3, F21, F22 (`3915919`), F4 (`2b15849`), F10 (`81ffa09`, `sessionTodoCounts` in `utils/logic.ts`), F15, F16, F39 (`db31812`, `sb-t-*` classes), F7, F8, F9 (`d04b57d`).
- **Backend changed:** run `cd backend; npm run build`, then restart `node dist/main`. No migration needed.
- **Also done:** F11 + F36 (`96ed235`, board renamed **Wanted**), F40 + F37 + F28 (`2922b8a`, three Profile groups; inbox titled Activity), F13 (`63f0f35`, appLanguage now ranks Explore), F14 (`333aea6`, `ListSectionHeader`), F17 (`e8632fc`, plain errors in `api/client.ts`), F12 (`3f65834`, `ChoiceChips`, docked Offer/Review).
- **All 41 round-4 findings done** (P3s in `1a7ec2c`, `6f4c02a`, `718fb9c`). Board is **Wanted**, Sessions segments are Requests / **Active** / Past, Profile has three groups, swap hints read "Wants your X · teaches your Y goal".
- **Before testing:** restart the backend (`dist/` is already built) so `/sessions/:id/return/missed` and `heldCredits` are live. Optionally run `cd backend; npm run prisma:repair` to remove the test messages (srgsrs, heloo, 1) from the demo Amina thread.
- **Next:** `/impeccable polish`, then a fresh `/impeccable critique frontend/src` (trend 17, 27, 27, 25).

## 10. Round 5: re-critique on 2026-12-12 (28/40, 28 findings)

Backend restarted on the new build, `prisma:repair` run (3 test messages removed), polish pass `8288d2f`. A dual-agent critique scored **28/40 (Good)**; the trend is 17, 27, 27, 25, 28. There are 0 P0, 1 P1, 9 P2 and 18 P3 findings. The full table is in `.impeccable/critique/2026-12-12T12-03-17Z__frontend-src.md`.

- **P1 F1:** the Report form preselects Harassment, and "Also block" defaults to on (`ProfileScreens.tsx` `alsoBlock` useState(true)).
- **P2:**
  - F2: chat "…" should open an action sheet, not the report form.
  - F3, F4: one credit sentence ("Booking holds 1 credit; it moves when the session is done"), and say "4 credits available", not "4 free".
  - F5: the Messages "Your sessions" title and body describe different halves of the swap.
  - F6: "teaches your X goal" reads awkwardly.
  - F7: hide the Explore Circles row while there are no circles.
  - F12: High Contrast removes all photos.
  - D1: tab badge `#E5484D` at `RootNavigator.tsx:791` and `Primitives.tsx:502` should be `#C8402F`.
  - D2: Edit Profile Done looks disabled but isn't (no `disabled`).
- **P3:**
  - F8: UK/US spelling. F9: casing.
  - F10: two hero chips say the same thing. F11: Activity has no New group.
  - F13: the dark-mode selected segment is barely visible.
  - F14: 7 vs 6 counts. F15: the "Online or in person" filter.
  - F16: the Offer step indicator sits under the button.
  - F17 swipe actions, F18 sort, F19 batch wrap-up.
  - F20: the reviewed /review route redirects silently.
  - F21: chat suggestions aren't state-aware.
  - F22: the dock covers the note at 1.4×.
  - F23: the High Contrast logo. F24: the hero title at 1.4×.
  - D3: placeholders at 3.3:1. D4: an unbalanced heading and a straggler word.

Owner decisions (2026-12-12, round 6): fix **everything** in order: trust and safety first (F1, F2, F3, F4, D1, D2), then High Contrast and large text, then Explore and efficiency, then the remaining P3s. Use **British English** everywhere (F8), including seeded listing copy via `prisma:repair` and `seed.ts`.

### Round 6 progress (28 of 28 done, all pushed)
- **Trust and safety:** F1, F3, F4, D1, D2 (`2c36036`): the report form starts blank (no reason, block off, Send disabled until a reason is picked); one credit sentence everywhere; Edit Profile Done uses `NavTextButton disabled`; badges use `#C8402F`.
- **F2** (`f2e425f`): the chat "…" opens `useActionMenu()` (new in `components/confirm.ts`) with View profile, Block (confirmed, `safetyApi.blockUser`) and Report….
- **High Contrast and large text:** F12, F13, F22, F23, F24 (`82ce986`):
  - HC keeps photos (SkillCard, mentor thumbnails, Skill Detail; the Explore hero shows its photo as a band above the text).
  - The HC logo's right half is outlined.
  - Dark `--sb-segment-thumb` is `#636366`.
  - The request form's bottom padding grows at large text, and the hero title clamps to 2 lines.
- **Explore:**
  - F7, F10, F14 (`2d23286`): one hero chip; the list count uses `rankedSkills.length`; the empty-Circles promo row was removed.
  - F15, F18 (`80af2f3`): `ExploreFiltersState.sort` ('match' | 'rating' | 'newest') with "Sort by" in Filters. The Format filter is Online / In person only (the backend already includes BOTH listings in either).
- **Copy and CSS:** F5, F6, F9, F16, F20, F21, D3, D4 (`e49b4b0`):
  - Hints read "Wants your X · you want Y".
  - Messages "Your sessions" rows title the half the prompt describes.
  - Chat shows `AFTER_SESSION_CHIPS` once a session is over.
  - The review redirect toasts "You already reviewed this session".
  - The Offer step indicator sits above the button.
  - Placeholders use the secondary ink; `p { text-wrap: pretty }` and `h1–h3 { text-wrap: balance }`.
- **F8** (`ffc45d2`): British English, including demo data. The listing is now "Calm Watercolour Botanicals from Home"; `prisma:repair` renames existing rows first, and it has already been run on the local database.
- **F11** (done): Activity (`NotificationsScreen`) shows a "New" group first: rows that were unread when you arrived, with their dot and semibold title. Opening the screen marks everything read on the server (`markAllRead`), so the badge clears, but the rows stay under "New" until you leave; the next visit files them by age. "Read All" is gone. Checked in headless Chrome.
- **F17** (done): `components/SwipeRow.tsx`, a pointer-event swipe row (not `IonItemSliding`, which needs `IonItem` markup and fights the card styling). Vertical drags still scroll (`touch-action: pan-y`); one row is open at a time; a tap outside or on the row closes it; the buttons are `inert` while hidden.
  - Messages: swipe right for **Read / Unread**; a long swipe runs it. Backend `PATCH /messages/thread/:otherUserId/read` (`{ read: true }` clears the thread; `false` flags their latest message, 400 if they never wrote). The chat "…" menu has the same **Mark as Unread** and then goes back, because the open thread's polling would read it again.
  - Sessions cards: swipe left for **Message** plus **Decline** (a request for you) or **Cancel** (your pending request, or a confirmed session that hasn't started); swipe right for **Done** (wrap-up; a long swipe runs it through the Undo toast), **Accept** or **Review**. Every swipe action is also a button on the card or on Session Detail.
- **F19** (done): "Review all" beside the Needs wrap-up heading when 3 or more (`BATCH_WRAP_UP_MIN`). It opens `WrapUpAllSheet`: one Didn't happen / It happened pair per session, **nothing preselected**, Done dims until one is answered, and anything skipped stays put. Didn't happen confirms first (partners are notified); It happened commits as one batch behind a single Undo toast.
- **Checked in headless Chrome:** Messages swipe, long swipe, vertical scroll, tab badge; Sessions swipe, one-open-at-a-time, High Contrast; the batch sheet and Undo (tested with the threshold lowered; the session stayed ACCEPTED). The backend was rebuilt and restarted for the new endpoint.
- **Not visually checked yet:** the round-6 commits after `82ce986` passed type-check only. Check them in headless Chrome.
- **Polish pass (done):** swept 20 screens in Light, Dark, High Contrast and 1.4× text (the sweep picks Larger on the Display screen, since the server copy of `textScale` overrides localStorage).
  - Skill Detail: the content pads by the dock's measured height (`ResizeObserver`), so the last review clears the dock at every text size.
  - One badge medal: `components/BadgeMedal.tsx` (with `badgeIcon`) is used by Skill Credits and Mentor Profile, so both show the badge's own icon and the same High Contrast fill.
  - Safety & Privacy is inset-grouped like Edit Profile: a checkmark list of reasons (still nothing preselected), Details, an "Also block" row with a footnote, then Blocked and Staying safe; the `✓` glyph became an icon.
  - `OfflineBanner`'s default message no longer promises saved data.
  - Testing gotchas: Git Bash rewrites `/route` arguments into Windows paths (set `MSYS_NO_PATHCONV=1`); contact sheets at DPR 1 can make dark ink on teal look white, so check contrast at DPR 2; edits made with `sed -i` can be missed by Vite's watcher (rewrite the file to trigger a reload).
- **Then:** a fresh `/impeccable critique frontend/src` with two isolated sub-agents.
