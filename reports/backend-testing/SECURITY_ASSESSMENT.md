# Security Assessment — Sana3y Hub Backend

**Project:** `D:\vs code files\Sanay3e-`  
**API:** `Sanay3y.API` (ASP.NET Core `net10.0`, EF Core, SQL Server)  
**Assessment type:** OWASP API Security Top 10 (2023) review, source-based  
**Date:** 2026-11-30  
**Runtime exploitation:** **Not performed.** All findings are source-confirmed or configuration-confirmed unless explicitly labeled *potential*.

---

## 1. Scope and method

**In scope:** all 26 controllers, `Program.cs`, authentication/authorization services, DTOs, EF Core context and migrations, file storage, Paymob webhook, Docker/compose configuration, and API documentation.

**Out of scope / not verified:** deployed infrastructure, TLS termination, reverse proxy, secret manager, actual database contents, mobile/web clients (not in this repository), Paymob merchant account, and runtime behavior.

**Method:**

1. Enumerated every route and its authorization attribute.
2. Traced object ownership on every customer/artisan resource query.
3. Reviewed authentication, token validation, OTP lifecycle, and account-state checks.
4. Reviewed business workflows for amount/price/state tampering.
5. Reviewed file handling, CORS, security headers, rate limiting, health endpoints, and container configuration.
6. Mapped results to OWASP API Top 10 (2023).

**Severity model:** Critical = direct account takeover, complete bypass of a core identity-verification control, or platform-wide compromise; High = serious confidentiality/integrity/availability impact; Medium = limited impact or requires specific conditions; Low = hardening/defense-in-depth.

---

## 2. Risk summary

| Severity | Confirmed | Potential |
|---|---:|---:|
| Critical | 1 | 0 |
| High | 1 | 0 |
| Medium | 4 | 2 |
| Low | 12 | 2 |
| **Total** | **18** | **4** |

**Overall security posture:** **Moderate risk, with one critical development-path flaw.** The core authorization model is unusually consistent for a project of this size: ownership predicates, role gates, transactional state changes, and Paymob HMAC verification are all present. The dominant risk is the anonymous OTP design, which defeats contact-ownership verification in every environment and becomes a practical account-takeover enabler when the API runs in Development.

---

## 3. OWASP API Security Top 10 mapping

| OWASP category | Result | Notes |
|---|---|---|
| **API1: Broken Object Level Authorization (BOLA)** | **Strong** | Every customer/artisan resource query is scoped by owner ID; cross-tenant reads return 404. No confirmed BOLA. |
| **API2: Broken Authentication** | **Critical / High** | Anonymous OTP with client-supplied `userId`; development code disclosure; account enumeration; no lockout. |
| **API3: Broken Object Property Level Authorization** | **Mostly strong** | DTOs exclude role/status/balance; server derives roles and amounts. Development test-credit and internal path exposure are exceptions. |
| **API4: Unrestricted Resource Consumption** | **Weak** | No global rate limiter; several unbounded list endpoints. Upload caps are good. |
| **API5: Broken Function Level Authorization** | **Strong** | All admin controllers carry `[Authorize(Roles="Admin")]`; Customer/Artisan controllers are role-gated. |
| **API6: Unrestricted Access to Sensitive Business Flows** | **Weak** | Offer scope bypass; single-admin withdrawal approval. Paymob amount/currency checks are strong. |
| **API7: Server-Side Request Forgery** | **Not applicable** | No user-controlled outbound URL fetch found. |
| **API8: Security Misconfiguration** | **Weak** | No CSP; hard-coded CORS origin; HTTPS/forwarded-header gaps; compose exposes SQL; missing config files. |
| **API9: Improper Inventory Management** | **Weak** | No API versioning; stale `.http` sample; docs can drift from routes. |
| **API10: Unsafe Consumption of APIs** | **Strong** | Paymob HMAC, integration allowlist, amount/currency equality, idempotent credit. |

