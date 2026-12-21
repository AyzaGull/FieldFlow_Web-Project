using System.Data.Common;
using MySqlConnector;

namespace FieldFlow.API.Infrastructure.Db;

/// <summary>
/// The only way repositories get a database connection. Usage:
///   await using var conn = await _db.OpenAsync(ct);
///   var rows = await conn.QueryAsync&lt;Foo&gt;("SELECT ...", new { id });
/// All data access in FieldFlow is Dapper + parameterised SQL. No string concatenation of user input, ever.
/// </summary>
public interface IDbConnectionFactory
{
    Task<DbConnection> OpenAsync(CancellationToken ct = default);
}

public sealed class MySqlConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;

    public MySqlConnectionFactory(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("ConnectionStrings:Default is missing.");
    }

    public async Task<DbConnection> OpenAsync(CancellationToken ct = default)
    {
        var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync(ct);
        return connection;
    }
}
