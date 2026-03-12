using Microsoft.AspNetCore.Mvc;
using SocialNetwork.Application.Common;

namespace SocialNetwork.API.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public abstract class BaseApiController : ControllerBase
{
    protected Guid CurrentUserId
    {
        get
        {
            var claim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
                     ?? User.FindFirst("sub");
            if (claim == null || !Guid.TryParse(claim.Value, out var id))
                throw new UnauthorizedAccessException("User is not authenticated.");
            return id;
        }
    }

    protected Guid? CurrentUserIdOrNull
    {
        get
        {
            var claim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
                     ?? User.FindFirst("sub");
            if (claim == null || !Guid.TryParse(claim.Value, out var id))
                return null;
            return id;
        }
    }

    protected string? ClientIpAddress
        => HttpContext.Connection.RemoteIpAddress?.ToString();

    protected IActionResult ToActionResult(Result result)
    {
        if (result.Succeeded) return Ok();
        return BadRequest(new { errors = result.Errors });
    }

    protected IActionResult ToActionResult<T>(Result<T> result)
    {
        if (result.Succeeded) return Ok(result.Value);
        return BadRequest(new { errors = result.Errors });
    }

    protected IActionResult Created<T>(string routeName, object routeValues, Result<T> result)
    {
        if (result.Succeeded) return CreatedAtRoute(routeName, routeValues, result.Value);
        return BadRequest(new { errors = result.Errors });
    }
}
