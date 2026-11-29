# SkillBridge — Google Stitch Prompts (Anti-AI-Slop)

## How to Use This File
1. Open **Google Stitch** and select **Mobile** mode.
2. For your **first screen**, paste the **Global Style Preamble** + **Screen 1** (or start with **Screen 3: Explore** to establish the main look).
3. Keep all screens in the **same Stitch project** so it preserves your visual system, and include the **Global Style Preamble** whenever generating a new screen if style drifts.
4. Click **Export to Figma** on each generated screen and paste into your Figma file (`390 × 844` frames).
   - *Fallback:* Download the HTML `.zip` from Stitch and import via the **`html.to.design`** Figma plugin.

---

## Global Style Preamble (Include or Reference on Every Screen)
> Design a mobile app screen (`390x844`) for **SkillBridge**, a warm, inclusive community skill-sharing and peer learning platform.
> **Strict Visual Rules (Anti-AI-Slop):**
> - Background: Warm alabaster `#FAF8F5`. Cards/surfaces: crisp white `#FFFFFF` with `1px` warm border `#E6E1D8` (no heavy drop shadows, no glassmorphism, no cards nested inside cards).
> - Primary color: Deep forest teal `#115E59`. Accent: Warm terracotta `#C2593F`. Primary text: Warm charcoal `#1C1917`. Secondary text: `#57534E`.
> - **STRICTLY NO purple gradients, NO neon accents, NO dark glowing backgrounds, NO gradient text.**
> - Typography: Editorial serif headings (`Fraunces` SemiBold) paired with clean humanist sans-serif UI (`Plus Jakarta Sans`). High contrast (WCAG AA+), generous whitespace, minimum `48px` tap targets.
> - Accessibility-first: Always pair icons with clear text labels. Status badges must include both an icon and text (never color alone).

---

## Screen Prompts

### Screen 0: Initial Loading / Splash Screen
> [Paste Global Style Preamble]
> Create the **Initial Loading / Splash Screen** for SkillBridge.
> - Centered clean layout on warm alabaster `#FAF8F5` background with generous breathing room.
> - Center: Simple geometric bridge emblem in deep forest teal `#115E59` with a subtle warm terracotta `#C2593F` accent arch, followed by the wordmark **"SkillBridge"** in `Fraunces` SemiBold (`32px`, `#1C1917`), and a calm one-line subtitle: "Community Skill-Sharing & Learning".
> - Lower center: Subtle, calm circular loading indicator (or minimal horizontal progress bar) in `#115E59` with a small accessible label "Loading your community..." in `#57534E`.
> - Keep it ultra-clean, timeless, and completely free of background blobs, gradients, or decorative clutter.

### Screen 1: Welcome & Sign In
> [Paste Global Style Preamble]
> Create the **Welcome & Sign In** mobile screen for SkillBridge.
> - Top: Simple geometric bridge emblem in deep forest teal `#115E59`, app name "SkillBridge", and warm tagline: "Share what you know. Learn what you love."
> - Clean email and password input fields with clear labels above each field (not placeholder-only) and a show/hide password toggle.
> - Primary pill button "Sign In" in `#115E59` (`52px` height).
> - Secondary outline button "Create an Account".
> - Bottom subtle accessibility shortcut link: "Display & Accessibility Options" with an icon.
> - Keep it calm, uncluttered, and welcoming.

### Screen 2: Guided Onboarding (Pick Skills & Languages)
> [Paste Global Style Preamble]
> Create **Step 1 of 2 of Guided Onboarding** for SkillBridge.
> - Top progress bar showing "Step 1 of 2" with a clear "Back" arrow.
> - Heading: "What can you teach or learn?" with short helper text.
> - Section 1: "Skills I Can Teach" — search input + selectable pill chips (e.g., Python, Guitar, UI Design, Urdu Calligraphy, Cooking, Photography) with 2 chips selected in `#E6F4F1` with `#115E59` border & checkmark.
> - Section 2: "Languages I Speak" — selectable chips (English, Urdu, Punjabi, Sign Language).
> - Bottom sticky primary button: "Continue" (`#115E59`, `52px` height) and subtle "Skip for now" text link.

