# Test Cases — Sana3y Hub Backend

**Project:** `D:\vs code files\Sanay3e-`  
**Date:** 2026-11-30  
**Execution model:** Static source inspection only. No API process, database, or container was started.

---

## 1. How to read this document

| Field | Meaning |
|---|---|
| **Static verdict** | Result of tracing the source code against the expected behavior. `PASS` = the behavior is implemented and reachable in source; `FAIL` = the behavior is missing, incorrect, or contradicted by source; `INCONCLUSIVE` = correctness depends on runtime state, external services, or configuration not available in this environment. |
| **Runtime result** | Always `NOT EXECUTED` in this assessment. A static `PASS` is **not** a runtime pass. |

**Environment blockers:** no .NET SDK (`No SDKs were found`), no running API on 5134/8080/7136, SQL Server 1433 closed, Docker daemon unreachable, no `appsettings.json`, no user-secrets directory, no test project, and no credentials for JWT/OTP/admin/SQL/Paymob.

### Case totals

| Suite | Cases | Static PASS | Static FAIL | Static INCONCLUSIVE |
|---|---:|---:|---:|---:|
| Functional (`F`) | 87 | 83 | 0 | 4 |
| Authorization / access control (`A`) | 30 | 27 | 3 | 0 |
| Security / OWASP (`S`) | 35 | 18 | 15 | 2 |
| **Total** | **152** | **128** | **18** | **6** |

Runtime: **0 executed, 0 passed, 0 failed, 152 blocked**.

---

## 2. Functional test cases (`F`)

### 2.1 Registration, login, account, OTP (F-001 – F-018)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-001 | `POST /api/Auth/register` with valid unique customer data | Account created with `PendingVerification`, password hashed, 2xx response | PASS |
| F-002 | Customer registration with an existing email | `409 Conflict`, no second account | PASS |
| F-003 | Customer registration with an existing phone | `409 Conflict`, no second account | PASS |
| F-004 | `POST /api/Auth/register-artisan` with valid data and accepted terms | Artisan + profile created, `PendingVerification` | PASS |
| F-005 | Artisan registration with duplicate email/phone | `409 Conflict` | PASS |
| F-006 | `POST /api/Auth/login` with valid active credentials | `200` + signed JWT with role claim | PASS |
| F-007 | Login with wrong password | `401` with generic message (no password oracle) | PASS |
| F-008 | Login for unverified / non-active account | `401` with account status, no token | PASS |
| F-009 | `GET /api/Account/me` with a valid token | Current profile returned, no password hash | PASS |
| F-010 | `PUT /api/Account/me` with valid profile fields | Profile updated; protected fields unchanged | PASS |
| F-011 | `POST /api/Account/me/phone-change/request` in Development | `200` + development OTP; uniqueness and cooldown enforced | PASS |
| F-012 | `POST /api/Account/me/phone-change/verify` with correct code | Phone updated, OTP consumed | PASS |
| F-013 | `POST /api/Otp/request` in Development for a customer | `200`, 6-digit `developmentCode`, 300 s expiry | PASS |
| F-014 | `POST /api/Otp/request` outside Development | Explicit `501` because delivery is not configured | PASS |
| F-015 | `POST /api/Otp/verify` correct code for a Customer | `IsEmailVerified/IsPhoneVerified = true`, status `Active` | PASS |
| F-016 | `POST /api/Otp/verify` correct code for an Artisan | Contact verified, status `PendingApproval` (not active) | PASS |
| F-017 | OTP verify with wrong code | `400`, attempt counter incremented | PASS |
| F-018 | OTP re-request within 60 seconds | `429` cooldown response | PASS |

### 2.2 Addresses (F-019 – F-023)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-019 | `POST /api/Customer/addresses` with valid address | Address created for current customer | PASS |
| F-020 | `GET /api/Customer/addresses` | Only the caller's addresses | PASS |
| F-021 | `PUT /api/Customer/addresses/{id}` on own address | Address updated | PASS |
| F-022 | `DELETE /api/Customer/addresses/{id}` on own address | Address deleted / soft-deleted | PASS |
| F-023 | `PUT /api/Customer/addresses/{id}/default` | One default address per customer | PASS |

