using FieldFlow.API.Infrastructure.Auth;
using BCryptNet = BCrypt.Net.BCrypt;

namespace FieldFlow.API.Modules.Auth;

public class ProfileInput
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = "";

    [StringLength(30)]
    public string? Phone { get; set; }
}

public class UserInput : ProfileInput
{
    [Required, EmailAddress, StringLength(190)]
    public string Email { get; set; } = "";

    [Required, RegularExpression("Administrator|Planner|FieldStaff")]
    public string Role { get; set; } = "";
    public bool IsActive { get; set; } = true;
}

public class NewUser : UserInput
{
    [Required]
    public string Password { get; set; } = "";
}

public record Activation([Required] bool? IsActive);

public record Reset([Required] string NewPassword);

public record PasswordChange([Required] string CurrentPassword, [Required] string NewPassword);

public class UserQuery : PagingQuery
{
    public string? Search { get; set; }
    public string? Role { get; set; }
    public bool? IsActive { get; set; }
}

public class StaffOption
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string? Phone { get; set; }
}

public class Inactive()
    : AppException(
        403,
        ErrorCodes.AccountInactive,
        "This account is inactive. Contact your administrator."
    );

public class UserService(IUserRepository repo) : IUserService
{
    public static string Hash(string password, string field)
    {
        if (
            password.Length < 8
            || !password.Any(char.IsLetter)
            || !password.Any(char.IsDigit)
            || System.Text.Encoding.UTF8.GetByteCount(password) > 72
        )
            throw new RequestValidationException(
                field,
                "Use at least 8 characters with a letter and digit, up to 72 bytes."
            );
        return BCryptNet.HashPassword(password, 11);
    }

    public Task<UserDto> Get(int id) => repo.Get(id);

    public Task<List<StaffOption>> Staff() => repo.ActiveWorkers();

    public Task<PagedResult<UserDto>> List(UserQuery q) =>
        repo.Search(
            "full_name,id",
            q,
            new
            {
                term = SqlHelpers.Contains(q.Search),
                q.Role,
                active = q.IsActive,
            }
        );

    public async Task<UserDto> Save(int actor, int id, UserInput input)
    {
        try
        {
            return await repo.Atomic(
                async (db, tx) =>
                {
                    if (input is NewUser n)
                    {
                        id = await repo.Insert(
                            new
                            {
                                n.FullName,
                                n.Email,
                                n.Phone,
                                n.Role,
                                n.IsActive,
                                hash = Hash(n.Password, "password"),
                            }
                        );
                    }
                    else
                    {
                        await Protect(
                            actor,
                            id,
                            !input.IsActive || input.Role != Roles.Administrator
                        );
                        await repo.Update(
                            new
                            {
                                id,
                                input.FullName,
                                input.Email,
                                input.Role,
                                input.Phone,
                                input.IsActive,
                            }
                        );
                    }
                    return await repo.Get(id);
                }
            );
        }
        catch (MySqlConnector.MySqlException e) when (e.Number == 1062)
        {
            throw new ConflictException(
                ErrorCodes.Duplicate,
                "Email already exists.",
                new() { ["email"] = ["Email already exists."] }
            );
        }
    }

    async Task Protect(int actor, int id, bool removing)
    {
        var admins = await repo.LockAdministrators();
        await repo.Get(id);
        if (removing && (actor == id || (admins.Count == 1 && admins.Contains(id))))
            throw new ConflictException(
                ErrorCodes.BusinessRule,
                "You cannot remove your own access or the last active administrator."
            );
    }

    public Task<UserDto> Status(int actor, int id, bool active) =>
        repo.Atomic(
            async (db, tx) =>
            {
                await Protect(actor, id, !active);
                await repo.SetActive(new { id, active });
                return await repo.Get(id);
            }
        );

    public async Task Delete(int actor, int id)
    {
        try
        {
            await repo.Atomic(
                async (db, tx) =>
                {
                    await Protect(actor, id, true);
                    return await repo.Delete(new { id });
                }
            );
        }
        catch (MySqlConnector.MySqlException e) when (e.Number == 1451)
        {
            throw new ConflictException(
                ErrorCodes.HasDependents,
                "This user has linked records. Please deactivate instead."
            );
        }
    }

    public async Task SetPassword(int id, string password)
    {
        await repo.Get(id);
        await repo.SetHash(new { id, hash = Hash(password, "newPassword") });
    }
}
