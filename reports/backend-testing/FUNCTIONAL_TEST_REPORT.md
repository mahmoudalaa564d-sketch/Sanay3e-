# Functional Test Report — Sana3y Hub Backend

**Project:** `D:\vs code files\Sanay3e-`  
**API:** `Sanay3y.API` (ASP.NET Core `net10.0`, EF Core, SQL Server)  
**Date:** 2026-11-30  
**Test mode:** Static source verification. Runtime execution: **0 tests executed**.

---

## 1. Executive result

| Metric | Result |
|---|---|
| HTTP endpoints discovered | **91** (89 controller actions + 2 health endpoints) |
| Functional test cases defined | **87** |
| Test cases executed at runtime | **0** |
| Runtime passes | **0** |
| Runtime failures | **0** |
| Runtime cases blocked | **87** |
| Source-level functional checks | **83 PASS, 0 FAIL, 4 INCONCLUSIVE** |
| Functional gaps identified | **8** (none are source-code crashes; they are unimplemented or incomplete capabilities) |

**Conclusion:** The source implements a coherent end-to-end marketplace flow (registration → verification → request → offer → accept → work → payment → review) with strong ownership scoping and transactional state transitions. The application could **not** be run in this environment, so no runtime functional result is claimed. Four source checks remain inconclusive because they require an external service or a live database.

---

## 2. Why runtime testing was not performed

The assessment was required to avoid changing code, data, dependencies, or Git state, and to avoid destructive operations. The environment independently prevents execution:

| Blocker | Evidence |
|---|---|
| No .NET SDK | `dotnet --info` reports “No SDKs were found.” |
| No running API | No listener on `5134`, `8080`, `7136`. |
| No SQL Server | Port `1433` closed; no instance available. |
| Docker unavailable | `dockerDesktopLinuxEngine` pipe unreachable; `compose.yaml` cannot start. |
| Missing configuration | No `appsettings.json`, no user-secrets directory, no env values for `Jwt:*`, `Otp:HashKey`, `Admin:*`, `ConnectionStrings:DefaultConnection`, `Paymob:*`. |
| No test project | Repository contains no `*.Tests` project or test runner. |
| Data-safety constraint | Even with infrastructure, mutating registration/order/payment/withdrawal tests would require disposable DB state that is outside the no-data-change scope. |

Starting the stack would have required creating secrets and a database, which is a configuration/data change. It was therefore not attempted.

---

## 3. Source-verified functional coverage by module

| Module | Endpoints | Static result | What was verified |
|---|---:|---|---|
| Auth (register/login) | 3 | PASS | Role fixed server-side; password hashed; duplicate email/phone conflict; inactive accounts cannot log in; login/register rate limits. |
| OTP | 2 | PASS | 6-digit CSPRNG codes, HMAC-SHA256 at rest, 5-minute expiry, 60-second cooldown, 5-attempt cap, atomic consumption, Customer activation vs Artisan `PendingApproval`. |
| Account | 4 | PASS | Profile read/update and a separate phone-change OTP flow with uniqueness and cooldown checks. |
| Addresses | 5 | PASS | Full CRUD scoped to `CustomerUserId`; default-address handling. |
| Orders + attachments | 6 | PASS | Creation validation, own-order listing/detail/cancel, private upload with 5 MB/signature checks, ownership-checked download. |
| Customer offers | 2 | PASS | Own-request offer listing and accept; siblings rejected; request moves to `OfferAccepted` transactionally. |
| Artisan offers/work | 5 | PASS | Approved-active gating, duplicate-offer and state checks, serializable transactions, start/finish state machine, customer notifications. |
| Payments | 3 | PASS | Cash flow, amount derived from accepted offer, duplicate-payment prevention, customer/artisan confirmation ordering, request completion. |
| Artisan cash payments | 1 | PASS | Assigned artisan confirms cash receipt; ownership and state checks. |
| Wallets | 2 | PASS | Own wallet and ledger only; balance/currency fields server-controlled. |
| Wallet top-ups | 1 | PASS | 1–10,000 EGP, 2-decimal validation, pending top-up created before provider redirect. |
| Wallet payments | 1 | PASS | Ownership, `AwaitingPayment` state, sufficient-balance check, atomic debit/credit. |
| Wallet withdrawals | 2 | PASS | Own requests, available-balance checks, reservation semantics. |
| Paymob webhook | 1 | PASS (source) | HMAC verified before parsing, integration-ID allowlist, amount/currency equality, idempotent top-up credit. |
| Reviews | 2 | PASS | One review per completed own request; public aggregate list. |
| Notifications | 5 | PASS | Own-notification list/unread/read/read-all/delete. |
| Customer dashboard | 5 | PASS | Summary, specialties, recommendations, search, profile. |
| Admin artisans/users/orders | 11 | PASS | Role-gated listing/detail, approve/reject, status changes, document download. |
| Admin dashboard | 2 | PASS | Summary and reports aggregates. |
| Admin specialties | 5 | PASS | CRUD + status toggle. |
| Admin withdrawals | 18 | PASS | User and platform withdrawal listing/detail/approve/reject/complete/fail with ledger writes. |
| Admin wallet test credit | 1 | PASS | Admin-only; Development-only; 1–10,000 EGP validation; explicit ledger note. |
| Public | 2 | PASS | Home and active specialties only. |
| Health | 2 | PASS (source) | Liveness plus DB readiness with 503 on failure. |
| **Total** | **91** | | |

