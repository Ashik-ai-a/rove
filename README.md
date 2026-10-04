# Rove

**Less someday. More soon.**

A React savings-experience prototype, installable phone PWA, small public-data API backend and a critical India fintech investment thesis. Explore local advisory money planning and fictional saving journeys, plus a real public IFSC branch lookup. There is no financial backend or real money movement. This is not a production banking application or a native IPA/APK.

## Run

Node.js 20.19+ or 22.12+ recommended. Dependencies are installed in this workspace.

```sh
npm install
npm run dev
```

`npm run dev` starts both the Node API at http://127.0.0.1:3001 and Vite, normally at http://127.0.0.1:5173. Open the Vite URL; its `/api` proxy forwards to port 3001. If Vite is already running separately, use `npm run api` in another terminal instead of starting a second Vite/API pair.

To serve the built app and same-origin APIs together:

```sh
npm run build
npm start
```

Open http://127.0.0.1:3001. `npm start` serves `dist/` when present and the same API routes. `HOST` and `PORT` configure the Node listener; Vite's proxy assumes the default API port 3001. This local HTTP server is not a deployment: production needs an HTTPS reverse proxy/TLS, edge rate limiting and deployment/security review. No deployment has been performed.

Windows PowerShell in this environment blocks `npm.ps1`; use `npm.cmd run dev` (and `npm.cmd` for the other commands) without changing execution policy.

```sh
npm run build
npm test
npx playwright install chromium webkit firefox
npm run test:e2e
npm run test:pwa
```

`test:pwa` requires a production build first and starts preview on port 4173. Both Playwright web-server commands currently use `npm.cmd` for this Windows workspace. Change them to `npm` in `playwright.config.js` and `playwright.pwa.config.js` to run those browser tests on macOS/Linux. Use `npx.cmd` if PowerShell also blocks `npx.ps1`.

## Phone App

For a desktop production PWA preview, run `npm run build`, then `npm run preview -- --port 4173`, and open `http://127.0.0.1:4173`. Preview and `dev:phone` start only Vite; run `npm run api` separately for public-data features. Alternatively, `npm start` serves the built app and API together on port 3001. `npm run icons` regenerates the PNG, maskable and Apple touch icons from the Rove SVG.

`npm run dev:phone` exposes a development layout preview on your LAN. Use Vite's Network URL on a phone on the same trusted private network; `localhost` on the phone means the phone, not the computer. LAN HTTP is not a full PWA test: the development service worker is disabled, and insecure contexts can lack service workers and cryptographic APIs used by interactions. Do not disable firewalls or expose the server publicly. For installation and full phone testing, serve the production build over HTTPS on a controlled domain. No deployment has been performed here.

On supported Android browsers, use **Install Rove** when offered or the browser installation menu. On iPhone/iPad, open the HTTPS site in Safari and choose **Share > Add to Home Screen**. This is browser-installed software, not an App Store/Google Play listing. Minimum targets are iOS/iPadOS 15.4+ Safari and Android Chrome 100+, preferably contemporary maintained releases; these are not certified floors or an "all phones" guarantee. Current Chromium, WebKit and Firefox are represented in the PWA test configuration, not physical-device verification.

Only the production static app shell is precached. There is no browser/service-worker API-response cache, real bank/identity-data cache, background transfer queue or real money movement. The server's separate public IFSC and currency caches do not provide offline API access. Installation does not enable optional demo-state persistence, and browsers may evict caches. Updates prompt rather than automatically reload; finish and save edits first because reload discards unsaved forms and session-only data.

See [Phone app, support targets and roadmap](docs/PHONE_APP.md) for installation, network troubleshooting, storage limits and the slice-inspired, salary-first product direction.

## Deliverables

