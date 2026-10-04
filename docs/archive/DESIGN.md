# Rove Design System

## Decision

**Rove. Less someday. More soon.** A personal savings brand connecting small choices to plans worth making. Use the lowercase `rove` wordmark with its separate terracotta terminal dot (`rove.` in the UI), sentence-case Rove in prose and ROVE only for uppercase labels. The new logo combines an angular R with a northeast arrow, not the former horizon/sun symbol. The arrow suggests a next step, never a promised financial return. Commercial name availability remains unchecked. Earlier naming research is archived in [the strategy](STRATEGY.md#16-names).

The workspace had no existing app or screenshots to audit. This is a greenfield visual system, not a claim to have reviewed an unseen design. Avoided patterns: generic blue/purple gradients, decorative glass, neon rewards, dominant chat UI, oversized transaction cards, and unexplained balances.

For the phone direction, learn from slice's simplicity and short, understandable journeys without copying its brand or implying affiliation or equivalent banking capabilities. Keep Rove's paper, Manrope and terracotta identity. The product thesis is salary-first planning and saving from bank cash, not credit-led spending; Rove is neither a bank nor a lender. The [phone roadmap](PHONE_APP.md#focused-roadmap) separates the implemented local prototype from future regulated integrations.

## Palette

| Token | Value | Role |
| --- | --- | --- |
| Paper | `#F8F6F1` | Primary background |
| Ink | `#262721` | Main text and money |
| Terracotta | `#A6422B` | Brand, selected navigation, primary action |
| Muted | `#686A60` | Supporting text |
| Rule | `#DEDCD3` | Dividers and boundaries |
| Pine | `#42634D` | Confirmed saving, never investment returns |
| Sage | `#EDF0E8` | Quiet habit and context surfaces |
| Ochre | `#8A601E` | Pause, reversal and warning text |
| Error | `#B33131` | Validation errors |

Goal illustrations deliberately introduce muted sand, ocean and foliage colors as content, not additional interactive brand colors. A conic fill is used only to encode goal progress, not as background decoration. Primary navigation and status never rely on color alone.

## Typography

One family: **Manrope**, locally bundled in weights 400, 500, 600 and 700. Normal copy uses 400; large headings normally use 500; labels and financial emphasis selectively use 600. No blanket heavy-bold headings.

| Role | Implemented range |
| --- | --- |
| Hero amount | 36-76px base clamp; 40-72px mobile clamp |
| Page heading | 24-33px, responsive |
| Dialog heading | 24-29px |
| Section heading | 20-24px |
| Narrative/body | 14-16px; dense desktop rows use smaller labels |
| Financial form inputs | 15px desktop, 16px mobile to avoid mobile input zoom |
| Secondary labels | 10-12px in compact desktop layouts |
| Editorial eyebrows | 8-11px with deliberate tracking |
| Money | Indian grouping; tabular numerals in key amounts |

The compact metadata is intentionally secondary, but its readability still needs user testing. Important money-movement explanations live in expandable transaction/dialog text rather than decorative captions. Do not treat passing automated contrast checks as proof that tiny type is comfortable for everyone.

## Layout

Four tabs: **Home / Goals / Activity / Insights**. Desktop has a left rail, mobile a bottom navigation with safe-area padding. Profile is accessible from the rail or mobile avatar. Settings, rules, security, consent and help are explicit labelled entries.

The local login screen uses an editorial two-column desktop layout and a stacked mobile layout. Tilted travel, laptop and safety-net emoji stickers make the goals tangible without implying rewards or verified achievements. The fictional-name form and sample-exploration action explicitly say this is not authentication. Home's three shortcuts open UPI setup, statement import and the monthly demo plan within Connections, rather than adding more primary navigation tabs.

Use whitespace and fine dividers before reaching for a container. Containers have a job: an illustrated goal, a calculation summary, a habit note, a focused modal. Transactions are ledger rows, not a wall of cards. Warm surfaces replace shadows except on overlays and transient feedback.

Breakpoints: 760px mobile; compact desktop/tablet rail between 761 and 900px; wider desktop refinements at 1150 and 1450px. Content is bounded rather than stretched indefinitely. Primary actions have coarse-pointer target expansion. Inputs and modals remain scrollable in a small viewport.

Phone refinements target widths down to 320 CSS pixels: wrapping amounts and headings, stacked money shortcuts at narrow widths, flexible actions and a compact emoji grid. Safe-area padding protects standalone navigation and dialogs. Dynamic viewport heights use `vh` fallbacks; mobile/coarse-pointer inputs use 16px text. Verify keyboard, zoom and orientation behavior on real devices rather than treating CSS provisions as a universal-support claim.

## Screen Inventory

| Screen / surface | Working behavior |
| --- | --- |
| Local login | Fictional display name or sample entry; browser demo-session marker only, no real authentication or OTP |
| Welcome/splash | First onboarding view, brand statement and explicit demo boundary |
| Financial profile | Fictional name, income and payday, with validation |
| Onboarding goal | Name and target; starts at zero |
| Saving personality | Chill, Balanced, Ambitious |
| Consent | Separate demo acknowledgement and optional local persistence setup |
| Home | Monthly contribution total, selected goal, demo balances, rules, pause and compact recent activity |
| Money plan | Home summary and reviewed form for entered cash, unpaid commitments through income date, essentials and cushion; advisory daily estimate, shortfall, stale/expired warnings and no balance or schedule mutation |
| Phone installation | Supported Android prompt or manual browser menu; Safari Share > Add to Home Screen guidance; browser fallback when installation is unavailable |
| Offline/update notices | Local network-status indicator, production static-shell readiness/error messaging and optional update reload with an unsaved-edits/session-data warning; no real payments or queued transfers |
| Goals | Create, select covers and per-goal emoji, edit target/date/name, choose receiving goal |
| Goal detail | Amount/target, milestone states, transfer, privacy-conscious sharing, zero-balance empty state |
| Purchase simulator | Live round-up arithmetic, category/day selection, proposed amount and explicit confirmation |
| Connections | Bank & identity, Statements, Autopay and UPI tabs; separate local fixture permissions, not provider connections |
| Bank & identity | Fictional bank and separate DigiLocker/PAN document fixture; disconnecting either disables the local schedule |
| Statements | Strict CSV selection, preview, confirmation, estimated categories, error/empty states and deletion; component-session-only, no upload or ledger mutation |
| Monthly contribution | Amount/day/goal review, shared cap and floor, enable/disable, and explicit Run due demo contribution; one positive occurrence per month, no background debit |
| UPI setup and review | Separate fixture permission, fixed fictional checkout recipient, review/edit/simulated success/failure; failure records no purchase or saving |
| Activity | Search, savings/transfers/reversal filters, export and empty-result recovery |
| Transaction detail | Source/destination, amount, rule, date, local reference, simulated reversal |
| Insights | Sample weekly contribution chart, remaining cap, explanatory copy, no unsupported growth claim |
| Coach | Scripted local messages, visible simulated response delay, financial-advice refusal |
| Saving rules | Four modes including Custom; rounding step, monthly cap, floor, food addition, weekend multiplier, destination |
| Habit challenge | Local opt-in intention, no purchases required and no punishment for pausing |
| Social | Private milestone text copied locally, no friends backend or shared custody |
| Notifications | Local sample recaps, goal updates and reminders controlled by preferences |
| Profile/settings | Edit fictional profile; export, remember/revoke local storage, reset with confirmation |
| Security | Explains that local login is not authentication and fixture badges are not bank verification; local-storage limitations |
| Leave demo session | Returns to local entry, not a security lock or remote sign-out; remembered state is separate |
| Pause/resume | No new contributions when paused; no catch-up debits on resume |
| Transfer | Amount validation, review screen and confirmed demo transfer |
| Help | Expandable explanations, no invented live-support promise |
| Disclosures | Demo ownership, absent banking/investment/insurance, separate future permissions |

Loading exists where the UI actually waits: the simulated coach reply and local file reading. Do not add fake bank-connection spinners to imply an integration. Validation errors retain input, empty searches offer recovery, storage failures disclose session-only behavior, and rejected reversals explain the limitation. UPI failure is an explicit simulator action with no ledger effect, not a live bank response.

## Component Ownership

`src/brand.js` defines the wordmark, tagline, curated goal emoji choices and category defaults. Goal emoji buttons have descriptive accessible names and `aria-pressed` selection state; decorative goal emoji and login stickers do not replace readable labels. Platform emoji rendering can vary and needs real-device review.

`src/App.jsx` owns the logo, shell, goal picker, Home shortcuts, payment review and shared dialog focus handling. `src/ConnectedMoney.jsx` owns local entry and the four connection tabs. `src/styles.css` retains the base visual system; the new `src/connected.css` styles login stickers, connection panels, statement tables, shortcuts, emoji controls and UPI review. Keep the existing paper, Manrope and terracotta language consistent across these files.

`src/MoneyPlan.jsx` owns the advisory form and Home summary; `src/moneyPlan.js` validates inputs and calculates integer-paise results, with `src/moneyPlan.css` for presentation. `src/PhoneApp.jsx` owns installation, offline and update notices; `src/phone.css` adds phone/safe-area refinements. `vite.config.js` configures the production-only static precache and generated manifest. `pwa-assets.config.js` generates PNG, maskable and Apple touch icons from the original Rove mark, not a borrowed brand asset.

## Planning Language

Label available cash as entered, not bank verified. Subtract all unpaid commitments due on or before the next income date, including overdue bills, plus essentials and cushion. Show later commitments as excluded and avoid double-counting essentials. Expected income is only a date and is never added to available cash. Keep the signed remainder inspectable; a negative result must read as a shortfall, not spendable money.

For current plans, the daily estimate is rounded down to integer paise across calendar days until income. Flag inputs as stale when their as-of date precedes the demo date; on or after the income date, mark the plan expired and withhold the daily estimate. Do not silently roll dates forward or credit income. Planning is not an affordability guarantee, bank reconciliation, automatic saving recommendation or authorization to move money. The monthly demo schedule remains an independent control.

## Phone Delivery

The implemented phone app is a browser-installed PWA, not a native IPA/APK or store listing. Minimum targets are Safari on iOS/iPadOS 15.4+ and Android Chrome 100+, preferably contemporary maintained releases. Current Chromium, WebKit and Firefox have configured automated coverage; these targets are not an exhaustive certified browser matrix or an "all phones" promise. No real-device verification is claimed.

Installation guidance must preserve ordinary browser use as a fallback. iOS browser installation does not require native App Store distribution. Consider a native wrapper later only for validated capability gaps involving passkeys, biometric access, secure storage, push or a verified partner SDK; do not imply those capabilities are already implemented or always require native code.

Offline means a successfully cached static shell and local interactions, not bank sync, bank/identity-data caching, API/financial-response caching or queued transfers. Installation does not grant persistence consent; optional unencrypted demo-state storage remains separate, and browsers may evict caches. Updates prompt instead of automatically reloading. Keep the warning that reload discards unsaved forms and session-only data next to the explicit reload action. See [phone setup and limits](PHONE_APP.md) for HTTPS requirements and the restricted role of LAN development previews.

## Motion

The signature saving motion is an amount token travelling in the direction of the primary goal, fading into a confirmation. Desktop and mobile have different travel directions. The actual state updates immediately; an animation never serves as settlement evidence. Goal progress fills transition smoothly. Milestones at 25/50/75/100 add restrained textual celebration. Screen entry is short and subtle.

Reduced-motion users get the same state and text confirmation without travel. No constant floating objects, particles, looping ambient effects or celebratory returns. Haptics are omitted in the browser rather than claiming universal support.

## Trust And Accessibility

- Always distinguish monthly contributions, current goal balance and spending balance.
- Always label the fictional money and absence of bank access.
- Never merge local entry, identity-document permission, bank verification, statement access and payment authorization into one consent or one verified badge.
- CSV rows remain in the Connections component session and are discarded on close; optional app persistence does not include them. Keep source/staleness and estimated-category labels visible.
- Keep money-plan inputs, fictional spending balances and future verified bank signals visibly distinct. Never present a payday or imported credit as proof of salary receipt.
- Keep installation, offline readiness, demo persistence and financial permission separate; none grants the others.
- Make the reason for a zero or reduced saving inspectable.
- Explain merchant spending and saving as separate movements.
- Keep pause, transfer, export, reset and permission revocation visible and free.
- Use consistent Lucide outline icons; original flat SVG illustrations are a deliberate separate content layer.
- Label inputs, maintain keyboard focus trapping/return, support Escape, provide live feedback, and respect reduced motion.
- Never claim accessibility certification from automated tests alone.

## Before Commercial Release

Perform human visual review, real-device Safari/Android testing, screen-reader testing, Hindi and other language layout exploration, clearer high-text-scale designs, name clearance and a production partner-specific disclosure review. Include the login layout, emoji picker, keyboard-operated connection tabs, scrolling CSV table, payment review, money-plan shortfall/stale/expired states, 320px layouts, installed safe areas, offline reload and update warnings in checks. Next-phase bill calendars and recurring-merchant/subscription suggestions require user confirmation, never autonomous cancellations; verified salary signals and later recurring bank transfers require separate regulated permissions and partner launch gates. This documentation pass ran no build or tests and makes no new test-count or accessibility-pass claim. The current design is a local PWA interaction prototype, not an App Store launch approval or deployed financial service.
