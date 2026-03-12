using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.Domain.Interfaces;

namespace SocialNetwork.API.Hubs;

[Authorize]
public class PresenceHub : Hub
{
    private readonly IPresenceService _presenceService;

    public PresenceHub(IPresenceService presenceService)
    {
        _presenceService = presenceService;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await _presenceService.SetUserOnlineAsync(userId.Value);
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
            await Clients.All.SendAsync("PresenceChanged", userId.Value, true);
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await _presenceService.SetUserOfflineAsync(userId.Value);
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
            await Clients.All.SendAsync("PresenceChanged", userId.Value, false);
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task<bool> IsOnline(Guid userId)
    {
        return await _presenceService.IsUserOnlineAsync(userId);
    }

    public async Task<DateTime?> GetLastSeen(Guid userId)
    {
        return await _presenceService.GetLastSeenAsync(userId);
    }

    private Guid? GetCurrentUserId()
    {
        var claim = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
            ?? Context.User?.FindFirst("sub");

        return Guid.TryParse(claim?.Value, out var userId) ? userId : null;
    }
}
