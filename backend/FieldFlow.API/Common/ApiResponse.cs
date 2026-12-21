namespace FieldFlow.API.Common;

/// <summary>Every successful response uses this envelope: { success: true, data, message }.</summary>
public sealed class ApiResponse<T>
{
    public bool Success { get; init; } = true;
    public T? Data { get; init; }
    public string? Message { get; init; }
}

/// <summary>Every failed response uses this envelope: { success: false, error: {...} }.</summary>
public sealed class ApiErrorResponse
{
    public bool Success { get; init; } = false;
    public ApiError Error { get; init; } = new();
}

public sealed class ApiError
{
    /// <summary>Stable machine-readable code, e.g. VALIDATION_ERROR (see API_CONTRACTS.md section 2).</summary>
    public string Code { get; init; } = "INTERNAL_ERROR";
    /// <summary>Human-readable message that is safe to show in the UI.</summary>
    public string Message { get; init; } = "";
    /// <summary>Per-field messages, keys are camelCase JSON property names. Null when not field related.</summary>
    public Dictionary<string, string[]>? FieldErrors { get; init; }
    /// <summary>Correlation id: also written to the server log. Ask users to quote it.</summary>
    public string? TraceId { get; init; }
}

public static class ErrorCodes
{
    public const string ValidationError = "VALIDATION_ERROR";           // 400
    public const string InvalidCredentials = "INVALID_CREDENTIALS";     // 401
    public const string Unauthorized = "UNAUTHORIZED";                  // 401
    public const string AccountInactive = "ACCOUNT_INACTIVE";           // 403
    public const string Forbidden = "FORBIDDEN";                        // 403
    public const string NotFound = "NOT_FOUND";                         // 404
    public const string Duplicate = "DUPLICATE";                        // 409
    public const string HasDependents = "HAS_DEPENDENTS";               // 409
    public const string ConcurrencyConflict = "CONCURRENCY_CONFLICT";   // 409
    public const string InvalidStatusTransition = "INVALID_STATUS_TRANSITION"; // 409
    public const string BusinessRule = "BUSINESS_RULE_VIOLATION";       // 409
    public const string NotOnDuty = "NOT_ON_DUTY";                      // 409
    public const string PayloadTooLarge = "PAYLOAD_TOO_LARGE";          // 413
    public const string UnsupportedMediaType = "UNSUPPORTED_MEDIA_TYPE";// 415
    public const string InternalError = "INTERNAL_ERROR";               // 500
}
