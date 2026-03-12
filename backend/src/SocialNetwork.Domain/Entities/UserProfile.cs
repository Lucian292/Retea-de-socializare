using SocialNetwork.Domain.Common;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Extended user profile data: bio, location, avatar, cover, etc.
/// Separated from User to keep the auth entity clean.
/// </summary>
public class UserProfile : BaseEntity
{
    private UserProfile() { } // EF Core

    public UserProfile(Guid userId)
    {
        UserId = userId;
    }

    public Guid UserId { get; private set; }
    public string? DisplayName { get; private set; }
    public string? Bio { get; private set; }
    public string? Location { get; private set; }
    public string? Website { get; private set; }
    public DateTime? BirthDate { get; private set; }
    public string? AvatarUrl { get; private set; }
    public string? CoverUrl { get; private set; }

    // Privacy
    public bool IsBirthDatePublic { get; private set; } = true;
    public bool IsEmailPublic { get; private set; } = false;

    // Navigation
    public User? User { get; private set; }

    public void Update(
        string? displayName,
        string? bio,
        string? location,
        string? website,
        DateTime? birthDate,
        bool isBirthDatePublic,
        bool isEmailPublic)
    {
        DisplayName = displayName?.Trim();
        Bio = bio?.Trim();
        Location = location?.Trim();
        Website = website?.Trim();
        BirthDate = birthDate;
        IsBirthDatePublic = isBirthDatePublic;
        IsEmailPublic = isEmailPublic;
    }

    public void SetAvatar(string? url) => AvatarUrl = url;
    public void SetCover(string? url) => CoverUrl = url;
}
