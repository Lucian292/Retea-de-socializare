using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Represents a user being blocked by another user.
/// Blocked user cannot see the blocker's content or interact with them.
/// </summary>
public class BlockedUser : BaseEntity
{
    private BlockedUser() { }

    public BlockedUser(Guid blockerId, Guid blockedId)
    {
        if (blockerId == blockedId)
            throw new InvalidOperationException("A user cannot block themselves.");

        BlockerId = blockerId;
        BlockedId = blockedId;
    }

    public Guid BlockerId { get; private set; }
    public Guid BlockedId { get; private set; }

    public User? Blocker { get; private set; }
    public User? Blocked { get; private set; }
}
