using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Media attached to a story.
/// </summary>
public class StoryMedia : BaseEntity
{
    private StoryMedia() { }

    public StoryMedia(Guid storyId, string url, MediaType mediaType)
    {
        StoryId = storyId;
        Url = url;
        MediaType = mediaType;
    }

    public Guid StoryId { get; private set; }
    public string Url { get; private set; } = string.Empty;
    public MediaType MediaType { get; private set; }
    public string? MimeType { get; private set; }

    public Story? Story { get; private set; }
}
