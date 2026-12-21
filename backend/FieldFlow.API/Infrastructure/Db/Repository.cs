namespace FieldFlow.API.Infrastructure.Db;

// Each request owns a connection. A transaction is shared only within that request.
public interface IRepository
{
    Task<T> Atomic<T>(Func<DbConnection, DbTransaction, Task<T>> work);
}

public class Repository(IDbConnectionFactory factory) : IRepository, IAsyncDisposable
{
    DbConnection? connection;
    DbTransaction? transaction;

    async Task<DbConnection> Open() => connection ??= await factory.OpenAsync();

    public async ValueTask DisposeAsync()
    {
        if (connection != null)
            await connection.DisposeAsync();
    }

    public async Task<T?> Find<T>(string sql, object? args = null) =>
        await (await Open()).QuerySingleOrDefaultAsync<T>(sql, args, transaction);

    public async Task<T> One<T>(string sql, object? args = null) =>
        await Find<T>(sql, args) ?? throw new NotFoundException("Record not found.");

    public async Task<List<T>> Rows<T>(string sql, object? args = null) =>
        (await (await Open()).QueryAsync<T>(sql, args, transaction)).AsList();

    public async Task<int> Run(string sql, object? args = null) =>
        await (await Open()).ExecuteAsync(sql, args, transaction);

    public async Task<PagedResult<T>> Page<T>(
        string sql,
        string order,
        PagingQuery query,
        object args
    )
    {
        var p = new DynamicParameters(args);
        p.Add("take", query.PageSize);
        p.Add("skip", (long)(query.Page - 1) * query.PageSize);
        return new()
        {
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = await One<int>("SELECT COUNT(*) FROM (" + sql + ") filtered", p),
            Items = await Rows<T>(sql + " ORDER BY " + order + " LIMIT @take OFFSET @skip", p),
        };
    }

    public async Task<T> Atomic<T>(Func<DbConnection, DbTransaction, Task<T>> work)
    {
        var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        transaction = tx;
        try
        {
            var result = await work(db, tx);
            await tx.CommitAsync();
            return result;
        }
        finally
        {
            transaction = null;
        }
    }
}
