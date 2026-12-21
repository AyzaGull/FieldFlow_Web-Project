using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FieldFlow.API.Infrastructure.Auth;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAtUtc) Create(int userId, string fullName, string email, string role);
}

/// <summary>
/// Creates the access token. Claims: sub (user id), name, email, role, jti.
/// The same key/issuer/audience are used to VALIDATE tokens in AuthenticationSetup.
/// Module 1 owns this file after the starter (internals may be improved, the claim names must not change).
/// </summary>
public sealed class JwtTokenService : IJwtTokenService
{
    private readonly JwtOptions _options;

    public JwtTokenService(IOptions<JwtOptions> options) => _options = options.Value;

    public (string Token, DateTime ExpiresAtUtc) Create(int userId, string fullName, string email, string role)
    {
        var expires = DateTime.UtcNow.AddMinutes(_options.ExpiryMinutes);
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.SigningKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new("sub", userId.ToString()),
            new("name", fullName),
            new("email", email),
            new("role", role),
            new("jti", Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expires,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
