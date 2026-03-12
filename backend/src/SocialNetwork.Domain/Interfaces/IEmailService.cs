namespace SocialNetwork.Domain.Interfaces;

/// <summary>
/// Email sending abstraction.
/// </summary>
public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string toName, string subject, string htmlBody, CancellationToken cancellationToken = default);
    Task SendEmailVerificationAsync(string toEmail, string toName, string verificationUrl, CancellationToken cancellationToken = default);
    Task SendPasswordResetAsync(string toEmail, string toName, string resetUrl, CancellationToken cancellationToken = default);
}
