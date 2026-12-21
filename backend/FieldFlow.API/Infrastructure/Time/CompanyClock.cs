namespace FieldFlow.API.Infrastructure.Time;

/// <summary>
/// "What day is it for the business?" Instants are stored in UTC; job dates/windows are business-local.
/// Always ask this service for "today" and "now" — never DateTime.Now / DateTime.Today / NOW() in SQL.
/// </summary>
public interface ICompanyClock
{
    DateTime UtcNow { get; }
    DateOnly Today { get; }
    TimeOnly NowLocalTime { get; }
    string TimeZoneId { get; }
}

public sealed class CompanyClock : ICompanyClock
{
    private readonly TimeZoneInfo _zone;

    public CompanyClock(IConfiguration configuration, ILogger<CompanyClock> logger)
    {
        var id = configuration["Company:TimeZone"] ?? "UTC";
        try { _zone = TimeZoneInfo.FindSystemTimeZoneById(id); }
        catch (TimeZoneNotFoundException)
        {
            logger.LogWarning("Time zone {Zone} not found on this machine; falling back to UTC.", id);
            _zone = TimeZoneInfo.Utc;
        }
    }

    public DateTime UtcNow => DateTime.UtcNow;
    private DateTime LocalNow => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, _zone);
    public DateOnly Today => DateOnly.FromDateTime(LocalNow);
    public TimeOnly NowLocalTime => TimeOnly.FromDateTime(LocalNow);
    public string TimeZoneId => _zone.Id;
}
