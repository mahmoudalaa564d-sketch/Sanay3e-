
using System;
using System.Data;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Sanay3y.API.Data;
using Sanay3y.API.DTOs;
using Sanay3y.API.DTOs.Auth;
using Sanay3y.API.Models;
using Sanay3y.API.Services;

namespace Sanay3y.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private const string CurrentArtisanTermsVersion = "v1.0";
        private const string PasswordResetChannel = "PasswordReset";

        private readonly ApplicationDbContext _context;
        private readonly PasswordService _passwordService;
        private readonly JwtService _jwtService;
        private readonly PrivateFileStorageService _privateFileStorage;
        private readonly ILogger<AuthController> _logger;
        private readonly OtpService _otpService;
        private readonly IWebHostEnvironment _environment;

        public AuthController(
            ApplicationDbContext context,
            PasswordService passwordService,
            JwtService jwtService,
            PrivateFileStorageService privateFileStorage,
            ILogger<AuthController> logger,
            OtpService otpService,
            IWebHostEnvironment environment)
        {
            _context = context;
            _passwordService = passwordService;
            _jwtService = jwtService;
            _privateFileStorage = privateFileStorage;
            _logger = logger;
            _otpService = otpService;
            _environment = environment;
        }

        // Register a customer.
        [EnableRateLimiting("RegisterPolicy")]
        [HttpPost("register")]
        public async Task<IActionResult> Register(
            RegisterRequest request)
        {
            var email = string.IsNullOrWhiteSpace(request.Email)
                ? null
                : request.Email.Trim().ToLowerInvariant();

            var phoneNumber =
                string.IsNullOrWhiteSpace(request.PhoneNumber)
                    ? null
                    : request.PhoneNumber.Trim();

            if (email is not null &&
                await _context.Users.AnyAsync(
                    u => u.Email == email))
            {
                return Conflict(new
                {
                    message = "This email is already registered."
                });
            }

            if (phoneNumber is not null &&
                await _context.Users.AnyAsync(
                    u => u.PhoneNumber == phoneNumber))
            {
                return Conflict(new
                {
                    message = "This phone number is already registered."
                });
            }

            var user = new User
            {
                FullName = request.FullName.Trim(),
                Email = email,
                PhoneNumber = phoneNumber,
                PasswordHash = _passwordService.HashPassword(
                    request.Password),
                Role = "Customer",
                AccountStatus = "PendingVerification",
                IsEmailVerified = false,
                IsPhoneVerified = false
            };

            _context.Users.Add(user);

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex)
                when (IsUniqueConstraintViolation(ex))
            {
                return Conflict(new
                {
                    message =
                        "An account with this email or phone number is already registered."
                });
            }

            return StatusCode(201, new
            {
                message =
                    "Registration created. Contact verification is required.",
                userId = user.Id,
                role = user.Role,
                accountStatus = user.AccountStatus
            });
        }

        // Register an artisan using multipart/form-data.
        [EnableRateLimiting("RegisterPolicy")]
        [HttpPost("register-artisan")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(16 * 1024 * 1024)]
        [RequestFormLimits(
            MultipartBodyLengthLimit = 16 * 1024 * 1024)]
        public async Task<IActionResult> RegisterArtisan(
            [FromForm] ArtisanRegisterRequest request,
            CancellationToken cancellationToken)
        {
            var email = string.IsNullOrWhiteSpace(request.Email)
                ? null
                : request.Email.Trim().ToLowerInvariant();

            var phoneNumber =
                string.IsNullOrWhiteSpace(request.PhoneNumber)
                    ? null
                    : request.PhoneNumber.Trim();

            if (email is not null &&
                await _context.Users.AnyAsync(
                    u => u.Email == email,
                    cancellationToken))
            {
                return Conflict(new
                {
                    message = "This email is already registered."
                });
            }

            if (phoneNumber is not null &&
                await _context.Users.AnyAsync(
                    u => u.PhoneNumber == phoneNumber,
                    cancellationToken))
            {
                return Conflict(new
                {
                    message = "This phone number is already registered."
                });
            }

            var user = new User
            {
                FullName = request.FullName.Trim(),
                Email = email,
                PhoneNumber = phoneNumber,
                PasswordHash = _passwordService.HashPassword(
                    request.Password),
                Role = "Artisan",
                AccountStatus = "PendingVerification",
                IsEmailVerified = false,
                IsPhoneVerified = false
            };

            var savedFileKeys = new List<string>();
            var databaseSaved = false;

            try
            {
                var profileImagePath =
                    await _privateFileStorage.SaveImageAsync(
                        request.ProfileImage!,
                        "profiles",
                        cancellationToken);

                savedFileKeys.Add(profileImagePath);

                var nationalIdFrontPath =
                    await _privateFileStorage.SaveImageAsync(
                        request.NationalIdFrontImage!,
                        "identity",
                        cancellationToken);

                savedFileKeys.Add(nationalIdFrontPath);

                var nationalIdBackPath =
                    await _privateFileStorage.SaveImageAsync(
                        request.NationalIdBackImage!,
                        "identity",
                        cancellationToken);

                savedFileKeys.Add(nationalIdBackPath);

                var artisanProfile = new ArtisanProfile
                {
                    User = user,
                    Profession = request.Profession.Trim(),
                    ExperienceYears = request.ExperienceYears,
                    ServiceArea = request.Center.Trim(),
                    Bio = request.Bio.Trim(),
                    ProfileImagePath = profileImagePath,
                    NationalIdFrontPath = nationalIdFrontPath,
                    NationalIdBackPath = nationalIdBackPath,
                    Governorate = request.Governorate.Trim(),
                    Center = request.Center.Trim(),
                    Village = request.Village.Trim(),
                    TermsAccepted = request.TermsAccepted,
                    TermsAcceptedAtUtc = DateTime.UtcNow,
                    TermsVersion = CurrentArtisanTermsVersion,
                    ApprovalStatus = "Pending"
                };

                artisanProfile.Specialties =
                    request.Specialties
                        .Select(s => s.Trim())
                        .Select(s => new ArtisanSpecialty
                        {
                            ArtisanProfile = artisanProfile,
                            Name = s
                        })
                        .ToList();

                artisanProfile.ServiceTypes =
                    request.ServiceTypes
                        .Select(s => s.Trim())
                        .Select(s => new ArtisanServiceType
                        {
                            ArtisanProfile = artisanProfile,
                            Name = s
                        })
                        .ToList();

                artisanProfile.NearbyServiceAreas =
                    request.NearbyServiceAreas
                        .Select(a => new ArtisanServiceArea
                        {
                            ArtisanProfile = artisanProfile,
                            Governorate = a.Governorate.Trim(),
                            Center = a.Center.Trim(),
                            Village = a.Village.Trim()
                        })
                        .ToList();

                _context.Users.Add(user);
                _context.ArtisanProfiles.Add(artisanProfile);

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                    databaseSaved = true;
                }
                catch (DbUpdateException ex)
                    when (IsUniqueConstraintViolation(ex))
                {
                    await CleanupUploadedFilesAsync(savedFileKeys);

                    return Conflict(new
                    {
                        message =
                            "An account with this email or phone number is already registered."
                    });
                }

                return StatusCode(201, new
                {
                    message =
                        "Artisan registration submitted. Verify your contact and wait for admin approval.",
                    userId = user.Id,
                    role = user.Role,
                    accountStatus = user.AccountStatus,
                    approvalStatus = artisanProfile.ApprovalStatus,

                    profile = new
                    {
                        user.FullName,
                        user.Email,
                        user.PhoneNumber,
                        artisanProfile.Profession,
                        artisanProfile.ExperienceYears,
                        artisanProfile.Bio,
                        artisanProfile.Governorate,
                        artisanProfile.Center,
                        artisanProfile.Village,

                        specialties = artisanProfile.Specialties
                            .Select(s => s.Name)
                            .ToArray(),

                        serviceTypes = artisanProfile.ServiceTypes
                            .Select(s => s.Name)
                            .ToArray(),

                        nearbyServiceAreas =
                            artisanProfile.NearbyServiceAreas
                                .Select(a => new
                                {
                                    a.Governorate,
                                    a.Center,
                                    a.Village
                                })
                                .ToArray(),

                        profileImageUploaded = true,
                        identityDocumentsUploaded = true,
                        artisanProfile.TermsAccepted,
                        artisanProfile.TermsAcceptedAtUtc,
                        artisanProfile.TermsVersion
                    }
                });
            }
            catch (InvalidDataException ex)
            {
                await CleanupUploadedFilesAsync(savedFileKeys);

                return BadRequest(new
                {
                    message = ex.Message
                });
            }
            catch
            {
                if (!databaseSaved)
                {
                    await CleanupUploadedFilesAsync(savedFileKeys);
                }

                throw;
            }
        }

        // Login.
        [EnableRateLimiting("LoginPolicy")]
        [HttpPost("login")]
        public async Task<IActionResult> Login(
            LoginRequest request)
        {
            var email = string.IsNullOrWhiteSpace(request.Email)
                ? null
                : request.Email.Trim().ToLowerInvariant();

            var phoneNumber =
                string.IsNullOrWhiteSpace(request.PhoneNumber)
                    ? null
                    : request.PhoneNumber.Trim();

            if (email is null && phoneNumber is null)
            {
                return BadRequest(new
                {
                    message = "Enter your email or phone number."
                });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u =>
                (email != null && u.Email == email) ||
                (phoneNumber != null &&
                 u.PhoneNumber == phoneNumber));

            if (user is null ||
                !_passwordService.VerifyPassword(
                    user.PasswordHash,
                    request.Password))
            {
                return Unauthorized(new
                {
                    message =
                        "Invalid email/phone number or password."
                });
            }

            if (user.AccountStatus != "Active")
            {
                return Unauthorized(new
                {
                    message =
                        "Your account is not active yet or is waiting for approval.",
                    userId = user.Id,
                    role = user.Role,
                    accountStatus = user.AccountStatus
                });
            }

            var token = _jwtService.GenerateToken(user);

            return Ok(new
            {
                message = "Login successful.",
                token,
                expiresIn = 3600,
                user = new
                {
                    user.Id,
                    user.FullName,
                    user.Email,
                    user.PhoneNumber,
                    user.Role
                }
            });
        }

        // POST: api/Auth/forgot-password
        [EnableRateLimiting("OtpRequestPolicy")]
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword(
            [FromBody] ForgotPasswordRequest request,
            CancellationToken cancellationToken)
        {
            const string genericMessage =
                "If the account exists and the contact method is verified, password reset instructions will be available.";

            // Email/SMS providers are not configured yet.
            if (!_environment.IsDevelopment())
            {
                return StatusCode(501, new
                {
                    message =
                        "Password reset delivery is not configured yet."
                });
            }

            var identifier = request.Identifier.Trim();

            if (string.IsNullOrWhiteSpace(identifier))
            {
                return Ok(new { message = genericMessage });
            }

            var isEmail = identifier.Contains('@');

            var normalizedIdentifier = isEmail
                ? identifier.ToLowerInvariant()
                : identifier;

            var now = DateTime.UtcNow;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            User? user;

            if (isEmail)
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.Email == normalizedIdentifier &&
                         u.IsEmailVerified,
                    cancellationToken);
            }
            else
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.PhoneNumber == normalizedIdentifier &&
                         u.IsPhoneVerified,
                    cancellationToken);
            }

            if (user == null)
            {
                await transaction.CommitAsync(cancellationToken);
                return Ok(new { message = genericMessage });
            }

            // Enforce a 60-second cooldown.
            var recentlyRequested =
                await _context.OtpVerifications.AnyAsync(
                    o => o.UserId == user.Id &&
                         o.Channel == PasswordResetChannel &&
                         o.CreatedAtUtc > now.AddSeconds(-60),
                    cancellationToken);

            if (recentlyRequested)
            {
                await transaction.CommitAsync(cancellationToken);
                return Ok(new { message = genericMessage });
            }

            // Invalidate previous unused password-reset codes.
            await _context.OtpVerifications
                .Where(o =>
                    o.UserId == user.Id &&
                    o.Channel == PasswordResetChannel &&
                    o.UsedAtUtc == null)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        o => o.UsedAtUtc,
                        (DateTime?)now),
                    cancellationToken);

            var code = _otpService.GenerateCode();

            var otp = new OtpVerification
            {
                UserId = user.Id,
                Channel = PasswordResetChannel,
                CodeHash = _otpService.HashCode(code),
                TargetValue = normalizedIdentifier,
                CreatedAtUtc = now,
                ExpiresAtUtc = now.AddMinutes(5),
                Attempts = 0
            };

            _context.OtpVerifications.Add(otp);

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            // Development only. Read the code in Visual Studio Output.
            _logger.LogWarning(
                "Development password reset OTP for UserId {UserId}: {OtpCode}",
                user.Id,
                code);

            return Ok(new
            {
                message = genericMessage,
                expiresInSeconds = 300
            });
        }

        // POST: api/Auth/verify-reset-otp
        [EnableRateLimiting("OtpVerifyPolicy")]
        [HttpPost("verify-reset-otp")]
        public async Task<IActionResult> VerifyResetOtp(
            [FromBody] VerifyResetOtpRequest request,
            CancellationToken cancellationToken)
        {
            if (!_environment.IsDevelopment())
            {
                return StatusCode(501, new
                {
                    message =
                        "Password reset delivery is not configured yet."
                });
            }

            var identifier = request.Identifier.Trim();
            var isEmail = identifier.Contains('@');

            var normalizedIdentifier = isEmail
                ? identifier.ToLowerInvariant()
                : identifier;

            var now = DateTime.UtcNow;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            User? user;

            if (isEmail)
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.Email == normalizedIdentifier &&
                         u.IsEmailVerified,
                    cancellationToken);
            }
            else
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.PhoneNumber == normalizedIdentifier &&
                         u.IsPhoneVerified,
                    cancellationToken);
            }

            if (user == null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            var otp = await _context.OtpVerifications
                .AsNoTracking()
                .Where(o =>
                    o.UserId == user.Id &&
                    o.Channel == PasswordResetChannel &&
                    o.TargetValue == normalizedIdentifier &&
                    o.UsedAtUtc == null)
                .OrderByDescending(o => o.CreatedAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            if (otp == null ||
                otp.ExpiresAtUtc <= now ||
                otp.Attempts >= 5)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            // Every verification attempt counts.
            var attemptsUpdated =
                await _context.OtpVerifications
                    .Where(o =>
                        o.Id == otp.Id &&
                        o.UserId == user.Id &&
                        o.Channel == PasswordResetChannel &&
                        o.UsedAtUtc == null &&
                        o.ExpiresAtUtc > now &&
                        o.Attempts < 5)
                    .ExecuteUpdateAsync(
                        setters => setters.SetProperty(
                            o => o.Attempts,
                            o => o.Attempts + 1),
                        cancellationToken);

            if (attemptsUpdated != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            if (!_otpService.VerifyCode(
                request.OtpCode,
                otp.CodeHash))
            {
                await transaction.CommitAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            // Do not consume the code here.
            // ResetPassword verifies and consumes it.
            await transaction.CommitAsync(cancellationToken);

            return Ok(new
            {
                message = "Verification code is valid.",
                canResetPassword = true
            });
        }

        // POST: api/Auth/reset-password
        [EnableRateLimiting("OtpVerifyPolicy")]
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword(
            [FromBody] ResetPasswordRequest request,
            CancellationToken cancellationToken)
        {
            if (!_environment.IsDevelopment())
            {
                return StatusCode(501, new
                {
                    message =
                        "Password reset delivery is not configured yet."
                });
            }

            var identifier = request.Identifier.Trim();
            var isEmail = identifier.Contains('@');

            var normalizedIdentifier = isEmail
                ? identifier.ToLowerInvariant()
                : identifier;

            var now = DateTime.UtcNow;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            User? user;

            if (isEmail)
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.Email == normalizedIdentifier &&
                         u.IsEmailVerified,
                    cancellationToken);
            }
            else
            {
                user = await _context.Users.FirstOrDefaultAsync(
                    u => u.PhoneNumber == normalizedIdentifier &&
                         u.IsPhoneVerified,
                    cancellationToken);
            }

            if (user == null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            var otp = await _context.OtpVerifications
                .AsNoTracking()
                .Where(o =>
                    o.UserId == user.Id &&
                    o.Channel == PasswordResetChannel &&
                    o.TargetValue == normalizedIdentifier &&
                    o.UsedAtUtc == null)
                .OrderByDescending(o => o.CreatedAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            if (otp == null ||
                otp.ExpiresAtUtc <= now ||
                otp.Attempts >= 5)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            var attemptsUpdated =
                await _context.OtpVerifications
                    .Where(o =>
                        o.Id == otp.Id &&
                        o.UserId == user.Id &&
                        o.Channel == PasswordResetChannel &&
                        o.UsedAtUtc == null &&
                        o.ExpiresAtUtc > now &&
                        o.Attempts < 5)
                    .ExecuteUpdateAsync(
                        setters => setters.SetProperty(
                            o => o.Attempts,
                            o => o.Attempts + 1),
                        cancellationToken);

            if (attemptsUpdated != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            if (!_otpService.VerifyCode(
                request.OtpCode,
                otp.CodeHash))
            {
                await transaction.CommitAsync(cancellationToken);
                return BadRequest(new
                {
                    message = "Invalid or expired verification code."
                });
            }

            // Consume all unused password-reset codes for this account.
            await _context.OtpVerifications
                .Where(o =>
                    o.UserId == user.Id &&
                    o.Channel == PasswordResetChannel &&
                    o.UsedAtUtc == null)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        o => o.UsedAtUtc,
                        (DateTime?)now),
                    cancellationToken);

            // Save the new password using the existing PasswordService.
            user.PasswordHash =
                _passwordService.HashPassword(request.NewPassword);

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Ok(new
            {
                message = "Password has been reset successfully. You can now log in using your new password."
            });
        }

        private async Task CleanupUploadedFilesAsync(
            IEnumerable<string> storageKeys)
        {
            foreach (var storageKey in storageKeys)
            {
                try
                {
                    await _privateFileStorage.DeleteAsync(storageKey);
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Failed to clean up a private upload.");
                }
            }
        }

        private static bool IsUniqueConstraintViolation(
            DbUpdateException exception)
        {
            for (
                Exception? current = exception;
                current is not null;
                current = current.InnerException)
            {
                if (current is SqlException sqlException &&
                    (sqlException.Number == 2601 ||
                     sqlException.Number == 2627))
                {
                    return true;
                }
            }

            return false;
        }
    }
}
