using SocialNetwork.Application.Common;
using SocialNetwork.Application.Users.DTOs;

namespace SocialNetwork.Application.Users.Interfaces;

public interface IUserService
{
    Task<Result<UserProfileDto>> GetProfileAsync(Guid profileUserId, Guid? requestingUserId = null, CancellationToken cancellationToken = default);
    Task<Result<UserProfileDto>> GetProfileByUsernameAsync(string username, Guid? requestingUserId = null, CancellationToken cancellationToken = default);
    Task<Result> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken cancellationToken = default);
    Task<Result<string>> UpdateAvatarAsync(Guid userId, Stream imageStream, string fileName, string contentType, CancellationToken cancellationToken = default);
    Task<Result<string>> UpdateCoverAsync(Guid userId, Stream imageStream, string fileName, string contentType, CancellationToken cancellationToken = default);
    Task<Result> FollowUserAsync(Guid followerId, Guid followedId, CancellationToken cancellationToken = default);
    Task<Result> UnfollowUserAsync(Guid followerId, Guid followedId, CancellationToken cancellationToken = default);
    Task<Result> BlockUserAsync(Guid blockerId, Guid blockedId, CancellationToken cancellationToken = default);
    Task<Result> UnblockUserAsync(Guid blockerId, Guid blockedId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<UserSummaryDto>>> GetFollowersAsync(Guid userId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<UserSummaryDto>>> GetFollowingAsync(Guid userId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<UserSummaryDto>>> SearchUsersAsync(string term, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
}
