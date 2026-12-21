namespace FieldFlow.API.Infrastructure.Jobs;

/// <summary>
/// SQL fragments shared by Module 3 (office queries) and Module 4 (field queries) so the two
/// never drift apart. Append your own WHERE / ORDER BY / LIMIT. All values must be parameters.
/// Parameters used by the fragments: @Today (DateOnly) and @NowTime (TimeOnly) from ICompanyClock.
/// </summary>
public static class JobSql
{
    /// <summary>Columns of JobSummaryDto. Alias of the jobs table is "j".</summary>
    public const string SummarySelect = @"
SELECT j.id, j.title, j.job_date, j.window_start, j.window_end, j.priority, j.status,
       j.site_id, s.name AS site_name, CONCAT(s.address_line, ', ', s.city) AS site_address,
       s.customer_id, c.name AS customer_name,
       j.assigned_user_id, u.full_name AS assigned_user_name, j.row_version
  FROM jobs j
  JOIN sites s     ON s.id = j.site_id
  JOIN customers c ON c.id = s.customer_id
  LEFT JOIN users u ON u.id = j.assigned_user_id";

    /// <summary>Columns of JobDetailDto (summary + extras).</summary>
    public const string DetailSelect = @"
SELECT j.id, j.title, j.job_date, j.window_start, j.window_end, j.priority, j.status,
       j.site_id, s.name AS site_name, CONCAT(s.address_line, ', ', s.city) AS site_address,
       s.customer_id, c.name AS customer_name,
       j.assigned_user_id, u.full_name AS assigned_user_name, j.row_version,
       j.description, j.failure_reason,
       s.latitude AS site_latitude, s.longitude AS site_longitude,
       s.contact_name AS site_contact_name, s.contact_phone AS site_contact_phone, s.access_notes,
       c.contact_name AS customer_contact_name, c.phone AS customer_phone, c.email AS customer_email,
       j.started_at, j.finished_at,
       j.created_by_user_id, cb.full_name AS created_by_name, j.created_at, j.updated_at
  FROM jobs j
  JOIN sites s     ON s.id = j.site_id
  JOIN customers c ON c.id = s.customer_id
  JOIN users cb    ON cb.id = j.created_by_user_id
  LEFT JOIN users u ON u.id = j.assigned_user_id";

    /// <summary>
    /// The order work should be done: earlier dates first (carried-over jobs), then time window,
    /// then priority (Urgent first), then id.
    /// </summary>
    public const string FieldOrder = "ORDER BY j.job_date ASC, j.window_start ASC, " + PriorityRank + " DESC, j.id ASC";

    public const string PriorityRank =
        "(CASE j.priority WHEN 'Urgent' THEN 4 WHEN 'High' THEN 3 WHEN 'Normal' THEN 2 ELSE 1 END)";

    /// <summary>
    /// THE definition of "overdue" (dashboard + list filter): not finished, and its date is before
    /// today, or it is today and its window has already ended. Needs @Today and @NowTime.
    /// </summary>
    public const string OverduePredicate =
        "(j.status IN ('Created', 'Assigned', 'Started') AND (j.job_date < @Today OR (j.job_date = @Today AND j.window_end < @NowTime)))";
}
