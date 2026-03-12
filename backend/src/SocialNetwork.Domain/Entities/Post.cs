using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// A user post — text and/or media content published to the feed.
/// </summary>
public class Post : AuditableEntity
{
    private Post() { }

    public Post(Guid authorId, string? content, PostVisibility visibility = PostVisibility.Public)
    {
        AuthorId = authorId;
        Content = content?.Trim();
        Visibility = visibility;
    }

    public Guid AuthorId { get; private set; }
    public string? Content { get; private set; }
    public PostVisibility Visibility { get; private set; }
    public bool IsEdited { get; private set; }

    // Navigation
    public User? Author { get; private set; }
    public ICollection<PostMedia> Media { get; private set; } = new List<PostMedia>();
    public ICollection<PostLike> Likes { get; private set; } = new List<PostLike>();
    public ICollection<Comment> Comments { get; private set; } = new List<Comment>();
    public ICollection<SavedPost> SavedBy { get; private set; } = new List<SavedPost>();

    public void Edit(string? content, PostVisibility visibility)
    {
        Content = content?.Trim();
        Visibility = visibility;
        IsEdited = true;
        SetUpdatedAt();
    }
}
