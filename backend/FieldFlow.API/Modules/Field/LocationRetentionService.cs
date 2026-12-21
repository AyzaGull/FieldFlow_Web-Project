namespace FieldFlow.API.Modules.Field;

public class LocationRetentionService(
    IDbConnectionFactory factory,
    IConfiguration config,
    ILogger<LocationRetentionService> log
) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        log.LogInformation("Location retention scheduled");
        await Task.Delay(TimeSpan.FromMinutes(1), ct);
        using var timer = new PeriodicTimer(TimeSpan.FromDays(1));
        do
        {
            try
            {
                await using var db = await factory.OpenAsync(ct);
                var p = new
                {
                    days = config.GetValue<int>("Tracking:RetentionDays"),
                    hours = config.GetValue<int>("Tracking:MaxDutyHours"),
                };
                int count = 0,
                    n;
                do
                {
                    n = await db.ExecuteAsync(
                        "DELETE FROM location_pings WHERE recorded_at<UTC_TIMESTAMP(3)-INTERVAL @days DAY LIMIT 5000",
                        p
                    );
                    count += n;
                } while (n > 0 && !ct.IsCancellationRequested);
                await db.ExecuteAsync(
                    "UPDATE duty_sessions SET ended_at=DATE_ADD(started_at,INTERVAL @hours HOUR),end_reason='AutoTimeout' WHERE ended_at IS NULL AND started_at<=UTC_TIMESTAMP(3)-INTERVAL @hours HOUR",
                    p
                );
                var sessions = await db.ExecuteAsync(
                    "DELETE FROM duty_sessions WHERE ended_at<UTC_TIMESTAMP(3)-INTERVAL @days DAY AND NOT EXISTS(SELECT 1 FROM location_pings WHERE duty_session_id=duty_sessions.id)",
                    p
                );
                log.LogInformation(
                    "Removed {Pings} pings and {Sessions} sessions",
                    count,
                    sessions
                );
            }
            catch (Exception e)
            {
                log.LogError(e, "Retention failed");
            }
        } while (await timer.WaitForNextTickAsync(ct));
    }
}
