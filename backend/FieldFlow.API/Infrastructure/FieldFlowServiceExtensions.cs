using System.Reflection;
using FieldFlow.API.Common;
using FieldFlow.API.Infrastructure.Db;
using FieldFlow.API.Infrastructure.Files;
using FieldFlow.API.Infrastructure.Time;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi.Models;

namespace FieldFlow.API.Infrastructure;

public static class FieldFlowServiceExtensions
{
    public const string CorsPolicy = "FieldFlowCors";

    public static IServiceCollection AddFieldFlowCore(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<IDbConnectionFactory, MySqlConnectionFactory>();
        services.AddSingleton<ICompanyClock, CompanyClock>();

        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.Section));
        services.AddSingleton<IFileStorage, LocalFileStorage>();

        // JSON conventions are identical for controllers and for the error middleware.
        services.ConfigureHttpJsonOptions(o => JsonDefaults.Configure(o.SerializerOptions));

        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
        services.AddCors(o => o.AddPolicy(CorsPolicy, p => p
            .WithOrigins(origins)
            .AllowAnyHeader()
            .AllowAnyMethod()));

        return services;
    }

    public static IServiceCollection AddFieldFlowMvcAndSwagger(this IServiceCollection services)
    {
        services.AddControllers()
            .AddJsonOptions(o => JsonDefaults.Configure(o.JsonSerializerOptions))
            .ConfigureApiBehaviorOptions(o =>
            {
                // DataAnnotations / model-binding failures -> the standard 400 VALIDATION_ERROR envelope.
                o.InvalidModelStateResponseFactory = context =>
                {
                    var fieldErrors = context.ModelState
                        .Where(kv => kv.Value is { Errors.Count: > 0 })
                        .ToDictionary(
                            kv => NormalizeKey(kv.Key),
                            kv => kv.Value!.Errors
                                .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "Invalid value." : e.ErrorMessage)
                                .ToArray());

                    return new BadRequestObjectResult(new ApiErrorResponse
                    {
                        Error = new ApiError
                        {
                            Code = ErrorCodes.ValidationError,
                            Message = "One or more fields are invalid.",
                            FieldErrors = fieldErrors,
                            TraceId = context.HttpContext.TraceIdentifier
                        }
                    });
                };
            });

        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "FieldFlow API",
                Version = "v1",
                Description = "Field Force Scheduling and Tracking. Log in with POST /api/auth/login, then click Authorize and paste the accessToken."
            });

            c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Description = "Paste the accessToken from the login response. (No need to type 'Bearer '.)",
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT"
            });
            c.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
                    Array.Empty<string>()
                }
            });

            var xml = Path.Combine(AppContext.BaseDirectory, $"{Assembly.GetExecutingAssembly().GetName().Name}.xml");
            if (File.Exists(xml)) c.IncludeXmlComments(xml);
        });

        return services;
    }

    /// <summary>"$.priority" -> "priority";  "Request.WindowStart" -> "windowStart";  "" -> "request".</summary>
    private static string NormalizeKey(string key)
    {
        if (string.IsNullOrEmpty(key)) return "request";
        var parts = key.TrimStart('$', '.').Split('.');
        if (parts.Length > 1 && parts[0].Equals("request", StringComparison.OrdinalIgnoreCase)) parts = parts[1..];
        return string.Join('.', parts.Select(p => p.Length == 0 ? p : char.ToLowerInvariant(p[0]) + p[1..]));
    }
}
