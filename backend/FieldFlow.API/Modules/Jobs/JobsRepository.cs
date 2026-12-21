namespace FieldFlow.API.Modules.Jobs;

public interface IJobsRepository : IRepository
{
    Task<PagedResult<JobSummaryDto>> Search(
        string predicate,
        string order,
        PagingQuery query,
        object args
    );
    Task<int> SiteExists(object args);
    Task<int> Insert(object args);
    Task<int> Update(object args);
    Task<int> Delete(object args);
    Task<string?> StaffName(object args);
    Task<List<JobHistoryEntry>> History(object args);
    Task<List<Worker>> Workers(object args);
    Task<List<JobSummaryDto>> Schedule(object args);
    Task<DashboardSummary> Dashboard(object args);
    Task<List<StaffPosition>> Positions(object args);
    Task<List<JobDetailDto>> StartedJobs(object args);
    Task<JobDetailDto> Get(int id, bool locked = false);
}

public class JobsRepository(IDbConnectionFactory factory) : Repository(factory), IJobsRepository
{
    public Task<JobDetailDto> Get(int id, bool locked = false) =>
        One<JobDetailDto>(
            JobSql.DetailSelect + " WHERE j.id=@id" + (locked ? " FOR UPDATE OF j" : ""),
            new { id }
        );

    public Task<PagedResult<JobSummaryDto>> Search(
        string predicate,
        string order,
        PagingQuery query,
        object args
    ) => Page<JobSummaryDto>(JobSql.SummarySelect + " WHERE " + predicate, order, query, args);

    public Task<int> SiteExists(object args) =>
        One<int>("SELECT COUNT(*) FROM sites WHERE id=@site", args);

    public Task<int> Insert(object args) =>
        One<int>(
            "INSERT INTO jobs(title,description,site_id,job_date,window_start,window_end,priority,created_by_user_id,status,row_version) VALUES(@Title,@Description,@SiteId,@JobDate,@WindowStart,@WindowEnd,@Priority,@actor,'Created',1); SELECT LAST_INSERT_ID()",
            args
        );

    public Task<int> Update(object args) =>
        Run(
            "UPDATE jobs SET title=@Title,description=@Description,site_id=@SiteId,job_date=@JobDate,window_start=@WindowStart,window_end=@WindowEnd,priority=@Priority,row_version=row_version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=@id AND row_version=@RowVersion",
            args
        );

    public Task<int> Delete(object args) => Run("DELETE FROM jobs WHERE id=@id", args);

    public Task<string?> StaffName(object args) =>
        Find<string>("SELECT full_name FROM users WHERE id=@target", args);

    public Task<List<JobHistoryEntry>> History(object args) =>
        Rows<JobHistoryEntry>(
            "SELECT h.*,u.full_name AS changed_by_name,a.full_name AS assigned_user_name FROM job_status_history h JOIN users u ON u.id=h.changed_by_user_id LEFT JOIN users a ON a.id=h.assigned_user_id WHERE h.job_id=@id ORDER BY h.changed_at,h.id",
            args
        );

    public Task<List<Worker>> Workers(object args) =>
        Rows<Worker>(
            "SELECT u.id AS user_id,u.full_name,u.phone,(d.id IS NOT NULL) AS is_on_duty FROM users u LEFT JOIN duty_sessions d ON d.open_user_id=u.id AND d.started_at>UTC_TIMESTAMP(3)-INTERVAL @hours HOUR WHERE u.role='FieldStaff' AND u.is_active=1 ORDER BY u.full_name",
            args
        );

    public Task<List<JobSummaryDto>> Schedule(object args) =>
        Rows<JobSummaryDto>(
            JobSql.SummarySelect
                + " WHERE j.job_date BETWEEN @first AND @last "
                + JobSql.FieldOrder,
            args
        );

    public Task<DashboardSummary> Dashboard(object args) =>
        One<DashboardSummary>(
            @"
SELECT CAST(@day AS DATE) AS date,
COUNT(IF(job_date=@day AND status='Completed',1,NULL)) AS completed_today,
COUNT(IF(job_date=@day AND status='Failed',1,NULL)) AS failed_today,
COUNT(IF(job_date=@day,1,NULL)) AS total_today,
COUNT(IF(status='Started',1,NULL)) AS in_progress,
COUNT(IF("
                + JobSql.OverduePredicate
                + @",1,NULL)) AS overdue,
COUNT(IF(status='Created' AND job_date>=@Today,1,NULL)) AS unassigned,
(SELECT COUNT(*) FROM duty_sessions WHERE ended_at IS NULL AND started_at>UTC_TIMESTAMP(3)-INTERVAL @hours HOUR) AS staff_on_duty
FROM jobs j",
            args
        );

    public Task<List<StaffPosition>> Positions(object args) =>
        Rows<StaffPosition>(
            @"
SELECT u.id AS user_id,u.full_name,u.phone,p.latitude,p.longitude,p.accuracy_m AS accuracy_meters,p.recorded_at AS last_ping_at,
TIMESTAMPDIFF(SECOND,p.recorded_at,UTC_TIMESTAMP(3)) AS age_seconds,d.started_at AS duty_started_at
FROM duty_sessions d JOIN users u ON u.id=d.user_id
JOIN location_pings p ON p.id=(SELECT id FROM location_pings WHERE duty_session_id=d.id ORDER BY recorded_at DESC,id DESC LIMIT 1)
WHERE d.ended_at IS NULL AND d.started_at>UTC_TIMESTAMP(3)-INTERVAL @hours HOUR
AND p.recorded_at>UTC_TIMESTAMP(3)-INTERVAL @hide MINUTE ORDER BY u.full_name",
            args
        );

    public Task<List<JobDetailDto>> StartedJobs(object args) =>
        Rows<JobDetailDto>(
            JobSql.DetailSelect + " WHERE j.status='Started' AND j.assigned_user_id IN @ids",
            args
        );
}

public class Worker
{
    public int UserId { get; set; }
    public string FullName { get; set; } = "";
    public string? Phone { get; set; }
    public bool IsOnDuty { get; set; }
}
