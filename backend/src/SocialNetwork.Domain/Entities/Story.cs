using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// A story — ephemeral content that expires after 24 hours.
/// </summary>
public class Story : AuditableEntity
{
    private Story() { }

    public Story(Guid authorId, string? text = null)
    {
        AuthorId = authorId;
        Text = text?.Trim();
        ExpiresAt = DateTime.UtcNow.AddHours(24);
    }

    public Guid AuthorId { get; private set; }
    public string? Text { get; private set; }
    public DateTime ExpiresAt { get; private set; }

    public bool IsExpired => DateTime.UtcNow >= ExpiresAt;

    public User? Author { get; private set; }
    public ICollection<StoryMedia> Media { get; private set; } = new List<StoryMedia>();
    public ICollection<StoryView> Views { get; private set; } = new List<StoryView>();
}
