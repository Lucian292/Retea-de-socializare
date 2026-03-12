using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// In-app notification sent to a user.
/// </summary>
public class Notification : BaseEntity
{
    private Notification() { }

    public Notification(
        Guid recipientId,
        NotificationType type,
        string message,
        Guid? actorId = null,
        Guid? referenceId = null,
        string? referenceType = null)
    {
        RecipientId = recipientId;
        Type = type;
        Message = message;
        ActorId = actorId;
        ReferenceId = referenceId;
        ReferenceType = referenceType;
    }

    public Guid RecipientId { get; private set; }
    public Guid? ActorId { get; private set; }          // User who triggered it
    public NotificationType Type { get; private set; }
    public string Message { get; private set; } = string.Empty;
    public Guid? ReferenceId { get; private set; }      // PostId, CommentId, etc.
    public string? ReferenceType { get; private set; }  // "Post", "Comment", etc.
    public bool IsRead { get; private set; }
    public DateTime? ReadAt { get; private set; }

    public User? Recipient { get; private set; }
    public User? Actor { get; private set; }

    public void MarkAsRead()
    {
        IsRead = true;
        ReadAt = DateTime.UtcNow;
    }
}
