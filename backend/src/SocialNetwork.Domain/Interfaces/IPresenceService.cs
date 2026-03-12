namespace SocialNetwork.Domain.Interfaces;

/// <summary>
/// Online presence and activity tracking abstraction (backed by Redis).
/// </summary>
public interface IPresenceService
{
    Task SetUserOnlineAsync(Guid userId, CancellationToken cancellationToken = default);
    Task SetUserOfflineAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<bool> IsUserOnlineAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<DateTime?> GetLastSeenAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<IEnumerable<Guid>> GetOnlineUsersAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default);
}
