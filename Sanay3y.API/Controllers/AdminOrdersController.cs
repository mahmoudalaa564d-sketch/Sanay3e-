
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sanay3y.API.Data;

namespace Sanay3y.API.Controllers
{
    [ApiController]
    [Route("api/Admin/orders")]
    [Authorize(Roles = "Admin")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminOrdersController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Admin/orders?status=Completed&search=SR-001&page=1&pageSize=20
        [HttpGet]
        public async Task<IActionResult> GetOrders(
            [FromQuery] string? status,
            [FromQuery] string? search,
            [FromQuery] int? specialtyId,
            [FromQuery] DateTime? fromUtc,
            [FromQuery] DateTime? toUtc,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            if (page < 1 || pageSize < 1 || pageSize > 100)
                return BadRequest(new { message = "Page must be >= 1 and pageSize must be between 1 and 100." });

            if (fromUtc.HasValue && toUtc.HasValue && fromUtc > toUtc)
                return BadRequest(new { message = "fromUtc must be earlier than or equal to toUtc." });

            var query = _context.ServiceRequests.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(status))
                query = query.Where(r => r.Status == status.Trim());

            if (specialtyId.HasValue)
                query = query.Where(r => r.SpecialtyId == specialtyId.Value);

            if (fromUtc.HasValue)
                query = query.Where(r => r.CreatedAtUtc >= fromUtc.Value);

            if (toUtc.HasValue)
                query = query.Where(r => r.CreatedAtUtc <= toUtc.Value);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(r =>
                    r.RequestNumber.Contains(term) ||
                    r.Customer.FullName.Contains(term) ||
                    r.Specialty.Name.Contains(term));
            }

            var totalCount = await query.CountAsync(cancellationToken);

            var items = await query
                .OrderByDescending(r => r.CreatedAtUtc)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(r => new
                {
                    orderId = r.Id,
                    r.RequestNumber,
                    r.Status,
                    r.CreatedAtUtc,
                    r.UpdatedAtUtc,
                    customer = new
                    {
                        userId = r.CustomerUserId,
                        name = r.Customer.FullName,
                        phoneNumber = r.Customer.PhoneNumber
                    },
                    specialty = new
                    {
                        id = r.SpecialtyId,
                        name = r.Specialty.Name
                    },
                    r.ServiceTypeName,
                    r.ProblemDescription,
                    address = new
                    {
                        r.Governorate,
                        r.City,
                        r.District,
                        r.Street
                    },
                    payment = _context.ServicePayments
                        .Where(p => p.ServiceRequestId == r.Id)
                        .OrderByDescending(p => p.CreatedAtUtc)
                        .Select(p => new
                        {
                            p.Id,
                            p.Amount,
                            p.Currency,
                            p.PaymentMethod,
                            p.Status,
                            p.PaidAtUtc
                        })
                        .FirstOrDefault(),
                    attachmentCount = r.Attachments.Count
                })
                .ToListAsync(cancellationToken);

            // Add accepted artisan names in a separate projection.
            var requestIds = items.Select(i => i.orderId).ToList();

            var acceptedOffers = await _context.ServiceOffers.AsNoTracking()
                .Where(o => requestIds.Contains(o.ServiceRequestId) && o.Status == "Accepted")
                .Select(o => new
                {
                    o.ServiceRequestId,
                    artisanUserId = o.ArtisanUserId,
                    artisanName = o.Artisan.FullName
                })
                .ToListAsync(cancellationToken);

            var acceptedByRequest = acceptedOffers.ToDictionary(x => x.ServiceRequestId);

            var result = items.Select(item => new
            {
                item.orderId,
                item.RequestNumber,
                item.Status,
                item.CreatedAtUtc,
                item.UpdatedAtUtc,
                item.customer,
                item.specialty,
                item.ServiceTypeName,
                item.ProblemDescription,
                item.address,
                acceptedArtisan = acceptedByRequest.TryGetValue(item.orderId, out var accepted)
                    ? accepted
                    : null,
                item.payment,
                item.attachmentCount
            });

            return Ok(new
            {
                page,
                pageSize,
                totalCount,
                totalPages = (int)Math.Ceiling(totalCount / (double)pageSize),
                items = result
            });
        }

        // GET: api/Admin/orders/25
        [HttpGet("{orderId:int}")]
        public async Task<IActionResult> GetOrderDetails(
            int orderId,
            CancellationToken cancellationToken)
        {
            var order = await _context.ServiceRequests.AsNoTracking()
                .Where(r => r.Id == orderId)
                .Select(r => new
                {
                    orderId = r.Id,
                    r.RequestNumber,
                    r.Status,
                    r.CreatedAtUtc,
                    r.UpdatedAtUtc,
                    r.IsAsSoonAsPossible,
                    r.ScheduledAtUtc,
                    r.ProblemDescription,
                    r.AdditionalNotes,

                    customer = new
                    {
                        userId = r.CustomerUserId,
                        name = r.Customer.FullName,
                        email = r.Customer.Email,
                        phoneNumber = r.Customer.PhoneNumber
                    },

                    specialty = new
                    {
                        id = r.SpecialtyId,
                        name = r.Specialty.Name
                    },

                    r.ServiceTypeName,

                    address = new
                    {
                        r.AddressTitle,
                        r.Governorate,
                        r.City,
                        r.District,
                        r.Street,
                        r.BuildingNumber,
                        r.FloorNumber,
                        r.ApartmentNumber,
                        r.Landmark,
                        r.Latitude,
                        r.Longitude
                    },

                    attachments = r.Attachments.Select(a => new
                    {
                        a.Id,
                        a.OriginalFileName,
                        a.ContentType,
                        a.SizeBytes,
                        a.CreatedAtUtc
                    }).ToList(),

                    offers = _context.ServiceOffers
                        .Where(o => o.ServiceRequestId == r.Id)
                        .OrderByDescending(o => o.CreatedAtUtc)
                        .Select(o => new
                        {
                            o.Id,
                            o.ArtisanUserId,
                            artisanName = o.Artisan.FullName,
                            o.Price,
                            o.Message,
                            o.EstimatedArrivalMinutes,
                            o.Status,
                            o.CreatedAtUtc
                        })
                        .ToList(),

                    payment = _context.ServicePayments
                        .Where(p => p.ServiceRequestId == r.Id)
                        .OrderByDescending(p => p.CreatedAtUtc)
                        .Select(p => new
                        {
                            p.Id,
                            p.Amount,
                            p.CommissionRate,
                            p.CommissionAmount,
                            p.ArtisanNetAmount,
                            p.Currency,
                            p.PaymentMethod,
                            p.Provider,
                            p.Status,
                            p.PaymentReference,
                            p.PaidAtUtc
                        })
                        .FirstOrDefault(),

                    review = _context.ServiceReviews
                        .Where(v => v.ServiceRequestId == r.Id)
                        .Select(v => new
                        {
                            v.Id,
                            v.Rating,
                            v.Comment,
                            v.CreatedAtUtc,
                            v.ArtisanUserId
                        })
                        .FirstOrDefault()
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (order == null)
                return NotFound(new { message = "Order was not found." });

            return Ok(order);
        }
    }
}
