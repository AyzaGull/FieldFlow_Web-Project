namespace FieldFlow.API.Modules.Jobs;

public class DashboardSummary
{
    public DateOnly Date { get; set; }
    public int CompletedToday { get; set; }
    public int InProgress { get; set; }
    public int Overdue { get; set; }
    public int Unassigned { get; set; }
    public int FailedToday { get; set; }
    public int TotalToday { get; set; }
    public int StaffOnDuty { get; set; }
}

public class StaffPosition
{
    public int UserId { get; set; }
    public string FullName { get; set; } = default!;
    public string? Phone { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? AccuracyMeters { get; set; }
    public DateTime LastPingAt { get; set; }
    public int AgeSeconds { get; set; }
    public bool IsStale { get; set; }
    public DateTime DutyStartedAt { get; set; }
    public CurrentJobRef? CurrentJob { get; set; }
}

public class CurrentJobRef
{
    public int Id { get; set; }
    public string Title { get; set; } = default!;
    public string SiteName { get; set; } = default!;
    public string Status { get; set; } = default!;
    public TimeOnly WindowStart { get; set; }
    public TimeOnly WindowEnd { get; set; }
    public decimal SiteLatitude { get; set; }
    public decimal SiteLongitude { get; set; }
}
