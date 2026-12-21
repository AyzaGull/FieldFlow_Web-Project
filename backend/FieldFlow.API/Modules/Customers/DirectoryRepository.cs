namespace FieldFlow.API.Modules.Customers;

public interface IDirectoryRepository : IRepository
{
    Task<CustomerDto> GetCustomer(object args);
    Task<List<CustomerLookup>> Customers(object args);
    Task<PagedResult<CustomerDto>> CustomerPage(string order, PagingQuery query, object args);
    Task<int> InsertCustomer(object args);
    Task<int> UpdateCustomer(object args);
    Task<int> SiteCount(object args);
    Task<int> DeleteCustomer(object args);
    Task<SiteDto> GetSite(object args);
    Task<List<SiteLookup>> Sites(object args);
    Task<PagedResult<SiteDto>> SitePage(string order, PagingQuery query, object args);
    Task<int> CustomerExists(object args);
    Task<int> InsertSite(object args);
    Task<int> UpdateSite(object args);
    Task<int> JobCount(object args);
    Task<int> DeleteSite(object args);
}

public class DirectoryRepository(IDbConnectionFactory db) : Repository(db), IDirectoryRepository
{
    const string CustomerSql =
        "SELECT a.*,(SELECT COUNT(*) FROM sites s WHERE s.customer_id=a.id) AS site_count FROM customers a";
    const string SiteSql =
        "SELECT a.*,c.name AS customer_name FROM sites a JOIN customers c ON c.id=a.customer_id";

    public Task<CustomerDto> GetCustomer(object args) =>
        One<CustomerDto>(CustomerSql + " WHERE a.id=@id", args);

    public Task<List<CustomerLookup>> Customers(object args) =>
        Rows<CustomerLookup>("SELECT id,name FROM customers ORDER BY name", args);

    public Task<PagedResult<CustomerDto>> CustomerPage(
        string order,
        PagingQuery query,
        object args
    ) =>
        Page<CustomerDto>(
            CustomerSql
                + " WHERE (@term IS NULL OR a.name LIKE @term OR a.contact_name LIKE @term OR a.email LIKE @term OR a.phone LIKE @term)",
            order,
            query,
            args
        );

    public Task<int> InsertCustomer(object args) =>
        One<int>(
            "INSERT INTO customers(name,contact_name,email,phone,notes) VALUES(NULLIF(TRIM(@Name),''),NULLIF(TRIM(@ContactName),''),NULLIF(TRIM(@Email),''),NULLIF(TRIM(@Phone),''),NULLIF(TRIM(@Notes),'')); SELECT LAST_INSERT_ID()",
            args
        );

    public Task<int> UpdateCustomer(object args) =>
        Run(
            "UPDATE customers SET name=NULLIF(TRIM(@Name),''),contact_name=NULLIF(TRIM(@ContactName),''),email=NULLIF(TRIM(@Email),''),phone=NULLIF(TRIM(@Phone),''),notes=NULLIF(TRIM(@Notes),''),updated_at=UTC_TIMESTAMP(3) WHERE id=@id",
            args
        );

    public Task<int> SiteCount(object args) =>
        One<int>("SELECT COUNT(*) FROM sites WHERE customer_id=@id", args);

    public Task<int> DeleteCustomer(object args) => Run("DELETE FROM customers WHERE id=@id", args);

    public Task<SiteDto> GetSite(object args) => One<SiteDto>(SiteSql + " WHERE a.id=@id", args);

    public Task<List<SiteLookup>> Sites(object args) =>
        Rows<SiteLookup>(
            "SELECT a.id,a.name,a.customer_id,c.name AS customer_name,CONCAT(a.address_line,', ',a.city) AS address,a.latitude,a.longitude FROM sites a JOIN customers c ON c.id=a.customer_id WHERE @customerId IS NULL OR a.customer_id=@customerId ORDER BY c.name,a.name",
            args
        );

    public Task<PagedResult<SiteDto>> SitePage(string order, PagingQuery query, object args) =>
        Page<SiteDto>(
            SiteSql
                + " WHERE (@term IS NULL OR a.name LIKE @term OR a.address_line LIKE @term OR a.city LIKE @term OR c.name LIKE @term) AND (@CustomerId IS NULL OR a.customer_id=@CustomerId) AND (@City IS NULL OR a.city=@City)",
            order,
            query,
            args
        );

    public Task<int> CustomerExists(object args) =>
        One<int>("SELECT COUNT(*) FROM customers WHERE id=@customerId", args);

    public Task<int> InsertSite(object args) =>
        One<int>(
            "INSERT INTO sites(customer_id,name,address_line,city,postal_code,latitude,longitude,contact_name,contact_phone,access_notes) VALUES(@CustomerId,NULLIF(TRIM(@Name),''),NULLIF(TRIM(@AddressLine),''),NULLIF(TRIM(@City),''),NULLIF(TRIM(@PostalCode),''),@Latitude,@Longitude,NULLIF(TRIM(@ContactName),''),NULLIF(TRIM(@ContactPhone),''),NULLIF(TRIM(@AccessNotes),'')); SELECT LAST_INSERT_ID()",
            args
        );

    public Task<int> UpdateSite(object args) =>
        Run(
            "UPDATE sites SET customer_id=@CustomerId,name=NULLIF(TRIM(@Name),''),address_line=NULLIF(TRIM(@AddressLine),''),city=NULLIF(TRIM(@City),''),postal_code=NULLIF(TRIM(@PostalCode),''),latitude=@Latitude,longitude=@Longitude,contact_name=NULLIF(TRIM(@ContactName),''),contact_phone=NULLIF(TRIM(@ContactPhone),''),access_notes=NULLIF(TRIM(@AccessNotes),''),updated_at=UTC_TIMESTAMP(3) WHERE id=@id",
            args
        );

    public Task<int> JobCount(object args) =>
        One<int>("SELECT COUNT(*) FROM jobs WHERE site_id=@id", args);

    public Task<int> DeleteSite(object args) => Run("DELETE FROM sites WHERE id=@id", args);
}
