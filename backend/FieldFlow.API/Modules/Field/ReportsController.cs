namespace FieldFlow.API.Modules.Field;

[Authorize]
[Route("api/jobs")]
public class ReportsController(IFieldService service) : ApiControllerBase
{
    /// <summary>Job Report (Reports).</summary>
    [HttpGet("{jobId:int}/report")]
    public async Task<ActionResult<ApiResponse<JobReport>>> JobReport(int jobId) =>
        OkData(await service.Report(jobId, CurrentUserId, CurrentUserRole));
}
