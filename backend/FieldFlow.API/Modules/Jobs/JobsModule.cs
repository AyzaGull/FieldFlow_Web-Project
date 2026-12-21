namespace FieldFlow.API.Modules.Jobs;

public static class JobsModule
{
    public static IServiceCollection AddJobsModule(this IServiceCollection services)
    {
        services.AddScoped<IJobsService, JobsService>();
        services.AddScoped<IJobsRepository, JobsRepository>();
        return services;
    }
}
