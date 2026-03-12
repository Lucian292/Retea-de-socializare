using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Comment on a post or reply to another comment.
/// Supports a single level of nesting (replies to comments).
/// </summary>
public class Comment : AuditableEntity
{
    private Comment() { }

    public Comment(Guid postId, Guid authorId, string content, Guid? parentCommentId = null)
    {
        PostId = postId;
        AuthorId = authorId;
        Content = content.Trim();
        ParentCommentId = parentCommentId;
    }

    public Guid PostId { get; private set; }
    public Guid AuthorId { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public Guid? ParentCommentId { get; private set; }
    public bool IsEdited { get; private set; }

    public Post? Post { get; private set; }
    public User? Author { get; private set; }
    public Comment? ParentComment { get; private set; }
    public ICollection<Comment> Replies { get; private set; } = new List<Comment>();
    public ICollection<CommentLike> Likes { get; private set; } = new List<CommentLike>();

    public void Edit(string content)
    {
        Content = content.Trim();
        IsEdited = true;
        SetUpdatedAt();
    }
}
