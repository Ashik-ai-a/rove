# Rove Phone App

## Product Direction

Build a calm, salary-first money companion: understand today's available cash, see what is due before the next income date, and keep goals understandable. Learn from slice's simplicity, short journeys and clear controls, not its brand, visual identity or presumed product entitlements. This is a design comparison, not an affiliation or a claim that Rove offers slice's banking products. See the [competitor research](STRATEGY.md#4-competitor-analysis) for the broader context.

The intended financial direction is planning and saving from bank cash, not extending credit or treating a credit limit as spendable savings. Rove is currently a local prototype, not a bank or lender. It has no regulated partner, real authentication, bank-verified balance, salary feed or live money movement. A salary-first strategy does not mean salary has been detected.

## Available Now

- A responsive, installable Progressive Web App (PWA) using the existing Home, Goals, Activity and Insights navigation, with Connections kept separate from real banking claims.
- Home's money plan: user-entered available amount, unpaid commitments, everyday essentials and a cushion, with an inspectable advisory calculation.
- Android installation prompt when the browser supplies one, manual browser-menu guidance otherwise, and Safari Share > Add to Home Screen guidance for iPhone and iPad.
- Production-only static app-shell precaching, an offline indicator and a user-controlled update prompt. No bank sync, real offline transfers or queued financial instructions.
- A generated web manifest, 192px and 512px PNG icons, a 512px maskable icon and a 180px Apple touch icon. `npm run icons` regenerates assets from `public/rove-icon.svg` using `pwa-assets.config.js`.
- Small-screen layout refinements targeting 320 CSS pixels, safe-area spacing, scrollable dialogs and dynamic viewport heights with `vh` fallbacks. These are implemented layout provisions, not proof of universal device support.

This is not a native IPA/APK, an App Store or Google Play listing, or a completed deployment. On iOS, this PWA can be installed through the browser; native app distribution requirements are not prerequisites for that path. A native wrapper is a later decision, only if validated requirements for passkeys, biometric access, secure storage, push or a verified partner SDK cannot be met adequately on the target web platforms. Some of those capabilities are available on the web; none alone automatically justifies a wrapper, and none is a current security or delivery claim.

## Money Plan

`src/MoneyPlan.jsx` provides the form and Home summary; `src/moneyPlan.js` owns validation and the pure integer-paise calculation. Inputs are separate from the demo spending balance, goals, imported statements and monthly contribution schedule. No amounts are assumed or automatically linked.

```text
planning remainder = entered available amount
                   - unpaid commitments due on or before next income date
                   - everyday essentials until income
                   - cushion
```

All entered commitments are unpaid. The horizon includes older overdue bills with no lower date cutoff, and bills due on the income date itself. Later commitments are shown but excluded from this calculation. Avoid counting essentials twice. Expected income supplies a date only: no expected salary or other income amount is added to available cash.

For a current plan, the daily estimate is the nonnegative remainder divided by calendar days from the demo date to the expected income date, rounded down to an integer paise. A negative remainder stays negative in the breakdown and produces an explicit shortfall, not a positive allowance or a recommendation to save. The calculation uses calendar days in UTC to avoid timezone rounding.

Inputs are stale when their as-of date precedes the demo date; the daily estimate is suppressed until the amount and date are reconfirmed. The plan expires on or after the expected income date, with no daily estimate and no automatic income credit. Review the entered amount and dates; these warnings follow the app's demo date, not a live bank feed or continuously advancing device clock.

The plan is advisory, not bank verified and not confirmation of affordability. Saving it changes only the plan. It does not reserve cash, alter balances or ledger entries, enable a schedule or initiate a transfer. Conversely, simulated purchases and contributions do not automatically reconcile these separate inputs. Saved plans can be included in separately consented demo-state persistence; unsaved form edits are not saved.

## Phone Targets

| Environment | Target and limitation |
| --- | --- |
| iPhone / iPad | Safari on iOS/iPadOS 15.4+ as the minimum target; use a contemporary maintained release where possible. Browser use and manual home-screen installation are the intended paths. |
| Android | Chrome 100+ as the minimum target; prefer a contemporary maintained release. Install prompt eligibility depends on browser, device and site state; the browser menu or ordinary browser use remains the fallback. |
| Other browsers | Contemporary Chromium, WebKit and Firefox are represented in automated test configuration. Firefox's build target is 100+, but installation behavior is browser-specific. Embedded browsers may require opening the site in Safari or Chrome. |
| Layout | Phone widths down to 320 CSS pixels, plus tablet and desktop layouts. Keyboard, zoom, orientation and safe-area behavior still need physical-device review. |

These version floors are minimum implementation targets, not an exhaustive certified compatibility matrix or evidence of tests on those exact old releases. Current Playwright engine testing does not certify every iOS/Android version. There is no "all phones" guarantee, feature-phone promise or real-device verification claim.

## Run And Install

### Desktop Production Preview

```sh
npm install
npm run build
npm run preview -- --port 4173
```

Open `http://127.0.0.1:4173` on the computer running Vite. This previews the production bundle, manifest and service worker. Desktop loopback is treated as a trustworthy origin for development. Visit online first and wait for successful shell caching before trying offline reloads. Vite preview is a local verification server, not a production hosting service.

### Limited LAN Preview

```sh
npm run dev:phone
```

On a trusted private network, open Vite's Network URL on a phone connected to that same network, normally `http://<computer-LAN-IP>:5173`. `localhost` or `127.0.0.1` on the phone refers to the phone, not your computer.

This command binds the development server to all interfaces. Use it only for a controlled layout preview; stop it when finished. The development service worker is disabled, and insecure LAN HTTP does not support service workers or secure-context cryptographic APIs such as `crypto.randomUUID()` reliably. Some interactions can therefore fail. It is not a valid installation, full-functionality or offline test.

