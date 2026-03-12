using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SocialNetwork.Application.Common;
using SocialNetwork.Application.Users.DTOs;
using SocialNetwork.Application.Users.Interfaces;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Persistence;

namespace SocialNetwork.Infrastructure.Services;

public class UserService : IUserService
{
    private readonly ApplicationDbContext _db;
    private readonly IFileStorageService _storage;
    private readonly IPresenceService _presence;

    public UserService(ApplicationDbContext db, IFileStorageService storage, IPresenceService presence)
    {
        _db = db;
        _storage = storage;
        _presence = presence;
    }

    public async Task<Result<UserProfileDto>> GetProfileAsync(Guid profileUserId, Guid? requestingUserId = null, CancellationToken cancellationToken = default)
    {
        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.Id == profileUserId, cancellationToken);

        if (user == null) return Result<UserProfileDto>.Failure("User not found.");
        return Result<UserProfileDto>.Success(await BuildProfileDtoAsync(user, requestingUserId, cancellationToken));
    }

    public async Task<Result<UserProfileDto>> GetProfileByUsernameAsync(string username, Guid? requestingUserId = null, CancellationToken cancellationToken = default)
    {
        var normalizedUsername = username.Trim().ToLowerInvariant();
        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.Username == normalizedUsername, cancellationToken);

        if (user == null) return Result<UserProfileDto>.Failure("User not found.");
        return Result<UserProfileDto>.Success(await BuildProfileDtoAsync(user, requestingUserId, cancellationToken));
    }

    public async Task<Result> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken cancellationToken = default)
    {
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);
        if (profile == null) return Result.Failure("Profile not found.");

        profile.Update(
            request.DisplayName,
            request.Bio,
            request.Location,
            request.Website,
            request.BirthDate,
            request.IsBirthDatePublic,
            request.IsEmailPublic);

        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<string>> UpdateAvatarAsync(Guid userId, Stream imageStream, string fileName, string contentType, CancellationToken cancellationToken = default)
    {
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);
        if (profile == null) return Result<string>.Failure("Profile not found.");

        if (!string.IsNullOrEmpty(profile.AvatarUrl))
            await _storage.DeleteAsync(profile.AvatarUrl, cancellationToken);

        var storagePath = await _storage.UploadAsync(imageStream, fileName, contentType, "avatars", cancellationToken);
        var publicUrl = _storage.GetPublicUrl(storagePath);
        profile.SetAvatar(publicUrl);
        await _db.SaveChangesAsync(cancellationToken);
        return Result<string>.Success(publicUrl);
    }

    public async Task<Result<string>> UpdateCoverAsync(Guid userId, Stream imageStream, string fileName, string contentType, CancellationToken cancellationToken = default)
    {
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);
        if (profile == null) return Result<string>.Failure("Profile not found.");

        if (!string.IsNullOrEmpty(profile.CoverUrl))
            await _storage.DeleteAsync(profile.CoverUrl, cancellationToken);

        var storagePath = await _storage.UploadAsync(imageStream, fileName, contentType, "covers", cancellationToken);
        var publicUrl = _storage.GetPublicUrl(storagePath);
        profile.SetCover(publicUrl);
        await _db.SaveChangesAsync(cancellationToken);
        return Result<string>.Success(publicUrl);
    }

    public async Task<Result> FollowUserAsync(Guid followerId, Guid followedId, CancellationToken cancellationToken = default)
    {
        if (followerId == followedId) return Result.Failure("Cannot follow yourself.");

        var alreadyFollowing = await _db.Follows
            .AnyAsync(f => f.FollowerId == followerId && f.FollowedId == followedId, cancellationToken);

        if (alreadyFollowing) return Result.Success(); // Idempotent

        var followedExists = await _db.Users.AnyAsync(u => u.Id == followedId, cancellationToken);
        if (!followedExists) return Result.Failure("User not found.");

        // Check if blocked
        var isBlocked = await _db.BlockedUsers
            .AnyAsync(b =>
                (b.BlockerId == followedId && b.BlockedId == followerId) ||
                (b.BlockerId == followerId && b.BlockedId == followedId),
            cancellationToken);

        if (isBlocked) return Result.Failure("Cannot follow this user.");

        _db.Follows.Add(new Follow(followerId, followedId));
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> UnfollowUserAsync(Guid followerId, Guid followedId, CancellationToken cancellationToken = default)
    {
        var follow = await _db.Follows
            .FirstOrDefaultAsync(f => f.FollowerId == followerId && f.FollowedId == followedId, cancellationToken);

        if (follow == null) return Result.Success(); // Idempotent

        _db.Follows.Remove(follow);
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> BlockUserAsync(Guid blockerId, Guid blockedId, CancellationToken cancellationToken = default)
    {
        if (blockerId == blockedId) return Result.Failure("Cannot block yourself.");

        var alreadyBlocked = await _db.BlockedUsers
            .AnyAsync(b => b.BlockerId == blockerId && b.BlockedId == blockedId, cancellationToken);

        if (alreadyBlocked) return Result.Success();

        // Remove any existing follow relationships
        var follows = await _db.Follows
            .Where(f =>
                (f.FollowerId == blockerId && f.FollowedId == blockedId) ||
                (f.FollowerId == blockedId && f.FollowedId == blockerId))
            .ToListAsync(cancellationToken);

        _db.Follows.RemoveRange(follows);
        _db.BlockedUsers.Add(new BlockedUser(blockerId, blockedId));
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> UnblockUserAsync(Guid blockerId, Guid blockedId, CancellationToken cancellationToken = default)
    {
        var block = await _db.BlockedUsers
            .FirstOrDefaultAsync(b => b.BlockerId == blockerId && b.BlockedId == blockedId, cancellationToken);

        if (block == null) return Result.Success();

        _db.BlockedUsers.Remove(block);
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<PagedResult<UserSummaryDto>>> GetFollowersAsync(Guid userId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var followerIds = _db.Follows
            .Where(f => f.FollowedId == userId)
            .Select(f => f.FollowerId);

        var query = _db.Users
            .AsNoTracking()
            .Where(u => followerIds.Contains(u.Id));

        return await PaginateUsersAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<UserSummaryDto>>> GetFollowingAsync(Guid userId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var followingIds = _db.Follows
            .Where(f => f.FollowerId == userId)
            .Select(f => f.FollowedId);

        var query = _db.Users
            .AsNoTracking()
            .Where(u => followingIds.Contains(u.Id));

        return await PaginateUsersAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<UserSummaryDto>>> SearchUsersAsync(string term, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var pattern = $"%{term.Trim()}%";
        var query = _db.Users
            .AsNoTracking()
            .Where(u => EF.Functions.ILike(u.Username, pattern) ||
                        (u.Profile != null && u.Profile.DisplayName != null && EF.Functions.ILike(u.Profile.DisplayName, pattern)));

        return await PaginateUsersAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    // ---- Private helpers ----

    private async Task<UserProfileDto> BuildProfileDtoAsync(User user, Guid? requestingUserId, CancellationToken cancellationToken)
    {
        var followersCount = await _db.Follows.CountAsync(f => f.FollowedId == user.Id, cancellationToken);
        var followingCount = await _db.Follows.CountAsync(f => f.FollowerId == user.Id, cancellationToken);
        var postsCount = await _db.Posts.CountAsync(p => p.AuthorId == user.Id, cancellationToken);

        bool isFollowing = false, isFollowedBy = false, isBlocked = false, isBlockedBy = false;

        if (requestingUserId.HasValue && requestingUserId != user.Id)
        {
            isFollowing = await _db.Follows.AnyAsync(f => f.FollowerId == requestingUserId && f.FollowedId == user.Id, cancellationToken);
            isFollowedBy = await _db.Follows.AnyAsync(f => f.FollowerId == user.Id && f.FollowedId == requestingUserId, cancellationToken);
            isBlocked = await _db.BlockedUsers.AnyAsync(b => b.BlockerId == requestingUserId && b.BlockedId == user.Id, cancellationToken);
            isBlockedBy = await _db.BlockedUsers.AnyAsync(b => b.BlockerId == user.Id && b.BlockedId == requestingUserId, cancellationToken);
        }

        return new UserProfileDto(
            user.Id,
            user.Username,
            user.Profile?.DisplayName,
            user.Profile?.Bio,
            user.Profile?.Location,
            user.Profile?.Website,
            user.Profile?.IsBirthDatePublic == true ? user.Profile.BirthDate : null,
            user.Profile?.AvatarUrl,
            user.Profile?.CoverUrl,
            followersCount,
            followingCount,
            postsCount,
            isFollowing,
            isFollowedBy,
            isBlocked,
            isBlockedBy,
            requestingUserId == user.Id);
    }

    private async Task<Result<PagedResult<UserSummaryDto>>> PaginateUsersAsync(
        IQueryable<User> query,
        Guid? requestingUserId,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var totalCount = await query.CountAsync(cancellationToken);
        var users = await query
            .AsNoTracking()
            .Include(u => u.Profile)
            .OrderBy(u => u.Username)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var followingIds = requestingUserId.HasValue
            ? (await _db.Follows
                .Where(f => f.FollowerId == requestingUserId)
                .Select(f => f.FollowedId)
                .ToListAsync(cancellationToken))
                .ToHashSet()
            : new HashSet<Guid>();

        var followedByIds = requestingUserId.HasValue
            ? (await _db.Follows
                .Where(f => f.FollowedId == requestingUserId)
                .Select(f => f.FollowerId)
                .ToListAsync(cancellationToken))
                .ToHashSet()
            : new HashSet<Guid>();

        var items = users.Select(u => new UserSummaryDto(
            u.Id,
            u.Username,
            u.Profile?.DisplayName,
            u.Profile?.AvatarUrl,
            followingIds.Contains(u.Id),
            followedByIds.Contains(u.Id)
        )).ToList();

        return Result<PagedResult<UserSummaryDto>>.Success(
            PagedResult<UserSummaryDto>.Create(items, totalCount, pageNumber, pageSize));
    }
}
