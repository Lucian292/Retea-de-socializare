using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SocialNetwork.API;
using SocialNetwork.Application.Auth.DTOs;
using SocialNetwork.Application.Auth.Interfaces;
using SocialNetwork.Application.Common;

namespace SocialNetwork.IntegrationTests.Auth;

public class AuthLoginFlowTests : IClassFixture<AuthApiFactory>
{
    private readonly HttpClient _client;

    public AuthLoginFlowTests(AuthApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Login_WithValidRequest_ShouldReturnAuthPayload()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("john@example.com", "Passw0rd!"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var payload = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(payload);
        Assert.False(string.IsNullOrWhiteSpace(payload.AccessToken));
        Assert.False(string.IsNullOrWhiteSpace(payload.RefreshToken));
        Assert.Equal("john", payload.User.Username);
    }

    [Fact]
    public async Task Login_WithInvalidModel_ShouldReturnBadRequest()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("", "123"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_WithValidRequest_ShouldReturnAuthPayload()
    {
        var request = new RegisterRequest("newuser", "newuser@example.com", "Passw0rd!", "Passw0rd!");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/register", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var payload = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(payload);
        Assert.Equal("newuser", payload.User.Username);
        Assert.Equal("newuser@example.com", payload.User.Email);
    }

    [Fact]
    public async Task Refresh_WithValidRequest_ShouldReturnAuthPayload()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/refresh", new RefreshTokenRequest("test-refresh-token"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var payload = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(payload);
        Assert.False(string.IsNullOrWhiteSpace(payload.AccessToken));
    }

    [Fact]
    public async Task Logout_WithValidRequest_ShouldReturnOk()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/logout", new RefreshTokenRequest("test-refresh-token"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task ForgotPassword_ShouldReturnGenericSuccessMessage()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/forgot-password", new ForgotPasswordRequest("john@example.com"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var contentStream = await response.Content.ReadAsStreamAsync();
        using var json = await JsonDocument.ParseAsync(contentStream);
        Assert.True(json.RootElement.TryGetProperty("message", out var message));
        Assert.False(string.IsNullOrWhiteSpace(message.GetString()));
    }

    [Fact]
    public async Task VerifyEmail_WithToken_ShouldReturnOk()
    {
        var response = await _client.GetAsync("/api/v1/auth/verify-email?token=test-token");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}

public class AuthApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IAuthService>();
            services.AddSingleton<IAuthService, FakeAuthService>();
        });
    }
}

internal sealed class FakeAuthService : IAuthService
{
    public Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
        => Task.FromResult(Result<AuthResponse>.Success(BuildResponse(request.Username, request.Email)));

    public Task<Result<AuthResponse>> LoginAsync(LoginRequest request, string? ipAddress = null, CancellationToken cancellationToken = default)
        => Task.FromResult(Result<AuthResponse>.Success(BuildResponse("john", request.Email)));

    public Task<Result<AuthResponse>> RefreshTokenAsync(string refreshToken, string? ipAddress = null, CancellationToken cancellationToken = default)
        => Task.FromResult(Result<AuthResponse>.Success(BuildResponse("john", "john@example.com")));

    public Task<Result> LogoutAsync(string refreshToken, string? ipAddress = null, CancellationToken cancellationToken = default)
        => Task.FromResult(Result.Success());

    public Task<Result> ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken cancellationToken = default)
        => Task.FromResult(Result.Success());

    public Task<Result> ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken cancellationToken = default)
        => Task.FromResult(Result.Success());

    public Task<Result> ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default)
        => Task.FromResult(Result.Success());

    public Task<Result> VerifyEmailAsync(string token, CancellationToken cancellationToken = default)
        => Task.FromResult(Result.Success());

    private static AuthResponse BuildResponse(string username, string email)
    {
        return new AuthResponse(
            AccessToken: "test-access-token",
            RefreshToken: "test-refresh-token",
            AccessTokenExpiry: DateTime.UtcNow.AddMinutes(15),
            User: new UserAuthDto(
                Id: Guid.NewGuid(),
                Username: username,
                Email: string.IsNullOrWhiteSpace(email) ? "john@example.com" : email,
                Role: "User",
                AvatarUrl: null,
                DisplayName: "John"));
    }
}
