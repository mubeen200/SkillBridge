# SkillBridge — Project Context & Specification

## 1. Project Overview
- **Project Name:** SkillBridge
- **Type:** Mobile Application (HCI Semester Lab Project)
- **Topic:** Community Skill-Sharing and Learning Platform
- **Repository:** `https://github.com/mubeen200/SkillBridge.git`
- **Local Workspace:** `D:\mubeen\HCI_lab_project`

### Core Concept
SkillBridge is a peer-to-peer mobile app where community members **teach skills they know** and **learn skills they want**, either through direct 1-on-1 skill swaps or community learning sessions.

---

## 2. Instructor / Course Requirements & Finalized Tech Stack
- **Mobile Frontend:** React Native (Expo + TypeScript) — **UI code to be built using Google AI Studio** (aligned with Figma/Stitch designs & `DESIGN.md`)
- **Backend:** NestJS (TypeScript) — **built & managed here**; modular REST API (`auth`, `users`, `skills`, `sessions`, `messages`, `reviews`) + Swagger API docs
- **Database:** PostgreSQL (or SQLite for local dev) with Prisma ORM (+ Prisma Studio for visual DB inspection) — **designed & managed here**
- **UI Design Workflow:** Generate anti-AI-slop mobile screens in **Google Stitch** using `DESIGN.md` & `STITCH_PROMPTS.md` → **Export to Figma** (`390 × 844` frames, polish & wire interactive prototype) → Build frontend in **Google AI Studio** → Integrate with NestJS backend.
- **Anti-AI-Slop Standard:** Follow `DESIGN.md` (inspired by `impeccable.style` principles: intentional human palette, real typographic hierarchy, no purple gradients, no glassmorphism, no cards-inside-cards, strict WCAG contrast).

### Role Division (Important)
- **Google Stitch + Figma:** Visual UI screens & interactive Figma prototype
- **Google AI Studio:** Frontend UI coding
- **Assistant (Here):** Backend (NestJS), Database (Prisma), Overall Integration (API contracts, auth, connecting frontend ↔ backend), and Architecture/HCI Design Decisions

---

## 3. Planned Features

### Core Features (MVP)
1. **Onboarding & Skill Profile**
   - Sign up / Log in
   - Step-by-step onboarding to select **Skills I Can Teach** (with proficiency level) and **Skills I Want to Learn**
   - User profile displaying bio, offered skills, languages, ratings, and completed sessions
2. **Home Feed & Skill Discovery**
   - Personalized feed matching learners with relevant mentors
   - Search bar and category chips (e.g., Coding, Design, Languages, Music, Cooking, Photography)
   - Filters: Online vs. In-Person, Skill Level, Language, Communication Mode
3. **Create & View Skill Listings**
   - Post a skill offering (title, description, category, duration, mode, availability, language, communication accessibility tags)
   - Detailed skill view with mentor info and past reviews
4. **Session / Skill-Swap Requests & Schedule**
   - Request a session or propose a 1-on-1 skill swap with a structured date/time picker and short note
   - Accept / Decline workflow for mentors
   - "My Sessions" tracker (*Pending*, *Upcoming*, *Completed*)
5. **In-App Messaging / Chat**
   - Text-based chat between learner and mentor to coordinate details and share resources
6. **Ratings, Reviews & Trust**
   - Post-session star ratings and written reviews to build community trust
   - Basic safety controls (Report / Block)

### Optional / Nice-to-Have Features (If Time Permits)
- Skill Credits / Points system (earn by teaching, spend to learn)
- Saved / Bookmarked skills
- In-app notifications

---

## 4. HCI & Interaction Design Goals
How SkillBridge improves Human-Computer Interaction:
- **Reduced Cognitive Load:** Smart skill matching, progressive disclosure, clean cards, and category filters instead of cluttered feeds.
- **Visibility of System Status (Nielsen's Heuristic #1):** Clear status badges (*Pending*, *Accepted*, *Completed*), confirmation toasts, and unread message indicators.
- **Clear Mental Model & Affordances (Norman's Principles):** Familiar mobile navigation patterns, obvious primary actions, zero-tutorial learnability.
- **Error Prevention & Recovery:** Structured date/time pickers, dropdowns, confirmation dialogs, and easy edit/cancel flows.
- **Trust & Social Signaling:** Ratings, completed session counts, and reviews surfaced clearly in the UI.
- **Mobile Ergonomics:** Thumb-friendly bottom navigation and clear visual hierarchy.

---

## 5. Inclusive & Universal Design (Supporting Minority / Underserved Groups)
SkillBridge intentionally supports diverse user groups beyond the "average" user:
1. **Visually Impaired & Color-Blind Users:**
   - Never rely on color alone (always combine color + icon + text label)
   - In-app Accessibility Settings (**Larger Text** and **High-Contrast Mode**)
   - Proper screen-reader semantic labels on interactive elements
2. **Deaf & Hard-of-Hearing Users:**
   - Communication mode tags on listings (*Text-Chat Friendly*, *Captioned Video*, *Sign Language*)
   - 100% text/visual booking and coordination (no voice calls required)
3. **Older Adults & Low Digital-Literacy Users:**
   - Large tap targets (minimum 48×48 px), icons always paired with text labels, plain language
   - Short step-by-step onboarding instead of dense forms
4. **Linguistic Minorities / Non-Native Speakers:**
   - Language tags on profiles/listings and language filter in discovery
5. **Users with Limited Mobility & Neurodivergent Users (ADHD / Dyslexia):**
   - Online / Remote-only filter for learning and teaching from home
   - Calm, predictable layout with generous whitespace and no distracting animations
6. **Safety & Inclusion for Women / Underrepresented Groups:**
   - Online vs. public in-person tags, community reviews, and Report / Block options

---

## 6. Pending Decisions (Next Steps)
- [x] Choose **Tech Stack** (React Native Expo + NestJS + PostgreSQL with Prisma + Google Stitch → Figma)
- [x] Define **Design System & Anti-AI-Slop Rules** (`DESIGN.md`)
- [x] List exact **Figma Screens & Stitch Prompts** (`STITCH_PROMPTS.md` — 32 screens: Screen 0–31)
- [x] Design **Database Schema** (`backend/prisma/schema.prisma`) & **Seed Script** (`backend/prisma/seed.ts`)
- [x] Scaffold **NestJS Backend** (`backend/` — 9 modules + Swagger `/api/docs`) & **`API_CONTRACT.md`**
- [x] Connect PostgreSQL (`docker-compose.yml`), run `prisma migrate dev` & `prisma:seed`, verify live API & Swagger `/api/docs`
- [ ] Finish generating screens in Google Stitch & export to Figma
- [x] Build frontend in Google AI Studio using `DESIGN.md` & `API_CONTRACT.md`, then integrate with NestJS backend (`frontend/` Vite proxy → NestJS `:4000` → PostgreSQL `:5433`)
- [x] Ship Releases A–D: Warm Obsidian Dark Mode, animated iOS switches, native Share sheet, 3-slide Welcome & Guest Browse, Live Mutual-Swap Match Engine, Community Circles (`Workshop` table), Chat Icebreakers, Calendar `.ics` export, Milestone Celebrations, and Capacitor iOS/Android native packaging (`@capacitor/haptics` + `@capacitor/status-bar`)
