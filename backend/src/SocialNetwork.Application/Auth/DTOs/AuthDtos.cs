namespace SocialNetwork.Application.Auth.DTOs;

public record RegisterRequest(
    string Username,
    string Email,
    string Password,
    string ConfirmPassword);

public record LoginRequest(
    string Email,
    string Password);

public record RefreshTokenRequest(
    string RefreshToken);

public record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword,
    string ConfirmNewPassword);

public record ForgotPasswordRequest(string Email);

public record ResetPasswordRequest(
    string Email,
    string Token,
    string NewPassword,
    string ConfirmNewPassword);

public record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime AccessTokenExpiry,
    UserAuthDto User);

public record UserAuthDto(
    Guid Id,
    string Username,
    string Email,
    string Role,
    string? AvatarUrl,
    string? DisplayName);
