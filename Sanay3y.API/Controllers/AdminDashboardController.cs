using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sanay3y.API.Data;

namespace Sanay3y.API.Controllers
{
    [ApiController]
    [Route("api/AdminDashboard")]
    [Authorize(Roles = "Admin")]
    public class AdminDashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminDashboardController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/AdminDashboard/summary
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary(
            CancellationToken cancellationToken)
        {
            var now = DateTime.UtcNow;
            var startOfMonth = new DateTime(now.Year, now.Month, 1);

            var totalUsers = await _context.Users
                .CountAsync(u => u.Role != "Admin", cancellationToken);

            var activeCustomers = await _context.Users
                .CountAsync(u => u.Role == "Customer" &&
                                 u.AccountStatus == "Active",
                    cancellationToken);

            var activeArtisans = await _context.Users
                .CountAsync(u => u.Role == "Artisan" &&
                                 u.AccountStatus == "Active",
                    cancellationToken);

            var pendingArtisans = await _context.ArtisanProfiles
                .CountAsync(p => p.ApprovalStatus == "Pending" &&
                                 p.User.AccountStatus == "PendingApproval",
                    cancellationToken);

            var totalOrders = await _context.ServiceRequests
                .CountAsync(cancellationToken);

            var pendingOrders = await _context.ServiceRequests
                .CountAsync(r => r.Status == "PendingOffers",
                    cancellationToken);

            var completedOrders = await _context.ServiceRequests
                .CountAsync(r => r.Status == "Completed",
                    cancellationToken);

            var paidPayments = _context.ServicePayments
                .Where(p => p.Status == "Paid");

            var totalPaidAmount = await paidPayments
                .SumAsync(p => (decimal?)p.Amount, cancellationToken) ?? 0m;

            var totalPlatformCommission = await paidPayments
                .SumAsync(p => (decimal?)p.CommissionAmount, cancellationToken) ?? 0m;

            var monthCommission = await paidPayments
                .Where(p => p.PaidAtUtc >= startOfMonth)
                .SumAsync(p => (decimal?)p.CommissionAmount, cancellationToken) ?? 0m;

            var averageRating = await _context.ServiceReviews
                .Select(r => (double?)r.Rating)
                .AverageAsync(cancellationToken) ?? 0d;

            var platformBalance = await _context.PlatformWallets
                .Where(w => w.AccountCode == "MAIN")
                .Select(w => (decimal?)w.Balance)
                .SingleOrDefaultAsync(cancellationToken) ?? 0m;

            var recentOrders = await _context.ServiceRequests
                .AsNoTracking()
                .OrderByDescending(r => r.CreatedAtUtc)
                .Take(5)
                .Select(r => new
                {
                    r.Id,
                    r.RequestNumber,
                    r.Status,
                    r.CreatedAtUtc,
                    customerName = r.Customer.FullName,
                    specialtyName = r.Specialty.Name
                })
                .ToListAsync(cancellationToken);

            return Ok(new
            {
                generatedAtUtc = now,
                users = new
                {
                    total = totalUsers,
                    activeCustomers,
                    activeArtisans
                },
                artisans = new
                {
                    pendingApproval = pendingArtisans
                },
                orders = new
                {
                    total = totalOrders,
                    pending = pendingOrders,
                    completed = completedOrders
                },
                payments = new
                {
                    totalPaidAmount,
                    totalPlatformCommission,
                    commissionThisMonth = monthCommission,
                    currency = "EGP"
                },
                platformWallet = new
                {
                    balance = platformBalance,
                    currency = "EGP"
                },
                reviews = new
                {
                    averageRating = Math.Round(averageRating, 2),
                    total = await _context.ServiceReviews.CountAsync(cancellationToken)
                },
                recentOrders
            });
        }

        // GET: api/AdminDashboard/reports?fromUtc=2026-01-01&toUtc=2026-12-31
        [HttpGet("reports")]
        public async Task<IActionResult> GetReports(
            [FromQuery] DateTime? fromUtc,
            [FromQuery] DateTime? toUtc,
            CancellationToken cancellationToken)
        {
            if (fromUtc.HasValue && toUtc.HasValue && fromUtc > toUtc)
                return BadRequest(new { message = "fromUtc must be earlier than or equal to toUtc." });

            var now = DateTime.UtcNow;
            var from = fromUtc ?? now.AddMonths(-5).Date;
            var toExclusive = toUtc?.Date.AddDays(1) ?? now.Date.AddDays(1);

            var requests = _context.ServiceRequests.AsNoTracking()
                .Where(r => r.CreatedAtUtc >= from &&
                            r.CreatedAtUtc < toExclusive);

            var payments = _context.ServicePayments.AsNoTracking()
                .Where(p => p.Status == "Paid" &&
                            p.PaidAtUtc != null &&
                            p.PaidAtUtc.Value >= from &&
                            p.PaidAtUtc.Value < toExclusive);

            var monthlyOrders = await requests
                .GroupBy(r => new
                {
                    Year = r.CreatedAtUtc.Year,
                    Month = r.CreatedAtUtc.Month
                })
                .Select(g => new
                {
                    g.Key.Year,
                    g.Key.Month,
                    Count = g.Count()
                })
                .OrderBy(x => x.Year)
                .ThenBy(x => x.Month)
                .ToListAsync(cancellationToken);

            var monthlyRevenue = await payments
                .GroupBy(p => new
                {
                    Year = p.PaidAtUtc!.Value.Year,
                    Month = p.PaidAtUtc.Value.Month
                })
                .Select(g => new
                {
                    g.Key.Year,
                    g.Key.Month,
                    PaidAmount = g.Sum(p => p.Amount),
                    PlatformCommission = g.Sum(p => p.CommissionAmount)
                })
                .OrderBy(x => x.Year)
                .ThenBy(x => x.Month)
                .ToListAsync(cancellationToken);

            var ordersByStatus = await requests
                .GroupBy(r => r.Status)
                .Select(g => new
                {
                    status = g.Key,
                    count = g.Count()
                })
                .OrderByDescending(x => x.count)
                .ToListAsync(cancellationToken);

            var reviews = await _context.ServiceReviews.AsNoTracking()
                .Where(r => r.CreatedAtUtc >= from &&
                            r.CreatedAtUtc < toExclusive)
                .GroupBy(r => r.Rating)
                .Select(g => new
                {
                    rating = g.Key,
                    count = g.Count()
                })
                .OrderBy(x => x.rating)
                .ToListAsync(cancellationToken);

            return Ok(new
            {
                fromUtc = from,
                toUtc = toExclusive.AddTicks(-1),
                currency = "EGP",
                monthlyOrders = monthlyOrders.Select(x => new
                {
                    month = $"{x.Year:D4}-{x.Month:D2}",
                    x.Count
                }),
                monthlyRevenue = monthlyRevenue.Select(x => new
                {
                    month = $"{x.Year:D4}-{x.Month:D2}",
                    x.PaidAmount,
                    x.PlatformCommission
                }),
                ordersByStatus,
                reviewsByRating = reviews
            });
        }
    }
}
