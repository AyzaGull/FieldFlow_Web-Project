namespace FieldFlow.API.Common;

/// <summary>
/// Throw one of these from a service or repository. ErrorHandlingMiddleware turns it
/// into the standard error envelope. Never catch-and-swallow them in controllers.
/// </summary>
public abstract class AppException : Exception
{
    public int StatusCode { get; }
    public string Code { get; }
    public Dictionary<string, string[]>? FieldErrors { get; }

    protected AppException(int statusCode, string code, string message, Dictionary<string, string[]>? fieldErrors = null)
        : base(message)
    {
        StatusCode = statusCode;
        Code = code;
        FieldErrors = fieldErrors;
    }
}

public sealed class NotFoundException : AppException
{
    public NotFoundException(string message) : base(404, ErrorCodes.NotFound, message) { }
}

/// <summary>400 — named RequestValidationException to avoid clashing with System.ComponentModel.DataAnnotations.ValidationException.</summary>
public sealed class RequestValidationException : AppException
{
    public RequestValidationException(string field, string message)
        : base(400, ErrorCodes.ValidationError, "One or more fields are invalid.",
               new Dictionary<string, string[]> { [field] = new[] { message } }) { }

    public RequestValidationException(Dictionary<string, string[]> fieldErrors)
        : base(400, ErrorCodes.ValidationError, "One or more fields are invalid.", fieldErrors) { }
}

public sealed class ForbiddenException : AppException
{
    public ForbiddenException(string message = "You do not have permission to do this.")
        : base(403, ErrorCodes.Forbidden, message) { }
}

public sealed class UnauthorizedAppException : AppException
{
    public UnauthorizedAppException(string code, string message) : base(401, code, message) { }
}

/// <summary>409 — duplicates, concurrency conflicts, invalid transitions, dependents, business rules.</summary>
public sealed class ConflictException : AppException
{
    public ConflictException(string code, string message, Dictionary<string, string[]>? fieldErrors = null)
        : base(409, code, message, fieldErrors) { }
}

public sealed class PayloadTooLargeException : AppException
{
    public PayloadTooLargeException(string message) : base(413, ErrorCodes.PayloadTooLarge, message) { }
}

public sealed class UnsupportedMediaException : AppException
{
    public UnsupportedMediaException(string message) : base(415, ErrorCodes.UnsupportedMediaType, message) { }
}
