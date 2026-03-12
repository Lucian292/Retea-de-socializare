using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Application.Posts.DTOs;

public record CreatePostRequest(
    string? Content,
    PostVisibility Visibility = PostVisibility.Public);

public record EditPostRequest(
    string? Content,
    PostVisibility Visibility);

public record PostDto(
    Guid Id,
    Guid AuthorId,
    string AuthorUsername,
    string? AuthorDisplayName,
    string? AuthorAvatarUrl,
    string? Content,
    PostVisibility Visibility,
    bool IsEdited,
    int LikesCount,
    int CommentsCount,
    bool IsLikedByCurrentUser,
    bool IsSavedByCurrentUser,
    bool IsOwnPost,
    IReadOnlyList<PostMediaDto> Media,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public record PostMediaDto(
    Guid Id,
    string Url,
    MediaType MediaType,
    int OrderIndex,
    int? Width,
    int? Height,
    int? DurationSeconds);

public record CreateCommentRequest(string Content, Guid? ParentCommentId = null);

public record CommentDto(
    Guid Id,
    Guid PostId,
    Guid AuthorId,
    string AuthorUsername,
    string? AuthorDisplayName,
    string? AuthorAvatarUrl,
    string Content,
    bool IsEdited,
    int LikesCount,
    bool IsLikedByCurrentUser,
    bool IsOwnComment,
    Guid? ParentCommentId,
    int RepliesCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);
