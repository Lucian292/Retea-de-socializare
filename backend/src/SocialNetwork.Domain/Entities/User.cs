using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// Core user entity. Holds authentication and identity data only.
/// Profile data lives in UserProfile.
/// </summary>
public class User : AuditableEntity
{
    private User() { } // EF Core constructor

    public User(string username, string email, string passwordHash)
    {
        Username = username.Trim().ToLowerInvariant();
        Email = email.Trim().ToLowerInvariant();
        PasswordHash = passwordHash;
        Role = UserRole.User;
        IsEmailVerified = false;
        IsActive = true;
    }

    public string Username { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public UserRole Role { get; private set; }
    public bool IsEmailVerified { get; private set; }
    public bool IsActive { get; private set; }
    public string? EmailVerificationToken { get; private set; }
    public DateTime? EmailVerificationTokenExpiry { get; private set; }
    public string? PasswordResetToken { get; private set; }
    public DateTime? PasswordResetTokenExpiry { get; private set; }
    public DateTime? LastSeenAt { get; private set; }

    // Navigation
    public UserProfile? Profile { get; private set; }
    public ICollection<RefreshToken> RefreshTokens { get; private set; } = new List<RefreshToken>();
    public ICollection<Follow> Followers { get; private set; } = new List<Follow>();
    public ICollection<Follow> Following { get; private set; } = new List<Follow>();
    public ICollection<Post> Posts { get; private set; } = new List<Post>();
    public ICollection<Notification> Notifications { get; private set; } = new List<Notification>();
    public ICollection<SavedPost> SavedPosts { get; private set; } = new List<SavedPost>();
    public ICollection<BlockedUser> BlockedUsers { get; private set; } = new List<BlockedUser>();

    // Domain methods
    public void UpdatePassword(string newHash)
    {
        PasswordHash = newHash;
        PasswordResetToken = null;
        PasswordResetTokenExpiry = null;
        SetUpdatedAt();
    }

    public void SetEmailVerificationToken(string token, DateTime expiry)
    {
        EmailVerificationToken = token;
        EmailVerificationTokenExpiry = expiry;
    }

    public void VerifyEmail()
    {
        IsEmailVerified = true;
        EmailVerificationToken = null;
        EmailVerificationTokenExpiry = null;
        SetUpdatedAt();
    }

    public void SetPasswordResetToken(string token, DateTime expiry)
    {
        PasswordResetToken = token;
        PasswordResetTokenExpiry = expiry;
    }

    public void PromoteToModerator()
    {
        Role = UserRole.Moderator;
        SetUpdatedAt();
    }

    public void PromoteToAdmin()
    {
        Role = UserRole.Admin;
        SetUpdatedAt();
    }

    public void DemoteToUser()
    {
        Role = UserRole.User;
        SetUpdatedAt();
    }

    public void Deactivate()
    {
        IsActive = false;
        SetUpdatedAt();
    }

    public void Activate()
    {
        IsActive = true;
        SetUpdatedAt();
    }

    public void UpdateLastSeen()
    {
        LastSeenAt = DateTime.UtcNow;
    }
}
