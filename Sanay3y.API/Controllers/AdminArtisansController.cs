using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Sanay3y.API.Data;
using Sanay3y.API.Services;

namespace Sanay3y.API.Controllers
{
    [ApiController]
    [Route("api/Admin/artisans")]
    [Authorize(Roles = "Admin")]
    public class AdminArtisansController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly PrivateFileStorageService _privateFileStorage;

        public AdminArtisansController(
            ApplicationDbContext context,
            PrivateFileStorageService privateFileStorage)
        {
            _context = context;
            _privateFileStorage = privateFileStorage;
        }

        // GET: api/Admin/artisans?approvalStatus=Approved&search=plumber&page=1&pageSize=20
        [HttpGet]
        public async Task<IActionResult> GetArtisans(
            [FromQuery] string? approvalStatus,
            [FromQuery] string? accountStatus,
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            if (page < 1 || pageSize < 1 || pageSize > 100)
                return BadRequest(new { message = "Page must be >= 1 and pageSize must be between 1 and 100." });

            var query = _context.ArtisanProfiles.AsNoTracking()
                .Where(p => p.User.Role == "Artisan");

            if (!string.IsNullOrWhiteSpace(approvalStatus))
                query = query.Where(p => p.ApprovalStatus == approvalStatus.Trim());

            if (!string.IsNullOrWhiteSpace(accountStatus))
                query = query.Where(p => p.User.AccountStatus == accountStatus.Trim());

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(p =>
                    p.User.FullName.Contains(term) ||
                    p.Profession.Contains(term) ||
                    (p.User.Email != null && p.User.Email.Contains(term)) ||
                    (p.User.PhoneNumber != null && p.User.PhoneNumber.Contains(term)));
            }

            var totalCount = await query.CountAsync(cancellationToken);
            var items = await query
                .OrderByDescending(p => p.User.CreatedAtUtc)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(p => new
                {
                    userId = p.UserId,
                    fullName = p.User.FullName,
                    email = p.User.Email,
                    phoneNumber = p.User.PhoneNumber,
                    accountStatus = p.User.AccountStatus,
                    createdAtUtc = p.User.CreatedAtUtc,
                    p.Profession,
                    p.ExperienceYears,
                    p.ServiceArea,
                    p.Governorate,
                    p.Center,
                    p.Village,
                    p.ApprovalStatus,
                    p.ReviewedAtUtc,
                    p.RejectionReason,
                    hasProfileImage = p.ProfileImagePath != null,
                    hasNationalIdDocuments =
                        p.NationalIdFrontPath != null &&
                        p.NationalIdBackPath != null,
                    specialties = p.Specialties.Select(s => s.Name),
                    serviceTypes = p.ServiceTypes.Select(s => s.Name)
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

        // GET: api/Admin/artisans/15/documents/front
        // National ID images are private and accessible only to Admins.
        [HttpGet("{userId:int}/documents/{documentType}")]
        public async Task<IActionResult> GetIdentityDocument(
            int userId,
            string documentType,
            CancellationToken cancellationToken)
        {
            var profile = await _context.ArtisanProfiles
                .AsNoTracking()
                .Where(p => p.UserId == userId)
                .Select(p => new
                {
                    p.NationalIdFrontPath,
                    p.NationalIdBackPath
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (profile == null)
                return NotFound(new { message = "Artisan was not found." });

            var storageKey = documentType.ToLowerInvariant() switch
            {
                "front" => profile.NationalIdFrontPath,
                "back" => profile.NationalIdBackPath,
                _ => null
            };

            if (documentType != "front" && documentType != "back")
                return BadRequest(new { message = "documentType must be front or back." });

            if (string.IsNullOrWhiteSpace(storageKey))
                return NotFound(new { message = "Identity document was not found." });

            var keyParts = storageKey.Split('/');
            if (keyParts.Length != 2 ||
                keyParts[0] != "identity" ||
                keyParts[1] != Path.GetFileName(keyParts[1]) ||
                keyParts[1].Contains("..", StringComparison.Ordinal))
            {
                return NotFound(new { message = "Identity document was not found." });
            }

            var document = await _privateFileStorage.OpenReadAsync(
                storageKey,
                cancellationToken);

            if (document == null)
                return NotFound(new { message = "Identity document file was not found." });

            Response.Headers["Cache-Control"] = "no-store";
            Response.Headers["X-Content-Type-Options"] = "nosniff";

            return File(document.Value.Stream, document.Value.ContentType);
        }

        // GET: api/Admin/artisans/15
        [HttpGet("{userId:int}")]
        public async Task<IActionResult> GetArtisan(
            int userId,
            CancellationToken cancellationToken)
        {
            var artisan = await _context.ArtisanProfiles
                .AsNoTracking()
                .Where(p => p.UserId == userId && p.User.Role == "Artisan")
                .Select(p => new
                {
                    userId = p.UserId,
                    fullName = p.User.FullName,
                    email = p.User.Email,
                    phoneNumber = p.User.PhoneNumber,
                    accountStatus = p.User.AccountStatus,
                    createdAtUtc = p.User.CreatedAtUtc,
                    p.Profession,
                    p.ExperienceYears,
                    p.ServiceArea,
                    p.Bio,
                    hasProfileImage = p.ProfileImagePath != null,
                    p.Governorate,
                    p.Center,
                    p.Village,
                    p.TermsAccepted,
                    p.TermsAcceptedAtUtc,
                    p.TermsVersion,
                    p.ApprovalStatus,
                    p.ReviewedByAdminId,
                    p.ReviewedAtUtc,
                    p.RejectionReason,
                    hasNationalIdFront = p.NationalIdFrontPath != null,
                    hasNationalIdBack = p.NationalIdBackPath != null,
                    specialties = p.Specialties.Select(s => s.Name),
                    serviceTypes = p.ServiceTypes.Select(s => s.Name),
                    serviceAreas = p.NearbyServiceAreas.Select(a => new
                    {
                        a.Governorate,
                        a.Center,
                        a.Village
                    })
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (artisan == null)
                return NotFound(new { message = "Artisan was not found." });

            // National ID storage keys are intentionally never returned.
            return Ok(artisan);
        }
    }
}
