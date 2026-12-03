# Endpoint Inventory — Sana3y Hub Backend

**Project:** `D:\vs code files\Sanay3e-`  
**API project:** `Sanay3y.API`  
**Framework:** ASP.NET Core Web API (`net10.0`), EF Core + SQL Server  
**Inventory date:** 2026-11-30  
**Method:** Static source inspection of every controller and `Program.cs`. No service was started and no request was sent.

---

## 1. Summary

| Metric | Count |
|---|---:|
| Controllers (including `Otp`, `Public`, `PaymobWebhook`) | 26 |
| Controller action endpoints | 89 |
| Minimal-API health endpoints | 2 |
| **Total HTTP endpoints** | **91** |
| Anonymous controller endpoints | 9 |
| Anonymous health endpoints | 2 |
| Role-restricted controller endpoints | 79 |
| Any-authenticated controller endpoints | 1 |

### Authentication / authorization legend

| Label | Meaning |
|---|---|
| Anonymous | No `[Authorize]` on the controller or action and no fallback policy configured; reachable without a token. |
| Any auth | `[Authorize]` without a role constraint; any valid, active account. |
| Customer | `[Authorize(Roles = "Customer")]` |
| Artisan | `[Authorize(Roles = "Artisan")]` |
| Customer/Artisan | `[Authorize(Roles = "Customer,Artisan")]` |
| Admin | `[Authorize(Roles = "Admin")]` |

> **Important:** `Program.cs` calls `builder.Services.AddAuthorization();` without a `FallbackPolicy`. Therefore any controller or action that lacks an authorization attribute is **anonymous by default**. This is why `AuthController` and `OtpController` are public even though they carry no `[AllowAnonymous]`.

### Role distribution (controller endpoints)

| Access class | Count |
|---|---:|
| Admin | 37 |
| Customer | 31 |
| Anonymous | 9 |
| Artisan | 6 |
| Customer or Artisan | 5 |
| Any authenticated | 1 |
| **Total** | **89** |

---

## 2. Endpoint inventory

### 2.1 AccountController — `/api/Account` (4)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 1 | GET | `/api/Account/me` | Any auth | Returns the authenticated account profile. |
| 2 | PUT | `/api/Account/me` | Customer | Updates customer profile fields. |
| 3 | POST | `/api/Account/me/phone-change/request` | Customer | Starts phone-change OTP flow. |
| 4 | POST | `/api/Account/me/phone-change/verify` | Customer | Verifies phone-change OTP. |

### 2.2 AuthController — `/api/Auth` (3) — anonymous

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 5 | POST | `/api/Auth/register` | Anonymous | Customer registration; rate-limited `RegisterPolicy`. |
| 6 | POST | `/api/Auth/register-artisan` | Anonymous | Artisan registration + profile; rate-limited `RegisterPolicy`. |
| 7 | POST | `/api/Auth/login` | Anonymous | Email/phone + password login; rate-limited `LoginPolicy`. |

### 2.3 OtpController — `/api/Otp` (2) — anonymous

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 8 | POST | `/api/Otp/request` | Anonymous | Creates OTP for a **client-supplied `userId`**; rate-limited `OtpRequestPolicy`; returns `developmentCode` in Development; returns 501 outside Development. |
| 9 | POST | `/api/Otp/verify` | Anonymous | Verifies OTP for a **client-supplied `userId`**; rate-limited `OtpVerifyPolicy`; activates Customers / moves Artisans to `PendingApproval`. |

### 2.4 PublicController — `/api/Public` (2) — anonymous

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 10 | GET | `/api/Public/home` | Anonymous | Home-page aggregate content. |
| 11 | GET | `/api/Public/specialties` | Anonymous | Active specialties list. |

