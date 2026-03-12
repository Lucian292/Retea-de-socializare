using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Represents a follow relationship: Follower follows Followed.
/// Used for asymmetric social graph (Twitter/Instagram-style).
/// </summary>
public class Follow : BaseEntity
{
    private Follow() { }

    public Follow(Guid followerId, Guid followedId)
    {
        if (followerId == followedId)
            throw new InvalidOperationException("A user cannot follow themselves.");

        FollowerId = followerId;
        FollowedId = followedId;
    }

    public Guid FollowerId { get; private set; }
    public Guid FollowedId { get; private set; }

    public User? Follower { get; private set; }
    public User? Followed { get; private set; }
}
