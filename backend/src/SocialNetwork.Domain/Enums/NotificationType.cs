namespace SocialNetwork.Domain.Enums;

public enum NotificationType
{
    NewFollower = 0,
    FriendRequest = 1,
    FriendRequestAccepted = 2,
    PostLike = 3,
    PostComment = 4,
    CommentLike = 5,
    CommentReply = 6,
    MessageReceived = 7,
    StoryMention = 8,
    System = 9
}
