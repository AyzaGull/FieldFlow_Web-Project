namespace FieldFlow.API.Common;

public static class SqlHelpers
{
    /// <summary>Builds a safe LIKE pattern "%text%". Always pass the result as a PARAMETER, never concatenate into SQL.</summary>
    public static string? Contains(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        var escaped = text.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
        return $"%{escaped}%";
    }
}