---

## 4. Confirmed findings

### C-01 — Critical — Anonymous OTP flow permits unauthenticated verification/activation of arbitrary accounts (Development account-takeover enabler)

| Field | Detail |
|---|---|
| **Severity** | Critical (Development); High latent risk in Production |
| **Affected** | `POST /api/Otp/request`, `POST /api/Otp/verify` |
| **CWE** | CWE-306 Missing Authentication, CWE-639 Authorization Bypass Through User-Controlled Key, CWE-200 Exposure of Sensitive Information |
| **Evidence** | `Sanay3y.API/Controllers/OtpController.cs:35-47` (anonymous, no auth attribute), `:49-50` (`request.UserId` used directly), `:124-145` (`developmentCode` returned), `:149-172` (verify also anonymous), `:346-361` (sets verified + `Active`). `Program.cs:286` registers authorization with no fallback policy, so both actions are public. |

**Description.** Both OTP endpoints are anonymous. The caller supplies the target `userId`; the server never proves that the caller owns the email or phone attached to that account. In Development, `POST /api/Otp/request` returns the generated six-digit code in the JSON response. `POST /api/Otp/verify` then consumes that code and sets the contact as verified, and for Customers sets `AccountStatus = "Active"`.

**Impact.** An unauthenticated attacker who knows or guesses a user ID can request a code for that account, read it from the response, and mark the account's contact as verified and active. This does not by itself grant a session (login still requires the password), but it completely defeats proof-of-contact ownership, enables fraudulent/impersonating accounts, and becomes direct account takeover if combined with any credential-recovery path or if the victim's password is known. If the API is ever run with `ASPNETCORE_ENVIRONMENT=Development` in a reachable environment, exploitation is trivial.

**Source-based reproduction (not executed):**

1. `POST /api/Otp/request` with `{"userId": <victimId>, "channel": "Email"}` while the API is in Development.
2. Read `developmentCode` from the `200` response.
3. `POST /api/Otp/verify` with the same `userId`, `channel`, and code.
4. Observe `accountStatus: "Active"` and `isEmailVerified: true` for the victim.

**Remediation.**

- Require an authenticated session, or a signed, short-lived, single-use verification token bound to the contact, before issuing or verifying an OTP.
- Never accept a raw `userId` as the sole subject identifier; bind the OTP to a server-side challenge ID and the contact value.
- Never return the OTP in an HTTP response. Gate development codes behind an explicit, non-production-only test channel that cannot be enabled by environment alone.
- Add a global fallback authorization policy (`RequireAuthenticatedUser`) and mark only intentionally public endpoints `[AllowAnonymous]`.
- In Production, keep request/verify disabled until real delivery and ownership binding exist.

---

### H-01 — High — OTP verification remains anonymous with a client-controlled subject in all environments

| Field | Detail |
|---|---|
| **Severity** | High |
| **Affected** | `POST /api/Otp/verify` |
| **CWE** | CWE-306, CWE-639 |
| **Evidence** | `OtpController.cs:149-172`; no `[Authorize]`; `request.UserId` from body; `Program.cs:286` |

**Description.** Even outside Development, where `POST /api/Otp/request` returns `501`, the verify endpoint is still anonymous and still trusts the body's `userId`. Today the 501 reduces practical exploitability through this API, but the design is unsafe: any future OTP issuance path (real email/SMS, admin resend, migration script, support tool) immediately turns this into an account-activation primitive. It also allows an attacker who obtains a code through any other channel (logs, support, interception) to apply it to an arbitrary account.

**Impact.** Latent verification bypass and account-takeover enabler; defeats the purpose of contact verification.

**Remediation.** Same as C-01: bind verification to a server-issued challenge and an authenticated context; do not accept a bare `userId`.

---

### M-01 — Medium — Artisan offer scope bypass (specialty and service area)