### 2.5 CustomerController — `/api/Customer` (11)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 12 | POST | `/api/Customer/addresses` | Customer | Create address. |
| 13 | GET | `/api/Customer/addresses` | Customer | List own addresses. |
| 14 | PUT | `/api/Customer/addresses/{id:int}` | Customer | Update own address. |
| 15 | DELETE | `/api/Customer/addresses/{id:int}` | Customer | Delete own address. |
| 16 | PUT | `/api/Customer/addresses/{id:int}/default` | Customer | Set default address. |
| 17 | POST | `/api/Customer/orders` | Customer | Create service request/order. |
| 18 | GET | `/api/Customer/orders` | Customer | List own orders. |
| 19 | GET | `/api/Customer/orders/{id:int}` | Customer | Own order details. |
| 20 | PUT | `/api/Customer/orders/{id:int}/cancel` | Customer | Cancel eligible order. |
| 21 | POST | `/api/Customer/orders/{id:int}/attachments` | Customer | Upload private attachment. |
| 22 | GET | `/api/Customer/orders/{id:int}/attachments/{attachmentId:int}` | Customer | Download own attachment. |

### 2.6 CustomerDashboardController — `/api/CustomerDashboard` (5)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 23 | GET | `/api/CustomerDashboard/summary` | Customer | Dashboard counters. |
| 24 | GET | `/api/CustomerDashboard/specialties` | Customer | Active specialties. |
| 25 | GET | `/api/CustomerDashboard/recommended-artisans` | Customer | Recommended approved artisans; exposes internal `ProfileImagePath`. |
| 26 | GET | `/api/CustomerDashboard/search-services` | Customer | Search specialties/services. |
| 27 | GET | `/api/CustomerDashboard/profile` | Customer | Customer profile view. |

### 2.7 CustomerOffersController — `/api/CustomerOffers` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 28 | GET | `/api/CustomerOffers/requests/{requestId:int}/offers` | Customer | Offers for own request. |
| 29 | POST | `/api/CustomerOffers/requests/{requestId:int}/offers/{offerId:int}/accept` | Customer | Accept one offer; rejects siblings; sets request `OfferAccepted`. |

### 2.8 CustomerPaymentsController — `/api/CustomerPayments` (3)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 30 | POST | `/api/CustomerPayments/requests/{requestId:int}/payments` | Customer | Create cash/card payment intent; card path returns 501. |
| 31 | GET | `/api/CustomerPayments/my-payments` | Customer | List own payments. |
| 32 | POST | `/api/CustomerPayments/{paymentId:int}/confirm-cash-paid` | Customer | Customer confirms cash was paid; completes request. |

### 2.9 CustomerReviewsController — `/api/CustomerReviews` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 33 | POST | `/api/CustomerReviews/requests/{requestId:int}` | Customer | Create review for own completed request. |
| 34 | GET | `/api/CustomerReviews/artisans/{artisanUserId:int}` | Anonymous | Public artisan reviews; exposes customer full names and request IDs. |

### 2.10 CustomerNotificationsController — `/api/CustomerNotifications` (5)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 35 | GET | `/api/CustomerNotifications` | Customer | List own notifications. |
| 36 | GET | `/api/CustomerNotifications/unread-count` | Customer | Unread count. |
| 37 | PUT | `/api/CustomerNotifications/{id:int}/read` | Customer | Mark one own notification read. |
| 38 | PUT | `/api/CustomerNotifications/read-all` | Customer | Mark all own notifications read. |
| 39 | DELETE | `/api/CustomerNotifications/{id:int}` | Customer | Delete own notification. |

### 2.11 WalletController — `/api/Wallet` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 40 | GET | `/api/Wallet/me` | Customer/Artisan | Own wallet summary. |
| 41 | GET | `/api/Wallet/my-transactions` | Customer/Artisan | Own wallet ledger. |

### 2.12 WalletPaymentsController — `/api/WalletPayments` (1)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 42 | POST | `/api/WalletPayments/requests/{requestId:int}/pay` | Customer | Pay for own accepted request from wallet balance. |

### 2.13 WalletTopUpsController — `/api/WalletTopUps` (1)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 43 | POST | `/api/WalletTopUps` | Customer/Artisan | Create Paymob wallet top-up (1–10,000 EGP, 2 decimals). |

### 2.14 WalletWithdrawalsController — `/api/WalletWithdrawals` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 44 | POST | `/api/WalletWithdrawals` | Customer/Artisan | Create withdrawal request against own wallet. |
| 45 | GET | `/api/WalletWithdrawals/my-requests` | Customer/Artisan | List own withdrawal requests. |

