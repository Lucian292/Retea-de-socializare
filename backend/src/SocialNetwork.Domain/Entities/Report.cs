using SocialNetwork.Domain.Common;
using SocialNetwork.Domain.Enums;

namespace SocialNetwork.Domain.Entities;

/// <summary>
/// User-submitted content report for moderation.
/// </summary>
public class Report : BaseEntity
{
    private Report() { }

    public Report(
        Guid reporterId,
        ReportTargetType targetType,
        Guid targetId,
        ReportReason reason,
        string? additionalInfo = null)
    {
        ReporterId = reporterId;
        TargetType = targetType;
        TargetId = targetId;
        Reason = reason;
        AdditionalInfo = additionalInfo?.Trim();
        Status = ReportStatus.Pending;
    }

    public Guid ReporterId { get; private set; }
    public ReportTargetType TargetType { get; private set; }
    public Guid TargetId { get; private set; }
    public ReportReason Reason { get; private set; }
    public string? AdditionalInfo { get; private set; }
    public ReportStatus Status { get; private set; }
    public Guid? ReviewedByAdminId { get; private set; }
    public string? ReviewNote { get; private set; }
    public DateTime? ReviewedAt { get; private set; }

    public User? Reporter { get; private set; }

    public void SetUnderReview()
    {
        Status = ReportStatus.UnderReview;
    }

    public void Resolve(Guid adminId, string? note = null)
    {
        Status = ReportStatus.Resolved;
        ReviewedByAdminId = adminId;
        ReviewNote = note;
        ReviewedAt = DateTime.UtcNow;
    }

    public void Dismiss(Guid adminId, string? note = null)
    {
        Status = ReportStatus.Dismissed;
        ReviewedByAdminId = adminId;
        ReviewNote = note;
        ReviewedAt = DateTime.UtcNow;
    }
}
