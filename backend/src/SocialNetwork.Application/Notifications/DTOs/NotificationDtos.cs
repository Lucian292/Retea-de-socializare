using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Application.Notifications.DTOs;

public record NotificationDto(
    Guid Id,
    NotificationType Type,
    string Message,
    Guid? ActorId,
    string? ActorUsername,
    string? ActorAvatarUrl,
    Guid? ReferenceId,
    string? ReferenceType,
    bool IsRead,
    DateTime CreatedAt);
