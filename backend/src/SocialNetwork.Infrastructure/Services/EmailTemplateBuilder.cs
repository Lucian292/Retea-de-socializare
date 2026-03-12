namespace SocialNetwork.Infrastructure.Services;

internal static class EmailTemplateBuilder
{
    public static string BuildEmailVerificationHtml(string toName, string verificationUrl)
    {
        return $"""
            <h2>Verify your email</h2>
            <p>Hi {toName}, please click the link below to verify your email address.</p>
            <a href="{verificationUrl}" style="padding:12px 24px;background:#4f46e5;color:white;text-decoration:none;border-radius:6px;">
                Verify Email
            </a>
            <p>This link expires in 24 hours.</p>
            """;
    }

    public static string BuildPasswordResetHtml(string toName, string resetUrl)
    {
        return $"""
            <h2>Reset your password</h2>
            <p>Hi {toName}, click the link below to reset your password.</p>
            <a href="{resetUrl}" style="padding:12px 24px;background:#4f46e5;color:white;text-decoration:none;border-radius:6px;">
                Reset Password
            </a>
            <p>This link expires in 1 hour. If you did not request this, ignore this email.</p>
            """;
    }
}
