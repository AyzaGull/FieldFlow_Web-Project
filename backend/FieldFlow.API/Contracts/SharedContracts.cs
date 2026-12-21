using System.ComponentModel.DataAnnotations;

namespace FieldFlow.API.Contracts;

// DTOs that are used by MORE THAN ONE module live here (FROZEN).
// Module-specific DTOs live in Modules/<Module>/Dtos and must match docs/API_CONTRACTS.md exactly.

public class UserDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "";
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class LoginRequest
{
    [Required, EmailAddress, StringLength(190)] public string Email { get; set; } = "";
    [Required, StringLength(100)] public string Password { get; set; } = "";
}

public class LoginResponse
{
    public string AccessToken { get; set; } = "";
    public string TokenType { get; set; } = "Bearer";
    public DateTime ExpiresAt { get; set; }
    public UserDto User { get; set; } = new();
    /// <summary>Angular route the client should open after login, decided by the server from the role.</summary>
    public string LandingPath { get; set; } = "/office/dashboard";
}

/// <summary>List row for a job. Used by Module 3 (office) and Module 4 (field). Flat on purpose (simple Dapper mapping).</summary>
public class JobSummaryDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public DateOnly JobDate { get; set; }
    public TimeOnly WindowStart { get; set; }
    public TimeOnly WindowEnd { get; set; }
    public string Priority { get; set; } = "";
    public string Status { get; set; } = "";
    public int SiteId { get; set; }
    public string SiteName { get; set; } = "";
    public string SiteAddress { get; set; } = "";
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = "";
    public int? AssignedUserId { get; set; }
    public string? AssignedUserName { get; set; }
    public int RowVersion { get; set; }
}

/// <summary>Everything needed to show one job. Extends the summary.</summary>
public class JobDetailDto : JobSummaryDto
{
    public string? Description { get; set; }
    public string? FailureReason { get; set; }
    public decimal SiteLatitude { get; set; }
    public decimal SiteLongitude { get; set; }
    public string? SiteContactName { get; set; }
    public string? SiteContactPhone { get; set; }
    public string? AccessNotes { get; set; }
    public string? CustomerContactName { get; set; }
    public string? CustomerPhone { get; set; }
    public string? CustomerEmail { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public int CreatedByUserId { get; set; }
    public string CreatedByName { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
