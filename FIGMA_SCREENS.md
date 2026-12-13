# Figma recreation of the SkillBridge app: status & handoff

The goal is every app screen rebuilt as **editable Figma design frames** (390×844), built from shared components and tokens, plus **prototype links** that follow the app's real navigation. The owner chose this on 2026-12-13 (editable design plus prototype, not a code layer).

- **File:** https://www.figma.com/design/smTZZfvca5bxo7I1ZTgmke (key `smTZZfvca5bxo7I1ZTgmke`)
- **Plan:** "Mubeen Haider's team" (`team::1556046368071665313`). The owner's seat shows as View, but writing works.
- **Figma MCP session id:** `9cedf196-bf33-4496-a140-7bb6566c4dab`. Make a new session if it's rejected.
- **Pages:** Screens `0:1`, Foundations `2:23`.

## Decisions
- **Photos:** the owner approved downloading the app's demo photos and uploading them into Figma. There are 17: 6 avatars, 8 listing covers and 3 Welcome slides. They were downloaded to the session scratch folder `figimg/` (named `avatar-<first>.jpg`, `cover-<slug>.jpg`, `welcome-N.jpg`). If they're missing, re-fetch with `GET /api/skills` (`coverImage`, `mentorAvatar`) and the URLs in `AuthScreens.tsx`.
- **Font:** the app uses SF Pro (the iOS system font). Figma refuses SF Pro until Apple's licence is accepted. The owner accepted it, but the tool still got "license agreement has not been accepted". So the text styles use **Inter** for now.
  - Every text layer uses a text style.
  - **To switch:** change each `iOS/*` style's `fontName` to SF Pro (Inter "Semi Bold" becomes SF Pro "Semibold"), after `loadFontAsync` succeeds.
  - Fraunces (SemiBold) is the wordmark only.

## Foundations (created)
- **Variable collection** `SkillBridge` (`VariableCollectionId:2:24`), mode Light. Variables:
  - `color/canvas` 2:25, `surface` 2:26, `subtle` 2:27, `control-fill` 2:28, `hairline` 2:29
  - `ink` 2:30, `ink-secondary` 2:31
  - `teal` 2:32, `teal-soft` 2:33, `on-teal` 2:34
  - `coral` 2:35, `coral-soft` 2:36, `coral-ink` 2:37, `badge` 2:38
  - `success` 2:39, `success-bg` 2:40, `warning` 2:41, `warning-bg` 2:42, `danger` 2:43
  - IDs are `VariableID:2:NN`.
- **Text styles:** `iOS/Large Title` 34 Bold, `Title 1` 28, `Title 2` 22, `Title 3` 20 Semibold, `Headline` 17 Semibold, `Body` 17, `Callout` 16, `Subheadline` 15 (plus `Emphasis`), `Footnote` 13 (plus `Emphasis`), `Caption 1` 12, `Caption 2` 11 Medium, `Brand/Wordmark`. Look them up by name with `getLocalTextStylesAsync`.

## Build order
1. Upload the photos onto the Foundations page as named image frames, so screens can reuse their `imageHash`.
2. **Components** (Foundations page):
   - Status bar, Nav bar (back / title / trailing), Large-title header, and Tab bar with 4 variants (active tab).
   - Button (primary / secondary / text), Chip (default / selected), Segmented control, Search field, List row (icon, title, subtitle, value, chevron).
   - Skill card, Avatar, Section header, Badge.
3. **Screens** (Screens page), one section per flow:
   - **Auth:** Splash, Welcome, Sign in, Sign up, Forgot, Onboarding 1, Onboarding 2.
   - **Explore:** Explore, Filters sheet, Search, Skill Detail, peer profile, Request form, Request sent, Wanted, Circles, Activity, Offer 1, Offer 2.
   - **Sessions:** Sessions (Active), Session Details, Reschedule, Leave a review.
   - **Messages:** Inbox, Chat, New message sheet.
   - **Profile:** Profile, Edit Profile, Skill Credits, Saved, Display & Accessibility, Learning Preferences, Safety & Privacy, How Swaps Work sheet.
4. **Prototype** (`setReactionsAsync`):
   - Tab bar items navigate to the tab roots; Back uses the BACK action.
   - Cards open Skill Detail; rows open their sub-pages.
   - Sheets open as overlays (Filters, New message, How Swaps Work).
   - The flow starts at Welcome.
