using FieldFlow.API.Infrastructure.Files;
using Microsoft.Extensions.Options;

namespace FieldFlow.API.Modules.Field;

public class CompleteForm
{
    [Required]
    public Guid? ClientSubmissionId { get; set; }
    public string? Notes { get; set; }
    public List<IFormFile> Photos { get; set; } = [];
    public List<IFormFile> Signature { get; set; } = [];
}

public record Submission(bool Created, JobReport Report);

public record Download(Stream Stream, string Type);

public class UploadError(int status, string field, string message)
    : AppException(
        status,
        status == 413 ? ErrorCodes.PayloadTooLarge : ErrorCodes.UnsupportedMediaType,
        message,
        new() { [field] = [message] }
    );

public class FieldService(
    IFieldRepository repo,
    ICompanyClock clock,
    IFileStorage storage,
    IOptions<StorageOptions> options,
    IConfiguration config
) : IFieldService
{
    readonly StorageOptions limits = options.Value;

    public Task<List<JobSummaryDto>> MyJobs(int user, DateOnly? date) =>
        repo.AssignedJobs(
            new
            {
                user,
                day = date ?? clock.Today,
                carry = date == null || date == clock.Today,
                clock.Today,
            }
        );

    public async Task<JobDetailDto> Get(int id, int user, string role)
    {
        var j = await repo.JobDetails(new { id });
        if (role == Roles.FieldStaff && j.AssignedUserId != user)
            throw new ForbiddenException();
        return j;
    }

    public Task<JobDetailDto> Change(int id, int user, string? reason) =>
        repo.Atomic(
            async (db, tx) =>
            {
                // Lock the worker first so two different jobs cannot start concurrently.
                await repo.LockUser(user);
                var job = await repo.LockAssignment(new { id });
                if (job.AssignedUserId != null && job.AssignedUserId != user)
                    throw new ForbiddenException();
                if (reason == null && job.Status == "Assigned")
                {
                    if (job.JobDate > clock.Today)
                        throw new ConflictException(
                            ErrorCodes.BusinessRule,
                            "This job is scheduled for a later date."
                        );
                    if (await repo.StartedCount(new { user }) > 0)
                        throw new ConflictException(
                            ErrorCodes.BusinessRule,
                            "Finish your current job first."
                        );
                }
                await JobTransitions.ApplyAsync(
                    db,
                    tx,
                    new()
                    {
                        JobId = id,
                        ActorUserId = user,
                        ActorMustBeAssignee = true,
                        ToStatus = reason == null ? "Started" : "Failed",
                        Reason = reason,
                    }
                );
                return await Get(id, user, Roles.FieldStaff);
            }
        );

    public async Task<JobReport> Report(int id, int user, string role)
    {
        await Get(id, user, role);
        var report = await repo.ReportForJob(new { id });
        var files = await repo.FilesForReport(new { report.Id });
        report.Photos = files.Where(f => f.Kind == "Photo").ToList();
        report.Signature = files.Single(f => f.Kind == "Signature");
        return report;
    }

    public async Task<Download> File(int id, int user, string role)
    {
        var file = await repo.FileWithOwner(new { id });
        if (role == Roles.FieldStaff && file.AssignedUserId != user)
            throw new ForbiddenException();
        if (!storage.Exists(file.StoredPath))
            throw new NotFoundException("Image not found.");
        return new(storage.OpenRead(file.StoredPath), file.ContentType);
    }

    public async Task<Submission> Submit(int id, int user, CompleteForm form)
    {
        var saved = new List<string>();
        try
        {
            // Serialize retries on the job before writing any bytes.
            return await repo.Atomic<Submission>(
                async (db, tx) =>
                {
                    await repo.LockJob(new { id });
                    var j = await Get(id, user, Roles.FieldStaff);
                    var submission = form.ClientSubmissionId!.Value.ToString("D");
                    if (await repo.IsRetry(new { id, submission }) == true)
                        return new(false, await Report(id, user, Roles.FieldStaff));
                    if (j.Status != "Started")
                        throw new ConflictException(
                            ErrorCodes.InvalidStatusTransition,
                            "Only a started job can be completed."
                        );
                    if (string.IsNullOrWhiteSpace(form.Notes) || form.Notes.Length > 2000)
                        throw new RequestValidationException("notes", "Enter 1–2000 characters.");
                    if (form.Photos.Count < 1 || form.Photos.Count > limits.MaxPhotosPerReport)
                        throw new RequestValidationException(
                            "photos",
                            $"Provide 1–{limits.MaxPhotosPerReport} photos."
                        );
                    if (form.Signature.Count != 1)
                        throw new RequestValidationException("signature", "Provide one signature.");
                    var reportId = await repo.InsertReport(
                        new
                        {
                            id,
                            form.Notes,
                            user,
                            submission,
                        }
                    );
                    foreach (var file in form.Photos.Concat(form.Signature))
                    {
                        bool sign = file == form.Signature[0];
                        var field = sign ? "signature" : "photos";
                        if (file.Length > (sign ? limits.MaxSignatureBytes : limits.MaxPhotoBytes))
                            throw new UploadError(413, field, "Image exceeds the size limit.");
                        await using var stream = file.OpenReadStream();
                        var type = await ImageSniffer.DetectAsync(stream);
                        if (type == null || sign && type.ContentType != "image/png")
                            throw new UploadError(
                                415,
                                field,
                                sign ? "Use a PNG signature." : "Use JPEG, PNG or WebP."
                            );
                        var data = await storage.SaveAsync(
                            $"jobs/{id}/{field}",
                            type.Extension,
                            stream
                        );
                        saved.Add(data.RelativePath);
                        await repo.InsertFile(
                            new
                            {
                                reportId,
                                kind = sign ? "Signature" : "Photo",
                                data.RelativePath,
                                type.ContentType,
                                data.SizeBytes,
                            }
                        );
                    }
                    await JobTransitions.ApplyAsync(
                        db,
                        tx,
                        new()
                        {
                            JobId = id,
                            ActorUserId = user,
                            ActorMustBeAssignee = true,
                            ToStatus = "Completed",
                        }
                    );
                    return new(true, await Report(id, user, Roles.FieldStaff));
                }
            );
        }
        catch
        {
            foreach (var path in saved)
                storage.Delete(path);
            throw;
        }
    }

    async Task<DutyState> Session(int user, string action)
    {
        await repo.LockUser(user);
        var p = new { user, hours = config.GetValue<int>("Tracking:MaxDutyHours") };
        await repo.CloseExpired(p);
        if (action == "end")
            await repo.EndDuty(p);
        if (action == "start")
            await repo.StartDuty(p);
        return await repo.OpenDuty(p) ?? new();
    }

    public Task<DutyState> Duty(int user, string action) =>
        repo.Atomic((db, tx) => Session(user, action));

    public async Task<LocationPingResponse> Ping(int user, LocationPingRequest p)
    {
        var result = await repo.Atomic<LocationPingResponse?>(
            async (db, tx) =>
            {
                var state = await Session(user, "read");
                if (!state.OnDuty)
                    return null;
                return await repo.RecordPing(
                    new
                    {
                        user,
                        state.SessionId,
                        p.Latitude,
                        p.Longitude,
                        p.AccuracyMeters,
                    }
                );
            }
        );
        return result ?? throw new ConflictException(ErrorCodes.NotOnDuty, "You are off duty.");
    }
}