| Field | Detail |
|---|---|
| **Severity** | Medium |
| **Affected** | `POST /api/ArtisanOffers/requests/{requestId}/offers` |
| **CWE** | CWE-863 Incorrect Authorization / business-rule bypass |
| **Evidence** | Listing enforces scope at `ArtisanOffersController.cs:91-129` (specialty name match + service-area/primary-location match). `CreateOffer` at `:167-226` checks only role, approval, request existence, `PendingOffers`, and duplicate offer — it never compares the request's specialty or location to the artisan. |

**Description.** An approved, active artisan can submit an offer on **any** `PendingOffers` request by ID, including requests in specialties they do not practice and areas they do not serve. The UI only shows matching requests, but the API is the trust boundary.

**Impact.** Unqualified artisans can win jobs, customers receive misleading offers, and the platform's matching invariant is unenforced. Combined with acceptance, this can lead to canceled jobs, disputes, and safety issues for on-site work.

**Source-based reproduction (not executed):** log in as an approved artisan, obtain a `requestId` for a different specialty/area (e.g., from a customer or enumeration), and POST an offer. The source path reaches offer creation without a scope comparison.

**Remediation.** In `CreateOffer`, load the request with `Specialty` and compare its normalized name to the artisan's registered specialties, and verify the request location against `ArtisanServiceAreas` or the primary profile location. Return `403`/`404` on mismatch. Centralize the predicate used by both listing and creation.

---

### M-02 — Medium — No global rate limiting; only four named policies

| Field | Detail |
|---|---|
| **Severity** | Medium |
| **Affected** | All endpoints except login/register/OTP |
| **CWE** | CWE-770 Allocation of Resources Without Limits |
| **Evidence** | `Program.cs:79-158` defines `LoginPolicy` (5/min/IP), `RegisterPolicy` (5/10 min/IP), `OtpRequestPolicy` (3/5 min/IP), `OtpVerifyPolicy` (5/5 min/IP). `Program.cs:400` enables the limiter, but no global policy or `[EnableRateLimiting]` exists on other controllers. |

**Description.** Authenticated and public endpoints such as order creation, offer creation, wallet operations, reviews, searches, and admin lists have no request-rate ceiling. A single account or IP can drive expensive queries and writes continuously.

**Impact.** CPU/DB exhaustion, wallet/offer spam, notification flooding, and cost amplification. Combined with unbounded lists (M-03), a small number of requests can produce very large responses.

**Remediation.** Add a global fixed-window or concurrency limiter with per-user and per-IP partitions; apply stricter named policies to write-heavy and search endpoints; return `429` with `Retry-After`. Consider idempotency keys for payment/withdrawal creation.

---

### M-03 — Medium — Unbounded list endpoints (no pagination)

| Field | Detail |
|---|---|
| **Severity** | Medium |
| **Affected** | `GET /api/Customer/orders`, `GET /api/Wallet/my-transactions`, `GET /api/ArtisanOffers/available-requests`, `GET /api/CustomerReviews/artisans/{id}`, admin withdrawal/order/user lists |
| **CWE** | CWE-770 |
| **Evidence** | `ArtisanOffersController.cs:91-162` materializes every matching request; `CustomerController.cs:529+` builds filtered queries without `Skip/Take`; wallet transaction and admin list actions return full sets. |

**Description.** Most collection endpoints return all matching rows. There is no page size, cursor, or maximum result count.

**Impact.** Memory pressure, slow responses, large JSON payloads, and a simple DoS vector as data grows. Also increases the blast radius of any data-exposure bug.

**Remediation.** Add `page`/`pageSize` (capped, e.g. 50–100) or cursor pagination to every collection; return total counts separately; enforce a hard maximum.

---

### M-04 — Medium — Withdrawal workflows lack separation of duties

