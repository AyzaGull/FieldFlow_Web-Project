namespace FieldFlow.API.Modules.Customers;

public class DirectoryService(IDirectoryRepository repo) : IDirectoryService
{
    public Task<CustomerDto> GetCustomer(int id) => repo.GetCustomer(new { id });

    public Task<List<CustomerLookup>> LookupCustomer(int? customerId) =>
        repo.Customers(new { customerId });

    public Task<PagedResult<CustomerDto>> ListCustomer(CustomerListQuery q)
    {
        var sort = q.Sort switch
        {
            null or "name" => "a.name",
            "-name" => "a.name DESC",
            "createdAt" => "a.created_at",
            "-createdAt" => "a.created_at DESC",
            _ => throw new RequestValidationException("sort", "Unknown sort order."),
        };
        return repo.CustomerPage(sort + ",a.id", q, new { term = SqlHelpers.Contains(q.Search) });
    }

    public async Task<CustomerDto> SaveCustomer(int? id, CustomerRequest input)
    {
        var p = new DynamicParameters(input);
        p.Add("id", id);

        try
        {
            if (id == null)
                id = await repo.InsertCustomer(p);
            else
                await repo.UpdateCustomer(p);
            return await GetCustomer(id.Value);
        }
        catch (MySqlConnector.MySqlException e) when (e.Number == 1062)
        {
            throw new ConflictException(
                ErrorCodes.Duplicate,
                "Duplicate name.",
                new() { ["name"] = ["That name is already in use."] }
            );
        }
    }

    public async Task DeleteCustomer(int id)
    {
        var count = await repo.SiteCount(new { id });
        if (count > 0)
            throw new ConflictException(
                ErrorCodes.HasDependents,
                $"This customer still has {count} site(s). Delete or move its sites first."
            );
        if (await repo.DeleteCustomer(new { id }) == 0)
            throw new NotFoundException("Customer not found.");
    }

    public Task<SiteDto> GetSite(int id) => repo.GetSite(new { id });

    public Task<List<SiteLookup>> LookupSite(int? customerId) => repo.Sites(new { customerId });

    public Task<PagedResult<SiteDto>> ListSite(SiteListQuery q)
    {
        var sort = q.Sort switch
        {
            null or "name" => "a.name",
            "-name" => "a.name DESC",
            "city" => "a.city",
            "-city" => "a.city DESC",
            _ => throw new RequestValidationException("sort", "Unknown sort order."),
        };
        return repo.SitePage(
            sort + ",a.id",
            q,
            new
            {
                term = SqlHelpers.Contains(q.Search),
                q.CustomerId,
                q.City,
            }
        );
    }

    public async Task<SiteDto> SaveSite(int? id, SiteRequest input)
    {
        var p = new DynamicParameters(input);
        p.Add("id", id);
        if (await repo.CustomerExists(input) == 0)
            throw new RequestValidationException("customerId", "Choose an existing customer.");

        try
        {
            if (id == null)
                id = await repo.InsertSite(p);
            else
                await repo.UpdateSite(p);
            return await GetSite(id.Value);
        }
        catch (MySqlConnector.MySqlException e) when (e.Number == 1062)
        {
            throw new ConflictException(
                ErrorCodes.Duplicate,
                "Duplicate name.",
                new() { ["name"] = ["That name is already in use."] }
            );
        }
    }

    public async Task DeleteSite(int id)
    {
        var count = await repo.JobCount(new { id });
        if (count > 0)
            throw new ConflictException(
                ErrorCodes.HasDependents,
                $"This site is used by {count} job(s)."
            );
        if (await repo.DeleteSite(new { id }) == 0)
            throw new NotFoundException("Site not found.");
    }
}
