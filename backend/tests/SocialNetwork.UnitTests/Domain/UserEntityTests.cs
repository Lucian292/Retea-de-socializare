using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.UnitTests.Domain;

public class UserEntityTests
{
    [Fact]
    public void Constructor_ShouldNormalizeIdentityAndSetDefaults()
    {
        var user = new User("  Alice.User  ", "  Alice@Example.com ", "hash-value");

        Assert.Equal("alice.user", user.Username);
        Assert.Equal("alice@example.com", user.Email);
        Assert.Equal(UserRole.User, user.Role);
        Assert.True(user.IsActive);
        Assert.False(user.IsEmailVerified);
    }

    [Fact]
    public void UpdatePassword_ShouldReplaceHashAndClearResetTokenData()
    {
        var user = new User("alice", "alice@example.com", "old-hash");
        user.SetPasswordResetToken("reset-token", DateTime.UtcNow.AddHours(1));

        user.UpdatePassword("new-hash");

        Assert.Equal("new-hash", user.PasswordHash);
        Assert.Null(user.PasswordResetToken);
        Assert.Null(user.PasswordResetTokenExpiry);
    }

    [Fact]
    public void PromoteAndDemote_ShouldUpdateRoleCorrectly()
    {
        var user = new User("alice", "alice@example.com", "hash");

        user.PromoteToModerator();
        Assert.Equal(UserRole.Moderator, user.Role);

        user.PromoteToAdmin();
        Assert.Equal(UserRole.Admin, user.Role);

        user.DemoteToUser();
        Assert.Equal(UserRole.User, user.Role);
    }
}
