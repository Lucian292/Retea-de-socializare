using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Tracks who has viewed a story.
/// </summary>
public class StoryView : BaseEntity
{
    private StoryView() { }

    public StoryView(Guid storyId, Guid viewerId)
    {
        StoryId = storyId;
        ViewerId = viewerId;
    }

    public Guid StoryId { get; private set; }
    public Guid ViewerId { get; private set; }

    public Story? Story { get; private set; }
    public User? Viewer { get; private set; }
}
