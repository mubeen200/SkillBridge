# Master Prompt for Google AI Studio — SkillBridge Mobile Frontend

> **How to use:**
> 1. Attach/upload **`DESIGN.md`**, **`API_CONTRACT.md`**, and your **Google Stitch screen exports/screenshots** in Google AI Studio.
> 2. Copy and paste the entire prompt below into Google AI Studio.
> 3. Save the generated project into `D:\mubeen\HCI_lab_project\mobile\`.

---

## Copy-Paste Prompt

```text
You are an expert React Native (Expo + TypeScript) mobile engineer and inclusive HCI UI specialist.
Build the complete mobile frontend for **SkillBridge** — a Community Skill-Sharing and Learning Platform — strictly following the attached **DESIGN.md**, **API_CONTRACT.md**, and **Google Stitch UI screens**.

### 1. Tech Stack & Project Structure
- Framework: **React Native (Expo SDK 52+) with TypeScript**.
- Navigation: `@react-navigation/native`, `@react-navigation/native-stack`, and `@react-navigation/bottom-tabs` (4 bottom tabs: Explore, Sessions, Messages, Profile — every tab MUST have both an icon and a clear text label).
- State & Storage: React Context (`AuthContext`, `AccessibilityThemeContext`) + `@react-native-async-storage/async-storage` for persisting the JWT `accessToken` and accessibility settings.
- Icons: `@expo/vector-icons` (`Ionicons` or `Feather`).
- Clean folder structure ready to run via `npx expo start`:
  - `src/api/client.ts` (centralized fetch/axios client with `API_BASE_URL` constant defaulting to `http://localhost:3000/api` and automatic `Authorization: Bearer <token>` header)
  - `src/api/endpoints.ts` (typed functions matching every endpoint in `API_CONTRACT.md`)
  - `src/theme/tokens.ts` (exact colors, typography, radii from `DESIGN.md`, including Default Light Theme AND High-Contrast WCAG AAA Theme)
  - `src/context/AccessibilityContext.tsx` (manages `highContrast`, `textScale`: `1.0 | 1.2 | 1.4`, `reduceMotion`, `appLanguage`, `defaultCommPrefs`, and syncs changes to `PATCH /api/users/me/accessibility`)
  - `src/context/AuthContext.tsx` (login, register, logout, current user, demo credentials hint: `mubeen@skillbridge.app` / `SkillBridge123`)
  - `src/components/` (reusable `AppText` that auto-scales with `textScale`, `AppButton` with min `48px` height, `StatusBadge` with color + icon + text, `SkillCard`, `EmptyState`, `OfflineBanner`)
  - `src/navigation/RootNavigator.tsx`
  - `src/screens/` (organized by `auth/`, `explore/`, `sessions/`, `messages/`, `profile/`)

### 2. Strict Anti-AI-Slop Visual Rules (From DESIGN.md)
- Match the attached Stitch screens & `DESIGN.md` tokens faithfully:
  - Canvas background: Warm Alabaster `#FAF8F5`
  - Cards/surfaces: `#FFFFFF` with crisp `1px` border `#E6E1D8`, `12px` radius (NO heavy drop shadows, NO nested cards inside cards, NO glassmorphism)
  - Primary: Deep Forest Teal `#115E59` (soft tint `#E6F4F1`)
  - Accent: Warm Terracotta `#C2593F`
  - Text: Warm Charcoal `#1C1917` (primary), `#57534E` (secondary)
  - **STRICTLY NO purple/blue gradients, NO neon accents, NO gradient text.**
- **Live High-Contrast & Large Text Accessibility Mode:**
  - When `highContrast` is toggled ON in Accessibility Settings, EVERY screen must switch immediately to `#FFFFFF` background, `#000000` ink, bold `2px` `#1C1917` borders, and `#0B4642` primary buttons (matching Screen 28).
  - When `textScale` is set to `1.2` or `1.4`, EVERY text element scales cleanly without clipping or overlapping.
- Every interactive button/row must have `minHeight: 48` and proper `accessibilityLabel` + `accessibilityRole`.
- Status badges MUST always show **icon + text** (`⏱ Pending`, `✓ Accepted`, `✓ Completed`, `✕ Declined`) — never color alone.

### 3. Real Backend API Integration (From API_CONTRACT.md)
- Wire EVERY screen to the real REST endpoints defined in `API_CONTRACT.md` (do NOT hardcode mock lists where a real endpoint exists):
  - **Auth:** `POST /auth/login`, `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`
  - **Users & Accessibility:** `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/accessibility`, `GET /users/me/credits`, `GET /users/:id`
  - **Skills & Bookmarks:** `GET /skills` (with query params `search`, `category`, `mode`, `level`, `language`, `accessibilityTag`), `GET /skills/:id`, `POST /skills`, `PATCH /skills/:id`, `POST /skills/:id/bookmark`, `GET /skills/bookmarks/me`
  - **Community Requests:** `GET /requests`, `POST /requests`, `PATCH /requests/:id/status`
  - **Sessions:** `POST /sessions`, `GET /sessions?status=...`, `GET /sessions/:id`, `PATCH /sessions/:id/accept`, `PATCH /sessions/:id/decline`, `PATCH /sessions/:id/reschedule`, `PATCH /sessions/:id/complete`, `PATCH /sessions/:id/cancel`
  - **Messages:** `GET /messages/inbox`, `GET /messages/thread/:otherUserId`, `POST /messages`
  - **Reviews:** `POST /reviews`, `GET /reviews/mentor/:mentorId`
  - **Notifications:** `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`
  - **Safety:** `POST /safety/report`, `GET /safety/blocks`, `POST /safety/blocks/:targetUserId`, `DELETE /safety/blocks/:targetUserId`
- Use exact enum strings from `API_CONTRACT.md`:
  - `SkillLevel`: `"BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS"`
  - `SessionMode`: `"ONLINE" | "IN_PERSON" | "BOTH"`
  - `SessionStatus`: `"PENDING" | "ACCEPTED" | "DECLINED" | "COMPLETED" | "CANCELLED"`
- Include clean loading indicators, empty states, and a graceful offline/error banner with a **Retry** button on API failure.

### 4. All Screens to Implement (Screens 0–31 from DESIGN.md)
Implement complete, navigable screens covering:
- **Auth & Onboarding:** Splash/Loading (0), Sign In (1), Sign Up (6), Forgot/Reset Password (26), Guided Onboarding Step 1 (2) & Step 2 (7)
- **Explore & Discovery:** Explore Home Feed (3 — adapts live to High-Contrast/Large Text for 28), Inclusive Filter Modal (4), Active Search & Results (8), Skill Detail (5), Public Mentor Profile (9), Community Skill Requests (27)
- **Booking & Sessions:** Request Session / Propose Swap (10), Request Sent Confirmation (11), My Sessions Pending/Upcoming/Completed + Empty/Offline state (14, 15, 30), Session Detail (16), Reschedule Session (29), Leave a Review (17)
- **Offer a Skill:** Create Skill Listing Step 1 (12) & Step 2 (13)
- **Messaging & Notifications:** Messages Inbox (18), In-App Chat Thread (19), Notifications Feed (20)
- **Profile, Accessibility & Safety:** Saved Skills (21), My Profile (22), Edit Profile & Manage Listings (23), Accessibility & Display Settings with Live Preview Card (24), Safety / Report & Block (25), Skill Credits & Community Badges (31)

Ensure all TypeScript types are clean, there are zero unused/broken imports, and the app runs cleanly with `npx expo start`.
```
