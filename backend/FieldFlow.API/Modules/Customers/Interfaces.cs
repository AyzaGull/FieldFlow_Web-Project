namespace FieldFlow.API.Modules.Customers;

public interface IDirectoryService
{
    Task<CustomerDto> GetCustomer(int id);
    Task<List<CustomerLookup>> LookupCustomer(int? customerId);
    Task<PagedResult<CustomerDto>> ListCustomer(CustomerListQuery q);
    Task<CustomerDto> SaveCustomer(int? id, CustomerRequest input);
    Task DeleteCustomer(int id);
    Task<SiteDto> GetSite(int id);
    Task<List<SiteLookup>> LookupSite(int? customerId);
    Task<PagedResult<SiteDto>> ListSite(SiteListQuery q);
    Task<SiteDto> SaveSite(int? id, SiteRequest input);
    Task DeleteSite(int id);
}
