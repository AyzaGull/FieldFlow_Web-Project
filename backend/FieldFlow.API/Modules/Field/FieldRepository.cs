namespace FieldFlow.API.Modules.Field;

public class FileRow
{
    public string StoredPath { get; set; } = "";
    public string ContentType { get; set; } = "";
    public int? AssignedUserId { get; set; }
}

public interface IFieldRepository : IRepository
{
    Task<List<JobSummaryDto>> AssignedJobs(object args);
    Task<JobDetailDto> JobDetails(object args);
    Task<JobDetailDto> LockAssignment(object args);
    Task<int> StartedCount(object args);
    Task<JobReport> ReportForJob(object args);
    Task<List<ReportFile>> FilesForReport(object args);
    Task<FileRow> FileWithOwner(object args);
    Task<int?> LockJob(object args);
    Task<bool?> IsRetry(object args);
    Task<int> InsertReport(object args);
    Task<int> InsertFile(object args);
    Task<int> CloseExpired(object args);
    Task<int> EndDuty(object args);
    Task<int> StartDuty(object args);
    Task<DutyState?> OpenDuty(object args);
    Task<LocationPingResponse> RecordPing(object args);
    Task LockUser(int user);
}

public class FieldRepository(IDbConnectionFactory factory) : Repository(factory), IFieldRepository
{
    public Task LockUser(int user) =>
        One<int>("SELECT id FROM users WHERE id=@user FOR UPDATE", new { user });

    public Task<List<JobSummaryDto>> AssignedJobs(object args) =>
        Rows<JobSummaryDto>(
            JobSql.SummarySelect
                + " WHERE j.assigned_user_id=@user AND (j.job_date=@day OR (@carry AND j.job_date<@today AND j.status IN ('Assigned','Started'))) "
                + JobSql.FieldOrder,
            args
        );

    public Task<JobDetailDto> JobDetails(object args) =>
        One<JobDetailDto>(JobSql.DetailSelect + " WHERE j.id=@id", args);

    public Task<JobDetailDto> LockAssignment(object args) =>
        One<JobDetailDto>(
            "SELECT assigned_user_id,job_date,status FROM jobs WHERE id=@id FOR UPDATE",
            args
        );

    public Task<int> StartedCount(object args) =>
        One<int>(
            "SELECT COUNT(*) FROM jobs WHERE assigned_user_id=@user AND status='Started'",
            args
        );

    public Task<JobReport> ReportForJob(object args) =>
        One<JobReport>(
            "SELECT r.*,u.full_name AS submitted_by_name FROM job_reports r JOIN users u ON u.id=r.submitted_by_user_id WHERE r.job_id=@id",
            args
        );

    public Task<List<ReportFile>> FilesForReport(object args) =>
        Rows<ReportFile>(
            "SELECT id,kind,content_type,size_bytes,CONCAT('/api/files/',id) AS url FROM report_files WHERE report_id=@Id ORDER BY id",
            args
        );

    public Task<FileRow> FileWithOwner(object args) =>
        One<FileRow>(
            "SELECT f.stored_path,f.content_type,j.assigned_user_id FROM report_files f JOIN job_reports r ON f.report_id=r.id JOIN jobs j ON j.id=r.job_id WHERE f.id=@id",
            args
        );

    public Task<int?> LockJob(object args) =>
        One<int?>("SELECT id FROM jobs WHERE id=@id FOR UPDATE", args);

    public Task<bool?> IsRetry(object args) =>
        Find<bool?>(
            "SELECT client_submission_id=@submission FROM job_reports WHERE job_id=@id",
            args
        );

    public Task<int> InsertReport(object args) =>
        One<int>(
            "INSERT INTO job_reports(job_id,notes,submitted_by_user_id,client_submission_id,submitted_at) VALUES(@id,@Notes,@user,@submission,UTC_TIMESTAMP(3)); SELECT LAST_INSERT_ID()",
            args
        );

    public Task<int> InsertFile(object args) =>
        Run(
            "INSERT INTO report_files(report_id,kind,stored_path,content_type,size_bytes) VALUES(@reportId,@kind,@RelativePath,@ContentType,@SizeBytes)",
            args
        );

    public Task<int> CloseExpired(object args) =>
        Run(
            "UPDATE duty_sessions SET ended_at=DATE_ADD(started_at,INTERVAL @hours HOUR),end_reason='AutoTimeout' WHERE open_user_id=@user AND started_at<=UTC_TIMESTAMP(3)-INTERVAL @hours HOUR",
            args
        );

    public Task<int> EndDuty(object args) =>
        Run(
            "UPDATE duty_sessions SET ended_at=UTC_TIMESTAMP(3),end_reason='Manual' WHERE open_user_id=@user",
            args
        );

    public Task<int> StartDuty(object args) =>
        Run(
            "INSERT INTO duty_sessions(user_id,started_at) VALUES(@user,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE id=id",
            args
        );

    public Task<DutyState?> OpenDuty(object args) =>
        Find<DutyState>(
            "SELECT id AS session_id,started_at,1 AS on_duty FROM duty_sessions WHERE open_user_id=@user",
            args
        );

    public Task<LocationPingResponse> RecordPing(object args) =>
        One<LocationPingResponse>(
            "INSERT INTO location_pings(user_id,duty_session_id,latitude,longitude,accuracy_m,recorded_at) VALUES(@user,@SessionId,@Latitude,@Longitude,@AccuracyMeters,UTC_TIMESTAMP(3)); SELECT recorded_at FROM location_pings WHERE id=LAST_INSERT_ID()",
            args
        );
}
