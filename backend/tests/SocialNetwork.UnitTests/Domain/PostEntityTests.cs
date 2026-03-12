using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.UnitTests.Domain;

public class PostEntityTests
{
    [Fact]
    public void Constructor_ShouldTrimContentAndSetVisibility()
    {
        var authorId = Guid.NewGuid();

        var post = new Post(authorId, "  hello world  ", PostVisibility.FriendsOnly);

        Assert.Equal(authorId, post.AuthorId);
        Assert.Equal("hello world", post.Content);
        Assert.Equal(PostVisibility.FriendsOnly, post.Visibility);
        Assert.False(post.IsEdited);
    }

    [Fact]
    public void Edit_ShouldUpdateContentVisibilityAndEditedFlag()
    {
        var post = new Post(Guid.NewGuid(), "initial", PostVisibility.Public);

        post.Edit("  updated  ", PostVisibility.OnlyMe);

        Assert.Equal("updated", post.Content);
        Assert.Equal(PostVisibility.OnlyMe, post.Visibility);
        Assert.True(post.IsEdited);
        Assert.NotNull(post.UpdatedAt);
    }
}
