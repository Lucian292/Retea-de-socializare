using Microsoft.EntityFrameworkCore;
using SocialNetwork.Application.Common;
using SocialNetwork.Application.Notifications.DTOs;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Domain.Enums;
using SocialNetwork.Infrastructure.Persistence;

namespace SocialNetwork.Infrastructure.Services;

public class NotificationService : INotificationService
{
    private readonly ApplicationDbContext _db;

    public NotificationService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<Result<PagedResult<NotificationDto>>> GetNotificationsAsync(
        Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var query = _db.Notifications
            .AsNoTracking()
            .Include(n => n.Actor).ThenInclude(a => a!.Profile)
            .Where(n => n.RecipientId == userId)
            .OrderByDescending(n => n.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        var notifications = await query
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var dtos = notifications.Select(n => new NotificationDto(
            n.Id, n.Type, n.Message,
            n.ActorId,
            n.Actor?.Username,
            n.Actor?.Profile?.AvatarUrl,
            n.ReferenceId,
            n.ReferenceType,
            n.IsRead,
            n.CreatedAt)).ToList();

        return Result<PagedResult<NotificationDto>>.Success(
            PagedResult<NotificationDto>.Create(dtos, totalCount, pageNumber, pageSize));
    }

    public async Task<Result<int>> GetUnreadCountAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var count = await _db.Notifications
            .CountAsync(n => n.RecipientId == userId && !n.IsRead
                          && n.Type != SocialNetwork.Domain.Enums.NotificationType.MessageReceived,
                        cancellationToken);
        return Result<int>.Success(count);
    }

    public async Task<Result> MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken cancellationToken = default)
    {
        var notification = await _db.Notifications.FindAsync(new object[] { notificationId }, cancellationToken);
        if (notification == null || notification.RecipientId != userId)
            return Result.Failure("Notification not found.");

        notification.MarkAsRead();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> MarkAllAsReadAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var notifications = await _db.Notifications
            .Where(n => n.RecipientId == userId && !n.IsRead)
            .ToListAsync(cancellationToken);

        foreach (var n in notifications) n.MarkAsRead();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task CreateNotificationAsync(
        Guid recipientId,
        NotificationType type,
        string message,
        Guid? actorId = null,
        Guid? referenceId = null,
        string? referenceType = null,
        CancellationToken cancellationToken = default)
    {
        // Don't notify yourself
        if (actorId == recipientId) return;

        var notification = new Notification(recipientId, type, message, actorId, referenceId, referenceType);
        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync(cancellationToken);
        
        // Note: Real-time SignalR push is handled by NotificationHub 
        // Frontend polls or connects via SignalR to receive notifications
    }
}
