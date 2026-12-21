namespace FieldFlow.API.Modules.Jobs;

[Authorize(Roles = Roles.Office)]
[Route("api/jobs")]
public class JobsController(IJobsService service) : ApiControllerBase
{
    /// <summary>List Jobs (Jobs).</summary>
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<PagedResult<JobSummaryDto>>>> ListJobs(
        [FromQuery] JobListQuery q
    ) => OkData(await service.List(q));

    /// <summary>Get Job (Jobs).</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> GetJob(int id) =>
        OkData(await service.Get(id));

    /// <summary>Create Job (Jobs).</summary>
    [HttpPost("")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> CreateJob(CreateJobRequest input) =>
        CreatedData(await service.Create(CurrentUserId, input));

    /// <summary>Update Job (Jobs).</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> UpdateJob(
        int id,
        UpdateJobRequest input
    ) => OkData(await service.Update(id, input));

    /// <summary>Delete Job (Jobs).</summary>
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteJob(int id)
    {
        await service.Delete(id);
        return OkEmpty();
    }

    /// <summary>Assign Job (Jobs).</summary>
    [HttpPost("{id:int}/assign")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> AssignJob(
        int id,
        AssignJobRequest input
    ) => OkData(await service.Assign(id, CurrentUserId, input.RowVersion, input.AssignedUserId));

    /// <summary>Unassign Job (Jobs).</summary>
    [HttpPost("{id:int}/unassign")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> UnassignJob(
        int id,
        UnassignJobRequest input
    ) => OkData(await service.Assign(id, CurrentUserId, input.RowVersion, null));

    /// <summary>Job History (Jobs).</summary>
    [HttpGet("{id:int}/history")]
    public async Task<ActionResult<ApiResponse<List<JobHistoryEntry>>>> JobHistory(int id) =>
        OkData(await service.History(id));
}