- [Investment thesis and all 24 requested strategy sections](docs/STRATEGY.md): sourced competitor analysis, positioning, regulatory architecture, pricing, acquisition, financial scenarios, names, UX, roadmap, risks and validation experiments.
- [Design system and interaction inventory](docs/DESIGN.md): brand, tokens, typography, screens and motion.
- [Simulated customer review](docs/CUSTOMER_REVIEW.md): a fictional 25-year-old salary-earner journey, usability risks, low-interruption sponsorship and illustrative revenue economics. Not a real user study.
- [Phone app and focused roadmap](docs/PHONE_APP.md): PWA setup, browser targets, money-plan semantics, offline boundaries and phased product decisions.
- [Integration guide and launch gates](docs/INTEGRATIONS.md): implemented public APIs, privacy and local operation, plus the still-unimplemented authentication, DigiLocker/PAN, bank verification, AA and payment integrations.
- [Feature wishlist review](docs/FEATURE_REVIEW.md): implemented/adapted/deferred/rejected decisions, API research, corrected financial claims and current verification limits. The historical strategy is unchanged.
- `src/InsightTools.jsx` and `src/insightTools.js`: local monthly recap PNG, unpaid bill calendar, user-defined emergency target and seven-day demo-ledger activity. `src/StatementBreakdown.jsx` adds full-file local debit-category filtering; `src/TravelCurrency.jsx` and `server/currency.js` add optional daily travel references.
- `server/app.js`, `server/index.js` and `src/PublicServices.jsx`: bounded public IFSC lookup, health and generic unpaid sponsor APIs, built-app serving and client controls. `scripts/dev.js` starts API and Vite together.
- `src/App.jsx`: the four main views, shared controls, onboarding, and functional dialogs.
- `src/brand.js`: Rove wordmark, tagline and goal emoji choices.
- `src/ConnectedMoney.jsx`: local entry screen and Bank & identity, Statements, Autopay and UPI demo tabs.
- `src/connections.js`: strict CSV parsing, connection-state validation and deterministic monthly contribution transitions.
- `src/MoneyPlan.jsx` and `src/moneyPlan.js`: advisory Home summary, entered planning inputs, validation and integer-paise calculations independent of money movement.
- `src/PhoneApp.jsx` and `src/phone.css`: installation guidance, offline/update notices and small-screen/safe-area refinements; `vite.config.js` configures production PWA caching and the manifest.
- `src/savings.js`: pure integer-paise savings calculations and immutable demo ledger transitions.
- `src/styles.css`: responsive visual system, motion, safe-area navigation, focus styles and reduced-motion behavior.
- `src/connected.css`: login stickers, connection surfaces, money shortcuts, emoji picker and payment-review styling.
- `tests/savings.test.js`: financial arithmetic and state-invariant tests.
- `tests/connections.test.js`: connection, statement parsing and monthly contribution domain checks.
- `tests/moneyPlan.test.js`: advisory planning arithmetic, horizons and validation checks.
- `tests/api.test.js`: public API validation, bounded upstream/cache behavior, rate limits and static-serving checks.
- `tests/e2e/app.spec.js`: desktop/mobile browser flows, layout and automated accessibility checks.
- `tests/pwa/phone.spec.js`: production shell, installation assets/guidance, money planning, offline behavior and phone/tablet layout checks across configured engines.

## Explore

