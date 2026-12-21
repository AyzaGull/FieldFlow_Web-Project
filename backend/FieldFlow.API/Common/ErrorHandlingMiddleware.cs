using System.Diagnostics;
using System.Text.Json;
using Microsoft.Extensions.Options;
using MySqlConnector;

namespace FieldFlow.API.Common;

/// <summary>
/// The ONE place where exceptions become HTTP responses.
/// 1. AppException            -> its own status + code + fieldErrors
/// 2. MySqlException          -> 409 DUPLICATE / HAS_DEPENDENTS / BUSINESS_RULE_VIOLATION, 400 for a bad foreign key
/// 3. anything else           -> 500 INTERNAL_ERROR (details only in the log, never a stack trace to the client)
/// 4. Responses that have no body (401 from JWT, 403, unknown route 404, 405, 415)
///    get the standard envelope too, so the Angular client only ever sees one error shape.
/// </summary>
public sealed class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;
    private readonly JsonSerializerOptions _json;

    public ErrorHandlingMiddleware(
        RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> logger,
        IOptions<Microsoft.AspNetCore.Http.Json.JsonOptions> jsonOptions
    )
    {
        _next = next;
        _logger = logger;
        _json = jsonOptions.Value.SerializerOptions;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (BadHttpRequestException ex) when (ex.StatusCode == 413)
        {
            await WriteAsync(
                context,
                413,
                ErrorCodes.PayloadTooLarge,
                "The upload exceeds the request size limit.",
                null
            );
            return;
        }
        catch (AppException ex)
        {
            _logger.LogInformation(
                "Handled {Code} on {Path}: {Message}",
                ex.Code,
                context.Request.Path,
                ex.Message
            );
            await WriteAsync(context, ex.StatusCode, ex.Code, ex.Message, ex.FieldErrors);
            return;
        }
        catch (MySqlException ex) when (TryMap(ex, out var status, out var code, out var message))
        {
            _logger.LogWarning(
                ex,
                "Database constraint {Number} on {Path}",
                ex.Number,
                context.Request.Path
            );
            await WriteAsync(context, status, code, message, null);
            return;
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            return; // client went away; nothing to write
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Unhandled exception on {Method} {Path}",
                context.Request.Method,
                context.Request.Path
            );
            await WriteAsync(
                context,
                500,
                ErrorCodes.InternalError,
                "Something went wrong on the server. Please try again, and quote the reference if it keeps happening.",
                null
            );
            return;
        }

        // Body-less error responses (JWT challenge, [Authorize] forbid, unknown route, 405 ...).
        if (
            !context.Response.HasStarted
            && context.Response.StatusCode >= 400
            && context.Response.ContentLength is null
            && string.IsNullOrEmpty(context.Response.ContentType)
        )
        {
            var (code, message) = context.Response.StatusCode switch
            {
                401 => (
                    ErrorCodes.Unauthorized,
                    "You are not signed in, or your session has expired."
                ),
                403 => (ErrorCodes.Forbidden, "You do not have permission to do this."),
                404 => (ErrorCodes.NotFound, "The requested resource was not found."),
                405 => (ErrorCodes.ValidationError, "This HTTP method is not allowed here."),
                415 => (ErrorCodes.UnsupportedMediaType, "Unsupported content type."),
                _ => (ErrorCodes.InternalError, "The request could not be completed."),
            };
            await WriteAsync(context, context.Response.StatusCode, code, message, null);
        }
    }

    private static bool TryMap(
        MySqlException ex,
        out int status,
        out string code,
        out string message
    )
    {
        switch (ex.Number)
        {
            case 1062: // duplicate key
                (status, code, message) = (
                    409,
                    ErrorCodes.Duplicate,
                    "A record with the same unique value already exists."
                );
                return true;
            case 1451: // cannot delete/update a parent row
                (status, code, message) = (
                    409,
                    ErrorCodes.HasDependents,
                    "This record is used by other records and cannot be removed. Deactivate it instead, or remove the dependent records first."
                );
                return true;
            case 1452: // cannot add/update a child row: parent missing
                (status, code, message) = (
                    400,
                    ErrorCodes.ValidationError,
                    "A referenced record does not exist."
                );
                return true;
            case 3819: // CHECK constraint violated
                (status, code, message) = (
                    409,
                    ErrorCodes.BusinessRule,
                    "The change violates a data rule."
                );
                return true;
            default:
                (status, code, message) = (0, "", "");
                return false;
        }
    }

    private async Task WriteAsync(
        HttpContext context,
        int status,
        string code,
        string message,
        Dictionary<string, string[]>? fieldErrors
    )
    {
        if (context.Response.HasStarted)
            return;
        context.Response.Clear();
        context.Response.StatusCode = status;
        var body = new ApiErrorResponse
        {
            Error = new ApiError
            {
                Code = code,
                Message = message,
                FieldErrors = fieldErrors,
                TraceId = Activity.Current?.Id ?? context.TraceIdentifier,
            },
        };
        await context.Response.WriteAsJsonAsync(body, _json);
    }
}
