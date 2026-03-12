using SocialNetwork.Application.Common;
using SocialNetwork.Application.Messaging.DTOs;

namespace SocialNetwork.Application.Messaging.Interfaces;

public interface IMessagingService
{
    Task<Result<ConversationDto>> StartOrGetConversationAsync(Guid userId, Guid otherUserId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<ConversationDto>>> GetConversationsAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<ConversationDto>> GetConversationAsync(Guid conversationId, Guid requestingUserId, CancellationToken cancellationToken = default);
    Task<Result<MessageDto>> SendMessageAsync(Guid senderId, SendMessageRequest request, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<MessageDto>>> GetMessagesAsync(Guid conversationId, Guid requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
    Task<Result> MarkConversationAsReadAsync(Guid conversationId, Guid userId, CancellationToken cancellationToken = default);
    Task<Result> DeleteMessageAsync(Guid messageId, Guid userId, CancellationToken cancellationToken = default);
}
