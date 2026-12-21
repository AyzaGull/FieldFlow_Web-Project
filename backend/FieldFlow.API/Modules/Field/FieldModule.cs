namespace FieldFlow.API.Modules.Field;

public static class FieldModule
{
    public static IServiceCollection AddFieldModule(this IServiceCollection services)
    {
        services.AddScoped<IFieldService, FieldService>();
        services.AddHostedService<LocationRetentionService>();
        services.AddScoped<IFieldRepository, FieldRepository>();
        return services;
    }
}
