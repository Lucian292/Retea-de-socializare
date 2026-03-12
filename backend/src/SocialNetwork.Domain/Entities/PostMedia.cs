using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Media file attached to a post (image or video).
/// </summary>
public class PostMedia : BaseEntity
{
    private PostMedia() { }

    public PostMedia(Guid postId, string url, MediaType mediaType, int orderIndex = 0)
    {
        PostId = postId;
        Url = url;
        MediaType = mediaType;
        OrderIndex = orderIndex;
    }

    public Guid PostId { get; private set; }
    public string Url { get; private set; } = string.Empty;
    public MediaType MediaType { get; private set; }
    public int OrderIndex { get; private set; }

    // Optional metadata
    public string? MimeType { get; private set; }
    public long? FileSizeBytes { get; private set; }
    public int? Width { get; private set; }
    public int? Height { get; private set; }
    public int? DurationSeconds { get; private set; }

    public Post? Post { get; private set; }

    public void SetMetadata(string? mimeType, long? fileSizeBytes, int? width, int? height, int? durationSeconds)
    {
        MimeType = mimeType;
        FileSizeBytes = fileSizeBytes;
        Width = width;
        Height = height;
        DurationSeconds = durationSeconds;
    }
}
