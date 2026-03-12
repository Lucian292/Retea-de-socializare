using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Post saved by a user for later reading.
/// </summary>
public class SavedPost : BaseEntity
{
    private SavedPost() { }

    public SavedPost(Guid userId, Guid postId)
    {
        UserId = userId;
        PostId = postId;
    }

    public Guid UserId { get; private set; }
    public Guid PostId { get; private set; }

    public User? User { get; private set; }
    public Post? Post { get; private set; }
}
