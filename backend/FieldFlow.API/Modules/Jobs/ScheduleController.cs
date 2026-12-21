namespace FieldFlow.API.Modules.Jobs;

[Authorize(Roles = Roles.Office)]
[Route("api/schedule")]
public class ScheduleController(IJobsService service) : ApiControllerBase
{
    /// <summary>Day Schedule (Schedule).</summary>
    [HttpGet("day")]
    public async Task<ActionResult<ApiResponse<object>>> DaySchedule(DateOnly? date) =>
        OkData(await service.Schedule(date, false));

    /// <summary>Week Schedule (Schedule).</summary>
    [HttpGet("week")]
    public async Task<ActionResult<ApiResponse<object>>> WeekSchedule(DateOnly? weekStart) =>
        OkData(await service.Schedule(weekStart, true));
}