| Field | Detail |
|---|---|
| **Severity** | Medium |
| **Affected** | `POST /api/AdminPlatformWithdrawals`, `.../approve`, `.../complete`; `POST /api/AdminWalletWithdrawals/{id}/approve`, `.../complete` |
| **CWE** | CWE-269 Improper Privilege Management / CWE-863 |
| **Evidence** | `AdminPlatformWithdrawalsController.cs:380` stores `RequestedByAdminId`; `:498`, `:654`, `:830` store `ReviewedByAdminId`; `GetActiveAdminIdAsync` at `:861-880` only verifies the caller is an active admin. No comparison between requester and reviewer exists. The same pattern appears in `AdminWalletWithdrawalsController.cs:165`, `:244`, `:322`, `:496`. |

**Description.** A single administrator can create a platform withdrawal, approve it, and mark it complete. The data model records both identities, but the code never requires them to differ.

**Impact.** A compromised or malicious admin can move platform funds without a second pair of eyes; insider fraud is harder to prevent and detect. The audit fields exist but do not enforce policy.

**Remediation.** Enforce `RequestedByAdminId != ReviewedByAdminId` for approve/complete; require distinct roles if available; add an immutable audit log; consider a configurable approval threshold.

---

### L-01 — Low — Public artisan reviews expose customer names and request IDs

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `GET /api/CustomerReviews/artisans/{artisanUserId}` |
| **CWE** | CWE-359 Exposure of Private Personal Information |
| **Evidence** | `CustomerReviewsController.cs:159-204`, especially `CustomerName = customer.FullName` and `review.ServiceRequestId`. Endpoint is `[AllowAnonymous]`. |

**Impact.** Anyone can enumerate artisan IDs and harvest customer full names linked to service request IDs and review timestamps. This enables profiling, social engineering, and correlation with other leaked identifiers.

**Remediation.** Return a display name or initials, or anonymize entirely; omit `ServiceRequestId`; consider requiring authentication or artisan consent.

---

### L-02 — Low — Internal file-storage keys exposed in API responses

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `GET /api/CustomerDashboard/recommended-artisans`, `GET /api/CustomerOffers/requests/{id}/offers` |
| **CWE** | CWE-200 |
| **Evidence** | `CustomerDashboardController.cs:236,261` (`profileImagePath`); `CustomerOffersController.cs:91-92`. No public image-serving route was found. |

**Impact.** Clients receive internal storage keys instead of usable URLs, and the keys reveal storage layout. It also signals a functional gap: images cannot be rendered by a normal client.

**Remediation.** Expose a stable public image URL or an authenticated image endpoint; never serialize storage paths. Keep storage keys server-side.

---

### L-03 — Low — Anonymous readiness endpoint discloses database state

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `GET /health/ready` |
| **CWE** | CWE-200 |
| **Evidence** | `Program.cs:408-430`; no authorization; returns `200 {"status":"Ready"}` or `503`, and logs exceptions. |

**Impact.** Reconnaissance signal: attackers can detect DB outages and infer deployment health. Low sensitivity, but unnecessary public surface.

**Remediation.** Restrict readiness to an internal network/API key, or return a bodyless status to the public and detailed status only internally.

---

### L-04 — Low — Missing Content-Security-Policy

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | All responses |
| **CWE** | CWE-693 |
| **Evidence** | `Program.cs:366-381` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; no `Content-Security-Policy`. |

**Impact.** APIs return JSON, so direct impact is limited, but any HTML/error page or documentation route (Scalar in Development) lacks CSP defense-in-depth.

**Remediation.** Add a restrictive CSP for any HTML responses and the docs route; keep `default-src 'none'` for JSON.

---

### L-05 — Low — CORS is hard-coded to `http://localhost:5173`

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | Browser clients |
| **CWE** | CWE-942 Permissive/Inflexible CORS configuration |
| **Evidence** | `Program.cs:30-39`. No credentials are allowed. |

**Impact.** A deployed frontend on any other origin will fail CORS; teams may be tempted to widen the policy hastily in production. Not an exploitable bypass today because the origin list is exact and credentials are off.

