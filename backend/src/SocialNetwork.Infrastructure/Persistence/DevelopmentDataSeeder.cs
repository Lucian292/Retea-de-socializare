using Microsoft.EntityFrameworkCore;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Infrastructure.Persistence;

public static class DevelopmentDataSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db, CancellationToken cancellationToken = default)
    {
        if (await db.Users.AnyAsync(cancellationToken))
            return;

        var alice = new User("alice", "alice@example.com", BCrypt.Net.BCrypt.HashPassword("Passw0rd!"));
        alice.VerifyEmail();

        var bob = new User("bob", "bob@example.com", BCrypt.Net.BCrypt.HashPassword("Passw0rd!"));
        bob.VerifyEmail();

        var aliceProfile = new UserProfile(alice.Id);
        aliceProfile.Update(
            displayName: "Alice Johnson",
            bio: "Building social products and sharing architecture insights.",
            location: "Cluj-Napoca, Romania",
            website: "https://example.com/alice",
            birthDate: new DateTime(1996, 4, 11),
            isBirthDatePublic: true,
            isEmailPublic: false);

        var bobProfile = new UserProfile(bob.Id);
        bobProfile.Update(
            displayName: "Bob Martin",
            bio: "Backend engineer. APIs, data, and clean modular systems.",
            location: "Bucharest, Romania",
            website: "https://example.com/bob",
            birthDate: new DateTime(1994, 9, 28),
            isBirthDatePublic: true,
            isEmailPublic: false);

        var follow = new Follow(bob.Id, alice.Id);

        var alicePost = new Post(alice.Id, "Welcome to the platform. This is a seeded dev post.", PostVisibility.Public);
        var bobPost = new Post(bob.Id, "Second sample post for local development and UI testing.", PostVisibility.Public);

        db.Users.AddRange(alice, bob);
        db.UserProfiles.AddRange(aliceProfile, bobProfile);
        db.Follows.Add(follow);
        db.Posts.AddRange(alicePost, bobPost);

        await db.SaveChangesAsync(cancellationToken);
    }
}
