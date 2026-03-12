using SocialNetwork.Domain.Interfaces;
using StackExchange.Redis;

namespace SocialNetwork.Infrastructure.Services;

public class RedisPresenceService : IPresenceService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly TimeSpan _onlineTtl = TimeSpan.FromMinutes(5);
    private const string OnlineKeyPrefix = "presence:online:";
    private const string LastSeenKeyPrefix = "presence:lastseen:";

    public RedisPresenceService(IConnectionMultiplexer redis)
    {
        _redis = redis;
    }

    public async Task SetUserOnlineAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        var ts = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
        await db.StringSetAsync($"{OnlineKeyPrefix}{userId}", "1", _onlineTtl);
        await db.StringSetAsync($"{LastSeenKeyPrefix}{userId}", ts, TimeSpan.FromDays(30));
    }

    public async Task SetUserOfflineAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        await db.KeyDeleteAsync($"{OnlineKeyPrefix}{userId}");
        await db.StringSetAsync($"{LastSeenKeyPrefix}{userId}",
            DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(),
            TimeSpan.FromDays(30));
    }

    public async Task<bool> IsUserOnlineAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        return await db.KeyExistsAsync($"{OnlineKeyPrefix}{userId}");
    }

    public async Task<DateTime?> GetLastSeenAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        var value = await db.StringGetAsync($"{LastSeenKeyPrefix}{userId}");
        if (!value.HasValue) return null;
        var unixTs = long.Parse(value!);
        return DateTimeOffset.FromUnixTimeSeconds(unixTs).UtcDateTime;
    }

    public async Task<IEnumerable<Guid>> GetOnlineUsersAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        var ids = userIds.ToList();
        var keys = ids.Select(id => (RedisKey)$"{OnlineKeyPrefix}{id}").ToArray();
        var results = await db.StringGetAsync(keys);
        var onlineIds = new List<Guid>();
        for (var i = 0; i < results.Length; i++)
        {
            if (results[i].HasValue) onlineIds.Add(ids[i]);
        }
        return onlineIds;
    }
}