### Inconclusive source checks (4)

| Case | Why inconclusive |
|---|---|
| F-050 wallet top-up | Requires Paymob API key/integration configuration. |
| F-057 valid Paymob callback | Requires a valid HMAC secret, integration ID, and a matching pending top-up row. |
| F-081 readiness with DB up | Requires a reachable SQL Server. |
| F-082 readiness with DB down | Requires a reachable-then-failed database to observe `503`. |

---

## 4. End-to-end flow assessment

The intended lifecycle is implemented consistently across controllers:

```
Register (PendingVerification)
  → OTP verify (Customer: Active / Artisan: PendingApproval)
  → Admin approve artisan (Approved + Active)
  → Customer creates request (PendingOffers)
  → Artisan submits offer (Pending)
  → Customer accepts one offer (OfferAccepted, siblings Rejected)
  → Artisan starts (InProgress)
  → Artisan finishes (AwaitingPayment)
  → Customer pays (cash: AwaitingCashConfirmation / wallet: Paid)
  → Customer confirms cash or Artisan confirms receipt (Paid → Completed)
  → Customer review (one per request)
```

**Strengths observed:**

- State transitions use conditional `ExecuteUpdateAsync` inside serializable transactions, which prevents most double-accept/double-pay races.
- Payment amounts are derived from the accepted offer, not from client input.
- Wallet operations write ledger entries and update balances in the same transaction.
- Ownership predicates appear on every customer/artisan resource query (`CustomerUserId`, `ArtisanUserId`, or `UserId`).
- The JWT pipeline reloads the account and current role from the database, so deactivation and role changes take effect immediately.
- File storage uses generated names, a root-path containment check, category allowlists, 5 MB limits, and magic-signature detection.

---

## 5. Functional gaps and incomplete capabilities

These are not runtime failures; they are source-confirmed limitations that a product owner should know about.

