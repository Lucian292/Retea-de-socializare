using SocialNetwork.Application.Common;
using SocialNetwork.Application.Posts.DTOs;

namespace SocialNetwork.Application.Posts.Interfaces;

public interface IPostService
{
    Task<Result<PostDto>> CreatePostAsync(Guid authorId, CreatePostRequest request, IList<(Stream Stream, string FileName, string ContentType)>? media = null, CancellationToken cancellationToken = default);
    Task<Result<PostDto>> GetPostAsync(Guid postId, Guid? requestingUserId = null, CancellationToken cancellationToken = default);
    Task<Result<PostDto>> EditPostAsync(Guid postId, Guid requestingUserId, EditPostRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeletePostAsync(Guid postId, Guid requestingUserId, CancellationToken cancellationToken = default);
    Task<Result<bool>> LikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> UnlikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> SavePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> UnsavePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<PostDto>>> GetFeedAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<PostDto>>> GetUserPostsAsync(Guid profileUserId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<PostDto>>> GetSavedPostsAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<PostDto>>> SearchPostsAsync(string term, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
}

public interface ICommentService
{
    Task<Result<CommentDto>> CreateCommentAsync(Guid postId, Guid authorId, CreateCommentRequest request, CancellationToken cancellationToken = default);
    Task<Result<CommentDto>> EditCommentAsync(Guid commentId, Guid requestingUserId, string content, CancellationToken cancellationToken = default);
    Task<Result> DeleteCommentAsync(Guid commentId, Guid requestingUserId, CancellationToken cancellationToken = default);
    Task<Result> LikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> UnlikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<CommentDto>>> GetCommentsAsync(Guid postId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<CommentDto>>> GetRepliesAsync(Guid commentId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
}
