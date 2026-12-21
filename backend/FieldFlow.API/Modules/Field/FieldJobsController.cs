namespace FieldFlow.API.Modules.Field;

[Authorize(Roles = Roles.FieldStaff)]
[Route("api/field/jobs")]
public class FieldJobsController(IFieldService service) : ApiControllerBase
{
    /// <summary>My Jobs (FieldJobs).</summary>
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<List<JobSummaryDto>>>> MyJobs(DateOnly? date) =>
        OkData(await service.MyJobs(CurrentUserId, date));

    /// <summary>Job Details (FieldJobs).</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> JobDetails(int id) =>
        OkData(await service.Get(id, CurrentUserId, CurrentUserRole));

    /// <summary>Start Job (FieldJobs).</summary>
    [HttpPost("{id:int}/start")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> StartJob(int id) =>
        OkData(await service.Change(id, CurrentUserId, null));

    /// <summary>Fail Job (FieldJobs).</summary>
    [HttpPost("{id:int}/fail")]
    public async Task<ActionResult<ApiResponse<JobDetailDto>>> FailJob(
        int id,
        FailJobRequest input
    ) => OkData(await service.Change(id, CurrentUserId, input.Reason));

    /// <summary>Complete (FieldJobs).</summary>
    [
        RequestSizeLimit(40000000),
        RequestFormLimits(MultipartBodyLengthLimit = 40000000),
        Consumes("multipart/form-data")
    ]
    [HttpPost("{id:int}/complete")]
    public async Task<ActionResult<ApiResponse<JobReport>>> Complete(
        int id,
        [FromForm] CompleteForm input
    )
    {
        var result = await service.Submit(id, CurrentUserId, input);
        return result.Created ? CreatedData(result.Report) : OkData(result.Report);
    }
}
