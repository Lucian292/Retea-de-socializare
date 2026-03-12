using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.API.Hubs;
using SocialNetwork.Application.Messaging.DTOs;
using SocialNetwork.Application.Messaging.Interfaces;
using SocialNetwork.Application.Notifications.Interfaces;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.API.Controllers;

[Authorize]
[Route("api/v1/messages")]
public class MessagesController : BaseApiController
{
    private readonly IMessagingService _messagingService;
    private readonly IHubContext<ChatHub> _chatHub;
    private readonly INotificationService _notificationService;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public MessagesController(
        IMessagingService messagingService,
        IHubContext<ChatHub> chatHub,
        INotificationService notificationService,
        IHubContext<NotificationHub> notificationHub)
    {
        _messagingService = messagingService;
        _chatHub = chatHub;
        _notificationService = notificationService;
        _notificationHub = notificationHub;
    }

    /// <summary>Get all conversations for the current user.</summary>
    [HttpGet("conversations")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetConversations(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _messagingService.GetConversationsAsync(CurrentUserId, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get or create a 1:1 direct conversation with another user.</summary>
    [HttpPost("conversations/direct")]
    [ProducesResponseType(typeof(ConversationDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> StartOrGetConversation(
        [FromBody] StartConversationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _messagingService.StartOrGetConversationAsync(CurrentUserId, request.OtherUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get a specific conversation by ID.</summary>
    [HttpGet("conversations/{conversationId}")]
    [ProducesResponseType(typeof(ConversationDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetConversation(Guid conversationId, CancellationToken cancellationToken)
    {
        var result = await _messagingService.GetConversationAsync(conversationId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Get messages in a conversation (paginated).</summary>
    [HttpGet("conversations/{conversationId}/messages")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMessages(
        Guid conversationId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 30,
        CancellationToken cancellationToken = default)
    {
        var result = await _messagingService.GetMessagesAsync(conversationId, CurrentUserId, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Send a text message to a conversation.</summary>
    [HttpPost("conversations/{conversationId}/messages")]
    [ProducesResponseType(typeof(MessageDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> SendMessage(
        Guid conversationId,
        [FromBody] SendMessageBody body,
        CancellationToken cancellationToken)
    {
        var request = new SendMessageRequest(conversationId, body.Content);
        var result = await _messagingService.SendMessageAsync(CurrentUserId, request, cancellationToken);
        if (!result.Succeeded) return ToActionResult(result);

        var sentMessage = result.Value;
        if (sentMessage is null)
        {
            return BadRequest(new { errors = new[] { "Failed to send message." } });
        }

        // Push live update to all participants connected in chat hub user groups.
        var conversationResult = await _messagingService.GetConversationAsync(conversationId, CurrentUserId, cancellationToken);
        if (conversationResult.Succeeded && conversationResult.Value is not null)
        {
            var broadcastTasks = conversationResult.Value.Participants
                .Select(participant => participant.UserId)
                .Distinct()
                .Select(userId => _chatHub.Clients.Group($"user:{userId}")
                    .SendAsync("MessageReceived", sentMessage, cancellationToken));

            await Task.WhenAll(broadcastTasks);

            var recipients = conversationResult.Value.Participants
                .Select(participant => participant.UserId)
                .Where(userId => userId != CurrentUserId)
                .Distinct()
                .ToList();

            var notificationMessage = $"{sentMessage.SenderUsername} sent you a message.";

            foreach (var recipientId in recipients)
            {
                try
                {
                    await _notificationService.CreateNotificationAsync(
                        recipientId,
                        NotificationType.MessageReceived,
                        notificationMessage,
                        actorId: CurrentUserId,
                        referenceId: sentMessage.Id,
                        referenceType: "Message",
                        cancellationToken: cancellationToken);

                    await _notificationHub.Clients.Group($"user:{recipientId}").SendAsync(
                        "Notify",
                        new
                        {
                            id = sentMessage.Id,
                            title = "New message",
                            message = notificationMessage,
                            type = NotificationType.MessageReceived.ToString()
                        },
                        cancellationToken);
                }
                catch
                {
                    // Message send should not fail if notification delivery fails.
                }
            }
        }

        return StatusCode(StatusCodes.Status201Created, sentMessage);
    }

    /// <summary>Mark all messages in a conversation as read.</summary>
    [HttpPost("conversations/{conversationId}/read")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkRead(Guid conversationId, CancellationToken cancellationToken)
    {
        var result = await _messagingService.MarkConversationAsReadAsync(conversationId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>Delete a message (only own messages).</summary>
    [HttpDelete("messages/{messageId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteMessage(Guid messageId, CancellationToken cancellationToken)
    {
        var result = await _messagingService.DeleteMessageAsync(messageId, CurrentUserId, cancellationToken);
        return ToActionResult(result);
    }
}

/// <summary>Body for sending a message (content only; conversationId comes from route).</summary>
public record SendMessageBody(string Content);
