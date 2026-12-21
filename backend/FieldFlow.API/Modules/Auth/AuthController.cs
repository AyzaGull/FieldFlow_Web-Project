namespace FieldFlow.API.Modules.Auth;

[Authorize]
[Route("api/auth")]
public class AuthController(IAuthService service) : ApiControllerBase
{
    /// <summary>Login (Auth).</summary>
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<LoginResponse>>> Login(LoginRequest input) =>
        OkData(await service.Login(input));

    /// <summary>Logout (Auth).</summary>
    [HttpPost("logout")]
    public async Task<ActionResult<ApiResponse<object>>> Logout()
    {
        await service.Logout(CurrentUserId);
        return OkEmpty();
    }

    /// <summary>Current User (Auth).</summary>
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<UserDto>>> CurrentUser() =>
        OkData(await service.Me(CurrentUserId));

    /// <summary>Update Profile (Auth).</summary>
    [HttpPut("me/profile")]
    public async Task<ActionResult<ApiResponse<UserDto>>> UpdateProfile(ProfileInput input) =>
        OkData(await service.Profile(CurrentUserId, input));

    /// <summary>Change Password (Auth).</summary>
    [HttpPost("me/change-password")]
    public async Task<ActionResult<ApiResponse<object>>> ChangePassword(PasswordChange input)
    {
        await service.Change(CurrentUserId, input);
        return OkEmpty();
    }
}
