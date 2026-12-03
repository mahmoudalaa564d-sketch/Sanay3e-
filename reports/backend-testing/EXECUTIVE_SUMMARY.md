# Executive Summary — Sana3y Hub Backend Assessment

**Project:** `D:\vs code files\Sanay3e-`  
**API:** `Sanay3y.API` — ASP.NET Core `net10.0`, EF Core, SQL Server  
**Assessment date:** 2026-11-30  
**Mode:** Assessment only — no code, data, dependency, or Git changes; no service started.  
**Deliverables:** this summary plus `ENDPOINT_INVENTORY.md`, `FUNCTIONAL_TEST_REPORT.md`, `SECURITY_ASSESSMENT.md`, `TEST_CASES.md`.

---

## 1. Bottom line

The Sana3y Hub backend is a **coherent, well-structured marketplace API** with good object-level authorization, transactional state transitions, and solid Paymob webhook verification. It is **not ready to be exposed outside a trusted development network** because of one critical authentication design flaw: the anonymous OTP flow accepts a client-supplied `userId` and, in Development, returns the OTP in the HTTP response. That combination permits unauthenticated verification/activation of arbitrary accounts and is an account-takeover enabler.

**Overall risk: MODERATE**, driven by one Critical (Development) / High (latent) authentication flaw, four Medium business-logic and resource-control gaps, and twelve Low hardening issues.

---

## 2. Scope and approach

| Item | Detail |
|---|---|
| Controllers reviewed | 26 |
| Endpoints discovered | **91** — 89 controller actions + 2 health endpoints |
| Source files reviewed | All controllers, `Program.cs`, services, DTOs, models, EF context, migrations, Docker/compose, docs |
| Primary method | Static source analysis: route/auth mapping, ownership tracing, state-machine review, config review |
| Dynamic testing | **Not performed** — environment had no .NET SDK, no database, no running API, no Docker daemon, and no configuration/credentials |
| Code/data changes | **None.** Git tree remained clean; no migrations, records, dependencies, or branches were touched |

---

## 3. Results at a glance

### 3.1 Endpoint coverage

| Metric | Count |
|---|---:|
| Total endpoints | 91 |
| Endpoints inventoried from source | 91 (100%) |
| Endpoints exercised at runtime | **0** |
| Anonymous endpoints | 11 (9 controller + 2 health) |
| Role-restricted controller endpoints | 79 |
| Any-authenticated controller endpoints | 1 |

### 3.2 Test execution

| Metric | Count |
|---|---:|
| Test cases designed | **152** |
| Tests executed at runtime | **0** |
| Runtime passed | **0** |
| Runtime failed | **0** |
| Runtime blocked | **152** (100%) |
| Source-verified PASS | 128 |
| Source-verified FAIL | 18 |
| Source-verified INCONCLUSIVE | 6 |

Breakdown:

| Suite | Cases | Static PASS | Static FAIL | Static INCONCLUSIVE |
|---|---:|---:|---:|---:|
| Functional | 87 | 83 | 0 | 4 |
| Authorization | 30 | 27 | 3 | 0 |
| Security / OWASP | 35 | 18 | 15 | 2 |
| **Total** | **152** | **128** | **18** | **6** |

> **Interpretation:** “Static PASS” means the expected behavior is present in source. It is **not** a runtime pass. Zero requests were executed, so deployment behavior remains unverified.

### 3.3 Confirmed vulnerabilities by severity

| Severity | Count | Findings |
|---|---:|---|
| **Critical** | **1** | C-01 — Anonymous OTP request/verify with client-supplied `userId` + development code disclosure permits unauthenticated verification/activation of arbitrary accounts (account-takeover enabler). |
| **High** | **1** | H-01 — OTP verify remains anonymous with a client-controlled subject in all environments (latent takeover once delivery is enabled). |
| **Medium** | **4** | M-01 offer specialty/service-area bypass; M-02 no global rate limiting; M-03 unbounded list endpoints; M-04 withdrawal separation-of-duties missing. |
| **Low** | **12** | Public review PII; internal storage-key exposure; anonymous readiness detail; missing CSP; hard-coded CORS origin; HTTPS/forwarded-header gaps; container/compose hardening; no API versioning/stale docs; account enumeration; Development test-credit; no audit trail; JWT key strength not validated. |
| **Total confirmed** | **18** | |

**Potential findings (not confirmed exploitable): 4**

| Severity | Count | Findings |
|---|---:|---|
| Medium | 2 | No account lockout (distributed credential stuffing); IP-only rate-limit partitioning behind an unconfigured proxy. |
| Low | 2 | Possible production error-detail leakage; Development environment could be misconfigured in a reachable deployment. |

### 3.4 OWASP API Top 10 posture

| Category | Posture |
|---|---|
| API1 BOLA | **Strong** — consistent ownership scoping; no confirmed BOLA. |
| API2 Broken Authentication | **Critical/High risk** — anonymous OTP design, code disclosure, enumeration, no lockout. |
| API3 BOPLA | **Mostly strong** — DTOs exclude privileged fields; minor data-exposure exceptions. |
| API4 Resource Consumption | **Weak** — no global limiter; unbounded lists. |
| API5 BFLA | **Strong** — all admin controllers role-gated. |
| API6 Sensitive Business Flows | **Weak** — offer scope bypass; single-admin payouts. |
| API7 SSRF | **Not applicable** — no user-controlled outbound fetch. |
| API8 Misconfiguration | **Weak** — CSP/CORS/HTTPS/container gaps. |
| API9 Inventory | **Weak** — no versioning; stale artifacts. |
| API10 Unsafe Consumption | **Strong** — Paymob HMAC, amount/currency/integration checks, idempotency. |

---

## 4. Most important findings

### Critical / High — OTP verification/activation bypass (C-01, H-01)

