using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Options;

namespace SocialNetwork.Infrastructure.Services;

/// <summary>
/// Preparation-only service for future SendGrid implementation.
/// TODO: Replace placeholder logic in SendEmailAsync with actual SendGrid API request handling.
/// </summary>
public class SendGridEmailService : IEmailService
{
    private readonly EmailOptions _options;
    private readonly ILogger<SendGridEmailService> _logger;

    public SendGridEmailService(IOptions<EmailOptions> options, ILogger<SendGridEmailService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public Task SendEmailAsync(string toEmail, string toName, string subject, string htmlBody, CancellationToken cancellationToken = default)
    {
        // Preparation-only behavior: keep app stable while exposing a clear continuation point.
        if (string.IsNullOrWhiteSpace(_options.SendGrid.ApiKey))
        {
            _logger.LogWarning(
                "SendGrid provider is selected but ApiKey is missing. Skipping email to {Email}: {Subject}",
                toEmail,
                subject);
            return Task.CompletedTask;
        }

        var payload = new
        {
            personalizations = new[]
            {
                new
                {
                    to = new[] { new { email = toEmail, name = toName } }
                }
            },
            from = new { email = _options.FromAddress, name = _options.FromName },
            subject,
            content = new[]
            {
                new { type = "text/html", value = htmlBody }
            },
            mail_settings = new
            {
                sandbox_mode = new
                {
                    enable = _options.SendGrid.SandboxMode
                }
            }
        };

        var payloadPreview = JsonSerializer.Serialize(payload);
        _logger.LogInformation(
            "SendGrid preparation active. Endpoint={Endpoint}, PayloadSize={PayloadSize}. TODO: implement HTTP POST in {Class}.{Method}",
            _options.SendGrid.Endpoint,
            payloadPreview.Length,
            nameof(SendGridEmailService),
            nameof(SendEmailAsync));

        return Task.CompletedTask;
    }

    public Task SendEmailVerificationAsync(string toEmail, string toName, string verificationUrl, CancellationToken cancellationToken = default)
    {
        var html = EmailTemplateBuilder.BuildEmailVerificationHtml(toName, verificationUrl);
        return SendEmailAsync(toEmail, toName, "Verify your email address", html, cancellationToken);
    }

    public Task SendPasswordResetAsync(string toEmail, string toName, string resetUrl, CancellationToken cancellationToken = default)
    {
        var html = EmailTemplateBuilder.BuildPasswordResetHtml(toName, resetUrl);
        return SendEmailAsync(toEmail, toName, "Reset your password", html, cancellationToken);
    }
}