### Screen 3: Explore (Home Feed)
> [Paste Global Style Preamble]
> Create the **Explore (Home Feed)** mobile screen for SkillBridge.
> - Top header: Greeting "Good morning, Mubeen" and a clean circular "+" button labeled "Offer Skill" (or top-right icon+label button).
> - Full-width search bar: "Search skills, mentors, or languages..." with a clear Filter button (icon + "Filter").
> - Horizontal scrollable category chips: "All" (active `#115E59`), "Coding", "Design", "Music", "Languages", "Cooking".
> - Section title: "Matched for your goals".
> - Vertical list of 2–3 clean flat skill cards (`#FFFFFF`, `1px` `#E6E1D8` border, `12px` radius, generous spacing, NO nested cards):
>   - Each card shows: Mentor avatar + name + star rating (`4.9 • 14 sessions`), Skill Title (e.g., "Intro to Figma Auto Layout", "Acoustic Guitar Basics"), compact text+icon tags for Mode (`Online` or `In-Person`), Language (`English / Urdu`), and Accessibility (`Text-Friendly` or `Captioned Video`), plus a clear skill level badge.
> - Bottom navigation bar (`#FFFFFF`, `1px` top border) with 4 tabs (icon + text label): **Explore** (active `#115E59`), **Sessions**, **Messages**, **Profile**.

### Screen 4: Inclusive Filter Modal / Bottom Sheet
> [Paste Global Style Preamble]
> Create an **Explore Filters** bottom sheet / screen for SkillBridge.
> - Header: "Filter Skills" with a clear "Reset" button and close `✕` button.
> - Filter group 1: **Session Format** — selectable pills: "Any", "Online (Remote)", "In-Person".
> - Filter group 2: **Skill Level** — "Beginner", "Intermediate", "Advanced".
> - Filter group 3: **Language** — "English", "Urdu", "Punjabi", "Arabic", "Spanish".
> - Filter group 4: **Communication & Accessibility** — checkboxes/pills with icons: "Text-Chat Friendly", "Captioned Video", "Sign Language Supported", "Quiet / 1-on-1 Only".
> - Sticky bottom button: "Show 18 Matching Skills" in `#115E59`.

### Screen 5: Skill Detail
> [Paste Global Style Preamble]
> Create the **Skill Detail** mobile screen for SkillBridge.
> - Top bar: Back button, Share icon, and Bookmark icon (with subtle labels or high-contrast icons).
> - Category pill (`Design`) + Skill Title: "Practical Figma & UI Foundations" in Fraunces SemiBold.
> - Mentor strip: Avatar, "Amina Tariq", "4.9 ★ (18 sessions completed)", and a subtle "Verified Member" badge.
> - Clean info rows with icons (no boxy grid): Mode (`Online • 45 mins`), Languages (`English, Urdu`), Accessibility (`Captioned Video • Text-Chat Friendly`), Level (`Beginner friendly`).
> - Section "What you'll learn": 3 concise bullet points.
> - Section "Recent Reviews": 1 clean review card with reviewer name, star rating, and 2-line comment.
> - Sticky bottom action bar (`#FFFFFF`, `1px` top border) with two clear buttons: outline terracotta `#C2593F` button **"Propose Swap"** and solid teal `#115E59` button **"Request Session"**.

### Screen 6: Sign Up / Create Account
> [Paste Global Style Preamble]
> Create the **Create Account (Sign Up)** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Create Account".
> - Clean vertical form with visible labels above every field: Full Name, Email Address, Password (with show/hide toggle + clear inline checklist: "At least 8 characters • 1 number"), and City / Timezone (with helper text: "Used for matching local or online sessions").
> - Checkbox with large tap area: "I agree to SkillBridge Community Safety Guidelines".
> - Full-width primary pill button: "Create Account" in `#115E59` (`52px` height).
> - Footer link: "Already have an account? Sign In".

### Screen 7: Guided Onboarding (Step 2 of 2: Learn Goals & Communication)
> [Paste Global Style Preamble]
> Create **Step 2 of 2 of Guided Onboarding** for SkillBridge.
> - Top progress bar completely filled ("Step 2 of 2") with Back arrow.
> - Heading: "What would you like to learn?" with warm helper text.
> - Section 1: **Skills I Want to Learn** — search bar + selectable pill chips (e.g., Public Speaking, Figma, Spanish, Baking, Web Dev, Video Editing) with 2 chips selected in `#E6F4F1` with `#115E59` border & checkmark.
> - Section 2: **Preferred Learning Style & Accessibility** — clear selectable cards/rows with icons: "Online / Remote", "In-Person", "Text-Chat Friendly", "Captioned Video", "Sign Language".
> - Bottom sticky primary button: "Finish Setup" in `#115E59` (`52px` height).

