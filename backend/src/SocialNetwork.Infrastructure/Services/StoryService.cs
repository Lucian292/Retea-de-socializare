using Microsoft.EntityFrameworkCore;
using SocialNetwork.Application.Common;
using SocialNetwork.Application.Stories.DTOs;
using SocialNetwork.Application.Stories.Interfaces;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Persistence;

namespace SocialNetwork.Infrastructure.Services;

public class StoryService : IStoryService
{
    private readonly ApplicationDbContext _db;
    private readonly IFileStorageService _storage;

    public StoryService(ApplicationDbContext db, IFileStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    public async Task<Result<StoryDto>> CreateStoryAsync(
        Guid authorId,
        CreateStoryRequest request,
        Stream? mediaStream = null,
        string? mediaFileName = null,
        string? mediaContentType = null,
        CancellationToken cancellationToken = default)
    {
        var story = new Story(authorId, request.Text);
        _db.Stories.Add(story);

        if (mediaStream != null && mediaFileName != null && mediaContentType != null)
        {
            var mediaType = mediaContentType.StartsWith("video/") ? MediaType.Video : MediaType.Image;
            var path = await _storage.UploadAsync(mediaStream, mediaFileName, mediaContentType, "stories", cancellationToken);
            var url = _storage.GetPublicUrl(path);
            _db.StoryMedias.Add(new StoryMedia(story.Id, url, mediaType));
        }

        await _db.SaveChangesAsync(cancellationToken);

        var author = await _db.Users.Include(u => u.Profile).FirstAsync(u => u.Id == authorId, cancellationToken);
        return Result<StoryDto>.Success(new StoryDto(
            story.Id, story.AuthorId,
            author.Username, author.Profile?.DisplayName, author.Profile?.AvatarUrl,
            story.Text, new List<StoryMediaDto>(), story.ExpiresAt, 0, false, true, story.CreatedAt));
    }

    public async Task<Result> DeleteStoryAsync(Guid storyId, Guid requestingUserId, CancellationToken cancellationToken = default)
    {
        var story = await _db.Stories.FindAsync(new object[] { storyId }, cancellationToken);
        if (story == null) return Result.Failure("Story not found.");
        if (story.AuthorId != requestingUserId) return Result.Failure("Not authorized.");

        story.SoftDelete();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> ViewStoryAsync(Guid storyId, Guid viewerId, CancellationToken cancellationToken = default)
    {
        var story = await _db.Stories.FindAsync(new object[] { storyId }, cancellationToken);
        if (story == null || story.IsExpired) return Result.Failure("Story not found or expired.");

        var alreadyViewed = await _db.StoryViews.AnyAsync(v => v.StoryId == storyId && v.ViewerId == viewerId, cancellationToken);
        if (!alreadyViewed)
        {
            _db.StoryViews.Add(new StoryView(storyId, viewerId));
            await _db.SaveChangesAsync(cancellationToken);
        }

        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<StoryGroupDto>>> GetFeedStoriesAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var followingIds = await _db.Follows
            .Where(f => f.FollowerId == userId)
            .Select(f => f.FollowedId)
            .ToListAsync(cancellationToken);

        var authorIds = followingIds.Append(userId).ToHashSet();
        var now = DateTime.UtcNow;

        var stories = await _db.Stories
            .AsNoTracking()
            .Include(s => s.Author).ThenInclude(a => a!.Profile)
            .Include(s => s.Media)
            .Include(s => s.Views)
            .Where(s => authorIds.Contains(s.AuthorId) && s.ExpiresAt > now)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(cancellationToken);

        var groups = stories
            .GroupBy(s => s.AuthorId)
            .Select(g =>
            {
                var storyList = g.OrderBy(s => s.CreatedAt).ToList();
                var hasUnviewed = storyList.Any(s => !s.Views.Any(v => v.ViewerId == userId));
                var firstStory = storyList.First();

                return new StoryGroupDto(
                    g.Key,
                    firstStory.Author!.Username,
                    firstStory.Author.Profile?.AvatarUrl,
                    hasUnviewed,
                    storyList.Select(s => MapStory(s, userId)).ToList());
            })
            .OrderByDescending(g => g.HasUnviewedStories)
            .ToList();

        return Result<IReadOnlyList<StoryGroupDto>>.Success(groups);
    }

    public async Task<Result<IReadOnlyList<StoryDto>>> GetUserStoriesAsync(Guid profileUserId, Guid? requestingUserId, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var stories = await _db.Stories
            .AsNoTracking()
            .Include(s => s.Author).ThenInclude(a => a!.Profile)
            .Include(s => s.Media)
            .Include(s => s.Views)
            .Where(s => s.AuthorId == profileUserId && s.ExpiresAt > now)
            .OrderBy(s => s.CreatedAt)
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<StoryDto>>.Success(stories.Select(s => MapStory(s, requestingUserId)).ToList());
    }

    private static StoryDto MapStory(Story story, Guid? requestingUserId) => new(
        story.Id,
        story.AuthorId,
        story.Author!.Username,
        story.Author.Profile?.DisplayName,
        story.Author.Profile?.AvatarUrl,
        story.Text,
        story.Media.Select(m => new StoryMediaDto(m.Id, m.Url, m.MediaType)).ToList(),
        story.ExpiresAt,
        story.Views.Count,
        requestingUserId.HasValue && story.Views.Any(v => v.ViewerId == requestingUserId),
        requestingUserId == story.AuthorId,
        story.CreatedAt);
}
