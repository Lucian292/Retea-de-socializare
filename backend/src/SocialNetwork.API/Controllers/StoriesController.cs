using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SocialNetwork.Application.Stories.DTOs;
using SocialNetwork.Application.Stories.Interfaces;

namespace SocialNetwork.API.Controllers;

[Route("api/v1/stories")]
public class StoriesController : BaseApiController
{
    private readonly IStoryService _storyService;

    public StoriesController(IStoryService storyService)
    {
        _storyService = storyService;
    }

    /// <summary>Get the home feed of active stories grouped by author.</summary>
    [Authorize]
    [HttpGet("feed")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeed(CancellationToken cancellationToken)
    {
        var result = await _storyService.GetFeedStoriesAsync(CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get stories for a specific user.</summary>
    [HttpGet("user/{userId}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUserStories(Guid userId, CancellationToken cancellationToken)
    {
        var result = await _storyService.GetUserStoriesAsync(userId, CurrentUserIdOrNull, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Create a new story (optional media file via multipart/form-data).</summary>
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(StoryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateStory(
        [FromForm] CreateStoryRequest request,
        IFormFile? mediaFile,
        CancellationToken cancellationToken)
    {
        Stream? mediaStream = null;
        string? mediaFileName = null;
        string? mediaContentType = null;

        if (mediaFile != null)
        {
            if (mediaFile.Length > 50 * 1024 * 1024)
                return BadRequest(new { errors = new[] { "File too large. Maximum 50 MB." } });

            var allowed = new[] { "image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime" };
            if (!allowed.Contains(mediaFile.ContentType))
                return BadRequest(new { errors = new[] { "Unsupported media type." } });

            mediaStream = mediaFile.OpenReadStream();
            mediaFileName = mediaFile.FileName;
            mediaContentType = mediaFile.ContentType;
        }

        try
        {
            var result = await _storyService.CreateStoryAsync(
                CurrentUserId, request,
                mediaStream, mediaFileName, mediaContentType,
                cancellationToken);

            if (!result.Succeeded) return ToActionResult(result);
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }
        finally
        {
            if (mediaStream != null) await mediaStream.DisposeAsync();
        }
    }

    /// <summary>Delete a story (own stories only).</summary>
    [Authorize]
    [HttpDelete("{storyId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeleteStory(Guid storyId, CancellationToken cancellationToken)
    {
        var result = await _storyService.DeleteStoryAsync(storyId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Record that the current user viewed a story.</summary>
    [Authorize]
    [HttpPost("{storyId}/view")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ViewStory(Guid storyId, CancellationToken cancellationToken)
    {
        var result = await _storyService.ViewStoryAsync(storyId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }
}
