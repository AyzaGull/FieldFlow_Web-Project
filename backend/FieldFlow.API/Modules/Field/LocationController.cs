namespace FieldFlow.API.Modules.Field;

[Authorize(Roles = Roles.FieldStaff)]
[Route("api/field")]
public class LocationController(IFieldService service) : ApiControllerBase
{
    /// <summary>Record Location (Location).</summary>
    [HttpPost("location-pings")]
    public async Task<ActionResult<ApiResponse<LocationPingResponse>>> RecordLocation(
        LocationPingRequest input
    ) => OkData(await service.Ping(CurrentUserId, input));
}