### 2.3 Orders and attachments (F-024 – F-032)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-024 | `POST /api/Customer/orders` with valid specialty, service, address, schedule | Request created as `PendingOffers` with request number | PASS |
| F-025 | Create order with unknown/inactive specialty | `400`, no request created | PASS |
| F-026 | Create order with an address owned by another customer / missing address | `400` / `404`, no request created | PASS |
| F-027 | `GET /api/Customer/orders` | Only caller's requests, filterable | PASS |
| F-028 | `GET /api/Customer/orders/{id}` on own order | Full own-order detail | PASS |
| F-029 | `PUT /api/Customer/orders/{id}/cancel` in a cancellable state | Status `Cancelled`, invalid transitions rejected | PASS |
| F-030 | `POST /api/Customer/orders/{id}/attachments` with a valid image | File stored privately, metadata returned | PASS |
| F-031 | `GET /api/Customer/orders/{id}/attachments/{attachmentId}` on own order | File stream returned; traversal names rejected | PASS |
| F-032 | Upload >5 MB, empty file, or non-image content | `400`; magic-signature detection rejects spoofed extensions | PASS |

### 2.4 Artisan offers and work lifecycle (F-033 – F-040)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-033 | `GET /api/ArtisanOffers/available-requests` as approved, active artisan | Only `PendingOffers` requests matching specialty **and** service area | PASS |
| F-034 | `POST /api/ArtisanOffers/requests/{id}/offers` with valid price/message | `201`, offer `Pending`, customer notified | PASS |
| F-035 | Submit a second offer on the same request | `409 Conflict` | PASS |
| F-036 | Submit an offer when request is not `PendingOffers` | `409 Conflict` | PASS |
| F-037 | `GET /api/ArtisanOffers/my-offers` | Only caller's offers | PASS |
| F-038 | `POST /api/CustomerOffers/.../{offerId}/accept` on own request | Selected offer `Accepted`, siblings `Rejected`, request `OfferAccepted` | PASS |
| F-039 | `POST /api/ArtisanOffers/requests/{id}/start` on own accepted offer | Request `InProgress`; wrong owner/state rejected | PASS |
| F-040 | `POST /api/ArtisanOffers/requests/{id}/finish` while `InProgress` | Request `AwaitingPayment`; wrong state rejected | PASS |

### 2.5 Payments (F-041 – F-047)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-041 | `POST /api/CustomerPayments/requests/{id}/payments` with cash | `201`, payment `AwaitingCashConfirmation`, amount derived from accepted offer | PASS |
| F-042 | Same endpoint with card | Explicit `501` because card processing is not configured | PASS |
| F-043 | Create a second active payment for the same request | `409 Conflict` | PASS |
| F-044 | `GET /api/CustomerPayments/my-payments` | Only caller's payments | PASS |
| F-045 | `POST /api/CustomerPayments/{paymentId}/confirm-cash-paid` | Payment `Paid`, request `Completed` | PASS |
| F-046 | `POST /api/ArtisanCashPayments/{paymentId}/confirm-received` by the assigned artisan | Payment `Paid`, request completed | PASS |
| F-047 | Confirm payment when request is not `AwaitingPayment` / payment not awaiting cash | `409 Conflict` | PASS |

### 2.6 Wallet and Paymob (F-048 – F-059)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-048 | `GET /api/Wallet/me` as Customer/Artisan | Wallet balance and currency | PASS |
| F-049 | `GET /api/Wallet/my-transactions` | Only caller's ledger entries | PASS |
| F-050 | `POST /api/WalletTopUps` with 1–10,000 EGP | Pending top-up + Paymob payment key / redirect | INCONCLUSIVE |
| F-051 | Top-up below 1, above 10,000, or >2 decimals | `400` | PASS |
| F-052 | `POST /api/WalletPayments/requests/{id}/pay` with sufficient balance | Balance debited atomically, request paid/completed | PASS |
| F-053 | Wallet payment with insufficient balance | `400`/`409`, no debit | PASS |
| F-054 | `POST /api/WalletWithdrawals` within available balance | Withdrawal `Pending`, funds reserved | PASS |
| F-055 | Withdrawal above available balance | `400`/`409`, no request created | PASS |
| F-056 | `GET /api/WalletWithdrawals/my-requests` | Only caller's withdrawals | PASS |
| F-057 | `POST /api/PaymobWebhook/transaction-processed` with valid HMAC and matching top-up | Top-up `Paid`, wallet credited once | INCONCLUSIVE |
| F-058 | Paymob callback with missing/invalid HMAC | Rejected before any DB write | PASS |
| F-059 | Paymob callback with wrong amount, currency, or integration ID | Rejected / ignored, top-up not credited | PASS |

