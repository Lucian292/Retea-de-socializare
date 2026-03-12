using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.API.Hubs;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Application.Posts.DTOs;
using SocialNetwork.Application.Posts.Interfaces;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.API.Controllers;

[Route("api/v1")]
public class CommentsController : BaseApiController
{
    private readonly ICommentService _commentService;
    private readonly IPostService _postService;
    private readonly INotificationService _notificationService;
    private readonly IHubContext<ChatHub> _chatHub;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public CommentsController(
        ICommentService commentService,
        IPostService postService,
        INotificationService notificationService,
        IHubContext<ChatHub> chatHub,
        IHubContext<NotificationHub> notificationHub)
    {
        _commentService = commentService;
        _postService = postService;
        _notificationService = notificationService;
        _chatHub = chatHub;
        _notificationHub = notificationHub;
    }

    /// <summary>Get top-level comments for a post (paginated).</summary>
    [HttpGet("posts/{postId}/comments")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetComments(
        Guid postId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _commentService.GetCommentsAsync(postId, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get replies to a specific comment.</summary>
    [HttpGet("comments/{commentId}/replies")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReplies(
        Guid commentId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _commentService.GetRepliesAsync(commentId, CurrentUserIdOrNull, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Add a comment or reply to a post.</summary>
    [Authorize]
    [HttpPost("posts/{postId}/comments")]
    [ProducesResponseType(typeof(CommentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateComment(
        Guid postId,
        [FromBody] CreateCommentRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _commentService.CreateCommentAsync(postId, CurrentUserId, request, cancellationToken);
        if (!result.Succeeded) return ToActionResult(result);
        var createdComment = result.Value!;

        // Broadcast the new comment to everyone watching this post in real-time.
        await _chatHub.Clients.Group($"post:{postId}").SendAsync("CommentAdded", createdComment, cancellationToken);

        // Notify the post author (unless they commented on their own post or it's a reply).
        if (createdComment.ParentCommentId is null)
        {
            try
            {
                var postResult = await _postService.GetPostAsync(postId, cancellationToken: cancellationToken);
                if (postResult.Succeeded && postResult.Value!.AuthorId != CurrentUserId)
                {
                    var authorId = postResult.Value.AuthorId;
                    var actorUsername = User.FindFirst("username")?.Value ?? "Someone";
                    var targetLabel = postResult.Value.Media.Any(m => m.MediaType == MediaType.Image) ? "photo" : "post";
                    var message = $"{actorUsername} commented on your {targetLabel}.";

                    await _notificationService.CreateNotificationAsync(
                        authorId,
                        NotificationType.PostComment,
                        message,
                        actorId: CurrentUserId,
                        referenceId: postId,
                        referenceType: "Post",
                        cancellationToken: cancellationToken);

                    await _notificationHub.Clients.Group($"user:{authorId}").SendAsync(
                        "Notify",
                        new
                        {
                            id = Guid.NewGuid(),
                            title = "New comment",
                            message,
                            type = NotificationType.PostComment.ToString(),
                            referenceId = postId,
                            referenceType = "Post"
                        },
                        cancellationToken);
                }
            }
            catch
            {
                // Notification failure must not block the comment from being created.
            }
        }

        return StatusCode(StatusCodes.Status201Created, createdComment);
    }

    /// <summary>Edit a comment's text content.</summary>
    [Authorize]
    [HttpPut("comments/{commentId}")]
    [ProducesResponseType(typeof(CommentDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> EditComment(
        Guid commentId,
        [FromBody] EditCommentBody body,
        CancellationToken cancellationToken)
    {
        var result = await _commentService.EditCommentAsync(commentId, CurrentUserId, body.Content, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Delete a comment.</summary>
    [Authorize]
    [HttpDelete("comments/{commentId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeleteComment(Guid commentId, CancellationToken cancellationToken)
    {
        var result = await _commentService.DeleteCommentAsync(commentId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Like a comment.</summary>
    [Authorize]
    [HttpPost("comments/{commentId}/like")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> LikeComment(Guid commentId, CancellationToken cancellationToken)
    {
        var result = await _commentService.LikeCommentAsync(commentId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Unlike a comment.</summary>
    [Authorize]
    [HttpDelete("comments/{commentId}/like")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> UnlikeComment(Guid commentId, CancellationToken cancellationToken)
    {
        var result = await _commentService.UnlikeCommentAsync(commentId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }
}

/// <summary>Request body for editing a comment.</summary>
public record EditCommentBody(string Content);
