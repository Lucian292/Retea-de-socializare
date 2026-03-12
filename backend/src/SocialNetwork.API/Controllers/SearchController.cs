using Microsoft.AspNetCore.Mvc;
using SocialNetwork.Application.Posts.Interfaces;
using SocialNetwork.Application.Users.Interfaces;

namespace SocialNetwork.API.Controllers;

[Route("api/v1/search")]
public class SearchController : BaseApiController
{
    private readonly IUserService _userService;
    private readonly IPostService _postService;

    public SearchController(IUserService userService, IPostService postService)
    {
        _userService = userService;
        _postService = postService;
    }

    /// <summary>Search users by username or display name.</summary>
    [HttpGet("users")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchUsers(
        [FromQuery] string q,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new { items = Array.Empty<object>(), totalCount = 0, pageNumber = page, pageSize });

        var result = await _userService.SearchUsersAsync(q, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Search posts by free-text query.</summary>
    [HttpGet("posts")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchPosts(
        [FromQuery] string q,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new { items = Array.Empty<object>(), totalCount = 0, pageNumber = page, pageSize });

        var result = await _postService.SearchPostsAsync(q, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Run a combined search returning users and posts.</summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchAll(
        [FromQuery] string q,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new
            {
                users = new { items = Array.Empty<object>(), totalCount = 0, pageNumber = page, pageSize },
                posts = new { items = Array.Empty<object>(), totalCount = 0, pageNumber = page, pageSize }
            });

        // Sequential await to avoid concurrent DbContext access on the same scoped instance
        var users = await _userService.SearchUsersAsync(q, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        var posts = await _postService.SearchPostsAsync(q, CurrentUserIdOrNull, page, pageSize, cancellationToken);

        if (users.Failed || posts.Failed)
        {
            var errors = users.Errors.Concat(posts.Errors).Distinct().ToArray();
            return BadRequest(new { errors });
        }

        return Ok(new
        {
            users = users.Value,
            posts = posts.Value
        });
    }
}
