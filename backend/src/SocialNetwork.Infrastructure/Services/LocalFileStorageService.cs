using Microsoft.Extensions.Options;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Options;

namespace SocialNetwork.Infrastructure.Services;

/// <summary>
/// Stores files on the local filesystem. For development use.
/// Production should use the S3 implementation.
/// </summary>
public class LocalFileStorageService : IFileStorageService
{
    private readonly LocalStorageOptions _options;

    public LocalFileStorageService(IOptions<StorageOptions> options)
    {
        _options = options.Value.Local;
        Directory.CreateDirectory(_options.BasePath);
    }

    public async Task<string> UploadAsync(
        Stream fileStream,
        string fileName,
        string contentType,
        string folder,
        CancellationToken cancellationToken = default)
    {
        var sanitizedFolder = SanitizePath(folder);
        var folderPath = Path.Combine(_options.BasePath, sanitizedFolder);
        Directory.CreateDirectory(folderPath);

        var extension = Path.GetExtension(fileName);
        var storedFileName = $"{Guid.NewGuid()}{extension}";
        var fullPath = Path.Combine(folderPath, storedFileName);

        await using var outputStream = new FileStream(fullPath, FileMode.Create, FileAccess.Write);
        await fileStream.CopyToAsync(outputStream, cancellationToken);

        return $"{sanitizedFolder}/{storedFileName}";
    }

    public Task DeleteAsync(string filePathOrUrl, CancellationToken cancellationToken = default)
    {
        var relativePath = filePathOrUrl.StartsWith(_options.BaseUrl)
            ? filePathOrUrl[(_options.BaseUrl.Length + 1)..]
            : filePathOrUrl;

        var fullPath = Path.Combine(_options.BasePath, SanitizePath(relativePath));
        if (File.Exists(fullPath))
            File.Delete(fullPath);

        return Task.CompletedTask;
    }

    public string GetPublicUrl(string storagePath)
    {
        return $"{_options.BaseUrl.TrimEnd('/')}/{storagePath.TrimStart('/')}";
    }

    private static string SanitizePath(string path)
    {
        // Prevent directory traversal
        return path.Replace("..", string.Empty).Trim('/').Replace('\\', '/');
    }
}
