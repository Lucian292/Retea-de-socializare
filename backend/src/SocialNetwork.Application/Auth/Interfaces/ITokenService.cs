using SocialNetwork.Domain.Entities;

namespace SocialNetwork.Application.Auth.Interfaces;

/// <summary>
/// JWT token generation service abstraction.
/// </summary>
public interface ITokenService
{
    string GenerateAccessToken(User user);
    string GenerateRefreshToken();
    Guid? GetUserIdFromAccessToken(string accessToken);
}
