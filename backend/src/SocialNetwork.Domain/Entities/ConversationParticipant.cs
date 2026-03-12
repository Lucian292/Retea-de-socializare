using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Participant in a conversation (DM or group chat).
/// </summary>
public class ConversationParticipant : BaseEntity
{
    private ConversationParticipant() { }

    public ConversationParticipant(Guid conversationId, Guid userId)
    {
        ConversationId = conversationId;
        UserId = userId;
    }

    public Guid ConversationId { get; private set; }
    public Guid UserId { get; private set; }
    public DateTime? LastReadAt { get; private set; }
    public bool IsAdmin { get; private set; }

    public Conversation? Conversation { get; private set; }
    public User? User { get; private set; }

    public void MarkAsRead()
    {
        LastReadAt = DateTime.UtcNow;
    }

    public void SetAdmin(bool isAdmin) => IsAdmin = isAdmin;
}
