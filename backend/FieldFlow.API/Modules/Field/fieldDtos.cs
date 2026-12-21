namespace FieldFlow.API.Modules.Field;

public class DutyState
{
    public bool OnDuty { get; set; }
    public int? SessionId { get; set; }
    public DateTime? StartedAt { get; set; }
}

public class LocationPingRequest
{
    [Required]
    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Required]
    [Range(-180, 180)]
    public decimal? Longitude { get; set; }

    [Range(0, 999999.99)]
    public decimal? AccuracyMeters { get; set; }
}

public class LocationPingResponse
{
    public DateTime RecordedAt { get; set; }
}

public class JobReport
{
    public int Id { get; set; }
    public int JobId { get; set; }
    public string Notes { get; set; } = default!;
    public int SubmittedByUserId { get; set; }
    public string SubmittedByName { get; set; } = default!;
    public DateTime SubmittedAt { get; set; }
    public List<ReportFile> Photos { get; set; } = default!;
    public ReportFile Signature { get; set; } = default!;
}

public class ReportFile
{
    public int Id { get; set; }
    public string Kind { get; set; } = default!;
    public string Url { get; set; } = default!;
    public string ContentType { get; set; } = default!;
    public int SizeBytes { get; set; }
}

public class FailJobRequest
{
    [Required]
    [StringLength(500)]
    public string Reason { get; set; } = default!;
}
