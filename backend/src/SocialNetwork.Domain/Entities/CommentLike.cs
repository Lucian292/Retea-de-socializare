using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Like on a comment.
/// </summary>
public class CommentLike : BaseEntity
{
    private CommentLike() { }

    public CommentLike(Guid commentId, Guid userId)
    {
        CommentId = commentId;
        UserId = userId;
    }

    public Guid CommentId { get; private set; }
    public Guid UserId { get; private set; }

    public Comment? Comment { get; private set; }
    public User? User { get; private set; }
}
