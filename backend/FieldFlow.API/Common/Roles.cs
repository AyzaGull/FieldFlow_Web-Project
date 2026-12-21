namespace FieldFlow.API.Common;

public static class Roles
{
    public const string Administrator = "Administrator";
    public const string Planner = "Planner";
    public const string FieldStaff = "FieldStaff";

    /// <summary>Use in [Authorize(Roles = Roles.Office)] for office-only endpoints.</summary>
    public const string Office = Administrator + "," + Planner;

    public static readonly string[] All = { Administrator, Planner, FieldStaff };

    /// <summary>Angular route each role lands on after login (the API tells the client; the client does not guess).</summary>
    public static string LandingPath(string role) => role == FieldStaff ? "/field/jobs" : "/office/dashboard";
}
