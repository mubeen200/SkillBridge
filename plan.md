# SkillBridge — Backend, Database & API Integration Plan

This plan covers designing the **Prisma Database Schema**, scaffolding the **NestJS Backend**, and generating **`API_CONTRACT.md`** so the frontend built in **Google AI Studio** connects seamlessly.

---

## 1. Repository Structure
```text
HCI_lab_project/
├── PROJECT_CONTEXT.md      # Project overview, HCI goals, role division
├── DESIGN.md               # Anti-AI-slop tokens & 32-screen checklist
├── STITCH_PROMPTS.md       # Google Stitch prompts (Screens 0–31)
├── plan.md                 # This implementation plan
├── API_CONTRACT.md         # Complete REST API reference for Google AI Studio
└── backend/                # NestJS (TypeScript) + Prisma ORM
    ├── prisma/
    │   ├── schema.prisma   # Relational database models
    │   └── seed.ts         # Realistic inclusive demo data (mentors, skills, sessions)
    ├── src/
    │   ├── main.ts         # App bootstrap, CORS, ValidationPipe, Swagger (/api/docs)
    │   ├── app.module.ts
    │   ├── prisma/         # PrismaService (global DB provider)
    │   ├── auth/           # Register, Login, Forgot/Reset Password, JWT Guard
    │   ├── users/          # Profile, Onboarding, Accessibility Settings, Credits & Badges
    │   ├── skills/         # Skill Listings CRUD, Search/Filter, Bookmarks
    │   ├── requests/       # Community Skill Requests ("Ask the Community")
    │   ├── sessions/       # Book/Swap, Accept/Decline, Reschedule, Complete, Cancel
    │   ├── messages/       # Conversations Inbox & 1-on-1 Chat Threads
    │   ├── reviews/        # Ratings, Positive Tags & Written Reviews
    │   ├── notifications/  # Activity Feed & Mark-as-Read
    │   └── safety/         # Report User/Listing & Block/Unblock
    ├── .env.example
    └── package.json
```

---

## 2. Database Choice & Strategy
- **ORM:** **Prisma ORM** (with **Prisma Studio** for live visual DB inspection during lab demos).
- **Database Engine:** **PostgreSQL** (`provider = "postgresql"` in `schema.prisma`), leveraging native `String[]` arrays (for languages, skill tags, accessibility tags) and PostgreSQL `enum`s for strict data integrity. Works with local PostgreSQL or any hosted Postgres (Neon / Supabase).

---

## 3. Prisma Database Schema Plan (12 Models — Covering All 32 Screens)

| Model | Purpose | Screens Supported |
| :--- | :--- | :--- |
| `User` | Core account (`id`, `email`, `passwordHash`, `fullName`, `bio`, `avatarUrl`, `city`, `isVerified`, `skillCredits`, `languages`, `teachSkills`, `learnSkills`, accessibility settings: `highContrast`, `textScale`, `reduceMotion`, `appLanguage`, `defaultCommPrefs`) | 1, 2, 6, 7, 9, 22, 23, 24, 26, 31 |
| `PasswordResetToken` | Secure token + expiry for Forgot/Reset Password flow | 26 |
| `SkillListing` | Offered skill (`title`, `category`, `level`, `description`, `mode`, `durationMins`, `languages`, `accessibilityTags`, `availability`, `isActive`, `mentorId`) | 3, 4, 5, 8, 12, 13, 23, 28 |
| `Bookmark` | Saved skills (`userId`, `skillListingId`) with unique composite key | 5, 21 |
| `CommunityRequest` | Two-way "Ask the Community" skill requests (`learnerId`, `wantedSkill`, `offeredSwapSkill`, `mode`, `languages`, `accessibilityNeeds`, `status`) | 8, 27 |
| `Session` | Booked / Swap sessions (`skillListingId`, `mentorId`, `learnerId`, `isSwap`, `offeredSwapTitle`, `scheduledAt`, `status`: `PENDING`/`ACCEPTED`/`DECLINED`/`COMPLETED`/`CANCELLED`, `note`, `rescheduleNote`) | 10, 11, 14, 15, 16, 29, 30 |
| `Message` | 1-on-1 text chat linked to a `Session` or direct pair (`senderId`, `receiverId`, `sessionId`, `body`, `isRead`, `createdAt`) | 18, 19 |
| `Review` | Post-session rating (`sessionId`, `reviewerId`, `mentorId`, `rating` 1–5, `tags`, `comment`) | 5, 9, 17 |
| `Notification` | Activity feed (`userId`, `type`, `title`, `body`, `referenceId`, `isRead`, `createdAt`) | 20 |
| `CreditTransaction` | Skill credit ledger (`userId`, `sessionId`, `delta`: `+1`/`-1`, `reason`, `createdAt`) | 31 |
| `UserBadge` | Earned inclusive badges (`userId`, `badgeKey`, `title`, `description`, `earnedAt`) | 31 |
| `Report` & `Block` | Safety controls (`reporterId`, `reportedUserId`, `reason`, `details`) and blocked user pairs (`blockerId`, `blockedId`) | 9, 19, 25 |

