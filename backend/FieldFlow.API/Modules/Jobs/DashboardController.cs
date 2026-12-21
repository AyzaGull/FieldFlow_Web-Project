namespace FieldFlow.API.Modules.Jobs;

[Authorize(Roles = Roles.Office)]
[Route("api/dashboard")]
public class DashboardController(IJobsService service) : ApiControllerBase
{
    /// <summary>Dashboard Summary (Dashboard).</summary>
    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<DashboardSummary>>> DashboardSummary(
        DateOnly? date
    ) => OkData(await service.Dashboard(date));
}
