namespace SocialNetwork.Infrastructure.Options;

public class EmailOptions
{
    public const string Section = "Email";

    // Supported values: "Smtp" (default) or "SendGrid".
    public string Provider { get; set; } = "Smtp";

    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = "SocialNetwork";
    public bool UseSsl { get; set; } = true;

    // Preparation section for future SendGrid implementation.
    public SendGridEmailOptions SendGrid { get; set; } = new();
}

public class SendGridEmailOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string Endpoint { get; set; } = "https://api.sendgrid.com/v3/mail/send";
    public bool SandboxMode { get; set; }
}
