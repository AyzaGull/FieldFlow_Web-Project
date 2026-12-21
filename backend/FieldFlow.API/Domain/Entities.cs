namespace FieldFlow.API.Domain;

// One class per table, property names = column names in PascalCase (FROZEN: see database/schema.sql).
// Plain classes with { get; set; } on purpose: Dapper maps them most reliably.

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "";
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? ContactName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Site
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public string Name { get; set; } = "";
    public string AddressLine { get; set; } = "";
    public string City { get; set; } = "";
    public string? PostalCode { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public string? ContactName { get; set; }
    public string? ContactPhone { get; set; }
    public string? AccessNotes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Job
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public int SiteId { get; set; }
    public DateOnly JobDate { get; set; }
    public TimeOnly WindowStart { get; set; }
    public TimeOnly WindowEnd { get; set; }
    public string Priority { get; set; } = "Normal";
    public string Status { get; set; } = "Created";
    public int? AssignedUserId { get; set; }
    public string? FailureReason { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public int RowVersion { get; set; }
    public int CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class JobStatusHistory
{
    public long Id { get; set; }
    public int JobId { get; set; }
    public string? OldStatus { get; set; }
    public string NewStatus { get; set; } = "";
    public int ChangedByUserId { get; set; }
    public int? AssignedUserId { get; set; }
    public string? Note { get; set; }
    public DateTime ChangedAt { get; set; }
}

public class JobReport
{
    public int Id { get; set; }
    public int JobId { get; set; }
    public string Notes { get; set; } = "";
    public int SubmittedByUserId { get; set; }
    public string ClientSubmissionId { get; set; } = "";
    public DateTime SubmittedAt { get; set; }
}

public class ReportFile
{
    public int Id { get; set; }
    public int ReportId { get; set; }
    public string Kind { get; set; } = "";           // Photo | Signature
    public string StoredPath { get; set; } = "";
    public string? OriginalName { get; set; }
    public string ContentType { get; set; } = "";
    public int SizeBytes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class DutySession
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public string? EndReason { get; set; }           // Manual | Logout | AutoTimeout
}

public class LocationPing
{
    public long Id { get; set; }
    public int DutySessionId { get; set; }
    public int UserId { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? AccuracyM { get; set; }
    public DateTime RecordedAt { get; set; }
}
