namespace FieldFlow.API.Modules.Customers;

[Authorize(Roles = Roles.Office)]
[Route("api/sites")]
public class SitesController(IDirectoryService service) : ApiControllerBase
{
    /// <summary>List Sites (Sites).</summary>
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<PagedResult<SiteDto>>>> ListSites(
        [FromQuery] SiteListQuery q
    ) => OkData(await service.ListSite(q));

    /// <summary>Lookup Sites (Sites).</summary>
    [HttpGet("lookup")]
    public async Task<ActionResult<ApiResponse<List<SiteLookup>>>> LookupSites(int? customerId) =>
        OkData(await service.LookupSite(customerId));

    /// <summary>Get Site (Sites).</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<SiteDto>>> GetSite(int id) =>
        OkData(await service.GetSite(id));

    /// <summary>Create Site (Sites).</summary>
    [HttpPost("")]
    public async Task<ActionResult<ApiResponse<SiteDto>>> CreateSite(SiteRequest input) =>
        CreatedData(await service.SaveSite(null, input));

    /// <summary>Update Site (Sites).</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<SiteDto>>> UpdateSite(int id, SiteRequest input) =>
        OkData(await service.SaveSite(id, input));

    /// <summary>Delete Site (Sites).</summary>
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteSite(int id)
    {
        await service.DeleteSite(id);
        return OkEmpty();
    }
}