**Remediation.** Drive allowed origins from configuration per environment; keep an explicit allowlist; never use `AllowAnyOrigin` with credentials.

---

### L-06 — Low — HTTPS redirection and proxy-header handling are incomplete

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | Deployment behind a reverse proxy |
| **CWE** | CWE-319 / CWE-16 |
| **Evidence** | `Program.cs:397` calls `UseHttpsRedirection()` with no HTTPS port in the repository; no `UseForwardedHeaders`; HSTS only outside Development (`:384-387`). |

**Impact.** Behind a TLS-terminating proxy, the app may fail to redirect correctly, generate `http` links, and rate-limit all clients under the proxy IP. HSTS behavior depends on correct scheme detection.

**Remediation.** Configure `ForwardedHeaders` with known proxies/networks, set `HTTPS_PORT` or use `ASPNETCORE_HTTPS_PORTS`, enforce HSTS at the edge, and test the deployed scheme.

---

### L-07 — Low — Container/compose hardening gaps

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `compose.yaml`, `Sanay3y.API/Dockerfile` |
| **CWE** | CWE-16 |
| **Evidence** | `compose.yaml` publishes SQL Server on host port `1433` and uses `TrustServerCertificate=True;Encrypt=False`; secrets arrive as environment variables. Root `Dockerfile` sets `USER $APP_UID`, but `Sanay3y.API/Dockerfile` omits `USER` and runs as root. Compose builds the root Dockerfile, so the default path is non-root; the nested file is an inconsistent alternative. |

**Impact.** Exposed SQL port increases attack surface; unencrypted DB traffic and SA credentials in env are risky on shared hosts; the second Dockerfile can silently reintroduce a root container.

**Remediation.** Do not publish `1433`; keep SQL on an internal network; enable encryption with a trusted certificate; use Docker secrets or a vault; delete or harden the duplicate Dockerfile; add `read_only`, `no-new-privileges`, and a healthcheck for the API.

---

### L-08 — Low — No API versioning and stale documentation artifacts

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | Whole API |
| **CWE** | CWE-1059 Insufficient Documentation / inventory |
| **Evidence** | All routes are unversioned; `Sanay3y.API/Sanay3y.API.http` still requests `/weatherforecast/`; `ADMIN_API.md` and `ADMIN_BACKEND_REVIEW.md` are separate from the route table. |

**Impact.** Clients cannot pin versions; stale artifacts mislead testers and operators; deprecations are unsafe.

**Remediation.** Adopt `/api/v1/...` or header-based versioning; generate OpenAPI from code and publish it; delete stale samples; keep docs in CI.

---

### L-09 — Low — Account enumeration through registration and OTP responses

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `POST /api/Auth/register`, `POST /api/Auth/register-artisan`, `POST /api/Otp/request`, `POST /api/Otp/verify` |
| **CWE** | CWE-204 Observable Response Discrepancy |
| **Evidence** | `AuthController.cs:65,75,103,145,156` return distinct conflict messages for email vs phone; `OtpController.cs:52-58` returns `404 "User was not found"` vs `400 "already verified"` / channel-specific messages. |

**Impact.** Attackers can confirm whether an email/phone/account exists, supporting credential stuffing and targeted phishing. Login itself is generic, which is good.

**Remediation.** Return a uniform response for registration/OTP requests (e.g., “If the account exists, a code was sent”); perform the lookup and response timing uniformly; keep detailed reasons only in server logs.

---

### L-10 — Low — Development test-credit endpoint mints wallet balance

| Field | Detail |
|---|---|
| **Severity** | Low (Medium if Development is reachable in production) |
| **Affected** | `POST /api/AdminWallet/users/{userId}/test-credit` |
| **CWE** | CWE-489 Active Debug Code |
| **Evidence** | `AdminWalletController.cs:35-45` returns `404` outside Development; `:112-152` creates a permanent `Paid` top-up and credits the wallet. Admin role required (`:19`). |

