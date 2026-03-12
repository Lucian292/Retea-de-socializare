using SocialNetwork.Application.Common;
using SocialNetwork.Application.Stories.DTOs;

namespace SocialNetwork.Application.Stories.Interfaces;

public interface IStoryService
{
    Task<Result<StoryDto>> CreateStoryAsync(Guid authorId, CreateStoryRequest request, Stream? mediaStream = null, string? mediaFileName = null, string? mediaContentType = null, CancellationToken cancellationToken = default);
    Task<Result> DeleteStoryAsync(Guid storyId, Guid requestingUserId, CancellationToken cancellationToken = default);
    Task<Result> ViewStoryAsync(Guid storyId, Guid viewerId, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<StoryGroupDto>>> GetFeedStoriesAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<StoryDto>>> GetUserStoriesAsync(Guid profileUserId, Guid? requestingUserId, CancellationToken cancellationToken = default);
}
