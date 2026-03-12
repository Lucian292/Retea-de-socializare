using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace SocialNetwork.API.Hubs;

[Authorize]
public class NotificationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
            // Notify client that connection is established
            await Clients.Caller.SendAsync("Connected", "You are connected to notifications");
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
        }

        await base.OnDisconnectedAsync(exception);
    }

    // Helper method to extract user ID from claims
    private Guid? GetCurrentUserId()
    {
        var claim = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
            ?? Context.User?.FindFirst("sub");

        return Guid.TryParse(claim?.Value, out var userId) ? userId : null;
    }
}
