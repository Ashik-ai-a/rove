# Rove Simulated Customer Review

## Evidence Boundary

This is a code-informed browser scenario for a fictional customer, not a real user study. No customer was recruited, interviewed or observed; the difficulties below are hypotheses, not participant quotes or measured outcomes. The implementation pass executed automated first-arrival, sample-isolation, sponsor and lookup/error journeys on desktop/mobile. It also verified an unmocked HDFC0000001 directory lookup through the built app and Node server. These checks establish behavior, not customer satisfaction or product-market fit.

Code reviewed: `src/App.jsx`, `src/ConnectedMoney.jsx`, `src/MoneyPlan.jsx`, `src/moneyPlan.js`, `src/PublicServices.jsx`, `server/app.js`, `server/index.js`, `scripts/dev.js` and `vite.config.js`. See the [README](../README.md) for operation and the [integration guide](INTEGRATIONS.md) for public API contracts and financial launch gates.

## Fictional Persona

Mira is a fictional 25-year-old salaried customer earning Rs 45,000 take-home each month. She wants to build a Rs 30,000 safety-net goal and understand what remains until payday, without granting bank permissions just to try a planner. Age, salary, goal and scenario amounts are invented, not collected customer data or ad-targeting segments.

The useful first outcome is an understandable plan with visible assumptions, not a bank-link badge, a larger round-up or an ad click. Use fictional details throughout the scenario.

## Journey And Difficulties

| Stage | Simulated difficulty or question | Current behavior and remaining boundary |
| --- | --- | --- |
| Entry | A personalised greeting could make sample money look like her own. | The existing entry only changes the display name and opens a local demo session. Its copy says it personalises the sample, not a real account. Home explicitly labels sample amounts. No OTP or account authentication exists. |
| First useful action | Bank/identity shortcuts could imply that planning requires sensitive permissions. | Home's first-steps section offers **Create a money plan** directly, with no bank, PAN or payment permission required. The optional connection journeys are separate. |
| Own goal | Keeping seeded saved amounts after naming a new goal would falsely imply progress. | Completing **Start my own demo** now keeps her chosen name/target but sets goal savings and simulated spending to zero, clears sample history and connection state, removes the schedule/run history and prior money plan, and pauses saving. Zero does not mean her actual bank balance is zero; that remains unknown. |
| Planning | Monthly salary, money currently available, goal savings and daily estimates could be confused. | Enter available money separately from the expected income date. Income is not credited into available money. The breakdown subtracts unpaid commitments, essentials and cushion; saving the plan changes no simulated balance, goal or mandate. |
| Returning later | An old daily estimate could look safe despite stale inputs. | Inputs older than the demo date suppress the daily allowance and ask for reconfirmation. The plan also expires on the expected income date without crediting salary. This uses the demo calendar, not live salary detection. |
| Trying saving | A new zero balance cannot fund a simulator purchase. | **Add fictional test funds** explicitly adds Rs 10,000 of simulation money, not a bank credit. Saving remains paused until explicitly resumed. The pause, cap and spending buffer are separate from the advisory plan. |
| Branch lookup | A successful IFSC result could be mistaken for a connected account. | A separate checkbox and submit send the public code to the real directory API. Results identify only a branch; no account, ownership, PAN, balance, UPI or saving authority is established. |
| Statements | Historical credits could look like verified salary or a current balance. | CSV parsing/preview is local, categories are estimates, and imports never update balances or saving history. Closing Connections discards imported rows. |
| Insights | Monetisation could interrupt planning or exploit financial anxiety. | One optional generic footer house message follows Insights content. No paid advertiser is configured, no financial state is passed to the slot, and core functionality does not depend on seeing it. |
| Leaving | A remembered display name could be mistaken for secure account access. | Session entry is not authentication. Long-lived demo storage is optional and unencrypted; leaving is neither a security lock nor deletion of remembered data. |

The main confusion being addressed is retained sample money, not merely visual polish. The code's onboarding completion explicitly sets `balance: 0`, `paused: true`, `transactions: []`, `connections: {bank: false, identity: false, upi: false}`, `schedule: undefined`, `scheduleRuns: []` and `moneyPlan: undefined`, and replaces the goal list with one chosen goal at `saved: 0`. It retains the chosen goal target, not seeded progress. Existing demo data should be exported before this replacement.

