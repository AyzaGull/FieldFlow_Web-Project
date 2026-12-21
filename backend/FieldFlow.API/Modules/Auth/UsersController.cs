namespace FieldFlow.API.Modules.Auth;

[Authorize]
[Route("api/users")]
public class UsersController(IUserService service) : ApiControllerBase
{
    /// <summary>List Users (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<PagedResult<UserDto>>>> ListUsers(
        [FromQuery] UserQuery q
    ) => OkData(await service.List(q));

    /// <summary>Field Staff (Users).</summary>
    [Authorize(Roles = Roles.Office)]
    [HttpGet("field-staff")]
    public async Task<ActionResult<ApiResponse<List<StaffOption>>>> FieldStaff() =>
        OkData(await service.Staff());

    /// <summary>Get User (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<UserDto>>> GetUser(int id) =>
        OkData(await service.Get(id));

    /// <summary>Create User (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpPost("")]
    public async Task<ActionResult<ApiResponse<UserDto>>> CreateUser(NewUser input) =>
        CreatedData(await service.Save(CurrentUserId, 0, input));

    /// <summary>Update User (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<UserDto>>> UpdateUser(int id, UserInput input) =>
        OkData(await service.Save(CurrentUserId, id, input));

    /// <summary>Change Status (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<ApiResponse<UserDto>>> ChangeStatus(int id, Activation input) =>
        OkData(await service.Status(CurrentUserId, id, input.IsActive!.Value));

    /// <summary>Reset Password (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpPost("{id:int}/reset-password")]
    public async Task<ActionResult<ApiResponse<object>>> ResetPassword(int id, Reset input)
    {
        await service.SetPassword(id, input.NewPassword);
        return OkEmpty();
    }

    /// <summary>Delete User (Users).</summary>
    [Authorize(Roles = Roles.Administrator)]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteUser(int id)
    {
        await service.Delete(CurrentUserId, id);
        return OkEmpty();
    }
}
