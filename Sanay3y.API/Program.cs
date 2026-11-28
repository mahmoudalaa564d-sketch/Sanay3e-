
using System;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Sanay3y.API.Data;
using Sanay3y.API.Services;
using Sanay3y.API.Models;

namespace Sanay3y.API
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowFrontend", policy =>
                {
                    policy
                        .WithOrigins("http://localhost:5173")
                        .AllowAnyHeader()
                        .AllowAnyMethod();
                });
            });

            // 1. JWT configuration
            var jwtKey = builder.Configuration["Jwt:Key"]
                ?? throw new InvalidOperationException(
                    "JWT Key is missing from configuration.");

            var jwtIssuer = builder.Configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException(
                    "JWT Issuer is missing from configuration.");

            var jwtAudience = builder.Configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException(
                    "JWT Audience is missing from configuration.");

            // 2. Database configuration
            var connectionString =
                builder.Configuration.GetConnectionString(
                    "DefaultConnection")
                ?? throw new InvalidOperationException(
                    "Database connection string is missing.");

            builder.Services.AddDbContext<ApplicationDbContext>(
                options => options.UseSqlServer(connectionString));

            // 3. Application services
            builder.Services.AddScoped<PasswordService>();
            builder.Services.AddScoped<JwtService>();
            builder.Services.AddScoped<OtpService>();

            builder.Services.AddSingleton<PrivateFileStorageService>();

            builder.Services.AddHttpClient();

            // 4. Structured error responses
            builder.Services.AddProblemDetails();

            // 5. Health checks
            builder.Services.AddHealthChecks();

            // 6. Rate limiting configuration
            builder.Services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode =
                    StatusCodes.Status429TooManyRequests;

                options.OnRejected = async (
                    context, cancellationToken) =>
                {
                    context.HttpContext.Response.StatusCode =
                        StatusCodes.Status429TooManyRequests;

                    await context.HttpContext.Response.WriteAsJsonAsync(
                        new ProblemDetails
                        {
                            Status =
                                StatusCodes.Status429TooManyRequests,
                            Title = "Too many requests",
                            Detail =
                                "Please wait before trying again."
                        },
                        cancellationToken: cancellationToken);
                };

                // Login: 5 requests per minute per IP
                options.AddPolicy("LoginPolicy", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey:
                            context.Connection.RemoteIpAddress?.ToString()
                            ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 5,
                            Window = TimeSpan.FromMinutes(1),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        }));

                // Registration: 5 requests per 10 minutes per IP
                options.AddPolicy("RegisterPolicy", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey:
                            context.Connection.RemoteIpAddress?.ToString()
                            ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 5,
                            Window = TimeSpan.FromMinutes(10),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        }));

                // Request OTP: 3 requests per 5 minutes per IP
                options.AddPolicy("OtpRequestPolicy", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey:
                            context.Connection.RemoteIpAddress?.ToString()
                            ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 3,
                            Window = TimeSpan.FromMinutes(5),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        }));

                // Verify OTP: 5 requests per 5 minutes per IP
                options.AddPolicy("OtpVerifyPolicy", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey:
                            context.Connection.RemoteIpAddress?.ToString()
                            ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 5,
                            Window = TimeSpan.FromMinutes(5),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        }));
            });

            // 7. JWT authentication
            builder.Services
                .AddAuthentication(
                    JwtBearerDefaults.AuthenticationScheme)
                .AddJwtBearer(options =>
                {
                    options.TokenValidationParameters =
                        new TokenValidationParameters
                        {
                            ValidateIssuer = true,
                            ValidIssuer = jwtIssuer,

                            ValidateAudience = true,
                            ValidAudience = jwtAudience,

                            ValidateLifetime = true,
                            RequireExpirationTime = true,

                            ValidateIssuerSigningKey = true,
                            IssuerSigningKey =
                                new SymmetricSecurityKey(
                                    Encoding.UTF8.GetBytes(jwtKey)),

                            ValidAlgorithms = new[]
                            {
                                SecurityAlgorithms.HmacSha256
                            },

                            ClockSkew = TimeSpan.FromSeconds(30)
                        };

                    // Check the user's current account status
                    // whenever a JWT is validated.
                    options.Events = new JwtBearerEvents
                    {
                        OnTokenValidated = async context =>
                        {
                            var principal = context.Principal;

                            var userIdValue =
                                principal?.FindFirstValue(
                                    ClaimTypes.NameIdentifier)
                                ?? principal?.FindFirstValue("sub");

                            if (!int.TryParse(
                                    userIdValue,
                                    out var userId))
                            {
                                context.Fail(
                                    "Invalid token identity.");
                                return;
                            }

                            var dbContext =
                                context.HttpContext.RequestServices
                                    .GetRequiredService<
                                        ApplicationDbContext>();

                            User? user;

                            try
                            {
                                user = await dbContext.Users
                                    .AsNoTracking()
                                    .FirstOrDefaultAsync(
                                        u => u.Id == userId,
                                        context.HttpContext
                                            .RequestAborted);
                            }
                            catch (Exception ex)
                                when (ex is not OperationCanceledException)
                            {
                                var logger =
                                    context.HttpContext
                                        .RequestServices
                                        .GetRequiredService<
                                            ILogger<Program>>();

                                logger.LogError(
                                    ex,
                                    "Failed to validate account status for JWT.");

                                context.Fail(
                                    "Account status could not be verified.");
                                return;
                            }

                            if (user is null ||
                                user.AccountStatus != "Active")
                            {
                                context.Fail("Account is inactive.");
                                return;
                            }

                            // Refresh role from the database
                            var identity =
                                principal?.Identity as ClaimsIdentity;

                            if (identity is null)
                            {
                                context.Fail(
                                    "Invalid token identity.");
                                return;
                            }

                            var oldRoleClaims = identity.Claims
                                .Where(c =>
                                    c.Type == ClaimTypes.Role ||
                                    c.Type == "role" ||
                                    c.Type == "roles")
                                .ToList();

                            foreach (var claim in oldRoleClaims)
                            {
                                identity.RemoveClaim(claim);
                            }

                            identity.AddClaim(
                                new Claim(
                                    ClaimTypes.Role,
                                    user.Role));
                        }
                    };
                });

            // 8. Authorization
            builder.Services.AddAuthorization();

            // 9. Controllers and API documentation
            builder.Services.AddControllers();
            builder.Services.AddOpenApi();

            var app = builder.Build();

            // 10. Create initial Admin if one does not exist
            using (var scope = app.Services.CreateScope())
            {
                var services = scope.ServiceProvider;

                var dbContext =
                    services.GetRequiredService<ApplicationDbContext>();

                var existingAdmin = await dbContext.Users
                    .AnyAsync(u => u.Role == "Admin");

                if (!existingAdmin)
                {
                    var adminEmail =
                        builder.Configuration["Admin:Email"];

                    var adminPassword =
                        builder.Configuration["Admin:Password"];

                    if (string.IsNullOrWhiteSpace(adminEmail) ||
                        string.IsNullOrWhiteSpace(adminPassword))
                    {
                        throw new InvalidOperationException(
                            "Admin credentials are missing. Configure Admin:Email and Admin:Password using User Secrets.");
                    }

                    adminEmail =
                        adminEmail.Trim().ToLowerInvariant();

                    var emailAlreadyUsed =
                        await dbContext.Users.AnyAsync(
                            u => u.Email == adminEmail);

                    if (emailAlreadyUsed)
                    {
                        throw new InvalidOperationException(
                            "The configured admin email is already used by another account.");
                    }

                    var passwordService =
                        services.GetRequiredService<PasswordService>();

                    var admin = new User
                    {
                        FullName = "System Administrator",
                        Email = adminEmail,
                        PhoneNumber = null,
                        PasswordHash =
                            passwordService.HashPassword(adminPassword),
                        Role = "Admin",
                        AccountStatus = "Active",
                        IsEmailVerified = true,
                        IsPhoneVerified = false,
                        CreatedAtUtc = DateTime.UtcNow
                    };

                    dbContext.Users.Add(admin);

                    await dbContext.SaveChangesAsync();

                    var logger =
                        services.GetRequiredService<ILogger<Program>>();

                    logger.LogInformation(
                        "Initial administrator account created.");
                }
            }

            // 11. Handle unexpected errors
            app.UseExceptionHandler();

            // 12. Security headers
            app.Use(async (context, next) =>
            {
                context.Response.Headers["X-Content-Type-Options"] =
                    "nosniff";

                context.Response.Headers["X-Frame-Options"] =
                    "DENY";

                context.Response.Headers["Referrer-Policy"] =
                    "no-referrer";

                context.Response.Headers["Permissions-Policy"] =
                    "camera=(), microphone=(), geolocation=()";

                await next();
            });

            // 13. HSTS in production only
            if (!app.Environment.IsDevelopment())
            {
                app.UseHsts();
            }

            // 14. API documentation in Development only
            if (app.Environment.IsDevelopment())
            {
                app.MapOpenApi();
                app.MapScalarApiReference();
            }

            // 15. Middleware pipeline
            app.UseHttpsRedirection();

            app.UseRouting();
            app.UseRateLimiter();
            app.UseCors("AllowFrontend");
            app.UseAuthentication();
            app.UseAuthorization();

            // 16. Application endpoints
            app.MapControllers();

            app.MapHealthChecks("/health");

            // Readiness: checks SQL Server connectivity
            app.MapGet(
                "/health/ready",
                async Task<IResult> (
                    ApplicationDbContext dbContext,
                    ILogger<Program> logger,
                    CancellationToken cancellationToken) =>
                {
                    try
                    {
                        var canConnect =
                            await dbContext.Database.CanConnectAsync(
                                cancellationToken);

                        if (!canConnect)
                        {
                            return Results.StatusCode(
                                StatusCodes.Status503ServiceUnavailable);
                        }

                        return Results.Ok(new { status = "Ready" });
                    }
                    catch (OperationCanceledException)
                    {
                        throw;
                    }
                    catch (Exception ex)
                    {
                        logger.LogError(
                            ex,
                            "Database readiness check failed.");

                        return Results.StatusCode(
                            StatusCodes.Status503ServiceUnavailable);
                    }
                });

            app.Run();
        }
    }
}
