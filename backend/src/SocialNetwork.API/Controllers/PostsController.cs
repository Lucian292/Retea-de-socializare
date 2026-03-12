using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.API.Hubs;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Application.Posts.DTOs;
using SocialNetwork.Application.Posts.Interfaces;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.API.Controllers;

[Route("api/v1/posts")]
public class PostsController : BaseApiController
{
    private readonly IPostService _postService;
    private readonly INotificationService _notificationService;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public PostsController(
        IPostService postService,
        INotificationService notificationService,
        IHubContext<NotificationHub> notificationHub)
    {
        _postService = postService;
        _notificationService = notificationService;
        _notificationHub = notificationHub;
    }

    /// <summary>Get the authenticated user's home feed.</summary>
    [Authorize]
    [HttpGet("feed")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeed([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        var result = await _postService.GetFeedAsync(CurrentUserId, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get posts by a specific user.</summary>
    [HttpGet("user/{userId}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUserPosts(Guid userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        var result = await _postService.GetUserPostsAsync(userId, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get a single post by ID.</summary>
    [HttpGet("{postId}")]
    [ProducesResponseType(typeof(PostDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.GetPostAsync(postId, CurrentUserIdOrNull, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Create a new post (with optional media uploads).</summary>
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(PostDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreatePost([FromForm] CreatePostRequest request, [FromForm] IList<IFormFile>? mediaFiles, CancellationToken cancellationToken)
    {
        // Validate media files if present
        if (mediaFiles != null && mediaFiles.Count > 0)
        {
            if (mediaFiles.Count > 10) return BadRequest(new { errors = new[] { "Maximum 10 media files per post." } });
            foreach (var f in mediaFiles)
            {
                if (f.Length > 50 * 1024 * 1024) return BadRequest(new { errors = new[] { $"File '{f.FileName}' exceeds 50 MB limit." } });
            }
        }

        var uploadedFiles = new List<(Stream Stream, string FileName, string ContentType)>();

        try
        {
            if (mediaFiles != null)
            {
                foreach (var mediaFile in mediaFiles)
                {
                    uploadedFiles.Add((mediaFile.OpenReadStream(), mediaFile.FileName, mediaFile.ContentType));
                }
            }

            var result = await _postService.CreatePostAsync(CurrentUserId, request, uploadedFiles, cancellationToken);
            if (!result.Succeeded) return ToActionResult(result);
            return CreatedAtAction(nameof(GetPost), new { postId = result.Value!.Id }, result.Value);
        }
        finally
        {
            foreach (var (stream, _, _) in uploadedFiles)
            {
                await stream.DisposeAsync();
            }
        }
    }

    /// <summary>Update a post's text content or visibility.</summary>
    [Authorize]
    [HttpPut("{postId}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdatePost(Guid postId, [FromBody] EditPostRequest request, CancellationToken cancellationToken)
    {
        var result = await _postService.EditPostAsync(postId, CurrentUserId, request, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Delete a post.</summary>
    [Authorize]
    [HttpDelete("{postId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeletePost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.DeletePostAsync(postId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Like a post.</summary>
    [Authorize]
    [HttpPost("{postId}/like")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> LikePost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.LikePostAsync(postId, CurrentUserId, cancellationToken);
        if (!result.Succeeded) return ToActionResult(result);

        if (result.Value)
        {
            try
            {
                var postResult = await _postService.GetPostAsync(postId, cancellationToken: cancellationToken);
                if (postResult.Succeeded && postResult.Value!.AuthorId != CurrentUserId)
                {
                    var actorUsername = User.FindFirst("username")?.Value ?? "Someone";
                    var targetLabel = postResult.Value.Media.Any(m => m.MediaType == MediaType.Image) ? "photo" : "post";
                    var message = $"{actorUsername} liked your {targetLabel}.";

                    await _notificationService.CreateNotificationAsync(
                        postResult.Value.AuthorId,
                        NotificationType.PostLike,
                        message,
                        actorId: CurrentUserId,
                        referenceId: postId,
                        referenceType: "Post",
                        cancellationToken: cancellationToken);

                    await _notificationHub.Clients.Group($"user:{postResult.Value.AuthorId}").SendAsync(
                        "Notify",
                        new
                        {
                            id = Guid.NewGuid(),
                            title = "New like",
                            message,
                            type = NotificationType.PostLike.ToString(),
                            referenceId = postId,
                            referenceType = "Post"
                        },
                        cancellationToken);
                }
            }
            catch
            {
                // The like should still succeed even if notification delivery fails.
            }
        }

        return Ok();
    }

    /// <summary>Unlike a post.</summary>
    [Authorize]
    [HttpDelete("{postId}/like")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> UnlikePost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.UnlikePostAsync(postId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Save a post to the current user's collection.</summary>
    [Authorize]
    [HttpPost("{postId}/save")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> SavePost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.SavePostAsync(postId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Remove a post from the current user's saved collection.</summary>
    [Authorize]
    [HttpDelete("{postId}/save")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> UnsavePost(Guid postId, CancellationToken cancellationToken)
    {
        var result = await _postService.UnsavePostAsync(postId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get the current user's saved posts.</summary>
    [Authorize]
    [HttpGet("saved")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSavedPosts([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default)
    {
        var result = await _postService.GetSavedPostsAsync(CurrentUserId, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }
}