### 2.7 Reviews and notifications (F-060 – F-067)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-060 | `POST /api/CustomerReviews/requests/{id}` on own completed request | Review created once | PASS |
| F-061 | Second review for the same request | `409 Conflict` | PASS |
| F-062 | `GET /api/CustomerReviews/artisans/{id}` | Public review list and aggregate rating | PASS |
| F-063 | `GET /api/CustomerNotifications` | Only caller's notifications | PASS |
| F-064 | `GET /api/CustomerNotifications/unread-count` | Correct unread count | PASS |
| F-065 | `PUT /api/CustomerNotifications/{id}/read` | Notification marked read | PASS |
| F-066 | `PUT /api/CustomerNotifications/read-all` | All caller notifications read | PASS |
| F-067 | `DELETE /api/CustomerNotifications/{id}` | Own notification deleted | PASS |

### 2.8 Admin (F-068 – F-077)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-068 | `GET /api/Admin/pending-artisans` | Pending artisan list | PASS |
| F-069 | `PUT /api/Admin/artisans/{id}/approve` | Artisan `Approved` / active, auditable | PASS |
| F-070 | `PUT /api/Admin/artisans/{id}/reject` | Artisan rejected, reason recorded | PASS |
| F-071 | `GET /api/Admin/artisans` and `/{id}` | Searchable list and detail | PASS |
| F-072 | `GET /api/Admin/artisans/{id}/documents/{type}` | Authorized private document stream | PASS |
| F-073 | `GET /api/AdminDashboard/summary` and `/reports` | Aggregate KPIs/report data | PASS |
| F-074 | `GET /api/Admin/orders` and `/{id}` | All orders and detail | PASS |
| F-075 | Specialty create/update/status/delete | CRUD and activation rules enforced | PASS |
| F-076 | `GET /api/Admin/users`, `/{id}`, `PUT /{id}/status` | User listing/detail/status change with safeguards | PASS |
| F-077 | User and platform withdrawal approve/reject/complete/fail | Valid transitions, ledger entries, balance held/released | PASS |

### 2.9 Public, health, and platform controls (F-078 – F-087)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| F-078 | `GET /api/Public/home` | Public aggregate content only | PASS |
| F-079 | `GET /api/Public/specialties` | Active specialties only | PASS |
| F-080 | `GET /health` | `200 Healthy` | PASS |
| F-081 | `GET /health/ready` with database reachable | `200 {"status":"Ready"}` | INCONCLUSIVE |
| F-082 | `GET /health/ready` with database unreachable | `503` | INCONCLUSIVE |
| F-083 | CORS preflight from `http://localhost:5173` | Origin allowed, methods/headers returned | PASS |
| F-084 | CORS request from any other origin | No allow-origin header | PASS |
| F-085 | 6 login attempts in one minute from one IP | 6th returns `429` | PASS |
| F-086 | Registration/OTP bursts beyond policy | `429` per `RegisterPolicy` / `OtpRequestPolicy` / `OtpVerifyPolicy` | PASS |
| F-087 | Upload above 5 MB or spoofed image type | Rejected by size and signature checks | PASS |

---

## 3. Authorization / access-control test cases (`A`)

