namespace FieldFlow.API.Modules.Field;

public interface IFieldService
{
    Task<List<JobSummaryDto>> MyJobs(int user, DateOnly? date);
    Task<JobDetailDto> Get(int id, int user, string role);
    Task<JobDetailDto> Change(int id, int user, string? reason);
    Task<JobReport> Report(int id, int user, string role);
    Task<Download> File(int id, int user, string role);
    Task<Submission> Submit(int id, int user, CompleteForm form);
    Task<DutyState> Duty(int user, string action);
    Task<LocationPingResponse> Ping(int user, LocationPingRequest p);
}
