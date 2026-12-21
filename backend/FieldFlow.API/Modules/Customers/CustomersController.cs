namespace FieldFlow.API.Modules.Customers;

[Authorize(Roles = Roles.Office)]
[Route("api/customers")]
public class CustomersController(IDirectoryService service) : ApiControllerBase
{
    /// <summary>List Customers (Customers).</summary>
    [HttpGet("")]
    public async Task<ActionResult<ApiResponse<PagedResult<CustomerDto>>>> ListCustomers(
        [FromQuery] CustomerListQuery q
    ) => OkData(await service.ListCustomer(q));

    /// <summary>Lookup Customers (Customers).</summary>
    [HttpGet("lookup")]
    public async Task<ActionResult<ApiResponse<List<CustomerLookup>>>> LookupCustomers() =>
        OkData(await service.LookupCustomer(null));

    /// <summary>Get Customer (Customers).</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> GetCustomer(int id) =>
        OkData(await service.GetCustomer(id));

    /// <summary>Create Customer (Customers).</summary>
    [HttpPost("")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> CreateCustomer(
        CustomerRequest input
    ) => CreatedData(await service.SaveCustomer(null, input));

    /// <summary>Update Customer (Customers).</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> UpdateCustomer(
        int id,
        CustomerRequest input
    ) => OkData(await service.SaveCustomer(id, input));

    /// <summary>Delete Customer (Customers).</summary>
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteCustomer(int id)
    {
        await service.DeleteCustomer(id);
        return OkEmpty();
    }
}
