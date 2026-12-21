namespace FieldFlow.API.Modules.Field;

[Authorize]
[Route("api/files")]
public class FilesController(IFieldService service) : ApiControllerBase
{
    /// <summary>Download Image (Files).</summary>
    [HttpGet("{fileId:int}")]
    public async Task<IActionResult> DownloadImage(int fileId)
    {
        var f = await service.File(fileId, CurrentUserId, CurrentUserRole);
        Response.Headers.CacheControl = "private, max-age=3600";
        return File(f.Stream, f.Type);
    }
}
