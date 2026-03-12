namespace SocialNetwork.Application.Messaging.DTOs;

public record ConversationDto(
    Guid Id,
    bool IsGroup,
    string? GroupName,
    string? GroupAvatarUrl,
    MessageDto? LastMessage,
    int UnreadCount,
    IReadOnlyList<ConversationParticipantDto> Participants,
    DateTime? LastMessageAt);

public record ConversationParticipantDto(
    Guid UserId,
    string Username,
    string? DisplayName,
    string? AvatarUrl,
    bool IsOnline,
    DateTime? LastSeenAt);

public record MessageDto(
    Guid Id,
    Guid ConversationId,
    Guid SenderId,
    string SenderUsername,
    string? SenderAvatarUrl,
    string Content,
    string? MediaUrl,
    bool IsEdited,
    bool IsRead,
    DateTime CreatedAt);

public record SendMessageRequest(
    Guid ConversationId,
    string Content);

public record StartConversationRequest(Guid OtherUserId);
