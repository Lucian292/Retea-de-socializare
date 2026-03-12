namespace SocialNetwork.Domain.Common;

/// <summary>
/// Base for auditable soft-deletable entities.
/// </summary>
public abstract class AuditableEntity : BaseEntity, ISoftDeletable
{
    public bool IsDeleted { get; private set; }
    public DateTime? DeletedAt { get; private set; }

    public void SoftDelete()
    {
        IsDeleted = true;
        DeletedAt = DateTime.UtcNow;
        SetUpdatedAt();
    }

    public void Restore()
    {
        IsDeleted = false;
        DeletedAt = null;
        SetUpdatedAt();
    }
}
