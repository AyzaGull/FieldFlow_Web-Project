using System.Text;
using Dapper;
using FieldFlow.API.Common;
using FieldFlow.API.Infrastructure.Db;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

namespace FieldFlow.API.Infrastructure.Auth;

/// <summary>
/// JWT bearer validation + "secure by default". Module 1 owns this file after the starter.
///  - Every endpoint requires a valid token unless it has [AllowAnonymous] (fallback policy).
///  - On every request we also check the user is STILL active, so deactivating someone cuts them off
///    immediately instead of when their token expires.
/// </summary>
public static class AuthenticationSetup
{
    public static IServiceCollection AddFieldFlowAuthentication(
        this IServiceCollection services,
        IConfiguration configuration
    )
    {
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.Section));
        services.AddSingleton<IJwtTokenService, JwtTokenService>();

        var jwt = configuration.GetSection(JwtOptions.Section).Get<JwtOptions>()
            ?? new JwtOptions();
        if (jwt.SigningKey.Length < 32)
            throw new InvalidOperationException(
                "Jwt:SigningKey must be at least 32 characters. Set it in user-secrets or the Jwt__SigningKey environment variable."
            );

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false; // keep claim names exactly as written: sub, name, role...
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(jwt.SigningKey)
                    ),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromMinutes(1),
                    NameClaimType = "name",
                    RoleClaimType = "role",
                };
                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        var userId = context.Principal?.GetUserIdOrNull();
                        var db =
                            context.HttpContext.RequestServices.GetRequiredService<IDbConnectionFactory>();
                        await using var conn = await db.OpenAsync(
                            context.HttpContext.RequestAborted
                        );
                        var active = userId is null
                            ? null
                            : await conn.QuerySingleOrDefaultAsync<bool?>(
                                "SELECT is_active FROM users WHERE id = @userId AND role=@role",
                                new { userId, role = context.Principal?.FindFirst("role")?.Value }
                            );
                        if (active != true)
                            context.Fail("User is unknown or inactive.");
                    },
                };
            });

        services.AddAuthorization(options =>
        {
            options.FallbackPolicy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build();
        });

        return services;
    }

    private static int? GetUserIdOrNull(this System.Security.Claims.ClaimsPrincipal principal) =>
        int.TryParse(principal.FindFirst("sub")?.Value, out var id) ? id : null;
}
