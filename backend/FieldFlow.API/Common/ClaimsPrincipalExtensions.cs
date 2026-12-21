using System.Security.Claims;

namespace FieldFlow.API.Common;

/// <summary>JWT claim names used by FieldFlow: sub (user id), name, email, role, jti.</summary>
public static class ClaimsPrincipalExtensions
{
    public static int GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue("sub");
        return int.TryParse(raw, out var id)
            ? id
            : throw new UnauthorizedAppException(ErrorCodes.Unauthorized, "Invalid session.");
    }

    public static string GetRole(this ClaimsPrincipal user) =>
        user.FindFirstValue("role") ?? throw new UnauthorizedAppException(ErrorCodes.Unauthorized, "Invalid session.");

    public static bool IsOffice(this ClaimsPrincipal user) =>
        user.IsInRole(Roles.Administrator) || user.IsInRole(Roles.Planner);
}
