namespace FieldFlow.API.Common;

public static class JobStatuses
{
    public const string Created = "Created";
    public const string Assigned = "Assigned";
    public const string Started = "Started";
    public const string Completed = "Completed";
    public const string Failed = "Failed";
    public static readonly string[] All = { Created, Assigned, Started, Completed, Failed };
}

public static class JobPriorities
{
    public const string Low = "Low";
    public const string Normal = "Normal";
    public const string High = "High";
    public const string Urgent = "Urgent";
    public static readonly string[] All = { Low, Normal, High, Urgent };
}

/// <summary>
/// THE state machine (docs/JOB_STATUS_FLOW.md). This is the only place that knows which
/// transitions are legal. Angular may mirror it to hide buttons, but the server decides.
/// </summary>
public static class JobStatusRules
{
    private static readonly Dictionary<string, string[]> Allowed = new()
    {
        [JobStatuses.Created]   = new[] { JobStatuses.Assigned },
        // Assigned -> Assigned is a RE-ASSIGNMENT (recorded in history with a note).
        [JobStatuses.Assigned]  = new[] { JobStatuses.Assigned, JobStatuses.Created, JobStatuses.Started, JobStatuses.Failed },
        [JobStatuses.Started]   = new[] { JobStatuses.Completed, JobStatuses.Failed },
        [JobStatuses.Completed] = Array.Empty<string>(),
        [JobStatuses.Failed]    = Array.Empty<string>(),
    };

    public static bool IsAllowed(string from, string to) =>
        Allowed.TryGetValue(from, out var next) && next.Contains(to);

    public static IReadOnlyList<string> NextStatuses(string from) =>
        Allowed.TryGetValue(from, out var next) ? next : Array.Empty<string>();

    public static bool IsTerminal(string status) => status is JobStatuses.Completed or JobStatuses.Failed;

    /// <summary>Planner may edit title/date/site/etc. only while the job has not started.</summary>
    public static bool IsEditable(string status) => status is JobStatuses.Created or JobStatuses.Assigned;
}
