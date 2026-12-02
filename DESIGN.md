# SkillBridge — Design System & Anti-AI-Slop Guide

> Inspired by `impeccable.style` principles: intentional human craft, disciplined tokens, clear hierarchy, and zero generic AI clichés.

---

## 1. Anti-AI-Slop Rules (Strict Guardrails)
Apply these rules in **Google Stitch prompts**, **Figma cleanup**, and **React Native code**:
- **NO purple-to-blue or neon gradients** anywhere (no gradient text, no glowing dark-mode backgrounds).
- **NO glassmorphism** (no frosted translucent cards or blurry overlays used as decoration).
- **NO "cardocalypse"** (never nest cards inside cards; use whitespace, hairline dividers, and clear spacing to separate content).
- **NO generic Inter-only sterile gray SaaS look** — use an editorial, warm, human community aesthetic.
- **NO icon-only ambiguity** — every navigation tab and status badge pairs an icon with a clear text label (crucial for accessibility & older/low-literacy users).
- **NO cluttered hero banners or fake KPI metric grids** on mobile screens.
- **YES to breathing room** — generous padding (`16px`–`20px` screen margins), minimum `48×48px` touch targets, and WCAG AA+ color contrast (`>= 4.5:1`).

---

## 2. Visual Direction: "iOS Porcelain" + Warm Obsidian Dark + WCAG AAA Contrast
SkillBridge pairs crisp, calm **iOS Porcelain** surfaces with deep teal and coral accents so community skill listings feel tactile, modern, and effortless to scan across Light, Dark, and High-Contrast modes.

### Color Tokens (Default Light Theme — iOS Porcelain)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `bg.canvas` | `#F5F6F8` | Crisp porcelain screen background |
| `bg.surface` | `#FFFFFF` | Primary cards, modals, elevated controls |
| `bg.subtle` | `#ECEEF2` | Soft-filled inputs, unselected chips, received chat bubbles |
| `border.hairline` | `rgba(15, 23, 42, 0.08)` | Subtle `1px` structural hairline borders |
| `ink.primary` | `#0F172A` | Deep slate headings & primary body text |
| `ink.secondary` | `#64748B` | Metadata, subtitles, timestamps |
| `brand.primary` | `#0A6C67` | Deep forest teal — primary buttons, active tabs, links |
| `brand.primarySoft` | `#E6F5F3` | Soft teal tint for selected chips & subtle highlights |
| `brand.accent` | `#E45745` | Coral terracotta — "Propose Swap" highlight, mentor badges |
| `status.success` | `#15803D` | Accepted / Completed (always paired with `✓` icon + text) |
| `status.warning` | `#B45309` | Pending (always paired with `⏱` icon + text) |
| `status.danger` | `#DC2626` | Declined / Cancel / Report (always paired with `✕` icon + text) |

### Dark Theme (Warm Obsidian)
- `bg.canvas`: `#0D0F0E`, `bg.surface`: `#161918`, `bg.subtle`: `#202523`, `border.hairline`: `rgba(255, 255, 255, 0.09)`, `ink.primary`: `#F8FAFC`, `ink.secondary`: `#94A3B8`, `brand.primary`: `#14B8A6`, `brand.accent`: `#F06A57`.

### High-Contrast Accessibility Theme (In-App Toggle — WCAG AAA)
- `bg.canvas`: `#FFFFFF`, `bg.surface`: `#FFFFFF`, `border.hairline`: `#000000` (`2px`), `ink.primary`: `#000000`, `brand.primary`: `#0B4642` (contrast > 10:1), zero shadows or blur.

### Typography
- **Brand Wordmark:** `Fraunces` (semi-bold, warm editorial personality)
- **Headings & UI:** `Plus Jakarta Sans` (Regular 400, Medium 500, SemiBold 600, Bold 700)
- **Scale:**
  - Screen Title: `24px` Bold
  - Section Header: `18px` SemiBold
  - Card Title: `16px` SemiBold
  - Body: `15px` Regular (`1.45` line-height)
  - Caption / Meta: `13px` Medium (never smaller than `12px`)
- **Large Text Accessibility Mode:** Scales all typography by `1.0x`, `1.2x`, or `1.4x`.

