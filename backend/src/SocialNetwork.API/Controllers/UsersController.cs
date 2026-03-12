using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.API.Hubs;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Application.Users.DTOs;
using SocialNetwork.Application.Users.Interfaces;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.API.Controllers;

[Route("api/v1/users")]
public class UsersController : BaseApiController
{
    private readonly IUserService _userService;
    private readonly INotificationService _notificationService;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public UsersController(
        IUserService userService,
        INotificationService notificationService,
        IHubContext<NotificationHub> notificationHub)
    {
        _userService = userService;
        _notificationService = notificationService;
        _notificationHub = notificationHub;
    }

    /// <summary>Get user profile by username.</summary>
    [HttpGet("{username}")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfile(string username, CancellationToken cancellationToken)
    {
        var result = await _userService.GetProfileByUsernameAsync(username, CurrentUserIdOrNull, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Update the current user's profile.</summary>
    [Authorize]
    [HttpPut("me/profile")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        var result = await _userService.UpdateProfileAsync(CurrentUserId, request, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Upload or replace the current user's avatar image.</summary>
    [Authorize]
    [HttpPost("me/avatar")]
    [ProducesResponseType(typeof(string), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateAvatar(IFormFile file, CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0) return BadRequest(new { errors = new[] { "No file provided." } });
        if (file.Length > 5 * 1024 * 1024) return BadRequest(new { errors = new[] { "File too large. Maximum 5 MB." } });

        var allowedTypes = new[] { "image/jpeg", "image/png", "image/webp" };
        if (!allowedTypes.Contains(file.ContentType)) return BadRequest(new { errors = new[] { "Only JPEG, PNG, or WebP images allowed." } });

        await using var stream = file.OpenReadStream();
        var result = await _userService.UpdateAvatarAsync(CurrentUserId, stream, file.FileName, file.ContentType, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Upload or replace the current user's cover image.</summary>
    [Authorize]
    [HttpPost("me/cover")]
    [ProducesResponseType(typeof(string), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateCover(IFormFile file, CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0) return BadRequest(new { errors = new[] { "No file provided." } });
        if (file.Length > 10 * 1024 * 1024) return BadRequest(new { errors = new[] { "File too large. Maximum 10 MB." } });

        var allowedTypes = new[] { "image/jpeg", "image/png", "image/webp" };
        if (!allowedTypes.Contains(file.ContentType)) return BadRequest(new { errors = new[] { "Only JPEG, PNG, or WebP images allowed." } });

        await using var stream = file.OpenReadStream();
        var result = await _userService.UpdateCoverAsync(CurrentUserId, stream, file.FileName, file.ContentType, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Follow a user.</summary>
    [Authorize]
    [HttpPost("{userId}/follow")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Follow(Guid userId, CancellationToken cancellationToken)
    {
        var result = await _userService.FollowUserAsync(CurrentUserId, userId, cancellationToken);

        if (result.Succeeded)
        {
            var actorUsername = User.FindFirst("username")?.Value ?? "Someone";
            var message = $"{actorUsername} started following you.";

            try
            {
                await _notificationService.CreateNotificationAsync(
                    userId,
                    NotificationType.NewFollower,
                    message,
                    actorId: CurrentUserId,
                    referenceId: CurrentUserId,
                    referenceType: "User",
                    cancellationToken: cancellationToken);

                await _notificationHub.Clients.Group($"user:{userId}").SendAsync(
                    "Notify",
                    new
                    {
                        id = Guid.NewGuid(),
                        title = "New follower",
                        message,
                        type = NotificationType.NewFollower.ToString()
                    },
                    cancellationToken);
            }
            catch
            {
                // Follow action should not fail if notification delivery fails.
            }
        }

        return ToActionResult(result);
    }

    /// <summary>Unfollow a user.</summary>
    [Authorize]
    [HttpDelete("{userId}/follow")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Unfollow(Guid userId, CancellationToken cancellationToken)
    {
        var result = await _userService.UnfollowUserAsync(CurrentUserId, userId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Block a user.</summary>
    [Authorize]
    [HttpPost("{userId}/block")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Block(Guid userId, CancellationToken cancellationToken)
    {
        var result = await _userService.BlockUserAsync(CurrentUserId, userId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Unblock a user.</summary>
    [Authorize]
    [HttpDelete("{userId}/block")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Unblock(Guid userId, CancellationToken cancellationToken)
    {
        var result = await _userService.UnblockUserAsync(CurrentUserId, userId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get followers of a user.</summary>
    [HttpGet("{userId}/followers")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFollowers(Guid userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        var result = await _userService.GetFollowersAsync(userId, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get users that a user is following.</summary>
    [HttpGet("{userId}/following")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFollowing(Guid userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        var result = await _userService.GetFollowingAsync(userId, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Search for users by username or display name.</summary>
    [HttpGet("search")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Search([FromQuery] string q, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(q)) return Ok(new { items = Array.Empty<object>(), totalCount = 0 });
        var result = await _userService.SearchUsersAsync(q, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get the current authenticated user's own profile.</summary>
    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMe(CancellationToken cancellationToken)
    {
        var result = await _userService.GetProfileAsync(CurrentUserId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }
}
