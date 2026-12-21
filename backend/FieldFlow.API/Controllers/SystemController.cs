using Dapper;
using FieldFlow.API.Common;
using FieldFlow.API.Infrastructure.Db;
using FieldFlow.API.Infrastructure.Time;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldFlow.API.Controllers;

public sealed class HealthDto
{
    public string Status { get; set; } = "";
    public string Database { get; set; } = "";
    public DateTime ServerTimeUtc { get; set; }
}

public sealed class MetaDto
{
    public string CompanyTimeZone { get; set; } = "";

    /// <summary>"Today" for the business, yyyy-MM-dd. The Angular app uses this for default dates.</summary>
    public DateOnly Today { get; set; }
    public DateTime ServerTimeUtc { get; set; }
}

/// <summary>Shared starter endpoints (FROZEN). /api/health is the first end-to-end proof: Angular -> API -> MySQL.</summary>
[Route("api")]
public sealed class SystemController : ApiControllerBase
{
    private readonly IDbConnectionFactory _db;
    private readonly ICompanyClock _clock;

    public SystemController(IDbConnectionFactory db, ICompanyClock clock)
    {
        _db = db;
        _clock = clock;
    }

    /// <summary>Check database connectivity.</summary>
    [HttpGet("health")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<HealthDto>>> Health(CancellationToken ct)
    {
        try
        {
            await using var conn = await _db.OpenAsync(ct);
            await conn.ExecuteScalarAsync<int>("SELECT 1");
            return OkData(
                new HealthDto
                {
                    Status = "Healthy",
                    Database = "Connected",
                    ServerTimeUtc = _clock.UtcNow,
                }
            );
        }
        catch (Exception)
        {
            return StatusCode(
                503,
                new ApiErrorResponse
                {
                    Error = new ApiError
                    {
                        Code = "DATABASE_UNAVAILABLE",
                        Message =
                            "The database is not reachable. Check the connection string and that MySQL is running.",
                        TraceId = HttpContext.TraceIdentifier,
                    },
                }
            );
        }
    }

    /// <summary>Read the company date, time zone and server time.</summary>
    [HttpGet("meta")]
    [AllowAnonymous]
    public ActionResult<ApiResponse<MetaDto>> Meta() =>
        OkData(
            new MetaDto
            {
                CompanyTimeZone = _clock.TimeZoneId,
                Today = _clock.Today,
                ServerTimeUtc = _clock.UtcNow,
            }
        );
}
