using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// A conversation (DM thread) between two or more participants.
/// </summary>
public class Conversation : BaseEntity
{
    private Conversation() { }

    public Conversation(bool isGroup = false, string? groupName = null)
    {
        IsGroup = isGroup;
        GroupName = groupName?.Trim();
    }

    public bool IsGroup { get; private set; }
    public string? GroupName { get; private set; }
    public string? GroupAvatarUrl { get; private set; }
    public DateTime? LastMessageAt { get; private set; }

    public ICollection<ConversationParticipant> Participants { get; private set; } = new List<ConversationParticipant>();
    public ICollection<Message> Messages { get; private set; } = new List<Message>();

    public void UpdateLastMessageAt()
    {
        LastMessageAt = DateTime.UtcNow;
    }
}
