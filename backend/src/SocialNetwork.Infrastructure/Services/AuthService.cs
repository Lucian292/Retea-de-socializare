using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using SocialNetwork.Application.Auth.DTOs;
using SocialNetwork.Application.Auth.Interfaces;
using SocialNetwork.Application.Common;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Options;
using SocialNetwork.Infrastructure.Persistence;

namespace SocialNetwork.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly ApplicationDbContext _db;
    private readonly ITokenService _tokenService;
    private readonly IEmailService _emailService;
    private readonly JwtOptions _jwtOptions;
    private readonly string _frontendUrl;

    public AuthService(
        ApplicationDbContext db,
        ITokenService tokenService,
        IEmailService emailService,
        IOptions<JwtOptions> jwtOptions,
        IConfiguration configuration)
    {
        _db = db;
        _tokenService = tokenService;
        _emailService = emailService;
        _jwtOptions = jwtOptions.Value;
        _frontendUrl = configuration["FrontendUrl"] ?? "http://localhost:3000";
    }

    public async Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Password != request.ConfirmPassword)
            return Result<AuthResponse>.Failure("Passwords do not match.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var normalizedUsername = request.Username.Trim().ToLowerInvariant();

        if (await _db.Users.AnyAsync(u => u.Email == normalizedEmail, cancellationToken))
            return Result<AuthResponse>.Failure("Email is already in use.");

        if (await _db.Users.AnyAsync(u => u.Username == normalizedUsername, cancellationToken))
            return Result<AuthResponse>.Failure("Username is already taken.");

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        var user = new User(request.Username, request.Email, passwordHash);
        var profile = new UserProfile(user.Id);

        // Set email verification token BEFORE SaveChanges to avoid concurrent DbContext access
        var verificationToken = Convert.ToBase64String(Guid.NewGuid().ToByteArray())
            .TrimEnd('=').Replace('+', '-').Replace('/', '_');
        user.SetEmailVerificationToken(verificationToken, DateTime.UtcNow.AddHours(24));

        _db.Users.Add(user);
        _db.UserProfiles.Add(profile);
        await _db.SaveChangesAsync(cancellationToken);

        // Fire and forget ONLY the email send — no further DB operations
        var verifyUrl = $"{_frontendUrl}/verify-email?token={Uri.EscapeDataString(verificationToken)}&email={Uri.EscapeDataString(user.Email)}";
        _ = _emailService.SendEmailVerificationAsync(user.Email, user.Username, verifyUrl, CancellationToken.None);

        return await BuildAuthResponseAsync(user, null, cancellationToken);
    }

    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request, string? ipAddress = null, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user = await _db.Users
            .Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Result<AuthResponse>.Failure("Invalid email or password.");

        if (!user.IsActive)
            return Result<AuthResponse>.Failure("Account has been deactivated.");

        user.UpdateLastSeen();
        await _db.SaveChangesAsync(cancellationToken);

        return await BuildAuthResponseAsync(user, ipAddress, cancellationToken);
    }

    public async Task<Result<AuthResponse>> RefreshTokenAsync(string refreshToken, string? ipAddress = null, CancellationToken cancellationToken = default)
    {
        var token = await _db.RefreshTokens
            .Include(t => t.User)
            .ThenInclude(u => u!.Profile)
            .FirstOrDefaultAsync(t => t.Token == refreshToken, cancellationToken);

        if (token == null || !token.IsActive)
            return Result<AuthResponse>.Failure("Invalid or expired refresh token.");

        // Rotate the refresh token
        var newRefreshToken = _tokenService.GenerateRefreshToken();
        var newToken = new RefreshToken(
            token.UserId,
            newRefreshToken,
            DateTime.UtcNow.AddDays(_jwtOptions.RefreshTokenExpiryDays),
            ipAddress);

        token.Revoke(ipAddress, newRefreshToken);
        _db.RefreshTokens.Add(newToken);
        await _db.SaveChangesAsync(cancellationToken);

        var accessToken = _tokenService.GenerateAccessToken(token.User!);
        var userDto = MapToUserDto(token.User!);

        return Result<AuthResponse>.Success(new AuthResponse(
            accessToken,
            newRefreshToken,
            DateTime.UtcNow.AddMinutes(_jwtOptions.AccessTokenExpiryMinutes),
            userDto));
    }

    public async Task<Result> LogoutAsync(string refreshToken, string? ipAddress = null, CancellationToken cancellationToken = default)
    {
        var token = await _db.RefreshTokens
            .FirstOrDefaultAsync(t => t.Token == refreshToken, cancellationToken);

        if (token == null) return Result.Success(); // Idempotent

        if (token.IsActive)
        {
            token.Revoke(ipAddress);
            await _db.SaveChangesAsync(cancellationToken);
        }

        return Result.Success();
    }

    public async Task<Result> ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken cancellationToken = default)
    {
        if (request.NewPassword != request.ConfirmNewPassword)
            return Result.Failure("Passwords do not match.");

        var user = await _db.Users.FindAsync(new object[] { userId }, cancellationToken);
        if (user == null) return Result.Failure("User not found.");

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            return Result.Failure("Current password is incorrect.");

        var newHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        user.UpdatePassword(newHash);

        // Revoke all existing refresh tokens on password change
        var tokens = await _db.RefreshTokens
            .Where(t => t.UserId == userId && !t.IsRevoked)
            .ToListAsync(cancellationToken);
        foreach (var t in tokens) t.Revoke();

        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        // Always succeed to prevent email enumeration
        if (user == null) return Result.Success();

        var token = Convert.ToBase64String(Guid.NewGuid().ToByteArray()).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        user.SetPasswordResetToken(token, DateTime.UtcNow.AddHours(1));
        await _db.SaveChangesAsync(cancellationToken);

        var resetUrl = $"{_frontendUrl}/reset-password?token={Uri.EscapeDataString(token)}&email={Uri.EscapeDataString(user.Email)}";
        await _emailService.SendPasswordResetAsync(user.Email, user.Username, resetUrl, cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default)
    {
        if (request.NewPassword != request.ConfirmNewPassword)
            return Result.Failure("Passwords do not match.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user == null || user.PasswordResetToken != request.Token)
            return Result.Failure("Invalid or expired reset token.");

        if (user.PasswordResetTokenExpiry == null || user.PasswordResetTokenExpiry < DateTime.UtcNow)
            return Result.Failure("Reset token has expired.");

        var newHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        user.UpdatePassword(newHash);
        await _db.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> VerifyEmailAsync(string token, CancellationToken cancellationToken = default)
    {
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.EmailVerificationToken == token, cancellationToken);

        if (user == null) return Result.Failure("Invalid verification token.");
        if (user.EmailVerificationTokenExpiry < DateTime.UtcNow)
            return Result.Failure("Verification token has expired.");

        user.VerifyEmail();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    // ---- Private helpers ----

    private async Task<Result<AuthResponse>> BuildAuthResponseAsync(User user, string? ipAddress, CancellationToken cancellationToken)
    {
        var accessToken = _tokenService.GenerateAccessToken(user);
        var refreshTokenStr = _tokenService.GenerateRefreshToken();
        var refreshToken = new RefreshToken(
            user.Id,
            refreshTokenStr,
            DateTime.UtcNow.AddDays(_jwtOptions.RefreshTokenExpiryDays),
            ipAddress);

        _db.RefreshTokens.Add(refreshToken);
        await _db.SaveChangesAsync(cancellationToken);

        var userDto = MapToUserDto(user);
        return Result<AuthResponse>.Success(new AuthResponse(
            accessToken,
            refreshTokenStr,
            DateTime.UtcNow.AddMinutes(_jwtOptions.AccessTokenExpiryMinutes),
            userDto));
    }


    private static UserAuthDto MapToUserDto(User user) => new(
        user.Id,
        user.Username,
        user.Email,
        user.Role.ToString(),
        user.Profile?.AvatarUrl,
        user.Profile?.DisplayName);
}
