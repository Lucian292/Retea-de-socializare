using Microsoft.EntityFrameworkCore;
using SocialNetwork.Application.Common;
using SocialNetwork.Application.Messaging.DTOs;
using SocialNetwork.Application.Messaging.Interfaces;
using SocialNetwork.Domain.Entities;
using SocialNetwork.Infrastructure.Persistence;
using SocialNetwork.Domain.Interfaces;

namespace SocialNetwork.Infrastructure.Services;

public class MessagingService : IMessagingService
{
    private readonly ApplicationDbContext _db;
    private readonly IPresenceService _presence;

    public MessagingService(ApplicationDbContext db, IPresenceService presence)
    {
        _db = db;
        _presence = presence;
    }

    public async Task<Result<ConversationDto>> StartOrGetConversationAsync(Guid userId, Guid otherUserId, CancellationToken cancellationToken = default)
    {
        if (userId == otherUserId)
            return Result<ConversationDto>.Failure("Cannot message yourself.");

        // Find existing 1:1 conversation
        var existing = await _db.ConversationParticipants
            .Where(p => p.UserId == userId)
            .Select(p => p.ConversationId)
            .Intersect(
                _db.ConversationParticipants
                    .Where(p => p.UserId == otherUserId)
                    .Select(p => p.ConversationId))
            .FirstOrDefaultAsync(cancellationToken);

        if (existing != default)
        {
            var conv = await GetConversationAsync(existing, userId, cancellationToken);
            return conv;
        }

        // Create new conversation
        var conversation = new Conversation(isGroup: false);
        _db.Conversations.Add(conversation);
        _db.ConversationParticipants.Add(new ConversationParticipant(conversation.Id, userId));
        _db.ConversationParticipants.Add(new ConversationParticipant(conversation.Id, otherUserId));
        await _db.SaveChangesAsync(cancellationToken);

        return await GetConversationAsync(conversation.Id, userId, cancellationToken);
    }

