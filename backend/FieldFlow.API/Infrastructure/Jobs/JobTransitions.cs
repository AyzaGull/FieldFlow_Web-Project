using System.Data.Common;
using Dapper;
using FieldFlow.API.Common;

namespace FieldFlow.API.Infrastructure.Jobs;

public sealed class JobTransitionCommand
{
    public int JobId { get; init; }
    public string ToStatus { get; init; } = "";
    /// <summary>User performing the change (goes into job_status_history).</summary>
    public int ActorUserId { get; init; }
    /// <summary>True for field-staff actions: the actor must be the job's current assignee.</summary>
    public bool ActorMustBeAssignee { get; init; }
    /// <summary>Optimistic concurrency: if set, the job's row_version must still equal this value.</summary>
    public int? ExpectedRowVersion { get; init; }
    /// <summary>Required when ToStatus is Assigned (assign / re-assign).</summary>
    public int? NewAssigneeId { get; init; }
    /// <summary>Required when ToStatus is Failed.</summary>
    public string? Reason { get; init; }
    /// <summary>Free text for the history row (e.g. "Reassigned from X to Y").</summary>
    public string? Note { get; init; }
}

public sealed class JobTransitionResult
{
    public int JobId { get; init; }
    public string OldStatus { get; init; } = "";
    public string NewStatus { get; init; } = "";
    public int? AssignedUserId { get; init; }
    public int RowVersion { get; init; }
}

/// <summary>
/// THE ONLY code that changes jobs.status. Modules 3 and 4 both call it, inside their own
/// transaction, so the rules are enforced once, on the server, for every caller:
///   1. lock the row (SELECT ... FOR UPDATE)  -> two requests for the same job are serialised
///   2. check ownership (field staff), rowVersion (planners), and the state machine
///   3. UPDATE jobs (+1 row_version)  and  INSERT job_status_history   — same transaction
/// </summary>
public static class JobTransitions
{
    private sealed class LockedJob
    {
        public int Id { get; set; }
        public string Status { get; set; } = "";
        public int? AssignedUserId { get; set; }
        public int RowVersion { get; set; }
    }

    public static async Task<JobTransitionResult> ApplyAsync(DbConnection conn, DbTransaction tx, JobTransitionCommand cmd)
    {
        var job = await conn.QuerySingleOrDefaultAsync<LockedJob>(
            "SELECT id, status, assigned_user_id, row_version FROM jobs WHERE id = @JobId FOR UPDATE",
            new { cmd.JobId }, tx)
            ?? throw new NotFoundException("Job not found.");

        if (cmd.ActorMustBeAssignee && job.AssignedUserId is not null && job.AssignedUserId != cmd.ActorUserId)
            throw new ForbiddenException("This job is assigned to someone else.");

        if (cmd.ExpectedRowVersion is not null && cmd.ExpectedRowVersion != job.RowVersion)
            throw new ConflictException(ErrorCodes.ConcurrencyConflict,
                "This job was changed by someone else while you were looking at it. Reload it and try again.");

        if (!JobStatusRules.IsAllowed(job.Status, cmd.ToStatus))
            throw new ConflictException(ErrorCodes.InvalidStatusTransition,
                $"A job that is {job.Status} cannot be moved to {cmd.ToStatus}.");

        int? newAssignee = job.AssignedUserId;
        string? failureReason = null;

        switch (cmd.ToStatus)
        {
            case JobStatuses.Assigned:
                if (cmd.NewAssigneeId is null)
                    throw new RequestValidationException("assignedUserId", "Choose who the job is assigned to.");
                var ok = await conn.QuerySingleOrDefaultAsync<int?>(
                    "SELECT 1 FROM users WHERE id = @Id AND role = 'FieldStaff' AND is_active = 1",
                    new { Id = cmd.NewAssigneeId }, tx);
                if (ok is null)
                    throw new RequestValidationException("assignedUserId", "The assignee must be an active field staff member.");
                newAssignee = cmd.NewAssigneeId;
                break;
            case JobStatuses.Created:
                newAssignee = null;
                break;
            case JobStatuses.Failed:
                if (string.IsNullOrWhiteSpace(cmd.Reason))
                    throw new RequestValidationException("reason", "A reason is required when a job fails.");
                failureReason = cmd.Reason.Trim();
                break;
        }

        await conn.ExecuteAsync(@"
UPDATE jobs
   SET status = @NewStatus,
       assigned_user_id = @NewAssignee,
       failure_reason = @FailureReason,
       started_at  = CASE WHEN @NewStatus = 'Started' THEN UTC_TIMESTAMP(3) ELSE started_at END,
       finished_at = CASE WHEN @NewStatus IN ('Completed', 'Failed') THEN UTC_TIMESTAMP(3) ELSE finished_at END,
       row_version = row_version + 1,
       updated_at  = UTC_TIMESTAMP(3)
 WHERE id = @JobId",
            new { NewStatus = cmd.ToStatus, NewAssignee = newAssignee, FailureReason = failureReason, cmd.JobId }, tx);

        await InsertHistoryAsync(conn, tx, cmd.JobId, job.Status, cmd.ToStatus, cmd.ActorUserId, newAssignee,
            failureReason ?? cmd.Note);

        return new JobTransitionResult
        {
            JobId = cmd.JobId, OldStatus = job.Status, NewStatus = cmd.ToStatus,
            AssignedUserId = newAssignee, RowVersion = job.RowVersion + 1
        };
    }

    /// <summary>Appends one row to the audit trail. Module 3 also uses it for the "Created" row of a new job (oldStatus = null).</summary>
    public static Task InsertHistoryAsync(DbConnection conn, DbTransaction tx, int jobId, string? oldStatus,
        string newStatus, int changedByUserId, int? assignedUserId, string? note) =>
        conn.ExecuteAsync(@"
INSERT INTO job_status_history (job_id, old_status, new_status, changed_by_user_id, assigned_user_id, note, changed_at)
VALUES (@jobId, @oldStatus, @newStatus, @changedByUserId, @assignedUserId, @note, UTC_TIMESTAMP(3))",
            new { jobId, oldStatus, newStatus, changedByUserId, assignedUserId, note }, tx);
}