5. Screenshot-compare against the running app (http://localhost:5174, demo login in CLAUDE.md), then retry the SF Pro switch.

## Progress
- [x] File, pages, variables, text styles
- [ ] Photos uploaded
- [ ] Components
- [ ] Screens: Auth / Explore / Sessions / Messages / Profile
- [ ] Prototype links
- [ ] Visual check, SF Pro swap

## Built so far (node IDs)
- Photos frame `3:2` on Foundations. Image hashes:
  - Avatars: amina `3be68a6f…`, bilal `ebed403d…`, hassan `cc49e156…`, mubeen `9871dcf8…`, sara `7e8d7341…`, zainab `6c047018…`
  - Covers: wcag `d4af1778…`, guitar `3c45ed9d…`, sourdough `c0eba2a5…`, python `daee8c77…`, watercolour `93875c6c…`, photography `a527a82b…`, figma `8a6fe96a…`, urdu `8da1ba5c…`, welcome-1 `b0709819…`
  - Read the full hashes from the slot frames named `avatar-*` / `cover-*` / `welcome-*`.
- Icons frame `4:2`: 81 components named `icon/<LucideName>`, 24px, strokes bound to `color/ink`.
  - Find them with `figma.currentPage.findOne(n=>n.type==='COMPONENT'&&n.name==='icon/Search')` on the Foundations page.
  - Override the stroke colour on instances.
- The Figma connector has no `generate_figma_design`, so screens are built by hand with `use_figma`.

## Capture pipeline (how screens are built)
1. **Extractor:** the browser runs an extractor (kept in the session scratch `extract.js`; a copy sits in the app's `localStorage.__xsrc` / `__cursrc` / `__grabsrc`).
   - It walks the live DOM of the top `.ion-page` (found with `elementFromPoint`) at a 390×797 viewport.
   - It emits one compact line per visual element: `depth|tag|x,y,w,h|bg…|bd…|r…|img:…|grad:…|svg:<lucide>:<color>|t:size/weight/color/lh/align|"text"`.
2. **Navigation:** load each screen with a real page navigation. Pushing history entries breaks Ionic's transitions.
   - After loading, run `eval('window.__grab='+localStorage.__grabsrc); await __grab(maxY)`.
   - Keep the Browser pane visible, or animations stall.
3. **Renderer:** the renderer lives in the Figma file as `figma.root.getSharedPluginData('skillbridge','renderer')`, with asset ids in `…'meta'`.
   - Use it as `const render = eval('('+src+')'); await render(figma,{name,data,x,y,tab})`.
   - It adds 47px for the status bar, instances the Status Bar, Tab Bar (`tab` = Explore/Sessions/Messages/Profile) and Home Indicator, and sets `scrollBehavior=FIXED` on lines tagged `fixed`.
4. **Components:** Status Bar `5:2`, Home Indicator `5:13`, Tab Bar set `5:127` (variants `Active=…`, boolean "Sessions badge").

## Screens rendered (Screens page, frame ids)
- **Explore row (y=0):**
  - Explore `7:2` (x0), Search `9:376` (490), Skill Detail `9:454` (980), Mentor Profile `10:469` (1470), Propose Swap `10:570` (1960)
  - Wanted `11:524` (2450), Circles `11:594` (2940), Activity `11:654` (3430)
  - Offer step 1 `12:661` (3920), Offer step 2 `12:774` (4410)
- **Tab roots:** Sessions `8:141` (0,1100), Messages `8:285` (0,2200), Profile `8:378` (0,3300)

## Status at 2026-12-13: blocked by Figma's plan limit
- The Figma MCP returned "You've reached the Figma MCP tool call limit on the Starter plan".
- No more writes are possible until the limit resets, or the team plan is upgraded.
- **Done:**
  - Foundations: variables, text styles, 17 photos, 81 icons, Status Bar, Home Indicator, Tab Bar.
  - 14 screens: the Explore row (10) plus the 4 tab roots, all listed above.
- **Captured, not yet rendered:** Session Details, Reschedule, Leave a Review. The data is in `tools/figma/pending-screens.md`.
- **Still to capture and render:**
  - Explore: Filters sheet, Request sent.
  - Messages: Chat (`/chat/<userId>`), New message sheet.
  - Profile: Edit Profile, Skill Credits, Saved, Display & Accessibility, Learning Preferences, Safety & Privacy, How Swaps Work sheet.
  - Auth (signed out): Welcome, Sign in, Sign up, Forgot password, Onboarding.
- **Then:**
  - Prototype links (`setReactionsAsync`): tabs, back, card → detail, rows → sub-pages, sheets as overlays.
  - Section labels per flow.
  - SF Pro swap.
- **Tools:**
  - Extractor: `tools/figma/extract.js`.
  - Renderer: `tools/figma/renderer.js`. The Figma-stored copy is authoritative; read it with `getSharedPluginData('skillbridge','renderer')`.
- **Review screen trick:** every demo session already has a review. Capture it by wrapping `window.fetch` so `hasReview` is false for one session, then pushState to `/session/<id>/review`. This is browser-only; the database is untouched.
- **Budget:** each `use_figma` call counts against the limit. Batch 3–4 screens per render call.

## 2026-12-13 (later): finished in the student account
- **New file (student plan, Full seat):** https://www.figma.com/design/W7pzGsVTWRAQ0tEMKzT6bf
  - The Figma connector is now authenticated as the student account.
  - The old Gmail/Starter file is no longer used.
- **What happened:**
  - The owner copy-pasted the 13 finished screens into the new file.
  - The Foundations page was rebuilt (variables, text styles, 81 icons, Status Bar `4:1166`, Home Indicator `4:1177`, Tab Bar set `4:1291`).
  - All 163 pasted instances were relinked to the local components.
  - The renderer and meta were re-stored in the file's plugin data.
- **Screens (33 frames on the Screens page):**
  - **Explore row:** Explore, Search, Skill Detail, Mentor Profile, Propose Swap, Wanted, Circles, Activity, Offer 1 and 2, Sheet · Filters, Request Sent.
  - **Sessions row:** Sessions, Session Details, Reschedule, Leave a Review.
  - **Messages row:** Messages, Chat, Sheet · New Message.
  - **Profile row:** Profile, Skill Credits, Display & Accessibility, Safety & Privacy, Learning Preferences, Saved Skills, Edit Profile, Sheet · How Swaps Work.
  - **Sign in & onboarding row:** Welcome, Sign In, Create Account, Reset Password, Onboarding · Your skills, Onboarding · Learn.
- **Prototype:** 146 reactions, none missing or rejected.
  - Tab bars switch tabs (instant). Back uses BACK. Pushes slide in from the right.
  - Sheets open as overlays sliding up, over a 40% dim, and close on Done, X or Cancel, or a tap above the sheet.
  - Flow starts: "SkillBridge · Full app" (Welcome) and "Signed in · Explore".
- **Capture notes:**
  - Request Sent and Leave a Review were captured by patching `window.fetch` in the browser only (status PENDING / `hasReview:false`). No database change.
  - Signed-out screens were captured by setting the token aside in `localStorage` and restoring it after.
- **Not done:**
  - Splash (animated launch) wasn't drawn.
  - SF Pro swap is still pending; everything uses Inter text styles.

## Splash and alternate states (owner asked for options 1 and 3; 2 and 4 declined)
- **Splash** (Sign in & onboarding row, x 2940) was built from `SplashScreen` in source, because it shows for only 650 ms.
  - It auto-advances to Welcome after 0.8 s.
  - The "SkillBridge · Full app" flow now starts at Splash.
- **"Alternate states" row (y 5500):**
  - Explore · Design
  - Search · Results
  - Search · No results (your own listings are hidden, so "Python" is empty)
  - Sessions · Requests (empty state)
  - Sessions · Past
  - Leave a Review · Rated
  - Book Session (the "Book · 1 credit" variant of Propose Swap)
  - Chat · Connection error
- **55 more reactions, none missing or rejected:**
  - Category chip Design ↔ All.
  - Search chips go to results or no results; the clear (x) button resets.
  - Sessions segments switch between each other.
  - The 5th star on the review screen goes to the rated state.
  - Swap and Book toggle between each other.
  - Retry on the error screen goes to Chat.
- **Total:** 42 screens, 201 prototype reactions.
- **Declined:** SF Pro swap and Dark/High Contrast variable modes. Leave them unless asked.

## All interactions done
- **23 more links:**
  - "It happened" → Leave a Review; "Didn't happen" → Sessions · Past (on Sessions and Session Details).
  - Wanted buttons.
  - The Notes, Sara and Bilal rows.
  - Mentor Profile: second skill, and the flag icon → Safety & Privacy.
  - Edit Profile Done and Edit Photo.
  - Display buttons on Welcome and Sign In.
  - Activity: the Bilal row.
  - Circles: the + button.
  - Chat error screen: the quick replies.
- **Interactive components (Foundations page, top row):**
  - `Interactive/Chip` (State Off/On, Label property).
  - `Interactive/Switch`, `Interactive/Rating Star`, `Interactive/Bookmark`.
  - Each flips state on tap (CHANGE_TO, smart animate).
- **111 static chips replaced by Chip instances.** Screens: Offer 1 and 2, Propose Swap, Learning Preferences, Filters sheet, both review screens, both onboarding steps.
  - Onboarding chips lost their "+" icon; the Off state has no icon.
- **Other swaps:**
  - The Reduce motion switch.
  - Review stars: stars 1–4 toggle; the 5th star still goes to Review · Rated.
  - Bookmarks on Skill Detail and Saved.
- **Single-select groups:** each is a component set with one variant per option; tapping an option switches variant.
  - Appearance cards and Text Size.
  - Day and time pickers on Propose Swap, Reschedule and Book Session.
  - The "Decide later / Pick a time" segment.
- **Still not possible in a Figma prototype:**
  - Typing into text fields (Figma prototypes have no text input).
  - The share button (it opens the OS share sheet, which has no screen to draw).

## Fix: pinned chrome while scrolling
- **Bug:** the renderer tried to pin elements with `node.scrollBehavior = 'FIXED'`. This plugin API has no such property, and the error was swallowed by `try/catch`, so nothing was actually pinned.
- **Fix:**
  - On every screen, the nav bar, back hotspot, bottom CTA dock, chat composer, Tab Bar, Status Bar and Home Indicator are now direct children of the screen frame.
  - They're moved to the top of the layer order, and `frame.numberOfFixedChildren` is set to their count.
  - On 15 scrolling screens, the nav bars and docks were lifted out of the tall content frame first.
- The stored renderer was patched to tag fixed nodes with shared plugin data and set `numberOfFixedChildren` itself.
- **Rule for future edits:** fixed layers must stay the last N children of the screen frame.
