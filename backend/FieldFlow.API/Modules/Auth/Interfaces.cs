namespace FieldFlow.API.Modules.Auth;

public interface IAuthService
{
    Task<LoginResponse> Login(LoginRequest input);
    Task Logout(int id);
    Task<UserDto> Me(int id);
    Task<UserDto> Profile(int id, ProfileInput p);
    Task Change(int id, PasswordChange p);
}

public interface IUserService
{
    Task<UserDto> Get(int id);
    Task<List<StaffOption>> Staff();
    Task<PagedResult<UserDto>> List(UserQuery q);
    Task<UserDto> Save(int actor, int id, UserInput input);
    Task<UserDto> Status(int actor, int id, bool active);
    Task Delete(int actor, int id);
    Task SetPassword(int id, string password);
}
