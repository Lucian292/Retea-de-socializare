namespace SocialNetwork.Domain.Interfaces;

/// <summary>
/// Abstraction for file/media storage. Supports local and S3-compatible backends.
/// </summary>
public interface IFileStorageService
{
    /// <summary>Uploads a file and returns its public URL.</summary>
    Task<string> UploadAsync(
        Stream fileStream,
        string fileName,
        string contentType,
        string folder,
        CancellationToken cancellationToken = default);

    /// <summary>Deletes a file by its storage path or URL.</summary>
    Task DeleteAsync(string filePathOrUrl, CancellationToken cancellationToken = default);

    /// <summary>Returns the public URL for an already-stored file path.</summary>
    string GetPublicUrl(string storagePath);
}