### Layout & Components
- **Mobile Frame:** `390 × 844` (standard mobile viewport)
- **Corner Radius:** `20px` for cards, `14px` for inputs, `999px` (pill) for chips & primary buttons (`10px` in High-Contrast mode)
- **Elevation:** Soft hairline border + subtle Porcelain card shadow (disabled in High-Contrast mode)
- **Bottom Navigation Bar (4 Tabs, Icons + Labels):**
  1. **Explore** (Home Feed & Discovery)
  2. **Sessions** (Pending, Upcoming, Completed)
  3. **Messages** (In-app text chat)
  4. **Profile** (My Skills, Reviews, Accessibility Settings)

---

## 3. Complete Screen List (32 Screens: Screen 0 + Screens 1–31)

| # | Screen Name | Purpose & HCI Highlight |
| :--- | :--- | :--- |
| 0 | **Initial Loading / Splash Screen** | App logo, wordmark, calm loading indicator on warm alabaster |
| 1 | **Welcome & Sign In** | Calm entry, clear value proposition, high-contrast inputs, large touch targets |
| 2 | **Guided Onboarding (Step 1 of 2)** | Pick "Skills I Can Teach" + Spoken Languages via tappable chips |
| 3 | **Explore (Home Feed)** | Search bar, category chips, filter trigger, clean mentor skill cards |
| 4 | **Inclusive Filter Modal / Bottom Sheet** | Mode, Skill Level, Language, Communication & Accessibility filters |
| 5 | **Skill Detail** | Full skill breakdown, mentor strip, tags, reviews, sticky "Propose Swap" / "Request Session" |
| 6 | **Sign Up / Create Account** | Clean registration with inline password checklist & safety guidelines checkbox |
| 7 | **Guided Onboarding (Step 2 of 2)** | Pick "Skills I Want to Learn" & preferred communication/accessibility modes |
| 8 | **Active Search & Results** | Live search query, quick-filter chips, result count, "Request a skill" fallback |
| 9 | **Public Mentor Profile** | Mentor bio, stats, languages, offered skills, community reviews, message CTA |
| 10 | **Request Session / Propose Swap** | Structured date & time-slot picker, Learn vs. 1-on-1 Swap toggle, accessibility note |
| 11 | **Request Sent Confirmation** | Clear system feedback state with summary & next steps |
| 12 | **Create Skill Listing (Step 1 of 2)** | Title, category, level, description, duration |
| 13 | **Create Skill Listing (Step 2 of 2)** | Online/In-Person mode, languages, accessibility tags, weekly availability |
| 14 | **My Sessions — Pending Requests** | Incoming & outgoing pending requests with `⏱` status badges & Accept/Decline actions |
| 15 | **My Sessions — Upcoming & Completed** | Confirmed upcoming sessions + recently completed with "Leave a Review" CTA |
| 16 | **Session Detail & Reschedule** | Booked session details, prep/accessibility notes, mark complete, reschedule/cancel |
| 17 | **Leave a Rating & Review** | 5-star selector, positive tags ("Patient Teacher", "Accessible Pace"), written review |
| 18 | **Messages (Inbox)** | Conversation list with skill context pills, unread counts, search |
| 19 | **In-App Chat Thread** | 1-on-1 text chat, pinned session banner, safety menu (100% visual/text coordination) |
| 20 | **Notifications & Activity Feed** | Requests, acceptances, reminders, reviews grouped by Today / Earlier |
| 21 | **Saved / Bookmarked Skills** | Saved listings to revisit later |
| 22 | **My Profile (Overview & My Skills)** | Bio, stats, Teach/Learn skills, navigation to Saved, Listings, Accessibility, Safety |
| 23 | **Edit Profile & Manage My Listings** | Update bio/languages and toggle Active/Paused on offered skill listings |
| 24 | **Accessibility & Display Settings** | Live preview card + High-Contrast Mode, Text Size (`1x/1.2x/1.4x`), Reduce Motion, Languages |
| 25 | **Safety, Report & Block** | Private report reasons, optional block toggle, Community Safety Tips |
| 26 | **Forgot / Reset Password** | Auth error-recovery flow with inline confirmation feedback |
| 27 | **Community Skill Requests** | Two-way board where learners post skills they want to learn & mentors offer to teach |
| 28 | **Explore — High-Contrast & Large Text Mode** | Visual proof of WCAG AAA High-Contrast + `1.4x` Large Text theme |
| 29 | **Reschedule Session** | Old time → new date/time picker + optional note for graceful schedule changes |
| 30 | **Empty State & Offline Error Recovery** | Graceful empty sessions state + offline banner with Retry action |
| 31 | **Skill Credits & Community Badges** | Teach/learn credit balance, inclusive community badges, and credit history |