If the connection fails, check that both devices use the same private network, the printed address and port are correct, and Wi-Fi client isolation, VPN routing or a firewall is not blocking access. If needed, allow only the development server/port on the trusted private network under your local policy. Do not disable the firewall, expose the server to arbitrary networks, open router port forwarding or create a public tunnel merely to test the layout.

### Real Phone Installation

Use the production build served over HTTPS on a controlled domain with a valid certificate. The manifest currently assumes origin-root hosting (`id`, `scope` and `start_url` are `/`); the host must serve the static bundle, manifest and service worker correctly. No such deployment has been performed as part of this documentation work.

1. Open that HTTPS site while online on the phone.
2. On Android Chrome, choose **Install Rove** if offered, or use the browser's **Install app** / **Add to Home screen** menu option. The app cannot force the browser to offer installation.
3. On iPhone or iPad, open in Safari, tap **Share**, then **Add to Home Screen**; use **Open as Web App** if offered. Menu wording varies by release.
4. Launch from the home screen. If installation is unavailable, continue in the browser. Installation creates neither an authenticated account nor a bank connection.

Windows PowerShell in this workspace blocks `npm.ps1`; use `npm.cmd` and, if necessary, `npx.cmd` without changing execution policy.

## Offline And Updates

`vite-plugin-pwa` generates the production service worker. Its precache is limited to build-time static assets: HTML, JavaScript, CSS, fonts, PNGs and SVGs. There is no runtime response-caching rule, API/financial-response cache or background payment queue. `/api`, `/auth` and `/oauth` routes are excluded from the navigation fallback. Bundled fictional fixtures are part of the static demo code, not fetched bank data.

No real bank or identity data is cached by the service worker. CSV imports stay in the Connections component session and are discarded on close. Optional, unencrypted `localStorage` for fictional demo state is a separate mechanism with separate consent; installation and shell caching do not turn it on. Do not enter sensitive bank or identity data into this prototype.

After a successful online cache fill, local planning and simulations can remain available offline. Browser storage can be evicted or cleared, so offline availability and retention are not guaranteed. The offline indicator reflects browser network status, not bank reachability. No real transfer works online or offline, and nothing is queued to execute after reconnection.

Updates use `registerType: "prompt"`, not automatic reloads. When a new version is ready, finish and save edits before choosing **Reload app**; reloading discards unsaved forms and session-only data. Dismissing the prompt lets the user continue without an immediate forced update.

## Focused Roadmap

| Phase | Product slice | Boundary / release gate |
| --- | --- | --- |
| Now | Money plan and Home clarity, understandable goals, explicit Connections permissions and inspectable calculations. Keep source, demo status, shortfall and staleness visible. | Implemented local prototype; test comprehension before expanding the feature set. No bank/lender claims or implied affordability guarantee. |
| Next | User-confirmed bill calendar; recurring-merchant suggestions that users confirm as subscriptions; clear edit/remove controls. | Detection is a suggestion, not a fact. No autonomous subscription cancellation, inferred authorization or bill payment. |
| Next | Salary-aligned planning with a verified salary signal only through a permitted, regulated partner integration and separate explicit permission. | A payday, self-reported confirmation or CSV credit is not bank verification. Without an approved signal, retain clearly labelled manual inputs rather than claim salary arrival. |
| Next | Richer localisation, accessibility and an offline-only personal planner option with explicit storage/export/deletion choices. | No silent bank-data caching. Validate language layouts, screen readers, text scaling, storage loss and shared-device privacy; the current English demo is not that completed product. |
| Later | Real authentication and partner-approved recurring bank transfers, with review, skip/reduce, revocation and clear settlement status. | Requires regulated partner agreements, approved fund flow, secure backend, durable idempotency, reconciliation, failure handling and operational readiness. Current Autopay remains a manually run simulation. |

Prefer evidence of repeat planning usefulness and trust comprehension over adding credit, rewards or more navigation. Native packaging is not the next milestone by default. See [integration launch gates](INTEGRATIONS.md) before any money-moving work.

## Verification

```sh
npx playwright install chromium webkit firefox
npm test
npm run build
npm run test:e2e
npm run test:pwa
```

`test:pwa` uses the already-built production bundle and starts preview on port 4173. Its projects use current installed Chromium with a Pixel 7 profile, WebKit with an iPhone 13 profile, and Firefox at a phone-sized viewport. Coverage includes manifest/icon availability, install guidance, plan save/cancel behavior, static cache inspection, offline reload without silently persisting the plan, 320px/tablet layout and an automated accessibility check of the plan dialog. `npm test` also includes `tests/moneyPlan.test.js`.

Both Playwright configurations currently invoke `npm.cmd` in their web-server commands for this Windows workspace. For macOS/Linux, use `npm` in `playwright.config.js` and `playwright.pwa.config.js`. Ensure any reused local server serves the intended build; a stale preview can give misleading results.

Latest verification: 37 domain tests and 38 desktop/mobile flow tests pass; 8 production cross-browser tests pass. Offline reload passes in Chromium and Firefox. The Windows Playwright WebKit offline-reload test is explicitly skipped after reproducible internal navigation errors, not considered passed. Its online planning, offline-status and 320px/tablet layout checks pass. iPhone offline reload remains a physical-device release gate.

Actual iOS/Android installation, two-version update behavior, physical keyboards, screen readers, cache eviction and low-end-device performance still require manual verification. Browser emulation and automated accessibility checks do not establish real-device support or accessibility certification. No native store package or public HTTPS deployment was produced.