**Impact.** Any admin on a Development deployment can create spendable balance with no payment. It is correctly guarded by environment and role, but environment misconfiguration would turn it into a money-creation path.

**Remediation.** Replace the runtime endpoint with a seeded test fixture or a compile-time `#if DEBUG` tool; never ship it in release builds; add an audit entry and a prominent startup warning.

---

### L-11 — Low — No immutable audit trail for privileged actions

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | Admin approvals, user status changes, withdrawals, test credit |
| **CWE** | CWE-778 Insufficient Logging |
| **Evidence** | Only `ILogger` warnings exist in `PaymobWebhookController.cs` and `WalletTopUpsController.cs`; no audit entity/table or structured admin-action log was found. Withdrawal rows store `RequestedByAdminId`/`ReviewedByAdminId`, but approvals and status changes are not independently logged. |

**Impact.** Repudiation and weak forensic capability; combined with M-04, insider actions are hard to reconstruct.

**Remediation.** Add append-only audit records (actor, action, target, before/after, IP, timestamp, correlation ID); ship them to a separate sink; alert on high-risk actions.

---

### L-12 — Low — JWT signing key strength is not validated at startup

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Affected** | `Program.cs` JWT configuration |
| **CWE** | CWE-326 Inadequate Encryption Strength |
| **Evidence** | `Program.cs:42-52` checks only that `Jwt:Key`, `Jwt:Issuer`, and `Jwt:Audience` are non-empty. `OtpService.cs:25-29` correctly enforces a 32-byte OTP key, but no equivalent check exists for the JWT HMAC key. |

**Impact.** A short or low-entropy JWT key weakens HS256 and makes offline brute force feasible if a token is captured.

**Remediation.** Require at least 32 random bytes (preferably 64) at startup; fail fast; support key rotation with a key ID.

---

## 5. Potential findings (not confirmed exploitable)

| ID | Severity | Finding | Why potential | Recommended validation |
|---|---|---|---|---|
| P-01 | Medium | No account lockout; login is limited only to 5/min/IP. | Distributed credential stuffing across IPs is not addressed. | Test with rotating source IPs; add per-account throttling, breached-password checks, and MFA for admins. |
| P-02 | Medium | Rate-limit partitions use `RemoteIpAddress`; no forwarded-header handling. | Behind a proxy, all clients may share one bucket (availability DoS) or the proxy IP may mask clients. | Deploy behind a known proxy, configure `ForwardedHeaders`, and verify per-client partitioning. |
| P-03 | Low | Production exception detail level is not runtime-verified. | `AddProblemDetails()`/`UseExceptionHandler()` may expose stack traces depending on environment and custom handlers. | Trigger 500s in a staging deployment and inspect response bodies. |
| P-04 | Low | Development environment could be enabled in a reachable deployment. | If `ASPNETCORE_ENVIRONMENT=Development`, C-01 and L-10 become directly exploitable and OpenAPI/Scalar are exposed. | Assert environment at startup; refuse Development when a public bind address is configured. |

---

## 6. Positive controls confirmed in source