### 2.15 ArtisanOffersController — `/api/ArtisanOffers` (5) — Artisan

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 46 | GET | `/api/ArtisanOffers/available-requests` | Artisan | Pending requests filtered by artisan specialty **and** service area. |
| 47 | POST | `/api/ArtisanOffers/requests/{requestId:int}/offers` | Artisan | Submit offer; **does not re-check specialty or service area**. |
| 48 | GET | `/api/ArtisanOffers/my-offers` | Artisan | List own offers. |
| 49 | POST | `/api/ArtisanOffers/requests/{requestId:int}/start` | Artisan | Start accepted work. |
| 50 | POST | `/api/ArtisanOffers/requests/{requestId:int}/finish` | Artisan | Finish work; request → `AwaitingPayment`. |

### 2.16 ArtisanCashPaymentsController — `/api/ArtisanCashPayments` (1)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 51 | POST | `/api/ArtisanCashPayments/{paymentId:int}/confirm-received` | Artisan | Artisan confirms cash receipt; payment → `Paid`. |

### 2.17 AdminController — `/api/Admin` (3)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 52 | GET | `/api/Admin/pending-artisans` | Admin | Pending artisan approvals. |
| 53 | PUT | `/api/Admin/artisans/{userId:int}/approve` | Admin | Approve artisan. |
| 54 | PUT | `/api/Admin/artisans/{userId:int}/reject` | Admin | Reject artisan. |

### 2.18 AdminArtisansController — `/api/Admin/artisans` (3)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 55 | GET | `/api/Admin/artisans` | Admin | List/search artisans. |
| 56 | GET | `/api/Admin/artisans/{userId:int}` | Admin | Artisan detail. |
| 57 | GET | `/api/Admin/artisans/{userId:int}/documents/{documentType}` | Admin | Download private identity document. |

### 2.19 AdminOrdersController — `/api/Admin/orders` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 58 | GET | `/api/Admin/orders` | Admin | List all orders. |
| 59 | GET | `/api/Admin/orders/{orderId:int}` | Admin | Order detail. |

### 2.20 AdminDashboardController — `/api/AdminDashboard` (2)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 60 | GET | `/api/AdminDashboard/summary` | Admin | Platform KPIs. |
| 61 | GET | `/api/AdminDashboard/reports` | Admin | Reporting data. |

### 2.21 AdminSpecialtiesController — `/api/Admin/specialties` (5)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 62 | GET | `/api/Admin/specialties` | Admin | List specialties. |
| 63 | POST | `/api/Admin/specialties` | Admin | Create specialty. |
| 64 | PUT | `/api/Admin/specialties/{id:int}` | Admin | Update specialty. |
| 65 | PATCH | `/api/Admin/specialties/{id:int}/status` | Admin | Activate/deactivate specialty. |
| 66 | DELETE | `/api/Admin/specialties/{id:int}` | Admin | Delete specialty. |

### 2.22 AdminUsersController — `/api/Admin/users` (3)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 67 | GET | `/api/Admin/users` | Admin | List users. |
| 68 | GET | `/api/Admin/users/{userId:int}` | Admin | User detail. |
| 69 | PUT | `/api/Admin/users/{userId:int}/status` | Admin | Change account status. |

### 2.23 AdminWalletController — `/api/AdminWallet` (1)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 70 | POST | `/api/AdminWallet/users/{userId:int}/test-credit` | Admin | **Development only**: adds 1–10,000 EGP test credit; 404 outside Development. |

### 2.24 AdminWalletWithdrawalsController — `/api/AdminWalletWithdrawals` (7)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 71 | GET | `/api/AdminWalletWithdrawals/pending` | Admin | Pending user withdrawals. |
| 72 | GET | `/api/AdminWalletWithdrawals/approved` | Admin | Approved user withdrawals. |
| 73 | GET | `/api/AdminWalletWithdrawals/{withdrawalId:int}` | Admin | Withdrawal detail. |
| 74 | POST | `/api/AdminWalletWithdrawals/{withdrawalId:int}/approve` | Admin | Approve. |
| 75 | POST | `/api/AdminWalletWithdrawals/{withdrawalId:int}/reject` | Admin | Reject. |
| 76 | POST | `/api/AdminWalletWithdrawals/{withdrawalId:int}/complete` | Admin | Complete/mark paid. |
| 77 | POST | `/api/AdminWalletWithdrawals/{withdrawalId:int}/fail` | Admin | Fail. |

