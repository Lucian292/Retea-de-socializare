using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;
using SocialNetwork.Domain.Interfaces;
using SocialNetwork.Infrastructure.Options;
using Amazon;

namespace SocialNetwork.Infrastructure.Services;

/// <summary>
/// S3-compatible file storage (supports AWS S3, Cloudflare R2, MinIO).
/// </summary>
public class S3FileStorageService : IFileStorageService
{
    private readonly S3StorageOptions _options;
    private readonly IAmazonS3 _s3Client;

    public S3FileStorageService(IOptions<StorageOptions> options)
    {
        _options = options.Value.S3;

        var config = new AmazonS3Config
        {
            RegionEndpoint = RegionEndpoint.GetBySystemName(_options.Region)
        };

        if (!string.IsNullOrWhiteSpace(_options.Endpoint))
        {
            config.ServiceURL = _options.Endpoint;
            config.ForcePathStyle = true;
        }

        _s3Client = new AmazonS3Client(_options.AccessKey, _options.SecretKey, config);
    }

    public async Task<string> UploadAsync(
        Stream fileStream,
        string fileName,
        string contentType,
        string folder,
        CancellationToken cancellationToken = default)
    {
        var extension = Path.GetExtension(fileName);
        var key = $"{folder.Trim('/')}/{Guid.NewGuid()}{extension}";

        var request = new PutObjectRequest
        {
            BucketName = _options.BucketName,
            Key = key,
            InputStream = fileStream,
            ContentType = contentType,
            CannedACL = S3CannedACL.PublicRead
        };

        await _s3Client.PutObjectAsync(request, cancellationToken);
        return key;
    }

    public async Task DeleteAsync(string filePathOrUrl, CancellationToken cancellationToken = default)
    {
        var key = filePathOrUrl.StartsWith(_options.PublicBaseUrl)
            ? filePathOrUrl[(_options.PublicBaseUrl.Length + 1)..]
            : filePathOrUrl;

        await _s3Client.DeleteObjectAsync(_options.BucketName, key, cancellationToken);
    }

    public string GetPublicUrl(string storagePath)
    {
        return $"{_options.PublicBaseUrl.TrimEnd('/')}/{storagePath.TrimStart('/')}";
    }
}