| Control | Evidence |
|---|---|
| **Strong BOLA defense** | Ownership predicates on addresses, orders, attachments, offers, payments, notifications, withdrawals; cross-tenant reads return 404. |
| **Role-based function control** | All admin controllers: `[Authorize(Roles="Admin")]`; customer/artisan controllers scoped by role. |
| **JWT validation** | Issuer, audience, lifetime, signing key, and `ValidAlgorithms = HS256`; 30-second skew (`Program.cs:166-189`). |
| **Live account/role revalidation** | `OnTokenValidated` reloads the user; inactive accounts fail; role claims are replaced from the DB (`Program.cs:193-282`). |
| **Password hashing** | ASP.NET Identity `PasswordHasher` via `PasswordService`; generic login failure message. |
| **OTP cryptography** | CSPRNG six-digit codes; HMAC-SHA256 with a ≥32-byte server key; fixed-time comparison; 5-minute expiry; 5-attempt cap; atomic consume (`OtpService.cs`, `OtpController.cs:277-344`). |
| **Transactional state machines** | Serializable transactions + conditional `ExecuteUpdateAsync` for accept/start/finish/pay/withdraw. |
| **Server-derived amounts** | Payment amount from accepted offer; wallet top-up/test-credit bounded and rounded. |
| **File-upload hardening** | 5 MB cap, category allowlist, magic-signature detection, generated names, root containment (`PrivateFileStorageService.cs`). |
| **Paymob verification** | HMAC before parsing, integration-ID allowlist, amount/currency equality, idempotent top-up credit (`PaymobWebhookController.cs:45-197,239-407`). |
| **SQL injection resistance** | EF Core LINQ throughout; no raw SQL concatenation found. |
| **Security headers** | `nosniff`, `DENY`, `no-referrer`, restrictive `Permissions-Policy` (`Program.cs:366-381`). |
| **No credentialed CORS** | Exact origin, no `AllowCredentials` (`Program.cs:30-39`). |

---

## 7. Prioritized remediation roadmap

| Priority | Action | Findings |
|---|---|---|
| **P0 — before any shared deployment** | Bind OTP request/verify to an authenticated or server-issued challenge; never return codes; add a global fallback auth policy. | C-01, H-01 |
| **P0** | Refuse `Development` when bound to a public interface; remove the test-credit endpoint from release builds. | C-01, L-10, P-04 |
| **P1** | Enforce specialty/service-area in `CreateOffer`; require two distinct admins for withdrawals; add audit logging. | M-01, M-04, L-11 |
| **P1** | Add global rate limiting and pagination/caps to all collection endpoints. | M-02, M-03 |
| **P2** | Remove PII from public reviews; replace internal storage keys with public URLs. | L-01, L-02 |
| **P2** | Add CSP, configuration-driven CORS, forwarded headers, HTTPS port, and JWT key-length validation. | L-04, L-05, L-06, L-12 |
| **P2** | Harden compose/Docker: no published SQL port, encrypted DB connection, one non-root Dockerfile, secrets management. | L-07 |
| **P3** | Add API versioning, regenerate docs, remove stale `.http`, restrict readiness. | L-03, L-08 |

---

## 8. Assessment limitations

- **No dynamic verification.** No request was sent, no token forged, no OTP brute-forced, no Paymob callback replayed. Findings are code-path proofs, not exploitation evidence.
- **No runtime configuration.** The effective environment, reverse proxy, TLS, secret strength, and database permissions are unknown.
- **No dependency/vulnerability scan.** `dotnet list package --vulnerable` could not run without the SDK; NuGet package CVEs are not assessed.
- **No infrastructure review.** Host hardening, network policy, WAF, SIEM, backups, and key management are out of scope.
- **No client review.** The frontend is not in this repository, so client-side token storage, CSP behavior, and exposed secrets were not assessed.
- **Severity is source-based.** A finding rated Critical here is Critical **if the Development environment is reachable**; in a correctly isolated local environment its practical risk is lower, but the design flaw remains.

---

## 9. Security verdict

The backend demonstrates **good foundational authorization and cryptography** and avoids the most common API mistakes (no BOLA pattern, no raw SQL, no client-controlled prices, no unverified webhook). The **critical exception is the anonymous OTP design**, which undermines the account-verification trust model and becomes a practical takeover enabler in Development. The medium findings are business-logic and resource-control issues that are typical of a fast-moving MVP but must be closed before handling real money and real identities at scale.

**Recommended release gate:** do not expose this API outside a trusted development network until C-01/H-01 and L-10/P-04 are resolved, and do not handle live payments until M-01/M-04 and the audit trail are addressed.
