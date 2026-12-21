namespace FieldFlow.API.Modules.Auth;

public class Credentials
{
    public int Id { get; set; }
    public string PasswordHash { get; set; } = "";
}

public interface IUserRepository : IRepository
{
    Task<List<StaffOption>> ActiveWorkers();
    Task<PagedResult<UserDto>> Search(string order, PagingQuery query, object args);
    Task<int> Insert(object args);
    Task<int> Update(object args);
    Task<List<int>> LockAdministrators();
    Task<int> SetActive(object args);
    Task<int> Delete(object args);
    Task<int> SetHash(object args);
    Task<Credentials?> CredentialsByEmail(object args);
    Task<int> RecordLogin(object args);
    Task<int> UpdateProfile(object args);
    Task<string> ReadHash(object args);
    Task<UserDto> Get(int id);
}

public class UserRepository(IDbConnectionFactory db) : Repository(db), IUserRepository
{
    public const string Select =
        "SELECT id,full_name,email,role,phone,is_active,last_login_at,created_at FROM users ";

    public Task<UserDto> Get(int id) => One<UserDto>(Select + "WHERE id=@id", new { id });

    public Task<List<StaffOption>> ActiveWorkers() =>
        Rows<StaffOption>(
            "SELECT id,full_name,phone FROM users WHERE is_active=1 AND role='FieldStaff' ORDER BY full_name"
        );

    public Task<PagedResult<UserDto>> Search(string order, PagingQuery query, object args) =>
        Page<UserDto>(
            UserRepository.Select
                + "WHERE (@term IS NULL OR full_name LIKE @term OR email LIKE @term) AND (@role IS NULL OR role=@role) AND (@active IS NULL OR is_active=@active)",
            order,
            query,
            args
        );

    public Task<int> Insert(object args) =>
        One<int>(
            "INSERT INTO users(full_name,email,phone,role,is_active,password_hash) VALUES(@FullName,@Email,@Phone,@Role,@IsActive,@hash); SELECT LAST_INSERT_ID()",
            args
        );

    public Task<int> Update(object args) =>
        Run(
            "UPDATE users SET full_name=@FullName,email=@Email,phone=@Phone,role=@Role,is_active=@IsActive,updated_at=UTC_TIMESTAMP(3) WHERE id=@id",
            args
        );

    public Task<List<int>> LockAdministrators() =>
        Rows<int>(
            "SELECT id FROM users WHERE role='Administrator' AND is_active=1 ORDER BY id FOR UPDATE"
        );

    public Task<int> SetActive(object args) =>
        Run("UPDATE users SET is_active=@active,updated_at=UTC_TIMESTAMP(3) WHERE id=@id", args);

    public Task<int> Delete(object args) => Run("DELETE FROM users WHERE id=@id", args);

    public Task<int> SetHash(object args) =>
        Run("UPDATE users SET password_hash=@hash,updated_at=UTC_TIMESTAMP(3) WHERE id=@id", args);

    public Task<Credentials?> CredentialsByEmail(object args) =>
        Find<Credentials>("SELECT id,password_hash FROM users WHERE email=@Email", args);

    public Task<int> RecordLogin(object args) =>
        Run("UPDATE users SET last_login_at=UTC_TIMESTAMP(3) WHERE id=@Id AND is_active=1", args);

    public Task<int> UpdateProfile(object args) =>
        Run(
            "UPDATE users SET full_name=@FullName,phone=@Phone,updated_at=UTC_TIMESTAMP(3) WHERE id=@id",
            args
        );

    public Task<string> ReadHash(object args) =>
        One<string>("SELECT password_hash FROM users WHERE id=@id", args);
}