| ID | Gap | Evidence / impact |
|---|---|---|
| FG-01 | **No real OTP delivery.** Email/SMS sending is not implemented; `POST /api/Otp/request` returns `501` outside Development, and phone-change request does the same. | `OtpController.cs:40-47`; `AccountController.cs:144-151`. Production onboarding cannot complete. |
| FG-02 | **Card payment for orders is not implemented.** `POST /api/CustomerPayments/requests/{id}/payments` returns `501` for the card path; Paymob is wired only to wallet top-ups. | `CustomerPaymentsController.cs:132`. Customers can only pay cash or from a pre-funded wallet. |
| FG-03 | **No pagination on several list endpoints.** Customer orders, wallet transactions, available requests, public/admin reviews, and admin withdrawal lists return unbounded result sets. | Resource-consumption and response-time risk as data grows. |
| FG-04 | **Public review endpoint exposes customer identity.** Returns customer full names and related request IDs without authentication. | `CustomerReviewsController.cs:160+`. Privacy issue (see security report). |
| FG-05 | **Internal storage keys exposed.** `ProfileImagePath` is serialized in offer/recommendation responses, but no public image-serving route exists. | Clients receive unusable internal keys; also minor information disclosure. |
| FG-06 | **Artisan offer scope is not enforced at write time.** The listing filters by specialty/location, but `CreateOffer` accepts any `PendingOffers` request ID. | `ArtisanOffersController.cs:167-311`. Business-rule bypass. |
| FG-07 | **Development-only test credit.** `POST /api/AdminWallet/users/{id}/test-credit` is Admin-only and 404 outside Development, but in Development it creates permanent ledger credit. | `AdminWalletController.cs:35-168`. Must remain disabled in production. |
| FG-08 | **Operational/documentation drift.** No API versioning, no `appsettings.json`, stale `Sanay3y.API.http` WeatherForecast sample, and docs that can diverge from routes. | Deployment and client-contract risk; not a code defect by itself. |

Additional non-blocking observations:

- Health readiness is anonymous and reports database connectivity.
- CORS allows only `http://localhost:5173`, so a deployed frontend on any other origin will fail until configuration is changed.
- `UseHttpsRedirection()` has no configured HTTPS port in the repo, and there is no forwarded-headers middleware for reverse proxies.
- The initial admin bootstrap depends on `Admin:Email` / `Admin:Password`; behavior when these are absent was not runtime-verified.

---

## 6. Validation and error-handling observations

| Area | Observation |
|---|---|
| DTO validation | Data annotations + explicit checks for amounts, phone formats, enums, and required fields. |
| Amount handling | Wallet top-up and test credit enforce `1 ≤ amount ≤ 10,000` and 2 decimals; payment amounts are server-derived. |
| Status codes | Consistent use of `400`, `401`, `403`, `404`, `409`, `429`, `501`, `503` for expected conditions. |
| Error body | `AddProblemDetails()` + `UseExceptionHandler()`; production detail exposure was not runtime-verified. |
| Idempotency | Paymob top-up path checks existing status before credit; duplicate offer/payment/review checks exist. |
| Concurrency | Serializable transactions plus conditional updates for offer acceptance, work transitions, payments, and withdrawals. |

---

## 7. What remains untested

| Area | Status | Reason |
|---|---|---|
| Every HTTP request/response | NOT EXECUTED | No running API. |
| Database constraints and migrations | NOT EXECUTED | No SQL Server; applying migrations would change schema/data. |
| Real JWT issuance/validation | NOT EXECUTED | `Jwt:Key` and related config unavailable. |
| Real OTP hashing/verification | NOT EXECUTED | `Otp:HashKey` unavailable; endpoints require DB. |
| Paymob sandbox | NOT EXECUTED | No API keys/HMAC/integration IDs. |
| File upload/download on disk | NOT EXECUTED | Requires running API; storage path behavior not exercised. |
| Rate-limit thresholds | NOT EXECUTED | Limits verified only by reading policy configuration. |
| CORS preflight | NOT EXECUTED | Verified only by reading policy configuration. |
| Health readiness | NOT EXECUTED | No database. |
| Load/performance | NOT EXECUTED | No runtime, no dataset. |
| Admin workflows against real rows | NOT EXECUTED | Would require DB mutation. |

---

## 8. Functional verdict

**Source-level functional quality: GOOD.** The implemented flows are internally consistent, ownership-aware, and transactionally guarded. The main functional risks are missing external integrations (OTP delivery, card payments), missing pagination, and the artisan offer-scope bypass. No source-level functional check produced a hard `FAIL`; the three authorization `FAIL`s and fifteen security `FAIL`s are reported separately in `SECURITY_ASSESSMENT.md`.

**Runtime confidence: NONE.** Because zero requests were executed, this report certifies code structure and intent only, not deployed behavior.