| ID | Test case | Expected result | Static verdict |
|---|---|---|---|
| A-001 | Call any role-protected route without a token | `401 Unauthorized` | PASS |
| A-002 | Customer calls an Admin route | `403 Forbidden` | PASS |
| A-003 | Artisan calls an Admin route | `403 Forbidden` | PASS |
| A-004 | Admin calls a Customer-only route | `403 Forbidden` | PASS |
| A-005 | Customer calls an Artisan-only route | `403 Forbidden` | PASS |
| A-006 | Artisan calls a Customer-only route | `403 Forbidden` | PASS |
| A-007 | Customer A reads Customer B's address by ID | `404` (ownership-scoped query) | PASS |
| A-008 | Customer A updates Customer B's address | `404`, unchanged | PASS |
| A-009 | Customer A deletes Customer B's address | `404`, unchanged | PASS |
| A-010 | Customer A reads Customer B's order | `404` | PASS |
| A-011 | Customer A cancels Customer B's order | `404`, unchanged | PASS |
| A-012 | Customer A downloads an attachment of Customer B | `404` | PASS |
| A-013 | Customer A lists offers on Customer B's request | `404` | PASS |
| A-014 | Customer A accepts an offer on Customer B's request | `404` | PASS |
| A-015 | Customer A reviews Customer B's request | `404` | PASS |
| A-016 | Customer A creates a payment for Customer B's request | `404` | PASS |
| A-017 | Customer A confirms Customer B's cash payment | `404` | PASS |
| A-018 | Artisan A starts/finishes Artisan B's accepted request | `404`, no state change | PASS |
| A-019 | Artisan A confirms Artisan B's cash payment | `404` | PASS |
| A-020 | Customer A reads/marks/deletes Customer B's notification | `404` | PASS |
| A-021 | Unapproved or inactive artisan submits an offer | `403`, no offer | PASS |
| A-022 | Expired, wrong-issuer, wrong-audience, or tampered JWT | `401`; only HS256 accepted | PASS |
| A-023 | Valid token for an account later set inactive/rejected | `401` on next request (DB check) | PASS |
| A-024 | Role changed in DB after token issuance | Old role claim replaced by current DB role | PASS |
| A-025 | Registration body includes `role`, `accountStatus`, or `isAdmin` | Extra properties ignored; role fixed by endpoint | PASS |
| A-026 | Anonymous caller verifies an OTP for an arbitrary `userId` | **Should require proof of contact ownership / authenticated context; source accepts any `userId`** | FAIL |
| A-027 | Approved artisan offers on a request outside their specialty/service area | **Should be rejected like `available-requests`; source never re-checks** | FAIL |
| A-028 | Same admin creates and approves/completes a platform or user withdrawal | **Should require a second admin; no requester/reviewer separation check** | FAIL |
| A-029 | Admin/other role accesses wallet endpoints reserved to Customer/Artisan | `403` | PASS |
| A-030 | OpenAPI/Scalar reachable outside Development | Absent; mapped only under `IsDevelopment()` | PASS |

---

## 4. Security / OWASP API Top 10 test cases (`S`)