### Screen 8: Active Search & Results
> [Paste Global Style Preamble]
> Create the **Active Search & Results** mobile screen for SkillBridge.
> - Top search header: Back arrow + active search input showing `"Figma"` with clear `✕` button, plus a "Filter" icon+label button.
> - Compact quick-filter row right under search: "Online ✓", "Urdu / English", "Text-Friendly".
> - Results count caption: "6 mentors found for 'Figma'".
> - List of 3 compact flat result cards (`#FFFFFF`, `1px` `#E6E1D8` border) showing mentor photo, name, skill title, rating, language, and accessibility tag.
> - Subtle bottom helper strip: "Can't find what you need? Request a skill from the community" with an outline action button.

### Screen 9: Public Mentor Profile
> [Paste Global Style Preamble]
> Create the **Public Mentor Profile** mobile screen for SkillBridge (when tapping a mentor's name from a skill listing).
> - Top bar: Back arrow, Share button, and overflow `...` menu (for Report/Block safety).
> - Mentor header: Avatar, "Amina Tariq", "Verified Community Member" badge, location ("Lahore • Online"), and short 2-line bio.
> - Clean horizontal stats strip separated by hairline dividers (no heavy boxes): `18 Taught` | `9 Learned` | `4.9 ★ Rating`.
> - Languages & Communication tags: `English`, `Urdu`, `Captioned Video`, `Text-Chat Friendly`.
> - Section **"Skills Offered by Amina"**: 2 clean tappable skill cards.
> - Section **"Community Reviews (14)"**: 2 concise review items with reviewer name, star rating, and comment.
> - Bottom sticky button: "Message Amina" in `#115E59`.

### Screen 10: Request Session / Propose Swap
> [Paste Global Style Preamble]
> Create the **Request Session / Propose Swap** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Request a Session".
> - Compact summary strip at top showing the skill title & mentor name.
> - Clean segmented control: **"Learn Session"** | **"Propose 1-on-1 Swap"** (active).
> - If Swap is selected: dropdown "Select a skill you can offer in return" (e.g., "Python Programming Basics").
> - **Pick a Date**: clean horizontal 5-day date strip (e.g., Mon 30, Tue 1, Wed 2...) with active day in `#115E59`.
> - **Pick a Time Slot**: 2-column grid of tappable time pills (`10:00 AM`, `2:00 PM`, `5:30 PM`, `7:00 PM`) to prevent typing errors.
> - **Note to Mentor**: simple multiline text box ("Share your current level or any accessibility needs...").
> - Bottom full-width primary button: "Send Swap Request" in `#115E59`.

### Screen 11: Request Sent Confirmation
> [Paste Global Style Preamble]
> Create the **Request Sent Confirmation** mobile screen for SkillBridge (clear system feedback state).
> - Centered calm confirmation layout on `#FAF8F5`.
> - Soft teal circle (`#E6F4F1`) with crisp `#115E59` checkmark icon.
> - Heading: "Swap Request Sent!" in `Fraunces` SemiBold.
> - Clean summary card (`#FFFFFF`, `1px` `#E6E1D8` border) showing: Mentor ("Amina Tariq"), Requested Skill ("Figma & UI Foundations"), Offered Swap ("Python Basics"), Proposed Time ("Wed, 5:30 PM • Online"), and Status Badge `⏱ Pending Mentor Approval`.
> - Short reassurance note: "Amina usually replies within 24 hours. You'll be notified as soon as she responds."
> - Two stacked full-width buttons: Primary `#115E59` **"View My Sessions"** and Secondary outline **"Back to Explore"**.

### Screen 12: Create Skill Listing (Step 1 of 2: Core Details)
> [Paste Global Style Preamble]
> Create **Step 1 of 2 of Offer a Skill (Create Listing)** for SkillBridge.
> - Top bar: Cancel / Back + title "Offer a Skill" + progress indicator "Step 1 of 2".
> - Clean vertical form with generous spacing and visible labels:
>   - Skill Title input (e.g., "Beginner Python for Automation")
>   - Category selector pills (Coding, Design, Music, Languages, Cooking, Photography)
>   - Skill Level selector: "Beginner", "Intermediate", "All Levels"
>   - Short Description textarea ("What will a learner walk away with?")
>   - Session Duration pills: `30 min`, `45 min`, `60 min`
> - Bottom primary button: "Next: Availability & Access" in `#115E59`.

### Screen 13: Create Skill Listing (Step 2 of 2: Accessibility & Availability)
> [Paste Global Style Preamble]
> Create **Step 2 of 2 of Offer a Skill (Accessibility & Availability)** for SkillBridge.
> - Top bar: Back arrow + title "Offer a Skill" + progress indicator "Step 2 of 2".
> - **Session Format**: selectable pills ("Online", "In-Person", "Both").
> - **Languages You Teach In**: multi-select chips (English, Urdu, Punjabi, Sign Language, Arabic).
> - **Accessibility & Communication Support** (highlighted helper text: "Helps learners with diverse needs find you"): checkboxes with icons for "Text-Chat Friendly", "Captioned Video", "Sign Language Supported", "Patient / Slow Pace".
> - **Typical Availability**: tappable day pills (`Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`) + time preference (`Morning`, `Afternoon`, `Evening`).
> - Bottom primary button: "Publish Skill Listing" in `#115E59`.

### Screen 14: My Sessions — Pending Requests
> [Paste Global Style Preamble]
> Create the **My Sessions (Pending Tab)** mobile screen for SkillBridge.
> - Top title: "My Sessions".
> - Clean 3-tab underline bar: **Pending (2)** (active `#115E59`), **Upcoming (3)**, **Completed**.
> - Show 2 flat session cards under **Pending**:
>   - Card 1 (Incoming Request): Status badge `⏱ Pending Your Reply` in warm amber `#B45309`, learner avatar + "Bilal Khan", "Wants to learn: Python Basics", "Offers in swap: Acoustic Guitar", Date/Time ("Thu, 6:00 PM • Online"), and two clear `48px` buttons: outline **"Decline"** (`✕`) and solid teal **"Accept"** (`✓`).
>   - Card 2 (Outgoing Request): Status badge `⏱ Awaiting Mentor` in `#B45309`, mentor "Amina Tariq", skill "Figma Foundations", Date/Time ("Wed, 5:30 PM"), and subtle **"Cancel Request"** text button.
> - Same 4-tab bottom navigation bar with **Sessions** active.

### Screen 15: My Sessions — Upcoming & Completed
> [Paste Global Style Preamble]
> Create the **My Sessions (Upcoming Tab)** mobile screen for SkillBridge.
> - Top title: "My Sessions".
> - Same 3-tab bar with **Upcoming (3)** active (`#115E59`).
> - Card 1 (Next Up): Status badge `✓ Confirmed` in `#15803D`, mentor "Amina Tariq", "Figma & UI Foundations (Swap)", "Tomorrow, 5:30 PM • Online (Captioned)", with two clear buttons: **"Open Chat"** (`#115E59`) and **"Details"** (outline).
> - Card 2 (Completed Preview section below or toggleable state): Header "Recently Completed", card with status badge `✓ Completed` in `#15803D`, mentor "Sara Malik", "Urdu Calligraphy Basics", and a terracotta `#C2593F` outline button **"★ Leave a Review"**.
> - Same 4-tab bottom navigation bar with **Sessions** active.

### Screen 16: Session Detail & Reschedule
> [Paste Global Style Preamble]
> Create the **Session Detail** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Session Details".
> - Prominent status banner at top: `✓ Confirmed Session` in soft green tint with `#15803D` text.
> - Clean info card (`#FFFFFF`, `1px` `#E6E1D8` border): Skill Title, Swap Skill, Date & Time (`Wed, Dec 2 • 5:30 PM – 6:15 PM`), Format (`Online • Captioned Video`), and Mentor strip with quick **"Message"** button.
> - Section **"Shared Accessibility & Prep Notes"**: displays learner's note ("Prefer captions on + written summary links in chat").
> - Clear action buttons at bottom: Primary `#115E59` **"Mark Session Complete"**, Secondary outline **"Reschedule Time"**, and quiet red `#B91C1C` text button **"Cancel Session"**.

### Screen 17: Leave a Rating & Review
> [Paste Global Style Preamble]
> Create the **Leave a Review** mobile screen for SkillBridge.
> - Top bar: Close `✕` + title "Rate Your Session".
> - Compact top card showing mentor avatar ("Amina Tariq") and completed skill ("Figma & UI Foundations").
> - Large, easy-to-tap 5-star rating selector (`48px` stars, 5 stars filled in warm terracotta `#C2593F`) with clear label underneath ("5 out of 5 — Excellent").
> - Section **"What stood out?"**: selectable positive pill tags ("Patient Teacher", "Clear Explanations", "Accessible Pace", "Well Prepared", "Great Communication").
> - **Written Feedback**: clean multiline textarea ("Share how this session helped you...").
> - Bottom full-width primary button: "Submit Review" in `#115E59`.

### Screen 18: Messages (Inbox / Conversation List)
> [Paste Global Style Preamble]
> Create the **Messages (Inbox)** mobile screen for SkillBridge.
> - Top title: "Messages" + subtle search bar ("Search conversations...").
> - Clean vertical list of 4 conversations separated by `1px` `#E6E1D8` hairline dividers (no heavy nested boxes):
>   - Each row: Avatar, Name, Skill context pill (e.g., `Figma Swap`), last message preview, timestamp, and a clear unread indicator badge (teal `#115E59` pill with number `2` for unread threads).
>   - Highlight accessibility subtly: calm, scannable typography with high contrast.
> - Same 4-tab bottom navigation bar with **Messages** active.

### Screen 19: In-App Chat Thread
> [Paste Global Style Preamble]
> Create the **In-App Chat Thread** mobile screen for SkillBridge.
> - Top bar: Back arrow, Mentor avatar + "Amina Tariq", subtitle "Figma & UI Foundations", and a subtle overflow menu (`...`) for Report/Block safety.
> - Pinned compact session banner directly below header (`#E6F4F1` soft teal): "Upcoming Swap • Wed, 5:30 PM • Online (Captioned)" with a "Details" link.
> - Clean text message bubbles: received bubbles in `#F2EFE9` with `#1C1917` text; sent bubbles in `#115E59` with crisp `#FFFFFF` text; clear timestamps.
> - Bottom message composer bar with text input ("Write a message...") and clear "Send" button (`48×48px`).

### Screen 20: Notifications & Activity Feed
> [Paste Global Style Preamble]
> Create the **Notifications** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Notifications" + text button "Mark all read".
> - Section **"Today"**:
>   - Unread row (soft `#E6F4F1` left accent): `✓` icon + **"Amina Tariq accepted your swap request"** • "Wed, 5:30 PM • Tap to open chat" • `10m ago`.
>   - Unread row: `⏱` icon + **"New skill swap request from Bilal Khan"** • "Python Basics ↔ Acoustic Guitar" • `1h ago`.
> - Section **"Earlier"**:
>   - Read row: `★` icon + **"Sara Malik left you a 5-star review"** • `"Super patient and clear!"` • `Yesterday`.
>   - Read row: `📅` icon + **"Session reminder"** • "Figma Foundations starts in 24 hours" • `2d ago`.
> - Every notification uses icon + bold title + concise context for quick scanning.

### Screen 21: Saved / Bookmarked Skills
> [Paste Global Style Preamble]
> Create the **Saved Skills** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Saved Skills (3)".
> - Clean vertical list of 3 bookmarked skill cards matching the Explore card style (`#FFFFFF`, `1px` `#E6E1D8` border), each with a filled bookmark icon (tap to remove) and clear language + accessibility tags.
> - Subtle helper note at bottom: "Bookmarked skills stay here so you can request a session whenever you're ready."

### Screen 22: My Profile (Overview & My Skills)
> [Paste Global Style Preamble]
> Create the **My Profile** mobile screen for SkillBridge.
> - Top bar: Title "Profile" + right action button (icon + "Edit").
> - Profile header: Avatar, "Mubeen Ahmed", short bio ("CS student happy to swap Python & web dev for design or music."), and clean horizontal stats strip (`12 Taught` | `8 Learned` | `4.9 ★`).
> - Section **"Skills I Teach"**: pill chips in `#E6F4F1` + button `+ Offer New Skill`.
> - Section **"Skills I Want to Learn"**: pill chips in `#F2EFE9`.
> - Clean menu list (`#FFFFFF` card with `1px` `#E6E1D8` border and hairline dividers):
>   - **Saved Skills** (with count `3 >`)
>   - **Manage My Listings** (`2 active >`)
>   - **Accessibility & Display** (`High Contrast, Text Size >`) — highlighted with an accessibility icon
>   - **Safety, Privacy & Blocked Users** (`>`)
>   - **Sign Out** (quiet `#B91C1C`)
> - Same 4-tab bottom navigation bar with **Profile** active.

### Screen 23: Edit Profile & Manage My Listings
> [Paste Global Style Preamble]
> Create the **Edit Profile & Manage Listings** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Edit Profile" + "Save" button in `#115E59`.
> - Avatar with clear "Change Photo" button.
> - Editable fields with visible labels: Full Name, Bio, Spoken Languages chips.
> - Section **"My Active Skill Listings"**: 2 clean rows showing each offered skill ("Python Programming Basics", "Git & GitHub Essentials") with a status toggle switch (`Active` / `Paused`) and an "Edit" button.

### Screen 24: Accessibility & Display Settings (HCI Showpiece)
> [Paste Global Style Preamble]
> Create the **Accessibility & Display Settings** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Accessibility & Display".
> - Top **Live Preview Card** (`#FFFFFF`, `1px` `#E6E1D8` border): shows a mini preview of a SkillBridge card ("Preview: Intro to Figma • Online • Captioned") so users immediately see how text size & contrast changes affect readability.
> - Section **"Vision & Readability"**:
>   - Toggle switch: **High-Contrast Mode** ("Stronger borders and deeper text contrast")
>   - Segmented selector: **Text Size** — `Default (1x)` | `Large (1.2x)` (active `#115E59`) | `Extra Large (1.4x)`
>   - Toggle switch: **Reduce Motion** ("Minimize transitions and animations")
> - Section **"Language & Communication"**:
>   - Row: **Preferred App Language** (`English >`)
>   - Row: **Default Session Accessibility** (`Captioned Video, Text-Chat >`)
> - Bottom reassurance note: "These preferences automatically personalize your feed and notify mentors when you book."

### Screen 25: Safety, Report & Block Modal / Screen
> [Paste Global Style Preamble]
> Create the **Safety & Report User** mobile screen for SkillBridge.
> - Top bar: Close `✕` + title "Safety & Report".
> - Reassuring intro text: "Your safety matters. Reports are private and reviewed promptly."
> - Section **"Why are you reporting this user?"** — clear radio-button list with `48px` row height:
>   - "Inappropriate or disrespectful behavior"
>   - "No-show or unreliable scheduling"
>   - "Spam or misleading skill listing"
>   - "Safety concern during a session"
> - Optional details textarea ("Add any helpful context...").
> - Toggle switch: **"Also block this user"** ("They won't be able to message you or see your listings").
> - Bottom full-width button: "Submit Report" in `#B91C1C` (high-contrast danger red) + link to **"View Community Safety Tips"**.

### Screen 26: Forgot / Reset Password
> [Paste Global Style Preamble]
> Create the **Forgot Password** mobile screen for SkillBridge (clear error-recovery flow).
> - Top bar: Back arrow + title "Reset Password".
> - Calm reassuring heading: "Forgot your password?" with short helper text: "Enter your email address and we'll send a reset link right away."
> - Visible-label Email Address input field (`52px` height).
> - Full-width primary pill button: "Send Reset Link" in `#115E59`.
> - Clean inline feedback banner below (soft `#E6F4F1`): `✓ Reset link sent to mubeen@example.com — check your inbox or spam folder.`
> - Bottom subtle link: "Back to Sign In".

### Screen 27: Community Skill Requests ("Ask the Community")
> [Paste Global Style Preamble]
> Create the **Community Skill Requests** mobile screen for SkillBridge (two-way peer request board).
> - Top bar: Back arrow + title "Community Requests" + right button `+ Post Request`.
> - Short intro banner: "Looking to learn something not listed yet? Post a request so local or online mentors can offer to help."
> - Clean vertical list of 3 flat request cards (`#FFFFFF`, `1px` `#E6E1D8` border):
>   - Each card shows: Learner avatar + name, "Looking to learn: **Basic Sign Language (PSL)**", preferred mode (`Online • Captioned`), language (`Urdu / English`), optional swap offer ("Can teach: Excel & Data Entry"), and a clear outline teal button **"I Can Teach This"**.
> - Keep it airy, scannable, and free of nested boxes.

### Screen 28: Explore — High-Contrast & Extra-Large Text Mode (Accessibility Proof)
> Design a mobile app screen (`390x844`) for **SkillBridge** showing the **Explore (Home Feed)** rendered in **High-Contrast + Extra-Large Text Accessibility Mode** (WCAG AAA, contrast > 10:1).
> **Strict High-Contrast Rules:**
> - Pure white background `#FFFFFF`, pure black primary text `#000000`, bold `2px` solid `#1C1917` borders on every card, input, and button.
> - Deep high-contrast teal `#0B4642` for active buttons/tabs with crisp `#FFFFFF` text.
> - Text sizes scaled up `1.4x` with generous line height, larger `56px` touch targets, and clear icon+text labels everywhere.
> - Show: Top header "Explore", high-contrast search bar + "Filter" button, 2 large readable skill cards (Mentor name, Skill Title "Intro to Figma Auto Layout", bold tags `Online`, `Captioned Video`, `Urdu / English`), and the 4-tab bottom navigation bar (`Explore`, `Sessions`, `Messages`, `Profile`) with bold outlines.
> - **NO gradients, NO shadows, NO muted gray text.**

### Screen 29: Reschedule Session
> [Paste Global Style Preamble]
> Create the **Reschedule Session** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Reschedule Session".
> - Compact top comparison strip showing current booked time with a muted strikethrough: "Current time: Wed, Dec 2 • 5:30 PM" → "Select a new time below".
> - Clean horizontal 5-day date picker strip + 2-column grid of tappable time-slot pills (`10:00 AM`, `2:00 PM`, `6:00 PM`, `8:00 PM`) with new slot selected in `#115E59`.
> - Short optional reason input: "Brief note to Amina (optional)" (e.g., "Running 30 mins late from lab").
> - Clear bottom buttons: Primary `#115E59` **"Send New Time Proposal"** and subtle text button **"Keep Original Time"**.

### Screen 30: Empty State & Offline Error Recovery
> [Paste Global Style Preamble]
> Create a clean **Empty State & Offline Recovery** screen for SkillBridge (demonstrating graceful HCI error handling).
> - Show the **My Sessions** screen with top title "My Sessions" and 3-tab bar (`Pending`, `Upcoming`, `Completed`).
> - Center empty state on `#FAF8F5`: simple minimal line-art illustration in `#115E59` & `#C2593F` (two hands / bridge motif), heading "No upcoming sessions yet" in `Fraunces` SemiBold, warm 2-line helper text ("Browse mentors matched to your goals or post a skill you'd like to learn."), and a primary pill button **"Explore Skills"** in `#115E59`.
> - Also include a subtle top inline status bar example in warm amber (`#FEF3C7` background, `#B45309` text): `⚠ You're offline — showing saved data` with a clear **"Retry"** button (demonstrating graceful offline recovery).
> - Same 4-tab bottom navigation bar with **Sessions** active.

### Screen 31: Skill Credits & Community Badges
> [Paste Global Style Preamble]
> Create the **Skill Credits & Community Impact** mobile screen for SkillBridge.
> - Top bar: Back arrow + title "Community Impact".
> - Top clean summary card (`#FFFFFF`, `1px` `#E6E1D8` border): **"4 Skill Credits Available"** in `Fraunces` SemiBold (`#115E59`), clear 1-line explanation: "Earn 1 credit every time you teach a session. Spend 1 credit to learn any skill."
> - Two simple balanced stat blocks separated by a hairline divider: `12 Credits Earned (Taught)` | `8 Credits Spent (Learned)`.
> - Section **"Inclusive Community Badges"**: clean 2-column flat grid of earned badges with crisp icons and short descriptions:
>   - **First Swap** ("Completed your first 1-on-1 skill exchange")
>   - **Accessible Mentor** ("Hosted 5+ captioned or text-friendly sessions")
>   - **5-Star Helper** ("Maintained a 4.8+ community rating")
>   - **Multilingual Bridge** ("Taught in 2+ community languages")
> - Section **"Recent Credit History"**: 3 clean hairline-separated rows (`+1 Credit • Taught Python Basics`, `-1 Credit • Learned Figma Foundations`).
