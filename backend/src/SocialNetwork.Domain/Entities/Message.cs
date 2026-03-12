using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// A direct message within a conversation.
/// </summary>
public class Message : AuditableEntity
{
    private Message() { }

    public Message(Guid conversationId, Guid senderId, string content)
    {
        ConversationId = conversationId;
        SenderId = senderId;
        Content = content.Trim();
    }

    public Guid ConversationId { get; private set; }
    public Guid SenderId { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public string? MediaUrl { get; private set; }
    public bool IsEdited { get; private set; }
    public bool IsRead { get; private set; }
    public DateTime? ReadAt { get; private set; }

    public Conversation? Conversation { get; private set; }
    public User? Sender { get; private set; }

    public void Edit(string content)
    {
        Content = content.Trim();
        IsEdited = true;
        SetUpdatedAt();
    }

    public void MarkAsRead()
    {
        IsRead = true;
        ReadAt = DateTime.UtcNow;
    }

    public void SetMedia(string? mediaUrl) => MediaUrl = mediaUrl;
}
