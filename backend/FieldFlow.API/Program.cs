using FieldFlow.API.Common;
using FieldFlow.API.Infrastructure;
using FieldFlow.API.Infrastructure.Auth;
using FieldFlow.API.Infrastructure.Db;
using FieldFlow.API.Modules.Auth;
using FieldFlow.API.Modules.Customers;
using FieldFlow.API.Modules.Field;
using FieldFlow.API.Modules.Jobs;

// ============================================================================
//  FieldFlow API entry point.  SHARED FILE — FROZEN. Do NOT edit it in a module.
//  Each module registers its own services in Modules/<Name>/<Name>Module.cs.
// ============================================================================

DapperConfig.Register();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddFieldFlowCore(builder.Configuration);          // options, DB factory, clock, file storage, JSON, CORS
builder.Services.AddFieldFlowAuthentication(builder.Configuration); // JWT validation + secure-by-default authorization
builder.Services.AddFieldFlowMvcAndSwagger();                       // controllers, validation -> error envelope, Swagger

// ---- one line per module (each module fills in its own XxxModule.cs) ----
builder.Services.AddAuthModule();       // Module 1
builder.Services.AddCustomersModule();  // Module 2
builder.Services.AddJobsModule();       // Module 3
builder.Services.AddFieldModule();      // Module 4

var app = builder.Build();

app.UseMiddleware<ErrorHandlingMiddleware>();   // must be first: wraps everything below

app.UseSwagger();
app.UseSwaggerUI(ui =>
{
    ui.SwaggerEndpoint("/swagger/v1/swagger.json", "FieldFlow API v1");
    ui.DocumentTitle = "FieldFlow API";
});

app.UseCors(FieldFlowServiceExtensions.CorsPolicy);
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapGet("/", () => Results.Redirect("/swagger")).AllowAnonymous();

app.Run();