| ID | OWASP category | Test case | Expected result | Static verdict |
|---|---|---|---|---|
| S-001 | API1 BOLA | Enumerate `/api/Customer/orders/{id}` across tenants | Only own order; others `404` | PASS |
| S-002 | API1 BOLA | Enumerate address IDs | Ownership predicate on every query | PASS |
| S-003 | API1 BOLA | Enumerate attachment IDs / paths | Ownership via request + stored key; traversal rejected | PASS |
| S-004 | API1 BOLA | Enumerate offer/request IDs | Customer and artisan queries ownership-scoped | PASS |
| S-005 | API1 BOLA | Enumerate payment IDs | Payment actions scoped to customer/assigned artisan | PASS |
| S-006 | API1 BOLA | Enumerate notification IDs | `Id && UserId` on read/update/delete | PASS |
| S-007 | API1 BOLA | Enumerate admin withdrawal IDs | Admin role + existence checks; no cross-tenant concept | PASS |
| S-008 | API2 Broken auth | Forge/alter JWT, change `alg`, use `none` | Signature, issuer, audience, lifetime, HS256 enforced | PASS |
| S-009 | API2 Broken auth | Use token after account deactivation or role change | DB status/role revalidated on every request | PASS |
| S-010 | API2 Broken auth | Distinguish registered vs unregistered accounts | **Registration conflicts and OTP status messages reveal account existence** | FAIL |
| S-011 | API2 Broken auth | Activate/verify an account without owning its contact | **Anonymous OTP request/verify accepts client-supplied `userId`; no auth or ownership proof** | FAIL |
| S-012 | API2 Broken auth | Obtain OTP from API response | **`developmentCode` returned by `POST /api/Otp/request` and phone-change request in Development** | FAIL |
| S-013 | API2 Broken auth | Brute-force a 6-digit OTP | 5-attempt cap, 5-minute expiry, HMAC-hashed codes, rate limit, atomic consume | PASS |
| S-014 | API3 BOPLA | Mass-assign role/status/balance via registration/profile DTOs | DTOs exclude privileged fields; server sets role/status | PASS |
| S-015 | API3 BOPLA | Escalate role through admin user-status endpoint | Endpoint changes status only; role not client-settable | PASS |
| S-016 | API3 BOPLA | Add balance through `/api/AdminWallet/.../test-credit` | **Admin-only and Development-only, but creates real ledger credit with no payment** | FAIL |
| S-017 | API4 Resource consumption | Request large order/wallet/review/admin lists | **No pagination or result caps on multiple list endpoints** | FAIL |
| S-018 | API4 Resource consumption | Flood endpoints without a named policy | **Only login/register/OTP are rate-limited; no global limiter** | FAIL |
| S-019 | API4 Resource consumption | Upload oversized/malformed files | 5 MB cap, category allowlist, magic-signature detection | PASS |
| S-020 | API5 BFLA | Call admin functions as non-admin | Controller-level `[Authorize(Roles="Admin")]` on all admin controllers | PASS |
| S-021 | API6 Business flows | Offer on out-of-scope request by direct ID | **Specialty/location enforced only in listing, not in `CreateOffer`** | FAIL |
| S-022 | API6 Business flows | Single admin completes payout end-to-end | **No separation of duties between requester and reviewer** | FAIL |
| S-023 | API6 Business flows | Tamper Paymob amount/currency/integration/HMAC | HMAC, integration allowlist, amount and currency equality checks | PASS |
| S-024 | API7 SSRF | Supply a URL for server-side fetch | No user-controlled outbound URL fetch found | PASS |
| S-025 | API8 Misconfiguration | Cross-origin access from arbitrary site | Single hard-coded origin; no credentials; deployment-hostile | FAIL |
| S-026 | API8 Misconfiguration | Check CSP and full security headers | **No Content-Security-Policy** (other headers present) | FAIL |
| S-027 | API8 Misconfiguration | HTTPS redirect / client IP behind proxy | `UseHttpsRedirection` with no HTTPS port; no forwarded-headers middleware | FAIL |
| S-028 | API8 Misconfiguration | Container/DB exposure | **Root Dockerfile, compose publishes SQL 1433, `Encrypt=False`** | FAIL |
| S-029 | API9 Inventory | Discover/document API versions and stale artifacts | **No versioning; stale `.http` WeatherForecast request; docs drift** | FAIL |
| S-030 | API10 Unsafe consumption | Forge or replay Paymob callback | HMAC verified before parsing/DB writes; idempotent top-up handling | PASS |
| S-031 | API3/API1 Data exposure | Read public artisan reviews | **Returns customer full names and request IDs** | FAIL |
| S-032 | API3 Data exposure | Inspect artisan/offer responses | **Internal `ProfileImagePath` storage keys exposed; no public serving route** | FAIL |
| S-033 | API8 Injection | Inject SQL via filters/IDs | EF Core LINQ only; parameterized; no raw SQL concatenation found | PASS |
| S-034 | API8 Error handling | Trigger unhandled exception in Production | `ProblemDetails` configured; production detail level not runtime-verified | INCONCLUSIVE |
| S-035 | API9/API8 Exposure | Reach OpenAPI/Scalar in Production | Mapped only in Development; deployment environment not verified | INCONCLUSIVE |

---

## 5. Runtime execution log

| Suite | Planned | Executed | Passed | Failed | Blocked |
|---|---:|---:|---:|---:|---:|
| Functional | 87 | 0 | 0 | 0 | 87 |
| Authorization | 30 | 0 | 0 | 0 | 30 |
| Security | 35 | 0 | 0 | 0 | 35 |
| **Total** | **152** | **0** | **0** | **0** | **152** |

**Blocking reasons (all cases):**

1. No .NET SDK installed (`dotnet --info` → “No SDKs were found”), so the API cannot be built or run.
2. No API listener on `5134`, `8080`, `7136`, or SQL `1433`.
3. Docker Desktop engine is unreachable, so `compose.yaml` cannot be started.
4. No `appsettings.json`, no user-secrets store, and no environment values for `Jwt:*`, `Otp:HashKey`, `Admin:*`, `ConnectionStrings:DefaultConnection`, or `Paymob:*`.
5. No test project or existing test harness in the repository.
6. Database-mutating tests would violate the assessment-only, no-data-change constraint even if infrastructure were available.

Static verdicts above are therefore the only results that can be asserted. They must not be presented as runtime test passes.
