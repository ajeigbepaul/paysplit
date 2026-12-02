# Figma audit: PaySplit web app

- **Working file (editable copy):** `https://www.figma.com/design/0VkE1MTDYNPGwBUcRXUxj8/PaySplit--Copy-`
- **Original:** `https://www.figma.com/design/lvhOGOmnrBQYJDRNdbIP9D/PaySplit` (view-only)
- **Audited:** 2026-12-02, in the browser.

The Figma MCP server refuses this file because the account has a View seat on the Starter plan. The browser editor works, because the copy is in the user's drafts. Values below were read from the Variables panel, the Design panel and the frames themselves.

> **How to extract exact values during the build:** open the copy in the browser, select a layer, and read the right-hand Design panel. The `</>` button gives CSS for a selected layer. Node IDs below refer to the **original** file; the copy keeps the same structure.

---

## 1. Pages

| Page                            | Contents                                                                         | In scope?                                             |
| ------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Cover Page                      | Marketing cover ("We automate salary partitions that ignite financial clarity.") | Reference only                                        |
| App Design                      | Mobile app screens (Mobile Engineer role)                                        | No. Useful as a reference for responsive web layouts. |
| **Web App design**              | All web screens (User Flow) plus Admin ("Section 3")                             | **Yes** (customer flow only)                          |
| **Design Walkthrough**          | Designer's written rationale (§2)                                                | Yes, informs UX intent                                |
| Landing Page                    | Marketing landing page                                                           | Yes, the auth modals sit on top of it                 |
| **Style Guide / Design system** | Colors, Buttons, Navigation, Cards (§3)                                          | **Yes**, the token source                             |
| Icons                           | Full **Iconsax** icon set, by category                                           | Yes, the icon source                                  |
| Designers Info, empty page      | Empty                                                                            | No                                                    |

## 2. Design Walkthrough (designer's intent, paraphrased)

