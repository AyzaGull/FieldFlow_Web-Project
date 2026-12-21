namespace FieldFlow.API.Modules.Jobs;

public interface IJobsService
{
    Task<JobDetailDto> Get(int id);
    Task<PagedResult<JobSummaryDto>> List(JobListQuery q);
    Task<JobDetailDto> Create(int actor, CreateJobRequest input);
    Task<JobDetailDto> Update(int id, UpdateJobRequest input);
    Task Delete(int id);
    Task<JobDetailDto> Assign(int id, int actor, int version, int? target);
    Task<List<JobHistoryEntry>> History(int id);
    Task<object> Schedule(DateOnly? start, bool week);
    Task<DashboardSummary> Dashboard(DateOnly? date);
    Task<List<StaffPosition>> Positions();
}
