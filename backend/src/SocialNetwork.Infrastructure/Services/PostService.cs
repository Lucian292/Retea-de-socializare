using Microsoft.EntityFrameworkCore;
using SocialNetwork.Application.Common;
using SocialNetwork.Application.Posts.DTOs;
using SocialNetwork.Application.Posts.Interfaces;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Persistence;

namespace SocialNetwork.Infrastructure.Services;

public class PostService : IPostService
{
    private readonly ApplicationDbContext _db;
    private readonly IFileStorageService _storage;

    public PostService(ApplicationDbContext db, IFileStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    public async Task<Result<PostDto>> CreatePostAsync(
        Guid authorId,
        CreatePostRequest request,
        IList<(Stream Stream, string FileName, string ContentType)>? media = null,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Content) && (media == null || media.Count == 0))
            return Result<PostDto>.Failure("Post must have content or media.");

        var post = new Post(authorId, request.Content, request.Visibility);
        _db.Posts.Add(post);

        if (media != null)
        {
            for (var i = 0; i < media.Count; i++)
            {
                var (stream, fileName, contentType) = media[i];
                var mediaType = contentType.StartsWith("video/") ? MediaType.Video : MediaType.Image;
                var path = await _storage.UploadAsync(stream, fileName, contentType, "posts", cancellationToken);
                var url = _storage.GetPublicUrl(path);
                var postMedia = new PostMedia(post.Id, url, mediaType, i);
                postMedia.SetMetadata(contentType, null, null, null, null);
                _db.PostMedias.Add(postMedia);
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await GetPostAsync(post.Id, authorId, cancellationToken);
    }

    public async Task<Result<PostDto>> GetPostAsync(Guid postId, Guid? requestingUserId = null, CancellationToken cancellationToken = default)
    {
        var post = await _db.Posts
            .AsNoTracking()
            .Include(p => p.Author).ThenInclude(a => a!.Profile)
            .Include(p => p.Media)
            .FirstOrDefaultAsync(p => p.Id == postId, cancellationToken);

        if (post == null) return Result<PostDto>.Failure("Post not found.");

        if (requestingUserId.HasValue)
        {
            var isBlocked = await _db.BlockedUsers.AnyAsync(b =>
                (b.BlockerId == post.AuthorId && b.BlockedId == requestingUserId) ||
                (b.BlockerId == requestingUserId && b.BlockedId == post.AuthorId),
                cancellationToken);

            if (isBlocked) return Result<PostDto>.Failure("Post not accessible.");
        }

        var dto = await MapPostAsync(post, requestingUserId, cancellationToken);
        return Result<PostDto>.Success(dto);
    }

    public async Task<Result<PostDto>> EditPostAsync(Guid postId, Guid requestingUserId, EditPostRequest request, CancellationToken cancellationToken = default)
    {
        var post = await _db.Posts.FindAsync(new object[] { postId }, cancellationToken);
        if (post == null) return Result<PostDto>.Failure("Post not found.");
        if (post.AuthorId != requestingUserId) return Result<PostDto>.Failure("Not authorized.");

        post.Edit(request.Content, request.Visibility);
        await _db.SaveChangesAsync(cancellationToken);
        return await GetPostAsync(postId, requestingUserId, cancellationToken);
    }

    public async Task<Result> DeletePostAsync(Guid postId, Guid requestingUserId, CancellationToken cancellationToken = default)
    {
        var post = await _db.Posts.FindAsync(new object[] { postId }, cancellationToken);
        if (post == null) return Result.Failure("Post not found.");
        if (post.AuthorId != requestingUserId) return Result.Failure("Not authorized.");

        post.SoftDelete();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<bool>> LikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (await _db.PostLikes.AnyAsync(l => l.PostId == postId && l.UserId == userId, cancellationToken))
            return Result<bool>.Success(false);

        if (!await _db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
            return Result<bool>.Failure("Post not found.");

        _db.PostLikes.Add(new PostLike(postId, userId));
        await _db.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result> UnlikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        var like = await _db.PostLikes.FirstOrDefaultAsync(l => l.PostId == postId && l.UserId == userId, cancellationToken);
        if (like == null) return Result.Success();

        _db.PostLikes.Remove(like);
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> SavePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (await _db.SavedPosts.AnyAsync(s => s.PostId == postId && s.UserId == userId, cancellationToken))
            return Result.Success();

        if (!await _db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
            return Result.Failure("Post not found.");

        _db.SavedPosts.Add(new SavedPost(userId, postId));
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> UnsavePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        var saved = await _db.SavedPosts.FirstOrDefaultAsync(s => s.PostId == postId && s.UserId == userId, cancellationToken);
        if (saved == null) return Result.Success();

        _db.SavedPosts.Remove(saved);
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<PagedResult<PostDto>>> GetFeedAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var followingIds = await _db.Follows
            .Where(f => f.FollowerId == userId)
            .Select(f => f.FollowedId)
            .ToListAsync(cancellationToken);

        // Include own posts and followed users' posts
        var authorIds = followingIds.Append(userId).ToHashSet();

        var blockedIds = await _db.BlockedUsers
            .Where(b => b.BlockerId == userId || b.BlockedId == userId)
            .Select(b => b.BlockerId == userId ? b.BlockedId : b.BlockerId)
            .ToListAsync(cancellationToken);

        var query = _db.Posts
            .AsNoTracking()
            .Include(p => p.Author).ThenInclude(a => a!.Profile)
            .Include(p => p.Media)
            .Where(p => authorIds.Contains(p.AuthorId) && !blockedIds.Contains(p.AuthorId))
            .OrderByDescending(p => p.CreatedAt);

        return await PaginatePostsAsync(query, userId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<PostDto>>> GetUserPostsAsync(Guid profileUserId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var query = _db.Posts
            .AsNoTracking()
            .Include(p => p.Author).ThenInclude(a => a!.Profile)
            .Include(p => p.Media)
            .Where(p => p.AuthorId == profileUserId)
            .OrderByDescending(p => p.CreatedAt);

        return await PaginatePostsAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<PostDto>>> GetSavedPostsAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var savedPostIds = _db.SavedPosts
            .Where(s => s.UserId == userId)
            .Select(s => s.PostId);

        var query = _db.Posts
            .AsNoTracking()
            .Include(p => p.Author).ThenInclude(a => a!.Profile)
            .Include(p => p.Media)
            .Where(p => savedPostIds.Contains(p.Id))
            .OrderByDescending(p => p.CreatedAt);

        return await PaginatePostsAsync(query, userId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<PostDto>>> SearchPostsAsync(string term, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var pattern = $"%{term.Trim()}%";
        var query = _db.Posts
            .AsNoTracking()
            .Include(p => p.Author).ThenInclude(a => a!.Profile)
            .Include(p => p.Media)
            .Where(p => p.Content != null && EF.Functions.ILike(p.Content, pattern) && p.Visibility == PostVisibility.Public)
            .OrderByDescending(p => p.CreatedAt);

        return await PaginatePostsAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    // ---- Private helpers ----

    private async Task<Result<PagedResult<PostDto>>> PaginatePostsAsync(
        IQueryable<Post> query,
        Guid? requestingUserId,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var totalCount = await query.CountAsync(cancellationToken);
        var posts = await query.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);

        var postIds = posts.Select(p => p.Id).ToList();
        if (postIds.Count == 0)
        {
            return Result<PagedResult<PostDto>>.Success(
                PagedResult<PostDto>.Create(new List<PostDto>(), totalCount, pageNumber, pageSize));
        }

        var likesCount = await _db.PostLikes
            .Where(l => postIds.Contains(l.PostId))
            .GroupBy(l => l.PostId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

        var commentsCount = await _db.Comments
            .Where(c => postIds.Contains(c.PostId) && c.ParentCommentId == null)
            .GroupBy(c => c.PostId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

        var likedPostIds = requestingUserId.HasValue
            ? (await _db.PostLikes
                .Where(l => postIds.Contains(l.PostId) && l.UserId == requestingUserId)
                .Select(l => l.PostId)
                .ToListAsync(cancellationToken)).ToHashSet()
            : new HashSet<Guid>();

        var savedPostIds = requestingUserId.HasValue
            ? (await _db.SavedPosts
                .Where(s => postIds.Contains(s.PostId) && s.UserId == requestingUserId)
                .Select(s => s.PostId)
                .ToListAsync(cancellationToken)).ToHashSet()
            : new HashSet<Guid>();

        var dtos = posts.Select(p => MapPost(p, requestingUserId,
            likesCount.GetValueOrDefault(p.Id),
            commentsCount.GetValueOrDefault(p.Id),
            likedPostIds.Contains(p.Id),
            savedPostIds.Contains(p.Id))).ToList();

        return Result<PagedResult<PostDto>>.Success(
            PagedResult<PostDto>.Create(dtos, totalCount, pageNumber, pageSize));
    }

    private async Task<PostDto> MapPostAsync(Post post, Guid? requestingUserId, CancellationToken cancellationToken)
    {
        var likesCount = await _db.PostLikes.CountAsync(l => l.PostId == post.Id, cancellationToken);
        var commentsCount = await _db.Comments.CountAsync(c => c.PostId == post.Id && c.ParentCommentId == null, cancellationToken);
        var isLiked = requestingUserId.HasValue && await _db.PostLikes.AnyAsync(l => l.PostId == post.Id && l.UserId == requestingUserId, cancellationToken);
        var isSaved = requestingUserId.HasValue && await _db.SavedPosts.AnyAsync(s => s.PostId == post.Id && s.UserId == requestingUserId, cancellationToken);
        return MapPost(post, requestingUserId, likesCount, commentsCount, isLiked, isSaved);
    }

    private static PostDto MapPost(Post post, Guid? requestingUserId, int likesCount, int commentsCount, bool isLiked, bool isSaved)
        => new(
            post.Id,
            post.AuthorId,
            post.Author!.Username,
            post.Author.Profile?.DisplayName,
            post.Author.Profile?.AvatarUrl,
            post.Content,
            post.Visibility,
            post.IsEdited,
            likesCount,
            commentsCount,
            isLiked,
            isSaved,
            requestingUserId == post.AuthorId,
            post.Media.OrderBy(m => m.OrderIndex).Select(m => new PostMediaDto(
                m.Id, m.Url, m.MediaType, m.OrderIndex, m.Width, m.Height, m.DurationSeconds
            )).ToList(),
            post.CreatedAt,
            post.UpdatedAt);
}

public class CommentService : ICommentService
{
    private readonly ApplicationDbContext _db;

    public CommentService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<Result<CommentDto>> CreateCommentAsync(Guid postId, Guid authorId, CreateCommentRequest request, CancellationToken cancellationToken = default)
    {
        if (!await _db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
            return Result<CommentDto>.Failure("Post not found.");

        if (request.ParentCommentId.HasValue)
        {
            var parentExists = await _db.Comments.AnyAsync(c => c.Id == request.ParentCommentId && c.PostId == postId, cancellationToken);
            if (!parentExists) return Result<CommentDto>.Failure("Parent comment not found.");
        }

        var comment = new Comment(postId, authorId, request.Content, request.ParentCommentId);
        _db.Comments.Add(comment);
        await _db.SaveChangesAsync(cancellationToken);

        return await GetCommentDtoAsync(comment.Id, authorId, cancellationToken);
    }

    public async Task<Result<CommentDto>> EditCommentAsync(Guid commentId, Guid requestingUserId, string content, CancellationToken cancellationToken = default)
    {
        var comment = await _db.Comments.FindAsync(new object[] { commentId }, cancellationToken);
        if (comment == null) return Result<CommentDto>.Failure("Comment not found.");
        if (comment.AuthorId != requestingUserId) return Result<CommentDto>.Failure("Not authorized.");

        comment.Edit(content);
        await _db.SaveChangesAsync(cancellationToken);
        return await GetCommentDtoAsync(comment.Id, requestingUserId, cancellationToken);
    }

    public async Task<Result> DeleteCommentAsync(Guid commentId, Guid requestingUserId, CancellationToken cancellationToken = default)
    {
        var comment = await _db.Comments.FindAsync(new object[] { commentId }, cancellationToken);
        if (comment == null) return Result.Failure("Comment not found.");
        if (comment.AuthorId != requestingUserId) return Result.Failure("Not authorized.");

        comment.SoftDelete();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> LikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (await _db.CommentLikes.AnyAsync(l => l.CommentId == commentId && l.UserId == userId, cancellationToken))
            return Result.Success();

        _db.CommentLikes.Add(new CommentLike(commentId, userId));
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> UnlikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default)
    {
        var like = await _db.CommentLikes.FirstOrDefaultAsync(l => l.CommentId == commentId && l.UserId == userId, cancellationToken);
        if (like == null) return Result.Success();

        _db.CommentLikes.Remove(like);
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<PagedResult<CommentDto>>> GetCommentsAsync(Guid postId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var query = _db.Comments
            .AsNoTracking()
            .Include(c => c.Author).ThenInclude(a => a!.Profile)
            .Where(c => c.PostId == postId && c.ParentCommentId == null)
            .OrderByDescending(c => c.CreatedAt);

        return await PaginateCommentsAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    public async Task<Result<PagedResult<CommentDto>>> GetRepliesAsync(Guid commentId, Guid? requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var query = _db.Comments
            .AsNoTracking()
            .Include(c => c.Author).ThenInclude(a => a!.Profile)
            .Where(c => c.ParentCommentId == commentId)
            .OrderBy(c => c.CreatedAt);

        return await PaginateCommentsAsync(query, requestingUserId, pageNumber, pageSize, cancellationToken);
    }

    private async Task<Result<CommentDto>> GetCommentDtoAsync(Guid commentId, Guid requestingUserId, CancellationToken cancellationToken)
    {
        var comment = await _db.Comments
            .AsNoTracking()
            .Include(c => c.Author).ThenInclude(a => a!.Profile)
            .FirstOrDefaultAsync(c => c.Id == commentId, cancellationToken);

        if (comment == null) return Result<CommentDto>.Failure("Comment not found.");
        var dto = await MapCommentAsync(comment, requestingUserId, cancellationToken);
        return Result<CommentDto>.Success(dto);
    }

    private async Task<Result<PagedResult<CommentDto>>> PaginateCommentsAsync(
        IQueryable<Comment> query,
        Guid? requestingUserId,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var totalCount = await query.CountAsync(cancellationToken);
        var comments = await query.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);

        var ids = comments.Select(c => c.Id).ToList();
        if (ids.Count == 0)
        {
            return Result<PagedResult<CommentDto>>.Success(
                PagedResult<CommentDto>.Create(new List<CommentDto>(), totalCount, pageNumber, pageSize));
        }

        var likeCounts = await _db.CommentLikes
            .Where(l => ids.Contains(l.CommentId))
            .GroupBy(l => l.CommentId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

        var replyCounts = await _db.Comments
            .Where(c => c.ParentCommentId != null && ids.Contains(c.ParentCommentId.Value))
            .GroupBy(c => c.ParentCommentId!.Value)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

        var likedIds = requestingUserId.HasValue
            ? (await _db.CommentLikes
                .Where(l => ids.Contains(l.CommentId) && l.UserId == requestingUserId)
                .Select(l => l.CommentId).ToListAsync(cancellationToken)).ToHashSet()
            : new HashSet<Guid>();

        var dtos = comments.Select(c => new CommentDto(
            c.Id, c.PostId, c.AuthorId,
            c.Author!.Username, c.Author.Profile?.DisplayName, c.Author.Profile?.AvatarUrl,
            c.Content, c.IsEdited,
            likeCounts.GetValueOrDefault(c.Id),
            likedIds.Contains(c.Id),
            requestingUserId == c.AuthorId,
            c.ParentCommentId,
            replyCounts.GetValueOrDefault(c.Id),
            c.CreatedAt, c.UpdatedAt)).ToList();

        return Result<PagedResult<CommentDto>>.Success(
            PagedResult<CommentDto>.Create(dtos, totalCount, pageNumber, pageSize));
    }

    private async Task<CommentDto> MapCommentAsync(Comment comment, Guid? requestingUserId, CancellationToken cancellationToken)
    {
        var likesCount = await _db.CommentLikes.CountAsync(l => l.CommentId == comment.Id, cancellationToken);
        var repliesCount = await _db.Comments.CountAsync(c => c.ParentCommentId == comment.Id, cancellationToken);
        var isLiked = requestingUserId.HasValue && await _db.CommentLikes.AnyAsync(l => l.CommentId == comment.Id && l.UserId == requestingUserId, cancellationToken);

        return new CommentDto(
            comment.Id, comment.PostId, comment.AuthorId,
            comment.Author!.Username, comment.Author.Profile?.DisplayName, comment.Author.Profile?.AvatarUrl,
            comment.Content, comment.IsEdited, likesCount, isLiked,
            requestingUserId == comment.AuthorId,
            comment.ParentCommentId, repliesCount,
            comment.CreatedAt, comment.UpdatedAt);
    }
}