## Browser Scenario

The following is a reproducible moderated-test script. Automated tests cover the key invariants; the exact persona script and subjective comprehension still need real participants:

1. In a fresh browser context, enter a fictional name or choose **Explore sample account**. Confirm that entry is described as local, sample amounts are labelled, and no phone, PAN, account number or bank permission is needed for **Create a money plan**.
2. Open **Start my own demo**, enter Mira, Rs 45,000 monthly income, payday 1, and a Rs 30,000 goal named "My safety net". Complete the simulation acknowledgement with device storage unchecked. Confirm the selected goal name/target remain, both simulated balances start at zero, activity is empty, bank/identity/UPI flags are off, the schedule and its history are gone, and saving is paused. Treat the real bank balance as unknown.
3. Create a plan as of demo date 2026-09-09 with Rs 20,000 available, next income on 2026-10-01, Rs 8,000 unpaid rent due 2026-09-15, Rs 5,000 essentials and Rs 2,000 cushion. Expect a Rs 5,000 remainder over 22 days and a Rs 227.27/day planning estimate, rounded down to paise. No salary or goal contribution is added.
4. Review with an as-of date of 2026-09-08, before the demo day. Expect a stale warning and no daily estimate, not the previous reassuring figure. Restore current inputs before using the estimate. On/after the income date, expect expiry and no automatic salary credit. A shortfall should be visible rather than turned into an invitation to borrow.
5. Use the separate fictional-funds action if testing purchases. Confirm it does not unpause saving. Resume explicitly only for the simulator, inspect purchase and saving as separate amounts, and check that a money-plan edit never mutates either balance.
6. In **Bank & identity**, enter public IFSC `HDFC0000001`. Before checking the lookup permission, no lookup should be sent. After checkbox and submit, inspect `/api/ifsc/HDFC0000001` and a public result or honest service error. A directory miss must not mark any account invalid; an outage must not return a fake branch or block local planning.
7. Open **Insights** with the API available. Inspect the generic `/api/sponsors` GET without query/customer data and the single labelled Rove house message after content. Open a dialog and confirm it is suppressed. Dismiss it, navigate away/back and reload in the same tab to check the session cap; do not interpret campaign loading as a measured impression.
8. Turn off **Optional sponsor messages** in Settings. Confirm core features remain available and the slot is disabled. Without device-storage consent the preference is only in-memory for the current app session; with consent it is part of remembered demo state. Check these separately from the tab-scoped seen marker, including storage-blocked behavior.
9. Import only fictional/redacted CSV for preview, then close Connections and confirm rows are discarded. Review consent revocation, export and reset separately from leaving the demo session. Never submit real financial identifiers to fixture forms.

Residual usability questions require actual research: do people distinguish simulation zero from an unknown bank balance, understand current available money versus monthly salary, notice stale warnings, find sponsor controls, and finish planning comfortably on a phone? This scenario supplies no completion rates, satisfaction scores, willingness-to-pay evidence or claim that the ad design is proven non-irritating.

## Low-Interruption Sponsors

The implemented surface is one generic `insights-footer` placement after useful content, not an interstitial, sticky obstruction or dialog insertion. It is suppressed while dialogs are open, with dismiss and turn-off controls. No ads belong in onboarding/consent, payment review, failure, withdrawal, shortfall or emergency decision flows. The design aims to reduce interruption; that is not measured customer acceptance.

`SponsorSlot` receives only `enabled`, `onOpenPlan` and `onDisable`, not profile, salary, balance, goal, transaction or distress data. `GET /api/sponsors` accepts no query string or request body and is rate-limited with the other routes. It returns the same server-owned Rove house message for everyone, with `paid: false` and an internal money-plan action. There is no configured paid advertiser, third-party ad SDK, targeting engine, tracking pixel, impression/click endpoint, conversion reporting or fabricated analytics. Actual revenue is zero. The current client accepts unpaid house campaigns only, not arbitrary paid ads.

