namespace SocialNetwork.Application.Users.DTOs;

public record UserSummaryDto(
    Guid Id,
    string Username,
    string? DisplayName,
    string? AvatarUrl,
    bool IsFollowing,
    bool IsFollowedBy);

public record UserProfileDto(
    Guid Id,
    string Username,
    string? DisplayName,
    string? Bio,
    string? Location,
    string? Website,
    DateTime? BirthDate,
    string? AvatarUrl,
    string? CoverUrl,
    int FollowersCount,
    int FollowingCount,
    int PostsCount,
    bool IsFollowing,
    bool IsFollowedBy,
    bool IsBlocked,
    bool IsBlockedBy,
    bool IsOwnProfile);

public record UpdateProfileRequest(
    string? DisplayName,
    string? Bio,
    string? Location,
    string? Website,
    DateTime? BirthDate,
    bool IsBirthDatePublic = true,
    bool IsEmailPublic = false);

public record SearchUsersQuery(string Term, int PageNumber = 1, int PageSize = 20);
