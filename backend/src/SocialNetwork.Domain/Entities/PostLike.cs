using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Like on a post. One per user per post.
/// </summary>
public class PostLike : BaseEntity
{
    private PostLike() { }

    public PostLike(Guid postId, Guid userId)
    {
        PostId = postId;
        UserId = userId;
    }

    public Guid PostId { get; private set; }
    public Guid UserId { get; private set; }

    public Post? Post { get; private set; }
    public User? User { get; private set; }
}
