# Rove Integration Guide

**Less someday. More soon.** Implemented public-data APIs and remaining production financial-integration requirements, not a provider endorsement or legal permission to launch. Read alongside [Strategy sections 10-11](STRATEGY.md#10-architecture), [prototype boundaries](STRATEGY.md#20-prototype-boundaries) and the [simulated customer review](CUSTOMER_REVIEW.md).

## Current Boundary

Rove is a React/PWA prototype with a real Node public-data backend, not a financial backend. The IFSC route contacts Razorpay's public branch directory on cache misses; this is not Razorpay payment processing or a bank-account integration. Optional travel conversion uses Frankfurter daily currency references, not live FX. Health and sponsor routes are real HTTP APIs returning local service status and a static Rove house message. No DigiLocker, PAN-verification service, Account Aggregator (AA), OTP provider or bank/PSP financial service is integrated. A fixture labelled "sandbox" is a local illustration, not a connection to a provider sandbox. There are no production financial credentials, authenticated server sessions, real mandates or actual money movements.

| Surface | What exists | What it does not establish |
| --- | --- | --- |
| Login screen | Fictional display name or sample entry; `rove-demo-session` marker in `sessionStorage`, with memory fallback | Authentication, verified phone ownership, identity, protected account access or remote logout |
| Money plan | Implemented local advisory arithmetic and direct Home entry without bank permissions; stale daily estimates suppressed | Verified balance, affordability guarantee, salary arrival or debit authority |
| Public IFSC | Real server-mediated lookup of public bank/branch fields, with source, fetch time and cache label | Account existence, ownership, PAN linkage, balance, UPI enablement or bank verification |
| Travel currency | Optional pair-only lookup, source/rate date/fetch time and cache/stale labels; INR remains the goal currency | Live/executable quote, fees, spreads, foreign holdings or authority to change a goal |
| Local insight tools | Monthly recap PNG, unpaid bill calendar, user-chosen emergency target, seven-day ledger activity and full-file CSV debit categories | Verified finances, paid bills, RBI advice, credit/health score, population benchmark or live community |
| Sponsor API | Static generic Rove house message, `paid: false`, one optional Insights footer | Paid advertiser, third-party ad integration, tracked impression, conversion or revenue |
| Bank fixture | Separately consented fictional account ending 0042 | Account existence, ownership, current balance, statement access or debit authority |
| Identity fixture | Separately consented fictional DigiLocker/PAN document | Live DigiLocker authorization, PAN verification, bank discovery or completed KYC |
| UPI setup | Separate local permission and illustrative recipient selector | Live VPA validation, bank linkage, payment address ownership or payment authorization |
| UPI review | Fixed fictional recipient; review/edit, immediate simulated success or explicit no-debit failure | PSP submission, asynchronous settlement, bank failure evidence or refund processing |
| Monthly plan | Reviewed amount/day/goal/cap/floor and manual **Run due demo contribution** | Background autopay, salary detection, mandate registration or issuer notification |
| CSV statement | Strict local preview/confirm/delete with keyword category estimates | Bank verification, current available balance, live UPI feed or authority to change the saving ledger |

Fresh sample exploration does not enable long-lived app persistence. If the user enables it, fictional state, connection flags and monthly run history are stored unencrypted under the intentionally preserved `saanjh-demo-v1` key. The brand is Rove; retaining that key avoids discarding returning users' saved demo state. Imported CSV rows and the UPI setup recipient selection are component-session-only and excluded from persisted app state. Leaving the demo session is not a security lock or deletion of remembered data.

The existing display-name entry personalises the sample only. Home explicitly labels sample amounts and offers direct planning without bank/PAN/payment permission. Completing **Start my own demo** retains the chosen goal name/target but resets goal savings and simulated spending to zero, clears transactions, bank/identity/UPI flags, schedule and run history, and prior advisory inputs, and sets `paused: true`. This zero is not a claim about the actual bank balance, which remains unknown. Adding fictional test funds is explicit and leaves saving paused.

## Implemented Public APIs

Implementation: `server/app.js`, `server/index.js`, `server/currency.js`, `src/PublicServices.jsx` and `src/TravelCurrency.jsx`. These are real HTTP endpoints, not simulated third-party integrations. IFSC and currency have external data dependencies; health and sponsors are server-owned responses. See the [feature review](FEATURE_REVIEW.md) for local tools, API selection and deferred/rejected wishlist items.

| Route | Success | Failure/boundary |
| --- | --- | --- |
| `GET /api/health` | `status: "ok"`, `mode: "public-data-only"`, `liveBanking: false` | Process response, not a live-bank or upstream health check |
| `GET /api/ifsc/HDFC0000001` | Allowlisted bank, branch, address, city, state, IFSC, source, `fetchedAt`, `cached` and disclaimer | `400` invalid format; `404` directory miss; `502` invalid upstream data; `503` unavailable/timeout; no fake fallback |
| `GET /api/currency/:from/:to` | Allowlisted pair, positive `rate`, `source`, `rateDate`, `fetchedAt`, `cached`, `stale`, disclaimer | `400` unsupported pair; `502` invalid upstream without eligible cache; `503` unavailable/expired fallback; never an invented rate |
| `GET /api/sponsors` | `placement: "insights-footer"`, static Rove campaign, `paid: false`, internal `money-plan` action | No advertiser configured, targeting parameters, ad-network call, analytics or paid revenue |

All API routes reject non-GET methods (`405`), query strings and request bodies (`400`). Unknown routes return `404`. They share an in-memory default limit of 30 requests per 60 seconds per socket IP, with `429` and `Retry-After` on excess. The IP map is bounded to 1,000 entries; new clients are rejected while full until entries expire. The current limiter applies to the `/api` namespace, not static assets. It is process-local, resets on restart and is not a distributed abuse-control system. Untrusted `X-Forwarded-For` is not used; a reverse proxy may make clients share its socket IP. Configure trusted edge rate limiting and review origin limits before deployment.

The IFSC route uppercases and validates an 11-character code before requesting only `https://ifsc.razorpay.com/{code}`. It accepts no arbitrary URL and refuses redirects. A four-second deadline covers fetch and body reading; the upstream JSON body is bounded to 64 KiB. Response sanitization consists of checking content type/JSON, matching the requested IFSC, validating required strings and field lengths, trimming and allowlisting public fields. The React client renders them as text, not HTML. Successful public records are cached in server memory for at most 24 hours, bounded to 500 entries; expired records are not served as an outage fallback. There is no browser/service-worker API-response cache.

A directory `404` means only "not found in this public directory", not "your account/bank is invalid". Outages, cancellation and invalid responses leave planning available and connect nothing. No PAN, account number, current balance, statement or identity data is requested by this feature. The public endpoint does not require financial credentials; production use still needs review of the directory's current terms, availability and capacity. No live-upstream success is claimed by this documentation pass.

### Currency Reference

`GET /api/currency/:from/:to` uppercases and allowlists INR, USD, EUR, GBP, JPY, THB, SGD, AUD and CAD. Non-identity pairs use only `https://api.frankfurter.dev/v1/latest?base={from}&symbols={to}` on the backend, with no key, arbitrary source URL, redirect or amount parameter. Same-currency requests return rate 1 with source `Identity conversion` and no upstream request. Trip goals default to INR and make no request until a foreign currency is selected and the user presses the lookup button; only the pair is sent, never goal names or amounts. Overseas use is UI guidance, not automatic destination detection.

A four-second deadline covers fetching and reading at most 64 KiB. Validation checks origin/redirects, status, JSON content type/encoding, `amount: 1`, matching base, a finite positive target rate no greater than 1,000,000 and a real non-future source date no more than ten UTC calendar days old. Responses label `source: "Frankfurter / ECB reference data"`, `rateDate` (source date), `fetchedAt`, `cached`, `stale` and a disclaimer. These are daily working-day references, not live exchange quotes; fees and spreads are excluded and conversion never mutates rupee savings.

The process-memory cache has a one-hour fresh TTL and is bounded by the 72 possible non-identity pairs; concurrent refreshes for a pair share one request. After refresh failure, last-known data may be returned only when fetch age is nonnegative and at most seven days **and** `rateDate` is still no more than ten days old. Both limits use actual server time, not the fictional demo date, and are rechecked on failure; a recent fetch cannot make an old rate current. Eligible fallback is explicitly `cached: true, stale: true`. Otherwise an error is returned, not a fabricated quote. Restart loses the cache. `Cache-Control: no-store` and an empty service-worker runtime cache mean this is not offline API access.

[Frankfurter v1 docs](https://frankfurter.dev/v1/) describe daily ECB data; the [current FAQ](https://frankfurter.dev/) permits free commercial API use subject to underlying providers' terms. No SLA or production permission beyond those terms is established here. The [feature review](FEATURE_REVIEW.md#api-research) records why this was chosen over the proposed ExchangeRate.fun URL and why gold, weather, pincode and bulk bank data were not added.

### Run And Inspect

```sh
npm run dev
```

This starts API port 3001 and Vite together through `scripts/dev.js`. Open Vite's printed URL, normally http://127.0.0.1:5173; `/api` is proxied to http://127.0.0.1:3001. For an already-running standalone Vite instance, run `npm run api` in a separate terminal. `npm run dev:phone` and `npm run preview` are Vite-only commands and also need that separate API process.

With either API startup path running:

```sh
curl -i http://127.0.0.1:3001/api/health
curl -i http://127.0.0.1:3001/api/ifsc/HDFC0000001
curl -i http://127.0.0.1:3001/api/currency/INR/THB
curl -i http://127.0.0.1:3001/api/sponsors
curl -i "http://127.0.0.1:3001/api/sponsors?income=45000"
```

The last request demonstrates rejected query strings, not supported targeting. These are manual verification commands, not recorded successful responses. On Windows PowerShell use `npm.cmd` and `curl.exe` to avoid script-policy/alias issues.

For the built app and same-origin APIs on a single listener:

```sh
npm run build
npm start
```

Open http://127.0.0.1:3001. `server/index.js` serves `dist/` if present alongside `/api`; `HOST` defaults to `127.0.0.1` and `PORT` to `3001`. Vite's development/preview proxy uses port 3001 unless its configuration is changed. Static serving is restricted to allowed root/build-asset paths, not source directories. Production requires HTTPS reverse proxy/TLS, edge rate limiting, hosting/log retention review, monitoring and deployment/security work. No production deployment or TLS configuration has been performed here.

### Privacy And Sponsors

The browser sends an IFSC only after the separate checkbox and submit action; optional currency lookup sends only the selected pair. Neither sends PAN, account number, balance, goal amount or statement. Requests go through Rove; network infrastructure receives IP/network metadata, and upstream providers receive the public code or pair and the server's network metadata. There is no application request logging. Data caches contain only public branch and currency records; separate short-lived IP counters implement rate limiting, not location inference. Reverse-proxy, host and upstream logging policies require production review, so do not claim that networking is anonymous or that all infrastructure keeps no logs. Planning inputs, CSV parsing and recap PNG generation remain local and are not sponsor payloads; PNG amounts are hidden by default and names/goal details are never drawn.

The generic sponsor GET has no query or financial payload and omits client credentials. `SponsorSlot` accepts `enabled`, `onOpenPlan` and `onDisable`, not customer state, salary, goals, transactions or balances. There is one placement after Insights content, suppressed while dialogs are open, never inserted into payment, consent or planning dialogs. There is no tracking SDK, impression/click beacon, conversion reporting or fake analytics. The current campaign is a labelled unpaid Rove house message; its internal action opens the money plan and actual ad revenue is zero.

After loading the campaign, `rove-sponsor-seen` in `sessionStorage` suppresses another display after navigation/reload in the same tab session. This is a local display cap, not measured viewability. Dismissal hides the mounted slot. **Turn off sponsor messages** or the **Optional sponsor messages** Settings toggle sets `sponsorMessages: false`; it disables the slot without disabling core features. Long-term preference persistence requires the existing device-storage consent. Otherwise the preference is in-memory for the current app session; the separate seen marker lasts for the tab session. When session storage is blocked, suppression is limited to the mounted component, with no tracking fallback or guaranteed cross-remount cap.

Future paid sponsorship should remain supplementary and generic, with conspicuous labelling and no lending, betting, risky gold/investment cross-sell or distress-based targeting. A paid campaign is not currently supported by merely changing copy: the client requires `paid: false`, and any new commercial integration needs product/privacy review. See [sponsor economics](CUSTOMER_REVIEW.md#sponsor-economics) for explicitly illustrative net-eCPM assumptions, not observed revenue.

## Separate Permissions

Keep these decisions independent in both product copy and backend records: access to the Rove account, document retrieval, identity checks, account verification, statement access, and payment authorization. Permission for one must never silently grant another. A successful document check does not enable debits; a payment mandate does not authorize broad statement retrieval; employer sponsorship grants neither.

The demo reflects only part of this separation. Disconnecting bank or identity disables its monthly schedule and retains run history; reconnecting does not re-enable the schedule without review. Revoking UPI permission disables UPI simulation, not the separate monthly plan. Production must additionally represent provider-side revocation, consent expiry and any already-submitted instruction that cannot be recalled.

## Real Login

Use an established authentication/OTP provider and an application backend, not a browser flag or a home-built OTP generator. Provider onboarding, commercial terms, delivery setup and applicable messaging requirements must be completed first.

1. Start an authentication challenge on the server. Normalize the identifier, return non-enumerating responses and rate-limit by account/identifier, IP and device risk. Bound resend frequency, verification attempts, challenge lifetime and overall spend to prevent OTP bombing and brute force.
2. Verify challenges server-side through the provider. Bind each challenge to its intended flow and recipient; enforce expiry and one-time consumption. Never log OTPs, full identifiers, provider secrets or bearer tokens. Confirm provider callbacks where used rather than trusting client claims.
3. Create a server-managed session only after verification. Use an opaque session identifier in a `Secure`, `HttpOnly`, appropriately `SameSite` cookie over HTTPS, rotate it after authentication and privilege changes, and enforce idle and absolute expiry. Add CSRF protection for cookie-authenticated mutations and a narrow CORS policy.
4. Authorize every API operation against the authenticated user's records. Protect recovery and sensitive changes with appropriate reauthentication and fraud controls. Phone OTP demonstrates access to that channel at that time, not complete identity verification; account for SIM swaps, recycled numbers and recovery abuse.
5. Implement server-side logout/revocation, session management, audited support access and secure recovery. Test session fixation, cross-account access, replay, expiry, rate limits and provider outages. Client UI state must never be the authorization boundary.

Authentication is not KYC and does not authorize payments. Do not collect bank passwords or a UPI PIN in Rove forms. Any later payment authentication must remain within the approved bank/PSP flow.

## DigiLocker And PAN

### Requester Onboarding

Start with the official [DigiLocker APISetu page](https://apisetu.gov.in/digilocker) and [APISetu partner portal](https://partners.apisetu.gov.in/signin). Apply for the appropriate requester access for the actual legal entity and use case. An account on a portal is not approved document access; obtain the provider's approval, agreement, permitted scopes/documents, test environment and production onboarding requirements.

An approved OAuth client needs a client ID and, where issued for the confidential server client, a client secret. Keep secrets and token exchange on the backend, using a managed secret store, access controls and rotation. Do not put them in React source, browser storage, checked-in `.env` files or `VITE_*` variables, which are included in client bundles.

### Authorization Design

Use the approved provider authorization-code flow and registered HTTPS redirect URI. Generate unpredictable, single-use OAuth `state`, bind it to the initiating session and intended operation, expire it promptly and reject mismatches/replays. Use PKCE according to the provider's supported/required profile; confirm its exact parameters and supported challenge method in the approved integration documentation rather than assuming interoperability. Validate redirect targets and never allow a client-supplied arbitrary callback URL.

Redirect the user to the genuine provider consent surface, requesting only necessary documents/scopes for the stated purpose. Handle denial, missing documents, expired grants, timeouts and revocation as normal outcomes. Exchange the code server-side, validate responses using the provider's current contract and retrieve only consented documents. Protect tokens and retained documents with encryption, narrow access and an explicit retention/deletion policy. Record consent purpose, scope, time, version and provider reference without raw document logging. Keep document provenance and provider verification evidence distinct from a UI success badge.

This is architectural guidance, not a verified endpoint/field specification. This documentation pass did not fetch or validate the provider's current OAuth fields, scope names, response schemas or PKCE support. Obtain those from the approved requester documentation and test the exact contract; do not build from guessed URLs or sample credentials.

### PAN Is Not Bank Discovery

The Income Tax Department's [Verify Your PAN guidance](https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/verify-your-pan) explains its PAN verification service. It is a user-facing reference, not permission for Rove to scrape the portal or an unrestricted commercial API contract. Use a legitimately authorized verification provider or approved route for a production workflow, with the required consent and contract.

A PAN check may verify PAN status or identity attributes within the service's defined response. It does not return every bank account belonging to the person, prove ownership of a particular account, fetch statements, establish complete bank KYC or grant debit authority. A DigiLocker document containing PAN does not change those boundaries. Treat name mismatches and uncertain results as reviewable outcomes, not reasons to guess an account link.

## Bank Verification

Account verification is a separate provider operation, typically using a user-supplied account number and IFSC under explicit consent. A provider may support a small-value verification transfer or another account-validation mechanism; choose only the contracted method, disclose any transfer and rely on its documented result semantics. Validate inputs server-side, mask account details in UI/logs, and retain only what the approved use case requires.

Cashfree's [Verification Suite getting started](https://www.cashfree.com/docs/api-reference/vrs/getting-started) and [bank-account verification guide](https://www.cashfree.com/docs/secure-id/kyc-stack/verify-bank-account.md) are provider documentation references, not a claim that Rove has a Cashfree agreement or credentials. Complete business onboarding, product enablement, sandbox testing and production approval; confirm the current authentication headers, endpoint version, supported methods, costs and callback contract with the provider.

Validate account/name-match results and allow a safe mismatch/review path. A successful account-validation result is limited evidence under that method; it is not full KYC/AML completion, universal proof of beneficial ownership, permission to view balances/statements, or a mandate to debit. The bank must define its own customer due-diligence and account-opening requirements. Do not label this one check "fully KYC verified."

## Statements And AA

### Partner Data Access

RBI's [AA directions, source dated 28 November 2025, id 12936](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12936) are the regulatory starting point. The strategy's supplied research identifies Financial Information Users (FIUs) as eligible regulated entities. An unregulated consumer application cannot simply buy an AA API key and declare itself an FIU. Establish a genuine arrangement with an eligible regulated FIU and licensed AA, with approved purpose, lawful roles, contracts and processor responsibilities. Do not borrow a partner's licence merely to obtain data for Rove's unrelated purposes.

The authorized journey must explain the data source/FIP, accounts, purpose, requested date range, frequency, retention, expiry and revocation. Respect consent scope and provider controls, implement approved encrypted data handling, and show source coverage and last-updated time. Test partial bank coverage, consent denial/expiry, unavailable institutions, stale data and revocation. Counsel and partners must verify the current direction and all applicable requirements before implementation.

AA is consent-based, read-only financial-data access for this use case, not a payment rail. It neither authorizes UPI debits nor promises a universal, real-time event for every payment across all UPI apps. Available account data, institutions, latency and transaction descriptions depend on the authorized source. Observing a transaction is different from permission to initiate a saving transfer. A bank's direct statement API, where separately contracted, is another bounded integration, not an automatic consequence of account verification.

### Local CSV Alternative

The current lower-dependency alternative is explicit, local import of a fictional or redacted statement. The exact header is `date,description,debit,credit`; limits are 100,000 bytes and 500 data rows. Require real calendar dates in `YYYY-MM-DD`, descriptions of 1-200 plain-text characters after trimming, and exactly one positive rupee amount with at most two decimal places per row. Invalid quoting, control codes, unsafe monetary totals and duplicate transactions within the file are rejected. This is a defined schema, not support for every bank's CSV export or PDF statements.

Preview before confirming. Display imported provenance, historical date coverage and estimated categories; credits are not verified salary, and a statement is not a current available-balance check. No imported row changes balances, saving rules or the demo ledger. Descriptions are untrusted text, never HTML, formulas or payment instructions. If export is added later, protect spreadsheet consumers from formula injection as well.

Rows and previews remain only in the mounted Connections component, are discarded when the dialog closes, and can be deleted explicitly. They are not included in optional `localStorage` state. There is no upload, raw-statement logging, analytics transmission or external categorization request. Preserve these boundaries: do not add automatic uploads, telemetry payloads, raw-row crash reports or third-party AI processing. Device/browser access is still a privacy risk; "local" is not encryption or a security certification. A later server-processing feature needs a new notice, explicit choice, minimization, retention/deletion design and legal/security review.

## UPI And Saving Rails

### Collection Is Not Own-Goal Saving

Collecting a merchant payment or a Rove software subscription through an approved payment provider is a different fund flow from transferring a user's money into their own savings account or earmarked goal. Merchant collection permissions, PA escrow and UPI AutoPay onboarding do not authorize arbitrary own-goal saving debits or accepting customer deposits into Rove's corporate account.

Obtain written bank/PSP approval of the exact source, destination, account ownership, custody, rail, use case, limits, settlement and withdrawal route. Prefer a bank-native standing instruction or another specifically approved transfer/mandate arrangement for saving. An in-account goal allocation may be only an earmarking label, not a separate account or external transfer; disclose the bank's actual behavior. Payment authentication remains with the approved provider, not a Rove UPI-PIN form.

The demo's setup VPA selector is illustrative and session-only; it does not select the checkout destination. The separate checkout uses a fixed fictional recipient, shows purchase and saving as two amounts, and records an immediate local result only on explicit simulated success. The failure action leaves balances and activity unchanged. This is not a working collection integration, recipient verification, live QR or application intent.

### Recurring Debit Controls

Use RBI's [Digital Payments - E-mandate Framework, 21 April 2026, id 13374](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13374) as the source for the strategy's recurring card/PPI/UPI framework research. The existing research describes additional-factor authentication for registration, first debit, modification and withdrawal, and a default issuer pre-debit notification at least 24 hours before the charge. Confirm applicability, exceptions, category, thresholds and subsequent amendments with the issuer, rail partner and counsel. A Rove reminder is not proof that the issuer delivered the required notice.

The research records Rs 15,000 as the general subsequent-debit AFA-exemption threshold and Rs 1 lakh only for specified mutual-fund, insurance-premium and credit-card-bill categories. Those exemptions are not general savings-transfer permission or a promise of supported debit size. Notification, opt-out, revocation and use-case approval remain separate requirements. Do not recast software pricing as a charge for the recurring e-mandate facility.

Before submitting a real recurring instruction, validate the active authorization, notice/opt-out conditions, source and destination, schedule occurrence, cap and affordability assumptions. A stale balance cannot guarantee sufficient funds. Pausing must stop future eligible submissions; disclose whether already-submitted instructions can be recalled and how to revoke through the issuer. Never backfill missed debits or increase amounts without an explicitly approved user/partner flow.

### Execution And Reconciliation

Real execution needs server-side scheduling, a durable queue/outbox, transactional cap checks and durable occurrence/attempt identifiers. Protect the same economic occurrence across retries, rule edits and concurrent requests; a new rule version must not accidentally create a second obligation for the same occurrence. The demo's monthly run history survives schedule edits and saving reversals within local state, but users can clear local data and it cannot protect a distributed payment system.

Verify provider callback signatures, replay windows and amount/currency/destination/reference fields. Handle duplicate, delayed and out-of-order events. A browser redirect or client success flag is not settlement evidence. A timeout is an unknown outcome, not permission to resend a debit: query authoritative status and reconcile first. Use an append-only balanced operational ledger and linked compensating reversals, reconcile against provider/bank evidence, and operate an exception queue with audited access and dual-controlled corrections. Test provider outages, failed notifications, opt-out races and a bank-direct exit path.

## Focused Product Sequence

1. Refine the implemented deterministic advisory money planner before buying more integrations: user-entered available money, expected income date, essentials, unpaid commitments and cushion, with an explainable breakdown. Stale or expired plans suppress the daily estimate. Income is not automatically credited, goal-date scenarios remain future work, and planning never grants debit authority.
2. Develop salary-aligned saving from the existing manual monthly-plan demo. Add salary-arrived confirmation and easy skip/reduce choices before real bank-native instructions. Do not infer salary receipt merely from a calendar day or CSV credit.
3. Refine the existing local category insights with user corrections, historical coverage and confidence explanations. A keyword estimate is not a financial fact or a reason to encourage spending.
4. Keep the implemented per-goal emoji and cover choices as lightweight personalization. Favor useful plans over lending, betting, promised returns, coercive streaks, surveillance or an all-in-one investing marketplace.

## Launch Gates

- Approved legal entity/use case and signed provider/bank agreements; confirmed custody, authentication, KYC/AML, data and payment responsibility maps. A public documentation link or sandbox key is not approval.
- Separate sandbox and production environments, approved redirect domains, managed server-only credentials, rotation, webhook verification and least-privilege service access. Never use real identifiers in local demo fixtures or source control.
- Counsel-reviewed consent/disclosures, provider-specific notice and revocation handling, privacy/retention rules, grievance ownership and incident obligations. Review the RBI, SEBI and privacy source register in [Strategy section 11](STRATEGY.md#11-regulation); this guide is not a complete legal inventory.
- Security review, operational ledger/reconciliation, fraud and access controls, backup/restore and incident/partner-exit drills. No public money movement before these are ready and approved.
- Contract tests against the actual provider specification, fault/replay/concurrency tests, real-device and manual accessibility review, and a restricted approved pilot with measured outcomes. Passing a static build or local fixture tests cannot substitute for these checks.

## Evidence And Tests

The [feature review](FEATURE_REVIEW.md#privacy-and-verification) adds source-inspected currency/cache and local-tool boundaries plus point-in-time public API research, not fresh Rove test/build results. Verify both stale-age limits against actual server time, fixed-host/body/deadline controls, pair-only requests, private PNG contents, unpaid calendar states, emergency input/goal behavior, seven-day ledger windows and local CSV disposal. Current test counts must come from the separate implementation verification pass.

The financial-provider and regulatory links above are onboarding/research references. No live technical OAuth field verification, credential issuance or financial-provider integration was performed in this documentation pass. The implemented public IFSC directory client is distinct from those unimplemented financial integrations. Earlier research evidence and limitations remain in the strategy: some regulatory source PDFs/attachments were not extracted as readable text, including the DPDP commencement material and full SEBI digital-gold attachment. A title, date or source link is not proof that all operative provisions were reviewed. Retrieve the authoritative current text and amendments with counsel before treating any requirement summary as launch-ready.

Current-feature verification must cover local login/leave behavior, zero-start onboarding and removed sample state, stale-estimate suppression, separate permissions/revocation, no-debit UPI failure, strict CSV edge cases and disposal, monthly due-date/replay/cap/floor rules, reduced runs, reversals, persistence and reset. API checks must cover fixed-host lookup, bounded sanitization/cache/timeout, directory misses/outages, query/body rejection, rate limits and static path handling. Browser checks must cover IFSC consent/no linkage and sponsor placement, dialog suppression, dismissal, tab cap and storage-consent-dependent preferences, with no financial request payloads. This documentation-only pass reports no fresh Rove test/build/audit results, Rove live-upstream integration result or final test counts. The implementation verification pass must report its actual results separately, including remaining browser, real-device, accessibility and security gaps. No production financial integration has been built or certified here.
