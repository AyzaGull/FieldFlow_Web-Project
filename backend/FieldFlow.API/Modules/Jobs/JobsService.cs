namespace FieldFlow.API.Modules.Jobs;

public class JobsService(IJobsRepository repo, ICompanyClock clock, IConfiguration config)
    : IJobsService
{
    readonly int hours = config.GetValue<int>("Tracking:MaxDutyHours");

    public Task<JobDetailDto> Get(int id) => repo.Get(id);

    public Task<PagedResult<JobSummaryDto>> List(JobListQuery q)
    {
        var sort = q.Sort switch
        {
            null or "jobDate" => "j.job_date,j.window_start",
            "-jobDate" => "j.job_date DESC,j.window_start",
            "priority" => JobSql.PriorityRank,
            "-priority" => JobSql.PriorityRank + " DESC",
            "status" => "j.status",
            "title" => "j.title",
            _ => throw new RequestValidationException("sort", "Unknown sort order."),
        };
        var filters = new List<string> { "1=1" };
        var p = new DynamicParameters(q);
        if (q.DateFrom != null)
            filters.Add("j.job_date>=@DateFrom");
        if (q.DateTo != null)
            filters.Add("j.job_date<=@DateTo");
        if (q.Status != null)
            filters.Add("j.status=@Status");
        if (q.Priority != null)
            filters.Add("j.priority=@Priority");
        if (q.AssignedUserId != null)
            filters.Add("j.assigned_user_id=@AssignedUserId");
        if (q.SiteId != null)
            filters.Add("j.site_id=@SiteId");
        if (q.CustomerId != null)
            filters.Add("s.customer_id=@CustomerId");
        if (q.Unassigned == true)
            filters.Add("j.status='Created'");
        if (q.Overdue == true)
        {
            filters.Add(JobSql.OverduePredicate);
            p.Add("Today", clock.Today);
            p.Add("NowTime", clock.NowLocalTime);
        }
        if (SqlHelpers.Contains(q.Search) is string term)
        {
            filters.Add("(j.title LIKE @term OR s.name LIKE @term OR c.name LIKE @term)");
            p.Add("term", term);
        }
        return repo.Search(string.Join(" AND ", filters), sort + ",j.id", q, p);
    }

    async Task Validate(
        DateOnly? date,
        DateOnly? previous,
        TimeOnly? start,
        TimeOnly? end,
        string priority,
        int site
    )
    {
        if (date != previous && date < clock.Today)
            throw new RequestValidationException("jobDate", "Choose today or later.");
        if (end <= start)
            throw new RequestValidationException("windowEnd", "End must be after start.");
        if (!JobPriorities.All.Contains(priority))
            throw new RequestValidationException("priority", "Unknown priority.");
        if (await repo.SiteExists(new { site }) == 0)
            throw new RequestValidationException("siteId", "Choose an existing site.");
    }

    public Task<JobDetailDto> Create(int actor, CreateJobRequest input) =>
        repo.Atomic(
            async (db, tx) =>
            {
                await Validate(
                    input.JobDate,
                    null,
                    input.WindowStart,
                    input.WindowEnd,
                    input.Priority,
                    input.SiteId
                );
                var p = new DynamicParameters(input);
                p.Add("actor", actor);
                var id = await repo.Insert(p);
                await JobTransitions.InsertHistoryAsync(
                    db,
                    tx,
                    id,
                    null,
                    "Created",
                    actor,
                    null,
                    null
                );
                if (input.AssignedUserId != null)
                    await JobTransitions.ApplyAsync(
                        db,
                        tx,
                        new()
                        {
                            JobId = id,
                            ActorUserId = actor,
                            ToStatus = "Assigned",
                            NewAssigneeId = input.AssignedUserId,
                        }
                    );
                return await Get(id);
            }
        );

    static ConflictException Stale() =>
        new(
            ErrorCodes.ConcurrencyConflict,
            "This job was changed by someone else while you were looking at it. Reload it and try again."
        );

    static void Editable(JobDetailDto j)
    {
        if (j.Status is not ("Created" or "Assigned"))
            throw new ConflictException(
                ErrorCodes.BusinessRule,
                "Only created or assigned jobs can be edited or deleted."
            );
    }

    public Task<JobDetailDto> Update(int id, UpdateJobRequest input) =>
        repo.Atomic(
            async (db, tx) =>
            {
                var j = await repo.Get(id, true);
                if (j.RowVersion != input.RowVersion)
                    throw Stale();
                Editable(j);
                await Validate(
                    input.JobDate,
                    j.JobDate,
                    input.WindowStart,
                    input.WindowEnd,
                    input.Priority,
                    input.SiteId
                );
                var p = new DynamicParameters(input);
                p.Add("id", id);
                if (await repo.Update(p) == 0)
                    throw Stale();
                return await Get(id);
            }
        );

    public Task Delete(int id) =>
        repo.Atomic(
            async (db, tx) =>
            {
                Editable(await repo.Get(id, true));
                return await repo.Delete(new { id });
            }
        );

    public Task<JobDetailDto> Assign(int id, int actor, int version, int? target) =>
        repo.Atomic(
            async (db, tx) =>
            {
                var j = await repo.Get(id, true);
                if (j.RowVersion != version)
                    throw Stale();
                string? note = null;
                if (j.Status == "Assigned" && target != null)
                {
                    if (j.AssignedUserId == target)
                        throw new ConflictException(
                            ErrorCodes.BusinessRule,
                            "Already assigned to that person."
                        );
                    var name = await repo.StaffName(new { target });
                    note = $"Reassigned from {j.AssignedUserName} to {name}";
                }
                await JobTransitions.ApplyAsync(
                    db,
                    tx,
                    new()
                    {
                        JobId = id,
                        ActorUserId = actor,
                        ToStatus = target == null ? "Created" : "Assigned",
                        ExpectedRowVersion = version,
                        NewAssigneeId = target,
                        Note = note,
                    }
                );
                return await Get(id);
            }
        );

    public async Task<List<JobHistoryEntry>> History(int id)
    {
        await Get(id);
        return await repo.History(new { id });
    }

    public async Task<object> Schedule(DateOnly? start, bool week)
    {
        var today = clock.Today;
        var first = start ?? (week ? today.AddDays(-(((int)today.DayOfWeek + 6) % 7)) : today);
        if (week && first.DayOfWeek != DayOfWeek.Monday)
            throw new RequestValidationException("weekStart", "Select a Monday.");
        var workers = await repo.Workers(new { hours });
        var days = Enumerable.Range(0, week ? 7 : 1).Select(first.AddDays).ToArray();
        var last = days.Last();
        var jobs = await repo.Schedule(new { first, last });
        var groups = jobs.ToLookup(j => j.AssignedUserId);
        if (!week)
            return new
            {
                date = first,
                staff = workers.Select(w => new
                {
                    w.UserId,
                    w.FullName,
                    w.Phone,
                    w.IsOnDuty,
                    jobs = groups[w.UserId],
                }),
                unassigned = groups[null],
            };
        object Grid(int? user) =>
            days.ToDictionary(
                d => d.ToString("yyyy-MM-dd"),
                d => groups[user].Where(j => j.JobDate == d)
            );
        return new
        {
            weekStart = first,
            weekEnd = last,
            days,
            staff = workers.Select(w => new
            {
                w.UserId,
                w.FullName,
                jobsByDate = Grid(w.UserId),
            }),
            unassigned = Grid(null),
        };
    }

    public Task<DashboardSummary> Dashboard(DateOnly? date) =>
        repo.Dashboard(
            new
            {
                day = date ?? clock.Today,
                clock.Today,
                nowTime = clock.NowLocalTime,
                hours,
            }
        );

    public async Task<List<StaffPosition>> Positions()
    {
        var list = await repo.Positions(
            new { hours, hide = config.GetValue<int>("Tracking:HideAfterMinutes") }
        );
        if (list.Count == 0)
            return list;
        var jobs = await repo.StartedJobs(new { ids = list.Select(w => w.UserId).ToArray() });
        foreach (var w in list)
        {
            w.IsStale = w.AgeSeconds > config.GetValue<int>("Tracking:StaleAfterSeconds");
            var j = jobs.FirstOrDefault(x => x.AssignedUserId == w.UserId);
            if (j != null)
                w.CurrentJob = new()
                {
                    Id = j.Id,
                    Title = j.Title,
                    Status = j.Status,
                    SiteName = j.SiteName,
                    WindowStart = j.WindowStart,
                    WindowEnd = j.WindowEnd,
                    SiteLatitude = j.SiteLatitude,
                    SiteLongitude = j.SiteLongitude,
                };
        }
        return list;
    }
}
