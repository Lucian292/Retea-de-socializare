namespace SocialNetwork.Domain.Common;

/// <summary>
/// Marks an entity as soft-deletable. Deleted records are hidden but retained in the database.
/// </summary>
public interface ISoftDeletable
{
    bool IsDeleted { get; }
    DateTime? DeletedAt { get; }
    void SoftDelete();
    void Restore();
}
