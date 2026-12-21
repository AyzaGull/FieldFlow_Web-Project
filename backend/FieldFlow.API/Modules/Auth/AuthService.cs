using FieldFlow.API.Infrastructure.Auth;
using BCryptNet = BCrypt.Net.BCrypt;

namespace FieldFlow.API.Modules.Auth;

public class AuthService(
    IUserRepository repo,
    IJwtTokenService tokens,
    IUserService users,
    ILogger<AuthService> log
) : IAuthService
{
    static readonly string Dummy = BCryptNet.HashPassword(Guid.NewGuid().ToString(), 11);

    public async Task<LoginResponse> Login(LoginRequest input)
    {
        var entry = await repo.CredentialsByEmail(new { input.Email });
        if (
            !BCryptNet.Verify(input.Password, entry?.PasswordHash ?? Dummy)
            || entry == null
            || System.Text.Encoding.UTF8.GetByteCount(input.Password) > 72
        )
            throw new UnauthorizedAppException(
                ErrorCodes.InvalidCredentials,
                "Incorrect email or password."
            );
        if (await repo.RecordLogin(new { entry.Id }) == 0)
            throw new Inactive();
        var u = await repo.Get(entry.Id);
        var token = tokens.Create(u.Id, u.FullName, u.Email, u.Role);
        return new()
        {
            User = u,
            AccessToken = token.Token,
            ExpiresAt = token.ExpiresAtUtc,
            LandingPath = Roles.LandingPath(u.Role),
        };
    }

    public Task Logout(int id)
    {
        log.LogInformation("Signed out user {Id}", id);
        return Task.CompletedTask;
    }

    public Task<UserDto> Me(int id) => repo.Get(id);

    public async Task<UserDto> Profile(int id, ProfileInput p)
    {
        await repo.UpdateProfile(
            new
            {
                id,
                p.FullName,
                p.Phone,
            }
        );
        return await repo.Get(id);
    }

    public async Task Change(int id, PasswordChange p)
    {
        var hash = await repo.ReadHash(new { id });
        if (!BCryptNet.Verify(p.CurrentPassword, hash))
            throw new RequestValidationException(
                "currentPassword",
                "Current password is incorrect."
            );
        if (BCryptNet.Verify(p.NewPassword, hash))
            throw new RequestValidationException("newPassword", "Choose a different password.");
        await users.SetPassword(id, p.NewPassword);
    }
}
