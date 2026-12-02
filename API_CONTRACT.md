# SkillBridge — REST API Contract (For Google AI Studio Frontend Integration)

> Paste or reference this file in **Google AI Studio** when building the React Native (Expo) frontend so every screen connects cleanly to our **NestJS + PostgreSQL (Prisma)** backend.

---

## 1. Base URL & Authentication
- **Base URL (Local Dev):** `http://localhost:4000/api`
  *(Vite dev & preview proxy `/api` → `http://localhost:4000`; on native Capacitor builds set `VITE_API_BASE_URL` to your LAN IP or deployed URL, e.g., `http://192.168.x.x:4000/api`)*
- **Swagger Interactive Docs:** `http://localhost:4000/api/docs`
- **Auth Header (for protected routes):**
  ```http
  Authorization: Bearer <accessToken>
  ```
- **Demo Seed Account:** `mubeen@skillbridge.app` / `SkillBridge123`

---

## 2. Enums (Exact Values Expected by PostgreSQL / NestJS)
- `SkillLevel`: `"BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS"`
- `SessionMode`: `"ONLINE" | "IN_PERSON" | "BOTH"`
- `SessionStatus`: `"PENDING" | "ACCEPTED" | "DECLINED" | "COMPLETED" | "CANCELLED"`
- `RequestStatus`: `"OPEN" | "MATCHED" | "CLOSED"`

---

## 3. Endpoints by Module (Mapped to All 32 Screens)

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/auth/register` | Public | 6 | `{ fullName, email, password, city? }` → `{ accessToken, user }` |
| `POST` | `/auth/login` | Public | 1 | `{ email, password }` → `{ accessToken, user }` |
| `POST` | `/auth/forgot-password` | Public | 26 | `{ email }` → `{ message, devResetToken? }` |
| `POST` | `/auth/reset-password` | Public | 26 | `{ token, newPassword }` → `{ message }` |

### Users & Accessibility (`/api/users`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/users/me` | JWT | 22 | Returns logged-in user, `skillListings`, `badges`, `stats` |
| `PATCH` | `/users/me` | JWT | 2, 7, 23 | `{ fullName?, bio?, avatarUrl?, city?, languages?, teachSkills?, learnSkills? }` |
| `PATCH` | `/users/me/accessibility` | JWT | 24, 28 | `{ highContrast?, textScale?, reduceMotion?, appLanguage?, defaultCommPrefs? }` |
| `GET` | `/users/me/credits` | JWT | 31 | Returns `{ availableCredits, totalEarned, totalSpent, badges, history }` |
| `GET` | `/users/:id` | Public / Optional JWT | 9 | Public mentor profile (`user` without private fields, `listings`, `reviews`, `badges`; respects mutual blocks) |

### Skills & Bookmarks (`/api/skills`)
| Method | Endpoint | Auth | Screens | Request Body / Query Params |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/skills` | Public | 3, 4, 8, 28 | Query: `?search=&category=&mode=&level=&language=&accessibilityTag=` |
| `GET` | `/skills/:id` | Public | 5 | Full skill detail with mentor bio, rating & recent reviews |
| `POST` | `/skills` | JWT | 12, 13 | `{ title, category, level?, description, mode?, durationMins?, languages?, accessibilityTags?, availabilityDays?, availabilityTime? }` |
| `PATCH` | `/skills/:id` | JWT | 23 | Partial update including `{ isActive: true/false }` to pause/resume |
| `DELETE` | `/skills/:id` | JWT | 23 | Deletes your skill listing |
| `POST` | `/skills/:id/bookmark` | JWT | 5, 21 | Toggles bookmark → `{ bookmarked: boolean }` |
| `GET` | `/skills/bookmarks/me` | JWT | 21 | Returns list of current user's saved skill listings |

### Community Requests (`/api/requests`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/requests` | Public / Optional JWT | 27 | Lists open community skill requests (excludes blocked users) |
| `POST` | `/requests` | JWT | 27 | `{ wantedSkill, category?, offeredSwapSkill?, mode?, languages?, accessibilityNeeds?, notes? }` |
| `PATCH` | `/requests/:id/status` | JWT | 27 | `{ status: "OPEN" \| "MATCHED" \| "CLOSED" }` — authenticated mentors can claim `OPEN → MATCHED` (notifies requester); other changes require requester ownership |

### Sessions & 1-on-1 Swaps (`/api/sessions`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/sessions` | JWT | 10, 11 | `{ skillListingId, isSwap?, offeredSwapTitle?, scheduledAt (ISO string), mode?, note? }` |
| `GET` | `/sessions` | JWT | 14, 15, 30 | Optional query: `?status=PENDING \| ACCEPTED \| COMPLETED` |
| `GET` | `/sessions/:id` | JWT | 16 | Detailed session view |
| `PATCH` | `/sessions/:id/accept` | JWT | 14 | Mentor accepts pending request (auto-generates Jitsi meeting link if online) |
| `PATCH` | `/sessions/:id/decline` | JWT | 14 | Mentor declines pending request |
| `PATCH` | `/sessions/:id/reschedule` | JWT | 29 | `{ scheduledAt (ISO string), rescheduleNote? }` |
| `PATCH` | `/sessions/:id/complete` | JWT | 16, 31 | Marks complete, updates Skill Credits & awards badges |
| `PATCH` | `/sessions/:id/cancel` | JWT | 16 | Cancels session |

### Messages / Chat (`/api/messages`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/messages/inbox` | JWT | 18 | Conversation list with `otherUser`, `lastMessage`, `session`, `unreadCount` |
| `GET` | `/messages/thread/:otherUserId` | JWT | 19 | Full message history with that user (auto-marks incoming as read) |
| `POST` | `/messages` | JWT | 19 | `{ receiverId, sessionId?, body }` |

### Reviews (`/api/reviews`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/reviews` | JWT | 17 | `{ sessionId, rating (1-5), tags?, comment }` |
| `GET` | `/reviews/mentor/:mentorId` | Public | 5, 9 | All reviews for a mentor |

### Notifications (`/api/notifications`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/notifications` | JWT | 20 | Returns `{ unreadCount, items }` |
| `PATCH` | `/notifications/read-all` | JWT | 20 | Marks all as read |
| `PATCH` | `/notifications/:id/read` | JWT | 20 | Marks single notification as read |

### Safety, Report & Block (`/api/safety`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/safety/report` | JWT | 25 | `{ reportedUserId, reason, details?, alsoBlock? }` |
| `GET` | `/safety/blocks` | JWT | 25 | Lists blocked users |
| `POST` | `/safety/blocks/:targetUserId` | JWT | 25 | Blocks a user |
| `DELETE` | `/safety/blocks/:targetUserId` | JWT | 25 | Unblocks a user |

### Community Circles / Group Workshops (`/api/workshops`)
| Method | Endpoint | Auth | Screens | Request Body / Notes |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/workshops` | Public / Optional JWT | 3 | Lists upcoming small-group Community Circles with `seatsTaken`, `maxSeats`, `isJoined` (excludes blocked hosts) |
| `POST` | `/workshops` | JWT | 3 | `{ title, category, description, scheduledAt, durationMins?, mode?, maxSeats?, languages?, accessibilityTags? }` |
| `PATCH` | `/workshops/:id` | JWT | 3 | Host updates circle details/schedule (notifies RSVP'd attendees on schedule change) |
| `DELETE` | `/workshops/:id` | JWT | 3 | Host deletes circle (notifies RSVP'd attendees) |
| `POST` | `/workshops/:id/rsvp` | JWT | 3 | Transactional 1-tap RSVP toggle → `{ joined: boolean, seatsTaken: number }` |
