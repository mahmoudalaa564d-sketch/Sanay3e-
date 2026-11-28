using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sanay3y.API.Data;

namespace Sanay3y.API.Controllers
{
    [ApiController]
    [Route("api/Admin/users")]
    [Authorize(Roles = "Admin")]
    public class AdminUsersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminUsersController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Admin/users?role=Customer&status=Active&search=ahmed&page=1&pageSize=20
        [HttpGet]
        public async Task<IActionResult> GetUsers(
            [FromQuery] string? role,
            [FromQuery] string? status,
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            if (page < 1 || pageSize < 1 || pageSize > 100)
                return BadRequest(new { message = "Page must be >= 1 and pageSize must be between 1 and 100." });

            var query = _context.Users.AsNoTracking()
                .Where(u => u.Role != "Admin");

            if (!string.IsNullOrWhiteSpace(role))
                query = query.Where(u => u.Role == role.Trim());

            if (!string.IsNullOrWhiteSpace(status))
                query = query.Where(u => u.AccountStatus == status.Trim());

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(u =>
                    u.FullName.Contains(term) ||
                    (u.Email != null && u.Email.Contains(term)) ||
                    (u.PhoneNumber != null && u.PhoneNumber.Contains(term)));
            }

            var totalCount = await query.CountAsync(cancellationToken);
            var items = await query
                .OrderByDescending(u => u.CreatedAtUtc)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new
                {
                    userId = u.Id,
                    u.FullName,
                    u.Email,
                    u.PhoneNumber,
                    u.Role,
                    u.AccountStatus,
                    u.IsEmailVerified,
                    u.IsPhoneVerified,
                    u.CreatedAtUtc,
                    artisanApprovalStatus = u.ArtisanProfile == null
                        ? null
                        : u.ArtisanProfile.ApprovalStatus
                })
                .ToListAsync(cancellationToken);

            return Ok(new
            {
                page,
                pageSize,
                totalCount,
                totalPages = (int)Math.Ceiling(totalCount / (double)pageSize),
                items
            });
        }

        // GET: api/Admin/users/15
        [HttpGet("{userId:int}")]
        public async Task<IActionResult> GetUser(
            int userId,
            CancellationToken cancellationToken)
        {
            var user = await _context.Users.AsNoTracking()
                .Where(u => u.Id == userId && u.Role != "Admin")
                .Select(u => new
                {
                    userId = u.Id,
                    u.FullName,
                    u.Email,
                    u.PhoneNumber,
                    u.Role,
                    u.AccountStatus,
                    u.IsEmailVerified,
                    u.IsPhoneVerified,
                    u.CreatedAtUtc,
                    artisanApprovalStatus = u.ArtisanProfile == null
                        ? null
                        : u.ArtisanProfile.ApprovalStatus
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (user == null)
                return NotFound(new { message = "User was not found." });

            return Ok(user);
        }

        // PUT: api/Admin/users/15/status
        [HttpPut("{userId:int}/status")]
        public async Task<IActionResult> UpdateStatus(
            int userId,
            [FromBody] UpdateAdminUserStatusRequest request,
            CancellationToken cancellationToken)
        {
            var requestedStatus = request.Status.Trim();

            if (requestedStatus != "Active" && requestedStatus != "Suspended")
                return BadRequest(new { message = "Status must be Active or Suspended." });

            var user = await _context.Users
                .Include(u => u.ArtisanProfile)
                .FirstOrDefaultAsync(
                    u => u.Id == userId && u.Role != "Admin",
                    cancellationToken);

            if (user == null)
                return NotFound(new { message = "User was not found." });

            // A user must verify at least one contact method before activation.
            if (requestedStatus == "Active" &&
                !user.IsEmailVerified &&
                !user.IsPhoneVerified)
            {
                return Conflict(new
                {
                    message = "The user must verify an email address or phone number before activation."
                });
            }

            // An artisan must additionally pass the Admin approval workflow.
            if (user.Role == "Artisan" &&
                requestedStatus == "Active" &&
                user.ArtisanProfile?.ApprovalStatus != "Approved")
            {
                return Conflict(new
                {
                    message = "An artisan must be approved before the account can be activated."
                });
            }

            user.AccountStatus = requestedStatus;
            await _context.SaveChangesAsync(cancellationToken);

            return Ok(new
            {
                message = "User account status updated successfully.",
                userId = user.Id,
                user.AccountStatus
            });
        }
    }

    public class UpdateAdminUserStatusRequest
    {
        [Required]
        [RegularExpression("^(Active|Suspended)$")]
        public string Status { get; set; } = string.Empty;
    }
}
