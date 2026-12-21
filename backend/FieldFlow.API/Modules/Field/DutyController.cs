namespace FieldFlow.API.Modules.Field;

[Authorize(Roles = Roles.FieldStaff)]
[Route("api/field/duty")]
public class DutyController(IFieldService service) : ApiControllerBase
{
    /// <summary>Read Duty (Duty).</summary>
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<DutyState>>> ReadDuty() =>
        OkData(await service.Duty(CurrentUserId, "read"));

    /// <summary>Start Duty (Duty).</summary>
    [HttpPost("start")]
    public async Task<ActionResult<ApiResponse<DutyState>>> StartDuty() =>
        OkData(await service.Duty(CurrentUserId, "start"));

    /// <summary>End Duty (Duty).</summary>
    [HttpPost("end")]
    public async Task<ActionResult<ApiResponse<DutyState>>> EndDuty() =>
        OkData(await service.Duty(CurrentUserId, "end"));
}
