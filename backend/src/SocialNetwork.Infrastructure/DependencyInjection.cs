using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SocialNetwork.Application.Auth.Interfaces;
using SocialNetwork.Application.Messaging.Interfaces;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Application.Posts.Interfaces;
using SocialNetwork.Application.Stories.Interfaces;
using SocialNetwork.Application.Users.Interfaces;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Options;
using SocialNetwork.Infrastructure.Persistence;
using SocialNetwork.Infrastructure.Services;
using StackExchange.Redis;

namespace SocialNetwork.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        // Database
        services.AddDbContextPool<ApplicationDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("DefaultConnection"),
                npgsqlOptions => npgsqlOptions
                    .MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName)
                    .EnableRetryOnFailure(5, TimeSpan.FromSeconds(10), null)));

        // Options
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.Section));
        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.Section));
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.Section));

        // Redis
        var redisConnectionString = configuration["Redis:ConnectionString"] ?? "localhost:6379";
        services.AddSingleton<IConnectionMultiplexer>(
            ConnectionMultiplexer.Connect(redisConnectionString));

        // File Storage (Local or S3 based on config)
        var storageProvider = configuration["Storage:Provider"] ?? "Local";
        if (storageProvider.Equals("S3", StringComparison.OrdinalIgnoreCase))
            services.AddScoped<IFileStorageService, S3FileStorageService>();
        else
            services.AddScoped<IFileStorageService, LocalFileStorageService>();

        // Core Services
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IPostService, PostService>();
        services.AddScoped<ICommentService, CommentService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IMessagingService, MessagingService>();
        services.AddScoped<IStoryService, StoryService>();

        var emailProvider = configuration["Email:Provider"] ?? "Smtp";
        if (emailProvider.Equals("SendGrid", StringComparison.OrdinalIgnoreCase))
            services.AddScoped<IEmailService, SendGridEmailService>();
        else
            services.AddScoped<IEmailService, SmtpEmailService>();

        services.AddScoped<IPresenceService, RedisPresenceService>();

        return services;
    }
}