---

## 4. NestJS Backend Architecture & Standards
- **Validation:** Global `ValidationPipe` (`whitelist: true`, `transform: true`) with `class-validator` DTOs on every endpoint.
- **Authentication:** JWT Bearer tokens (`@nestjs/jwt` + `passport-jwt`) with `@UseGuards(JwtAuthGuard)` on protected routes and `@CurrentUser()` decorator.
- **API Documentation:** Auto-generated **Swagger UI** at `http://localhost:3000/api/docs` (great for testing & instructor demos).
- **CORS:** Enabled cleanly so Expo Go / Google AI Studio web & mobile previews can call the API without CORS errors.
- **Consistent Response & Error Format:** Standard JSON responses and NestJS HTTP exceptions (`400`, `401`, `403`, `404`, `409`).
- **Business Logic Highlights:**
  - Completing a session automatically awards `+1` Skill Credit to the mentor (`CreditTransaction`) and updates badges (e.g., *First Swap*, *Accessible Mentor*).
  - Creating/accepting/rescheduling a session automatically creates a `Notification` for the other user.
  - Blocking a user filters them out of Explore listings and prevents messaging.

---

## 5. `API_CONTRACT.md` (For Google AI Studio Integration)
Once the backend is scaffolded, we will generate `API_CONTRACT.md` containing:
- Base URL & Auth header format (`Authorization: Bearer <token>`)
- Every REST endpoint grouped by module (method, path, query params, request body JSON, response JSON)
- Example TypeScript interfaces matching the Prisma models
- Clear mapping showing **which endpoint powers each of the 32 screens**

---

## 6. Execution Steps
1. **Scaffold NestJS project** inside `backend/` with TypeScript, Prisma, Swagger, JWT, and `class-validator`.
2. **Write `prisma/schema.prisma`**, run initial migration, and generate Prisma Client.
3. **Create `prisma/seed.ts`** with realistic diverse personas (matching our HCI inclusive personas: e.g., Amina Tariq — Deaf/Captioned UI mentor, Bilal Khan — Music/Guitar mentor, Sara Malik — Urdu Calligraphy mentor, Mubeen Ahmed — CS student) and seed the database.
4. **Implement NestJS Modules** (`auth`, `users`, `skills`, `requests`, `sessions`, `messages`, `reviews`, `notifications`, `safety`).
5. **Write `API_CONTRACT.md`** for Google AI Studio frontend integration.
6. **Verify Everything:** Build check (`npm run build`), start server, verify Swagger UI (`/api/docs`), and run end-to-end API smoke tests (register → login → explore with accessibility filters → book swap → accept → chat → complete → review → check credits).