### 2.25 AdminPlatformWithdrawalsController — `/api/AdminPlatformWithdrawals` (11)

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 78 | GET | `/api/AdminPlatformWithdrawals/wallet` | Admin | Platform wallet + commission totals. |
| 79 | GET | `/api/AdminPlatformWithdrawals/transactions` | Admin | Platform ledger. |
| 80 | GET | `/api/AdminPlatformWithdrawals/requests` | Admin | All platform withdrawals. |
| 81 | GET | `/api/AdminPlatformWithdrawals/pending` | Admin | Pending platform withdrawals. |
| 82 | GET | `/api/AdminPlatformWithdrawals/approved` | Admin | Approved platform withdrawals. |
| 83 | GET | `/api/AdminPlatformWithdrawals/{withdrawalId:int}` | Admin | Platform withdrawal detail. |
| 84 | POST | `/api/AdminPlatformWithdrawals` | Admin | Create platform withdrawal (records requester). |
| 85 | POST | `/api/AdminPlatformWithdrawals/{withdrawalId:int}/approve` | Admin | Approve. |
| 86 | POST | `/api/AdminPlatformWithdrawals/{withdrawalId:int}/reject` | Admin | Reject. |
| 87 | POST | `/api/AdminPlatformWithdrawals/{withdrawalId:int}/complete` | Admin | Complete/mark paid. |
| 88 | POST | `/api/AdminPlatformWithdrawals/{withdrawalId:int}/fail` | Admin | Fail. |

### 2.26 PaymobWebhookController — `/api/PaymobWebhook` (1) — anonymous

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 89 | POST | `/api/PaymobWebhook/transaction-processed` | Anonymous | Paymob callback; HMAC from query string, integration-ID allowlist, amount/currency matching. |

### 2.27 Health endpoints — minimal APIs in `Program.cs` (2) — anonymous

| # | Method | Route | Access | Purpose / notes |
|---:|---|---|---|---|
| 90 | GET | `/health` | Anonymous | Liveness (`AddHealthChecks`). |
| 91 | GET | `/health/ready` | Anonymous | Readiness; calls `Database.CanConnectAsync`; 503 on failure. |

---

## 3. Routing and authorization observations

1. **No fallback authorization policy.** Registering `AddAuthorization()` alone means a new controller without `[Authorize]` is public. `AuthController` and `OtpController` currently rely on this default, and the OTP endpoints are anonymously reachable by design of the code, not by an explicit `[AllowAnonymous]`.
2. **Route prefixes differ from the controller name.** `Admin`, `AdminArtisans`, `AdminOrders`, `AdminSpecialties`, `AdminUsers`, and `AdminDashboard` use explicit `[Route(...)]` values; the rest use `api/[controller]`. The inventory above reflects the effective route.
3. **Role revalidation is database-backed.** `Program.cs` (`OnTokenValidated`) reloads the user and rejects tokens when the account is not `Active`, and replaces role claims with the current DB role. This reduces stale-token privilege risk but adds a DB read to every authenticated request.
4. **Anonymous surface (11 routes):** `/api/Auth/*` (3), `/api/Otp/*` (2), `/api/Public/*` (2), `/api/CustomerReviews/artisans/{id}` (1), `/api/PaymobWebhook/transaction-processed` (1), `/health` and `/health/ready` (2).
5. **No API versioning.** All routes are unversioned, so breaking changes cannot be rolled out safely alongside clients.
6. **No public file-serving route.** Uploaded identity documents and order attachments are returned through controller actions only. Internal storage keys (`ProfileImagePath`) are nevertheless serialized in some responses.

---

## 4. Inventory limitations

- This is a **source-derived** inventory. No runtime route table (`dotnet run`, Swagger/OpenAPI dump) was produced because no .NET SDK, database, or running API was available.
- Route constraints such as `{id:int}` are shown as declared. Actual model-binding failures (400 vs 404) were not exercised.
- Endpoint counts exclude framework endpoints automatically added by middleware (e.g. CORS preflight `OPTIONS`), which are behavior rather than declared routes.