After a valid campaign load, `rove-sponsor-seen` in `sessionStorage` suppresses another display after remount/reload for that tab session. This is not a viewability measurement. If storage is blocked, the component has only mounted-instance state and cannot promise a cross-remount cap; there is no tracking fallback. Dismissal hides the current slot. The Settings toggle or **Turn off sponsor messages** sets `sponsorMessages: false`. That preference persists long-term only with existing device-storage consent; otherwise it is in-memory for the current app session. Disabling messages never gates planning or saving simulations.

Any future paid sponsor must be clearly labelled, generic and supplementary to the product. Do not use financial data to target lending, betting, risky gold/investment cross-sells or people in distress. Do not encourage spending to create round-ups or more ad inventory. A future campaign contract, creative review, privacy design and honest measurement policy would be separate work, not implied by this house slot.

## Sponsor Economics

All figures below are illustrative INR (Rs), not observed traffic, advertiser quotes, measured fill, achieved eCPM or a revenue forecast. Assume **Rs 150 NET eCPM**, meaning publisher receipts per 1,000 eligible filled views after ad-network/revenue-share deductions, not profit after all operating costs.

```text
Monthly revenue = MAU * visits/month * placements/visit
                  * eligible-view fraction * paid fill / 1,000 * NET eCPM

100,000 * 8 * 1 * 0.5 * 0.6 / 1,000 * Rs 150 = Rs 36,000/month
Rs 36,000 / 100,000 active users = Rs 0.36 per active user/month

1,000,000 MAU at the same assumptions = Rs 3,60,000/month
Rs 3,60,000 * 12 = Rs 43,20,000/year = Rs 43.2 lakh/year
```

At 100,000 MAU this assumes 800,000 placement opportunities, 400,000 eligible views and 240,000 paid filled views. It does not imply that every app visit reaches Insights or earns money. Once-per-tab caps, dismissals, opt-outs and failure to reach the footer reduce eligible inventory; the 0.5 fraction is an unvalidated simplifying assumption, not proof that these effects are accounted for in real usage. Paid fill is assumed only for a hypothetical future advertiser, not the current endpoint. House-message views must be excluded from paid inventory and revenue.

At one million MAU the example yields Rs 3.6 lakh per month and Rs 43.2 lakh per year, **not Rs 100 crore**. Today no paid advertiser is configured, so paid fill and actual ad revenue are zero. Hosting, sales, operations, compliance and taxes still affect viability; NET eCPM is not net business profit. Ads are a possible supplementary revenue stream, not evidence for an ad-funded financial-service business or a reason to weaken privacy/caps.

## Working API Boundary

`npm run dev` starts the real Node API on port 3001 and Vite with `/api` proxying. If Vite is already running separately, use `npm run api`. For the built app, run `npm run build` then `npm start` to serve `dist/` and same-origin APIs at http://127.0.0.1:3001. See the [integration guide commands](INTEGRATIONS.md#run-and-inspect) for curl checks and Windows variants. Production still needs HTTPS reverse proxy/TLS, edge rate limiting and deployment/security work; no deployment is claimed.

IFSC is a live public-directory integration using the fixed Razorpay host, bounded validated public fields and a bounded 24-hour server cache. The default shared rate limit is 30 requests per minute per socket IP. There is no arbitrary-host proxy, PAN/account/balance lookup or fake response on outage. Health explicitly returns `liveBanking: false`; sponsors is a real API returning static house content, not a simulated third-party ad integration.

The IFSC is sent only after checkbox and submit. Infrastructure necessarily receives IP/network metadata; the application has no request logging, stores only public directory records in its data cache, and keeps separate temporary IP rate counters. Hosting/proxy/upstream log retention remains a deployment concern. Planning and CSV processing stay local; none of those financial inputs are sent to either public service.

Real OTP requires provider onboarding, credentials and authenticated server sessions. DigiLocker requires approved requester/partner access, client credentials and a server-side authorization flow. AA access requires an eligible regulated FIU arrangement and licensed AA, not an unrestricted API key. Real bank verification and saving mandates require separately approved bank/provider contracts, consent, authorized rails, credential handling and reconciliation. None is enabled by finding a branch, entering a display name or approving a fictional fixture. The existing detailed [financial integration requirements](INTEGRATIONS.md#real-login) still apply.
