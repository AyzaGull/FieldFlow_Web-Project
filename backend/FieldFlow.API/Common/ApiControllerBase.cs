using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FieldFlow.API.Common;

/// <summary>
/// Base class for EVERY controller. Gives: [ApiController] behaviour, JSON, the standard
/// envelope helpers and documented error shapes in Swagger.
/// Controllers are secure by default (fallback policy = authenticated user); add
/// [Authorize(Roles = ...)] to narrow, [AllowAnonymous] only for login/health.
/// </summary>
[ApiController]
[Produces("application/json")]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status403Forbidden)]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status404NotFound)]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status409Conflict)]
[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status500InternalServerError)]
public abstract class ApiControllerBase : ControllerBase
{
    protected int CurrentUserId => User.GetUserId();
    protected string CurrentUserRole => User.GetRole();

    /// <summary>200 with { success:true, data }.</summary>
    protected ActionResult<ApiResponse<T>> OkData<T>(T data, string? message = null) =>
        Ok(new ApiResponse<T> { Data = data, Message = message });

    /// <summary>201 with { success:true, data }.</summary>
    protected ActionResult<ApiResponse<T>> CreatedData<T>(T data, string? message = null) =>
        StatusCode(StatusCodes.Status201Created, new ApiResponse<T> { Data = data, Message = message });

    /// <summary>200 with { success:true, data:null } — used for deletes and other "no payload" actions.</summary>
    protected ActionResult<ApiResponse<object>> OkEmpty(string? message = null) =>
        Ok(new ApiResponse<object> { Data = null, Message = message });
}
