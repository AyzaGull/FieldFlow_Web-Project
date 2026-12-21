namespace FieldFlow.API.Modules.Jobs;

public class JobListQuery : PagingQuery
{
    public DateOnly? DateFrom { get; set; }
    public DateOnly? DateTo { get; set; }
    public string? Status { get; set; }
    public string? Priority { get; set; }
    public int? AssignedUserId { get; set; }
    public bool? Unassigned { get; set; }
    public bool? Overdue { get; set; }
    public int? SiteId { get; set; }
    public int? CustomerId { get; set; }
    public string? Search { get; set; }
    public string? Sort { get; set; }
}

public class CreateJobRequest
{
    [Required]
    [StringLength(150)]
    public string Title { get; set; } = default!;

    [StringLength(2000)]
    public string? Description { get; set; }

    [Required]
    public int SiteId { get; set; }

    [Required]
    public DateOnly? JobDate { get; set; }

    [Required]
    public TimeOnly? WindowStart { get; set; }

    [Required]
    public TimeOnly? WindowEnd { get; set; }

    [Required]
    public string Priority { get; set; } = default!;
    public int? AssignedUserId { get; set; }
}

public class UpdateJobRequest
{
    [Required]
    [StringLength(150)]
    public string Title { get; set; } = default!;

    [StringLength(2000)]
    public string? Description { get; set; }

    [Required]
    public int SiteId { get; set; }

    [Required]
    public DateOnly? JobDate { get; set; }

    [Required]
    public TimeOnly? WindowStart { get; set; }

    [Required]
    public TimeOnly? WindowEnd { get; set; }

    [Required]
    public string Priority { get; set; } = default!;

    [Required]
    public int RowVersion { get; set; }
}

public class AssignJobRequest
{
    [Required]
    public int AssignedUserId { get; set; }

    [Required]
    public int RowVersion { get; set; }
}

public class UnassignJobRequest
{
    [Required]
    public int RowVersion { get; set; }
}

public class JobHistoryEntry
{
    public long Id { get; set; }
    public string? OldStatus { get; set; }
    public string NewStatus { get; set; } = default!;
    public int ChangedByUserId { get; set; }
    public string ChangedByName { get; set; } = default!;
    public int? AssignedUserId { get; set; }
    public string? AssignedUserName { get; set; }
    public string? Note { get; set; }
    public DateTime ChangedAt { get; set; }
}
