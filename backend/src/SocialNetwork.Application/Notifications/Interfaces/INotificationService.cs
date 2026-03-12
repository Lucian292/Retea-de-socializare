using SocialNetwork.Application.Common;
using SocialNetwork.Application.Notifications.DTOs;

namespace SocialNetwork.Application.Notifications.Interfaces;

public interface INotificationService
{
    Task<Result<PagedResult<NotificationDto>>> GetNotificationsAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<int>> GetUnreadCountAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result> MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> MarkAllAsReadAsync(Guid userId, CancellationToken cancellationToken = default);
    Task CreateNotificationAsync(
        Guid recipientId,
        SocialNetwork.Domain.Enums.NotificationType type,
        string message,
        Guid? actorId = null,
        Guid? referenceId = null,
        string? referenceType = null,
        CancellationToken cancellationToken = default);
}
