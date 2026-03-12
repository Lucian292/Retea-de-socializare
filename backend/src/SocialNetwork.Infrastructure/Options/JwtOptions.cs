namespace SocialNetwork.Infrastructure.Options;

public class JwtOptions
{
    public const string Section = "Jwt";

    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "SocialNetwork";
    public string Audience { get; set; } = "SocialNetworkApp";
    public int AccessTokenExpiryMinutes { get; set; } = 15;
    public int RefreshTokenExpiryDays { get; set; } = 7;
}
