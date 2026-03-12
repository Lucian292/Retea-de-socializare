using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Application.Stories.DTOs;

public record StoryDto(
    Guid Id,
    Guid AuthorId,
    string AuthorUsername,
    string? AuthorDisplayName,
    string? AuthorAvatarUrl,
    string? Text,
    IReadOnlyList<StoryMediaDto> Media,
    DateTime ExpiresAt,
    int ViewsCount,
    bool IsViewedByCurrentUser,
    bool IsOwnStory,
    DateTime CreatedAt);

public record StoryMediaDto(
    Guid Id,
    string Url,
    MediaType MediaType);

public record StoryGroupDto(
    Guid AuthorId,
    string AuthorUsername,
    string? AuthorAvatarUrl,
    bool HasUnviewedStories,
    IReadOnlyList<StoryDto> Stories);

public record CreateStoryRequest(string? Text);