1. Enter with a fictional display name, or choose **Explore sample account**. The existing entry screen only personalises the sample; it does not authenticate you or make its money yours. Home labels the sample amounts and offers **Create a money plan** directly, with no bank, PAN or payment permission required.
2. For a fresh goal, choose **Start my own demo** (also available through **Make it mine**). Completing onboarding retains your chosen goal name and target, but starts its saved amount and simulated spending at zero, clears sample activity, connection flags, schedule/run history and any prior money plan, and sets saving to paused. Export a demo you want to keep first. Zero here is simulation state; your actual bank balance is unknown. **Add fictional test funds** is a separate explicit action and does not resume saving.
3. In the sample account, open **Your rules**, choose **Ambitious**, and save. A simulated Rs 1,847 purchase now proposes Rs 153 rather than the Balanced default of Rs 53. A fresh zero-start demo needs fictional test funds and an explicit resume before it can simulate a positive saving.
4. Use **Try a demo purchase**. Change category and weekday/weekend to explore custom rules. Confirm to update the spending balance, selected goal, month total and activity together.
5. Open an activity row to inspect the source, destination, rule and reference. Simulate a saving reversal; the original purchase remains spent.
6. Create and edit goals, choose a cover and per-goal emoji, select the receiving goal, and use **Move savings** for a review-and-confirm simulated transfer.
7. Open **Insights** and **Ask a question** for scripted explanations of local demo data. The optional footer house message appears after content, not in dialogs; it can be dismissed or turned off without losing features.
8. Use the profile entry for preferences, optional sponsor messages, local-storage consent, export/reset, security, disclosures and help.
9. Open **Bank, UPI & identity**. **Find a bank branch** is a real public directory lookup: enter an IFSC, check its separate send-code permission and submit. Finding a branch does not connect or verify an account. The bank and DigiLocker/PAN fixtures below remain fictional, separately permissioned simulations.
10. In **UPI**, enable its separate simulator permission. **Open UPI payment simulator** requires the demo bank and UPI permission, then offers review, edit, simulated success or **Simulate failure**. Failure records no purchase or saving. The setup recipient selector is illustrative, not a saved payment instruction; checkout uses its own fixed fictional recipient.
11. In **Statements**, download the fictional CSV, choose a file, inspect its preview and confirm a session import. Delete it explicitly or close the Connections dialog to discard it. Imports never alter balances, ledger entries or saving rules.
12. In **Autopay**, review an amount, day (1-28), destination, shared monthly cap and balance buffer, then enable the demo schedule. Both bank and identity fixtures are required. Choose a valid due demo date and press **Run due demo contribution**. There is no background execution or real mandate.
13. In the money plan, enter the available amount and as-of date, next expected income date, unpaid commitments, essentials and cushion. Review the breakdown and save; this changes only advisory inputs, never balances, goals or the schedule.
14. In **Insights**, create a local monthly recap PNG (amounts hidden by default, never names or goal details), calculate an emergency target from essentials and 1-12 chosen months, or view unpaid money-plan commitments on the bill calendar. Statement categories describe the entire imported file, not a month-on-month trend. Trip goals default to INR; explicitly request a foreign-currency reference only for an overseas budget. Goal amounts stay local and unchanged.

## Public APIs

With the API running, use these requests (PowerShell users should use `curl.exe`):

```sh
curl -i http://127.0.0.1:3001/api/health
curl -i http://127.0.0.1:3001/api/ifsc/HDFC0000001
curl -i http://127.0.0.1:3001/api/currency/INR/THB
curl -i http://127.0.0.1:3001/api/sponsors
```

Health returns `mode: "public-data-only"` and `liveBanking: false`; it is not an upstream availability probe. IFSC uses the fixed `https://ifsc.razorpay.com/` host, validates and allowlists response fields, and caches at most 500 public records for 24 hours in server memory. A directory `404` does not mean a customer's bank account is invalid. Outages and malformed responses produce errors, never fictional branch results. All public APIs accept `GET` only, reject query strings and request bodies, and share a default limit of 30 requests per minute per socket IP. See the [integration guide](docs/INTEGRATIONS.md#implemented-public-apis) for response and deployment details.