    public async Task<Result<PagedResult<ConversationDto>>> GetConversationsAsync(Guid userId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var conversationIds = await _db.ConversationParticipants
            .AsNoTracking()
            .Where(p => p.UserId == userId)
            .Select(p => p.ConversationId)
            .ToListAsync(cancellationToken);

        var totalCount = conversationIds.Count;

        var conversations = await _db.Conversations
            .AsNoTracking()
            .Include(c => c.Participants).ThenInclude(p => p.User).ThenInclude(u => u!.Profile)
            .Include(c => c.Messages.OrderByDescending(m => m.CreatedAt).Take(1))
                .ThenInclude(m => m.Sender).ThenInclude(s => s!.Profile)
            .Where(c => conversationIds.Contains(c.Id))
            .OrderByDescending(c => c.LastMessageAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var conversationPageIds = conversations.Select(c => c.Id).ToList();
        var unreadCounts = conversationPageIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _db.Messages
                .AsNoTracking()
                .Where(m => conversationPageIds.Contains(m.ConversationId) && !m.IsRead && m.SenderId != userId)
                .GroupBy(m => m.ConversationId)
                .Select(g => new { g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

        var dtos = new List<ConversationDto>();
        foreach (var conv in conversations)
        {
            var unread = unreadCounts.GetValueOrDefault(conv.Id);

            var lastMsg = conv.Messages.FirstOrDefault();
            dtos.Add(await BuildConversationDtoAsync(conv, userId, unread, lastMsg, cancellationToken));
        }

        return Result<PagedResult<ConversationDto>>.Success(
            PagedResult<ConversationDto>.Create(dtos, totalCount, pageNumber, pageSize));
    }

    public async Task<Result<ConversationDto>> GetConversationAsync(Guid conversationId, Guid requestingUserId, CancellationToken cancellationToken = default)
    {
        var isParticipant = await _db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == conversationId && p.UserId == requestingUserId, cancellationToken);

        if (!isParticipant) return Result<ConversationDto>.Failure("Conversation not found.");

        var conv = await _db.Conversations
            .AsNoTracking()
            .Include(c => c.Participants).ThenInclude(p => p.User).ThenInclude(u => u!.Profile)
            .FirstOrDefaultAsync(c => c.Id == conversationId, cancellationToken);

        if (conv == null) return Result<ConversationDto>.Failure("Conversation not found.");

        var unread = await _db.Messages
            .CountAsync(m => m.ConversationId == conversationId && !m.IsRead && m.SenderId != requestingUserId, cancellationToken);

        var lastMsg = await _db.Messages
            .AsNoTracking()
            .Include(m => m.Sender).ThenInclude(s => s!.Profile)
            .Where(m => m.ConversationId == conversationId)
            .OrderByDescending(m => m.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        return Result<ConversationDto>.Success(
            await BuildConversationDtoAsync(conv, requestingUserId, unread, lastMsg, cancellationToken));
    }

    public async Task<Result<MessageDto>> SendMessageAsync(Guid senderId, SendMessageRequest request, CancellationToken cancellationToken = default)
    {
        var isParticipant = await _db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == request.ConversationId && p.UserId == senderId, cancellationToken);

        if (!isParticipant) return Result<MessageDto>.Failure("Not a participant of this conversation.");

        var message = new Message(request.ConversationId, senderId, request.Content);
        _db.Messages.Add(message);

        var conversation = await _db.Conversations.FindAsync(new object[] { request.ConversationId }, cancellationToken);
        conversation?.UpdateLastMessageAt();

        await _db.SaveChangesAsync(cancellationToken);

        var sender = await _db.Users.Include(u => u.Profile).FirstAsync(u => u.Id == senderId, cancellationToken);

        return Result<MessageDto>.Success(new MessageDto(
            message.Id, message.ConversationId, message.SenderId,
            sender.Username, sender.Profile?.AvatarUrl,
            message.Content, message.MediaUrl, message.IsEdited, message.IsRead, message.CreatedAt));
    }

    public async Task<Result<PagedResult<MessageDto>>> GetMessagesAsync(Guid conversationId, Guid requestingUserId, int pageNumber, int pageSize, CancellationToken cancellationToken = default)
    {
        var isParticipant = await _db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == conversationId && p.UserId == requestingUserId, cancellationToken);

        if (!isParticipant) return Result<PagedResult<MessageDto>>.Failure("Not a participant.");

        var totalCount = await _db.Messages.CountAsync(m => m.ConversationId == conversationId, cancellationToken);
        var messages = await _db.Messages
            .AsNoTracking()
            .Include(m => m.Sender).ThenInclude(s => s!.Profile)
            .Where(m => m.ConversationId == conversationId)
            .OrderByDescending(m => m.CreatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var dtos = messages.Select(m => new MessageDto(
            m.Id, m.ConversationId, m.SenderId,
            m.Sender!.Username, m.Sender.Profile?.AvatarUrl,
            m.Content, m.MediaUrl, m.IsEdited, m.IsRead, m.CreatedAt)).ToList();

        return Result<PagedResult<MessageDto>>.Success(
            PagedResult<MessageDto>.Create(dtos, totalCount, pageNumber, pageSize));
    }

    public async Task<Result> MarkConversationAsReadAsync(Guid conversationId, Guid userId, CancellationToken cancellationToken = default)
    {
        var messages = await _db.Messages
            .Where(m => m.ConversationId == conversationId && !m.IsRead && m.SenderId != userId)
            .ToListAsync(cancellationToken);

        foreach (var m in messages) m.MarkAsRead();

        var participant = await _db.ConversationParticipants
            .FirstOrDefaultAsync(p => p.ConversationId == conversationId && p.UserId == userId, cancellationToken);

        participant?.MarkAsRead();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> DeleteMessageAsync(Guid messageId, Guid userId, CancellationToken cancellationToken = default)
    {
        var message = await _db.Messages.FindAsync(new object[] { messageId }, cancellationToken);
        if (message == null || message.SenderId != userId) return Result.Failure("Not authorized.");

        message.SoftDelete();
        await _db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private async Task<ConversationDto> BuildConversationDtoAsync(
        Conversation conv,
        Guid requestingUserId,
        int unreadCount,
        Message? lastMessage,
        CancellationToken cancellationToken)
    {
        MessageDto? lastMsgDto = null;
        if (lastMessage != null)
        {
            var sender = lastMessage.Sender ?? await _db.Users.Include(u => u.Profile).FirstOrDefaultAsync(u => u.Id == lastMessage.SenderId, cancellationToken);
            lastMsgDto = new MessageDto(
                lastMessage.Id, lastMessage.ConversationId, lastMessage.SenderId,
                sender?.Username ?? string.Empty, sender?.Profile?.AvatarUrl,
                lastMessage.Content, lastMessage.MediaUrl, lastMessage.IsEdited, lastMessage.IsRead, lastMessage.CreatedAt);
        }

        var participantIds = conv.Participants.Select(p => p.UserId).ToList();
        var onlineIds = (await _presence.GetOnlineUsersAsync(participantIds, cancellationToken)).ToHashSet();

        var participants = conv.Participants.Select(p => new ConversationParticipantDto(
            p.UserId,
            p.User!.Username,
            p.User.Profile?.DisplayName,
            p.User.Profile?.AvatarUrl,
            onlineIds.Contains(p.UserId),
            p.User.LastSeenAt)).ToList();

        return new ConversationDto(
            conv.Id, conv.IsGroup, conv.GroupName, conv.GroupAvatarUrl,
            lastMsgDto, unreadCount, participants, conv.LastMessageAt);
    }
}