- `POST /api/Otp/request` and `POST /api/Otp/verify` are anonymous (no `[Authorize]`, no fallback policy in `Program.cs`).
- The caller supplies the target `userId`; the server never proves ownership of the email/phone.
- In Development, the request response includes `developmentCode`; verify then sets the contact verified and, for Customers, `AccountStatus = "Active"`.
- Result: an unauthenticated attacker with a user ID can activate or verify an arbitrary account. Login still requires the password, but the contact-ownership control is fully bypassed; the flaw becomes direct account takeover if any credential-recovery path exists or the victim's password is known. Outside Development, request returns `501`, but verify remains anonymous and unsafe by design.

**Fix first:** bind OTP issuance/verification to an authenticated context or a server-issued challenge; never return codes; add a global fallback authorization policy.

### Medium — Offer scope bypass (M-01)

`available-requests` filters by specialty and service area, but `CreateOffer` checks neither. An approved artisan can offer on any `PendingOffers` request by ID, defeating the matching invariant and potentially sending unqualified artisans to on-site jobs.

### Medium — Resource consumption (M-02, M-03)

Only login, registration, and OTP have rate-limit policies. Orders, offers, wallets, reviews, searches, and admin lists are unlimited, and several collection endpoints return every row without pagination. This is a straightforward availability and cost risk.

### Medium — Withdrawal separation of duties (M-04)

The same admin can create, approve, and complete a platform or user withdrawal. The database records requester and reviewer IDs, but the code never requires them to differ, so the audit fields do not enforce a control.

### Low — Privacy, exposure, and hardening

Public reviews return customer full names and request IDs; internal `ProfileImagePath` keys leak in responses; readiness is anonymous; CSP is absent; CORS is hard-coded to `localhost:5173`; HTTPS/forwarded-header handling is incomplete; compose publishes SQL `1433` with `Encrypt=False`; there is no API versioning and a stale `.http` sample; registration/OTP responses enable enumeration; a Development test-credit endpoint mints balance; privileged actions are not immutably audited; JWT key length is not validated.

---

## 5. Strengths worth preserving

- **Object-level authorization is consistently applied** across addresses, orders, attachments, offers, payments, notifications, and withdrawals; cross-tenant access returns `404`.
- **Function-level authorization is complete** on admin controllers (`[Authorize(Roles="Admin")]`).
- **JWT validation is strict** (issuer, audience, lifetime, HS256 allowlist) and the token pipeline rechecks account status and current role from the database on every request.
- **OTP cryptography is sound** (CSPRNG, HMAC-SHA256, ≥32-byte key, fixed-time compare, 5-minute expiry, 5-attempt cap, atomic consume) — the flaw is in **who may request/verify**, not in the hashing.
- **Financial flows are transactionally guarded** and amounts are server-derived; Paymob callbacks verify HMAC before parsing, enforce integration/amount/currency, and credit idempotently.
- **File uploads** enforce size, category, magic-signature, generated names, and root containment.
- **No SQL injection surface** was found; EF Core LINQ is used throughout.

---

## 6. Limitations

1. **No runtime execution.** No .NET SDK (`No SDKs were found`), no SQL Server on `1433`, no API on `5134`/`8080`/`7136`, and the Docker daemon was unreachable. Starting the stack would have required creating secrets and a database, which exceeds the assessment-only scope.
2. **No configuration or credentials.** `Jwt:Key`, `Otp:HashKey`, `Admin:Email/Password`, the SQL connection string, and Paymob keys/HMAC were unavailable; there is no `appsettings.json` or user-secrets store.
3. **No test project.** No automated tests exist to run or compare against.
4. **Static-only evidence.** Findings are proven by code paths, not by HTTP requests. No exploit was executed and no data was read or changed.
5. **No dependency or infrastructure scan.** NuGet CVE scanning, TLS/proxy inspection, WAF/SIEM review, and client-side review were out of scope.
6. **Inconclusive items.** Four functional checks (wallet top-up, valid Paymob callback, readiness up/down) and two security checks (production error detail, OpenAPI exposure) depend on runtime configuration and remain unverified.

---

## 7. Recommended next steps

| Priority | Action |
|---|---|
| **P0** | Fix the OTP design (C-01/H-01): authenticated or server-issued challenge, no code in responses, global fallback auth policy. |
| **P0** | Refuse `Development` on public interfaces; remove the test-credit endpoint from release builds. |
| **P1** | Enforce offer scope at write time; require two distinct admins for withdrawals; add immutable audit logging. |
| **P1** | Add global rate limiting and pagination/caps to all collections. |
| **P2** | Remove PII from public reviews; replace internal storage keys with public URLs. |
| **P2** | Add CSP, configuration-driven CORS, forwarded headers/HTTPS port, JWT key-length validation; harden compose/Docker. |
| **P2** | Provision a disposable test environment with SQL Server and secrets, then execute the 152 designed cases dynamically. |
| **P3** | Add API versioning, regenerate documentation, remove stale artifacts, restrict readiness. |

---

## 8. Final assessment

| Dimension | Rating |
|---|---|
| Functional completeness (source) | **Good** — full marketplace lifecycle; missing OTP delivery, card payments, pagination |
| Code-level security | **Moderate** — strong BOLA/BFLA/JWT/webhook controls, critical OTP flaw |
| Deployment readiness | **Not ready** — critical auth flaw, config gaps, container hardening |
| Test confidence | **None at runtime** — 0 of 152 cases executed; static review only |
| **Overall** | **MODERATE RISK — fix P0 items before any shared or production deployment** |

The codebase shows deliberate security engineering and is a solid foundation. The gap between “works in source” and “safe in production” is concentrated in the OTP trust model and operational hardening, both of which are fixable without redesigning the domain model.