Currency uses keyless Frankfurter v1 daily ECB references, not live quotes. The allowlist is INR, USD, EUR, GBP, JPY, THB, SGD, AUD and CAD; only the pair is sent. Responses include `source`, `rateDate`, `fetchedAt`, `cached` and `stale`. The server caches for one hour; on refresh failure a labelled stale rate is allowed only within seven days of fetching and ten days of its actual rate date, checked against server time, not the demo date. Fees/spreads are excluded; see the [currency contract](docs/INTEGRATIONS.md#currency-reference).

`GET /api/sponsors` returns a static, generic Rove house message, not a simulated third-party advertiser or ad-network integration. No paid advertiser is configured and actual advertising revenue is zero. The single `insights-footer` placement receives only enable/action callbacks, never customer balances, goals or transaction data. There is no targeting, tracking SDK, impression/click telemetry or fabricated analytics. Its tab-session marker suppresses repeat displays when session storage is available; **Optional sponsor messages** can be disabled in Settings. That preference is long-lived only with device-storage consent; otherwise it is in-memory for the current app session. Storage-blocked limitations and illustrative economics are in the [customer review](docs/CUSTOMER_REVIEW.md#low-interruption-sponsors).

## Statement Import

The exact CSV header is `date,description,debit,credit`, in that order. Use real calendar dates in `YYYY-MM-DD`, nonempty plain-text descriptions of at most 200 characters, and a positive rupee amount with up to two decimals in exactly one of debit or credit. Leave the other field empty; do not use currency symbols or amount grouping separators. Malformed quoting, invalid dates, duplicate transactions within the file and unsafe totals are rejected. Limits are 100,000 bytes and 500 data rows.

```csv
date,description,debit,credit
2026-09-01,"Demo cafe, breakfast",125.50,
2026-09-02,Demo metro,40,
2026-09-03,Fictional allowance,,1000
```

Parsing happens locally. Rows and previews live only in the Connections component session, not in `localStorage` or an upload. Category labels are keyword estimates; historical credits are not verified salary and the snapshot is not a current bank balance. Use fictional or redacted statements, not sensitive personal data.

## Financial Behavior

All internal amounts are integer paise. Display uses Indian rupee formatting. Round-ups use `(step - amount % step) % step`, so exact multiples produce zero base roundup.

The separate money plan subtracts unpaid commitments due through the next income date inclusive (including overdue bills), essentials and cushion from the entered available amount. Later bills are disclosed but excluded; expected income is a date, not additional cash. A current daily estimate divides the nonnegative remainder by days until income, rounded down to the paise. Negative remainders remain visible as a shortfall. Inputs older than the demo date are flagged stale and the daily estimate is suppressed until reconfirmed; plans also expire on the income date with no daily estimate or automatic income credit. These inputs are not bank verified, not an affordability guarantee, and not automatically linked to simulated purchases, saving or imported statements.

Rule precedence:

1. Base round-up at the selected rupee step.
2. Optional Rs 50 addition for the Food category.
3. Optional 2x multiplier on weekends, applied to the base plus food addition.
4. Limit the result to the minimum of monthly cap remaining, post-purchase balance above the buffer, and goal amount remaining.
5. If paused, contribute zero. No missed contribution is backfilled on resume.

The simulator still records a valid purchase when saving is paused or safety rules reduce saving to zero. Invalid or unaffordable purchases do not change any balances.

The monthly total is settled contributions, not net cash flow. Withdrawals reduce the goal balance but do not reopen the saving cap. Reversals return the original saving, mark the original activity as reversed, and release its cap usage. Reversals are refused if already reversed or the goal balance cannot cover them. The purchase itself is not refunded.

Seeded opening balances predate the visible ledger. Initial goal balances therefore exceed visible September contributions; this is disclosed in the app. The demo starts in September 2026 rather than following the device clock. Successful dated simulations can advance the demo date; monthly cap accounting uses the contribution month. Historical seeded rules may differ from the currently selected rule.

Monthly schedules share the roundup cap and spending-balance floor, and cannot overfill a goal. A run can be reduced to the smallest available headroom. At most one positive scheduled contribution is allowed per calendar month across goals; a reduced contribution consumes that occurrence. Failed or blocked attempts do not consume it. Reversing a contribution, changing its goal or editing/disabling/re-enabling the schedule does not clear completed-month history. Past completed months cannot be replayed, and missed months are not backfilled. This is a local-state duplication guard, not durable production idempotency.

Disconnecting the demo bank or removing demo identity disables the schedule; reconnecting requires a fresh schedule review. Removing UPI permission disables the UPI simulator, not the separate monthly schedule. Profile payday alone does not configure a schedule or prove salary arrived.

## Honest Boundaries

- No money moves. A real public-data backend exists, but no financial backend, real account authentication, KYC, bank partner, UPI feed, payment mandate, investment, deposit or insurance. Public IFSC results describe branches only. Connection badges refer to local fictional fixtures, not even a live provider sandbox. Real OTP, DigiLocker requester credentials, eligible FIU/AA access and bank/mandate agreements remain launch dependencies.
- The login screen uses a `rove-demo-session` marker in `sessionStorage`, with in-memory fallback. No password, phone number, OTP or identity credential is requested. **Leave demo session** is not a security lock, remote logout or deletion of optionally remembered demo state.
- No production payment/settlement lifecycle is implemented. Valid demo contributions settle immediately. The UPI failure button is an explicit no-debit simulation, not evidence of a bank failure; it creates no failed ledger entry. There are no pending callbacks, reconciliation or real refund workflows.
- The strategic recommendation is bank-partner, payday-first saving. Current monthly contributions run only through the explicit demo button; no timer, server scheduler, salary detection or real debit exists.
- The coach is local scripted logic, not an LLM. It makes no API call and cannot change rules or initiate transactions.
- Sharing copies privacy-conscious text; the separate monthly recap downloads a locally generated PNG with amounts hidden by default and no names or goal details. There are no live friends, contacts, group custody, invitations, leaderboards or financial rewards.
- Weekly activity uses the seven calendar days ending on the demo date, counting positive settled contributions and excluding future/reversed savings and withdrawals. Records are incomplete, not a verified streak or a basis for missed-day penalties. Challenge membership remains a local intention.
- Long-lived persistence is optional and off for fresh sample exploration. Once enabled, fictional app state, including connection flags and saved schedule/history, is stored unencrypted in this browser's `localStorage`. The existing key `saanjh-demo-v1` is intentionally preserved for returning users; the product brand is Rove, and the key is not a rename omission. Preferences support export, revocation and reset. Imported CSV rows and the illustrative UPI recipient selection are never included in this persisted state.
- Font files and illustrations are bundled locally. There are no analytics, remote image dependencies or external font requests.
- Planning inputs and CSV rows stay local. The IFSC is sent only after its checkbox and submit action; optional currency lookup sends only the pair, and the generic sponsor request sends no financial payload or query. Network infrastructure necessarily receives IP/network metadata. There is no application request logging; the server caches only public branch and currency information, with separate short-lived IP counters for rate limiting. Hosting/proxy/provider logs need their own production privacy review; this is not a promise of anonymous networking.
- Light mode only, deliberately. No native haptics, push notifications, live support, live payment checkout or biometric security claims.
- Brand names have not been cleared for trademarks or domains. Regulatory research is not legal advice or permission to launch.

## Verification Limits

Verified after the reviewed-feature release: production build passed; 142 domain/API tests and 64 desktop/mobile browser tests passed; 8 production cross-browser tests passed with one existing Windows WebKit offline-reload test skipped. An unmocked INR/USD request through the Node server and built goal-detail UI returned Frankfurter reference data with its source date. The earlier live IFSC journey also passed. iPhone offline reload remains unverified. A successful build or public-data endpoint is not a production financial service or security audit.

The existing end-to-end suite uses Chromium at desktop and mobile-emulated sizes; the production PWA suite exercises current Chromium, WebKit and Firefox at phone sizes, with 320px and tablet checks. Automated accessibility coverage includes existing app surfaces and the new plan dialog. Mobile emulation is not real iOS Safari/Android-device verification, and browser floors are targets rather than a certified matrix. Axe checks cannot establish full accessibility compliance; manual screen-reader, usability, installation and real-device review remain necessary. The update prompt is implemented but a two-version upgrade has not been exercised end-to-end.

Check local entry/leave behavior, separate permissions and revocation, UPI review/failure no-debit behavior, strict CSV validation and disposal, monthly occurrence replay protection, cap/floor limits, reversals, persistence and reset. Browser screenshots are generated under `test-results/`; no new visual approval is claimed here. The prototype is suitable for evaluating concepts and interactions, not production financial use.
