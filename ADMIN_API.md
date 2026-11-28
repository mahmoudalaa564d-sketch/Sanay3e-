# Admin Backend API (added endpoints)

All endpoints below require a valid JWT whose current database role is `Admin`.
The existing authentication middleware refreshes the role from the database.

## Dashboard

- `GET /api/AdminDashboard/summary`
  - Returns user/artisan/order counts, paid amounts, platform commission, platform wallet balance, average review rating, and five recent orders.
- `GET /api/AdminDashboard/reports?fromUtc=2026-01-01&toUtc=2026-12-31`
  - Returns monthly orders, monthly paid amount and commission, order counts by status, and review counts by rating.
  - Dates are UTC. `toUtc` is treated as an inclusive calendar date.

## Users

- `GET /api/Admin/users?role=Customer&status=Active&search=ahmed&page=1&pageSize=20`
- `GET /api/Admin/users/{userId}`
- `PUT /api/Admin/users/{userId}/status`

Example body:
```json
{ "status": "Suspended" }
```
Only `Active` and `Suspended` are accepted. An account can only be activated after at least one contact method is verified. Artisans must also have `ApprovalStatus = Approved`. Admin accounts are not returned or changed by these endpoints.

## Artisans

- `GET /api/Admin/artisans?approvalStatus=Pending&accountStatus=PendingApproval&page=1&pageSize=20`
- `GET /api/Admin/artisans/{userId}`
- `GET /api/Admin/artisans/{userId}/documents/front`
- `GET /api/Admin/artisans/{userId}/documents/back`

The detail response intentionally does not expose private National ID document storage paths. The two document endpoints stream the private identity images to an authenticated Admin only and set `Cache-Control: no-store`.

Existing approval operations remain:
- `GET /api/Admin/pending-artisans`
- `PUT /api/Admin/artisans/{userId}/approve`
- `PUT /api/Admin/artisans/{userId}/reject` with `{ "reason": "..." }`

## Orders

- `GET /api/Admin/orders?status=Completed&search=SR-001&specialtyId=2&fromUtc=2026-01-01&toUtc=2026-12-31&page=1&pageSize=20`
- `GET /api/Admin/orders/{orderId}`

These are read-only admin views. They include customer, specialty, accepted artisan, offers, payment and review information where available. They do not mutate customer or artisan workflow states.

## Existing admin endpoints

The project already contains:
- `AdminSpecialtiesController`: list/create/update/activate/deactivate specialties. `SortOrder` is bounded to 0–10000.
- `AdminPlatformWithdrawalsController`: platform wallet, transactions, and platform withdrawal workflow.
- `AdminWalletWithdrawalsController`: customer/artisan withdrawal review and payout workflow.
- `AdminWalletController`: development-only test wallet credit.

## Implementation notes

- No database tables or columns were added, so no EF migration is required for these endpoints.
- All new list endpoints are paginated (`pageSize` maximum 100).
- Build and integration testing must be run with the .NET 10 SDK and the project's SQL Server database before merging. This environment did not have the `dotnet` CLI installed, so a local compile/test result cannot be claimed here.
