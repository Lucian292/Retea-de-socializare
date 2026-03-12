namespace SocialNetwork.Domain.Enums;

public enum ReportReason
{
    Spam = 0,
    HateSpeech = 1,
    Violence = 2,
    Nudity = 3,
    FalseInformation = 4,
    Harassment = 5,
    Other = 6
}

public enum ReportStatus
{
    Pending = 0,
    UnderReview = 1,
    Resolved = 2,
    Dismissed = 3
}

public enum ReportTargetType
{
    Post = 0,
    Comment = 1,
    User = 2,
    Message = 3
}