1. **Onboarding has two stages.**
   - **Identity:** profile basics, verification location, a Nigerian ID or an international ID (passport or driver's licence), then biometric liveness.
   - **Account configuration:** employer name, monthly salary and expected payday; the first wallet and beneficiary; the first split rule.
   - Rationale: keep identity verification separate from financial setup, but make sure the essentials are configured before the user relies on the platform.
2. **Dashboard** is the central overview: salary information, split allocations, total wallet balance, next expected split date, distribution charts, cash-flow metrics, wallets and recent activity. The goal is immediate visibility without navigating between sections.
3. **Four primary navigation sections:**
   - **Dashboard:** salary, allocations, balances, recent activity.
   - **Transactions:** incoming salary and outgoing split transfers.
   - **Destinations:** Wallets (internal, for savings, bills and goals, with target setting) and Beneficiaries (external bank accounts).
   - **Split Rules:** create and manage allocation rules (name, priority, behaviour, destination).
4. **Profile and Account Management:** personal information, settings, and the system-generated virtual bank account for receiving salary.
5. **Key design rationale:**
   - Progressive onboarding so new users aren't overwhelmed.
   - A setup checklist to guide first-time configuration.
   - A dashboard for at-a-glance information.
   - Wallets kept separate from beneficiaries.
   - Split rules as a dedicated feature, because automation is the product's main value.
   - **Overall objective:** move users from receiving salary to distributing it automatically, with more control, more transparency and less manual effort.

**What this means for the build:**

- Top nav labels are **Dashboard · Transactions · Destinations · Split Rules**. Some frames say "My Wallet"; we use "Destinations".
- The KYC stepper and the setup checklist are two separate flows. Both are resumable from dashboard prompts.

## 3. Design tokens

### 3.1 Colour, from the Variables panel and the Colors frame

| Token           | Hex           | Notes                                                               |
| --------------- | ------------- | ------------------------------------------------------------------- |
| Primary 50      | `#EBF6FE`     | Labelled "Gray 50" on the swatch, which is a typo; it's Primary 50. |
| Primary 100     | `#D6EDFD`     |                                                                     |
| Primary 150     | `#C2E5FC`     |                                                                     |
| Primary 200     | `#ADDCFB`     |                                                                     |
| Primary 300     | `#85CAF9`     |                                                                     |
| Primary 400     | `#5CB9F7`     |                                                                     |
| **Primary 500** | **`#33A7F5`** | Brand and primary buttons                                           |
| Primary 600     | `#2986C4`     | Likely hover/pressed                                                |
| Primary 700     | `#1F6493`     |                                                                     |
| Primary 800     | `#144362`     |                                                                     |
| Primary 850     | `#0F324A`     | Dark hero gradient                                                  |
| Gray 850        | `#323232`     |                                                                     |
| Gray 800        | `#414141`     |                                                                     |
| Gray 700        | `#5F5F5F`     |                                                                     |
| Gray 600        | `#7C7C7C`     |                                                                     |
| Gray 500        | `#9A9A9A`     |                                                                     |
| Gray 400        | `#AEAEAE`     |                                                                     |
| Gray 300        | `#C2C2C2`     |                                                                     |
| Gray 200        | `#D7D7D7`     |                                                                     |
| Gray 150        | `#E1E1E1`     |                                                                     |
| Gray 100        | `#EBEBEB`     |                                                                     |
| Gray 50         | `#F5F5F5`     |                                                                     |
| Black           | `#000000`     |                                                                     |
| White (surface) | `#F7F7F7`     |                                                                     |
| White           | `#FBFBFB`     |                                                                     |
| Red accent      | `#FF383C`     | Error and outflow                                                   |
| Green accent    | `#34C759`     | Success and inflow                                                  |
| Orange accent   | `#FF9538`     | Warning and pending                                                 |

Semantic styles seen on layers: `Surface Color/surface-white`, `Text Color/text-primary-black`. Their exact hex values are confirmed per layer during Phase 1. Wallet accent colours (API enum: `green, orange, purple, blue, red, yellow, teal, pink`) are sampled from the wallet cards in Phase 1.

> **Contrast warning (WCAG AA):** Primary 500 `#33A7F5` with white text is about **2.6:1**, which **fails** the 4.5:1 requirement for normal text. See FIGMA-GAPS G-14 for the fix.

### 3.2 Spacing and size scale (Variables → "Numbers")

`0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 52, 56, 80, 100, 1000`. The `1000` is used as a pill/full radius. Frames use radius 24 for large cards.

### 3.3 Typography

- **Family: Inter.** Buttons are Inter Medium 16, line-height auto.
- Named text styles exist, e.g. **`Text Font/H1` = 48/58**. The full scale (H2–H6, body, label, caption) is read per layer in Phase 1 and recorded in `src/styles/tokens.css`.
- The file also contains Material 3 Design Kit text styles from a library. These are **not used** by our screens; ignore them.

### 3.4 Icons

- **Iconsax** (categories such as "Essential" and "Video, Audio, Image"). We use the `iconsax-react` package for fidelity.

## 4. Components (Style Guide page)

| Component  | Variants seen                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button     | Primary, Hover/Pressed, Inactive (disabled), Outline, Textlink. Two sizes: Large and Small. Trailing arrow icon. Built as a real Figma component set ("Component 1").                                                                             |
| Navigation | A frame of nav states (top nav items, active underline)                                                                                                                                                                                           |
| Cards      | Stat cards, list cards and a set of dark notification/hero cards                                                                                                                                                                                  |
| Inputs     | Seen in screens: text, select with chevron, phone with dial-code prefix, password with eye toggle, OTP (6 boxes), segmented toggle (BVN/NIN, Fixed/Percentage), radio-cards (Move to Wallet / Send to Beneficiary, Nigeria ID / International ID) |
| Feedback   | Status pills (Success green, Pending orange, Failed red), toast/notification carousel, success modals (Welcome, Identity Approved)                                                                                                                |
| Data       | Tables with tabs, search, pagination and row actions; allocation segmented bar with legend; donut ("Salary Partition"); bar chart ("Salary Allocation & Split Cash Flow"); progress bars (wallet target)                                          |

## 5. Screen inventory (Web App design → User Flow)

| Section (orig. node)                  | Frames                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication `6101:33312`           | Landing (logged out); Login modal ("Welcome back!", email, password, Remember for 30 days, Forgot password); Create account modal (first name, last name, email or phone); "Please check your email" OTP modal (6 digits, resend); "Welcome to PaySplit" modal (Profile & Identity Verification / Setup Checklist cards, Go to Dashboard / Continue to KYC)                                                                                             |
| KYC `6101:33313`                      | "Complete KYC" page with left stepper (Profile Basics, Identity Verification, Biometrics Liveness) and right card (Previous / Skip step). Profile Basics (country select, phone with dial code); Select Verification Region (Nigeria Identity BVN/NIN or International ID passport/licence) for both BVN and NIN; International document upload; Biometric Liveness (selfie preview, Take shot); "Identity Approved" modal                              |
| Setup Checklist `6113:34493`          | Modal wizard over the dashboard, "Configure your Salary Partitions", 4 steps: Salary Income Source (employer, monthly salary, payday) → Create first Wallet (name, category, target, accent colour, "No targeted amount") → Add Recipient/Beneficiary (bank, account number, resolved name ✓, category, narration) → Create first Split Rule                                                                                                            |
| Dashboard `6101:33314`                | Full dashboard; Account Details popover (copy account number); Sign-out confirmation; empty/new-user dashboard with "Complete onboarding" banner; onboarding progress popover ("Complete your account setup", % ring, steps)                                                                                                                                                                                                                            |
| Transactions `6170:44387`             | "Transaction & Splits History" table (All / Wallets / Beneficiaries, search, date, pagination); Receipt; Transaction Details modal (amount, status, type, date, reference, Export)                                                                                                                                                                                                                                                                      |
| My Wallet / Destinations `6170:44875` | Destinations: Wallets tab (wallet cards with target progress plus "All Wallet Activity" table); Create New Wallet modal; Wallet detail (Available balance, Total allocated, Total moved back, Goal progress, linked rule, Wallet Transaction History, Move / Edit); Beneficiaries tab (table: name, bank, masked account, category, status, actions); Add Recipient/Beneficiary modal; Beneficiary detail (account card, linked rule, transfer history) |
| Split Rules `6170:43030`              | Split Rules page (Monthly Salary Baseline, Total Allocated, Spend Account Remainder, allocation progress bar with legend, "All Salary Rules" table with All/Active/Paused, search, view/edit/delete); Create Split Rule modal; a designer note frame                                                                                                                                                                                                    |
| Profile & Setting `6184:45478`        | One page: profile card (avatar, name, account ID, tier, member since), Account Details (salary account number, copy), Wallets summary, Personal details form, Salary Income Source, Notification toggles, Security (change password)                                                                                                                                                                                                                    |
| Analytics `6211:49391`                | **Greyed out / unfinished. Out of scope.**                                                                                                                                                                                                                                                                                                                                                                                                              |
| Admin (Section 3)                     | Admin Login, Admin Dashboard, Manage Users, Settings. **Out of scope** for the Frontend role.                                                                                                                                                                                                                                                                                                                                                           |

**Breakpoints:** every web frame is a single desktop width (about 1440, MacBook frames). **There are no tablet or mobile web frames.** The App Design page (mobile app) is the closest reference for small screens.

## 6. Navigation as drawn

Logo · **Dashboard · Transactions · Destinations ("My Wallet" in some frames) · Split Rules** · search icon · bell · avatar with name. Breadcrumbs sit under the page title (e.g. "Dashboard / Onboarding", "Destinations / Wallets / Dec Trip Fund").

## 7. Typography and form tokens (read from layers, 2026-12-02)

| Element                                                   | Style (Figma name)                      | Font                                       | Size / line-height        | Weight   | Colour                                     |
| --------------------------------------------------------- | --------------------------------------- | ------------------------------------------ | ------------------------- | -------- | ------------------------------------------ |
| Page/section H1 (style guide)                             | `Text Font/H1`                          | Inter                                      | 48 / 58                   | Bold     | `text-primary-black`                       |
| Stat value (₦612,500)                                     | —                                       | Inter                                      | 32 / 40                   | Semibold | `#171918`                                  |
| Balance hero (₦850,000)                                   | —                                       | **Arimo** (stray) → Inter                  | 50 / auto, tight tracking | Bold     | `#171918`                                  |
| Card label ("Salary Account Balance", "Split Allocation") | —                                       | Inter                                      | 16 / auto                 | Regular  | `#171918`                                  |
| Table body cell                                           | —                                       | Inter                                      | 14 / auto                 | Regular  | `#171918`                                  |
| Table header                                              | `…/Interface/13` (from another library) | Inter                                      | 13 / 18.9                 | Medium   | `#555653`                                  |
| Link ("View Account Details")                             | —                                       | Inter                                      | 14 / auto                 | Medium   | Primary 500 `#33A7F5` → Primary 700 for AA |
| Status pill label                                         | —                                       | **Switzer** (stray, not installed) → Inter | 12 / 140%                 | Medium   | per status                                 |
| Form label                                                | `Text sm/Medium`                        | Inter                                      | 14 / 20                   | Medium   | `Gray/700`                                 |
| Input value / placeholder                                 | `Text md/Regular`                       | Inter                                      | 16 / 24                   | Regular  | `Gray/500` (placeholder)                   |
| Modal subtitle                                            | —                                       | **DM Sans** (stray) → Inter                | 14 / 20                   | Regular  | `Gray/600`                                 |
| Button                                                    | —                                       | Inter                                      | 16 / auto                 | Medium   | —                                          |

- **Gray/xxx** in forms is an Untitled-UI-style cool grey ramp, separate from the neutral "Gray 50–850" swatches. Use the standard values: 50 `#F9FAFB`, 100 `#F2F4F7`, 200 `#EAECF0`, 300 `#D0D5DD`, 400 `#98A2B3`, **500 `#667085`** (4.83:1 on white, passes AA), 600 `#475467`, 700 `#344054`, 800 `#182230`, 900 `#101828`. Verify against the swatches when convenient.
- Inputs: about 48 px tall, radius 8, 1 px `Gray/300` border, 14–16 px horizontal padding.
- Modal: content padding 24, vertical gap 20. Dashboard panel container: 1400 wide, padding 16, gap 16, radius 32.
- Primary text `#171918`; surface tokens `Surface Color/surface-white`, `Beacon/Color/Surface`.
- **Decision (FIGMA-GAPS I-10):** stray fonts (Arimo, Switzer, DM Sans) are normalised to **Inter**, so the app loads one font family.
