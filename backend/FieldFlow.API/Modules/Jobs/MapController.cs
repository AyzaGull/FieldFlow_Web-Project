namespace FieldFlow.API.Modules.Jobs;

[Authorize(Roles = Roles.Office)]
[Route("api/map")]
public class MapController(IJobsService service) : ApiControllerBase
{
    /// <summary>Staff Positions (Map).</summary>
    [HttpGet("staff-positions")]
    public async Task<ActionResult<ApiResponse<List<StaffPosition>>>> StaffPositions() =>
        OkData(await service.Positions());
}
