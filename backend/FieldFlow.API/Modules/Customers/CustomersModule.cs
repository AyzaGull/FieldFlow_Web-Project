namespace FieldFlow.API.Modules.Customers;

public static class CustomersModule
{
    public static IServiceCollection AddCustomersModule(this IServiceCollection services)
    {
        services.AddScoped<IDirectoryService, DirectoryService>();
        services.AddScoped<IDirectoryRepository, DirectoryRepository>();
        return services;
    }
}
