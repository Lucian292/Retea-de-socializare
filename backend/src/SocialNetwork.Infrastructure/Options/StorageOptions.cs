namespace SocialNetwork.Infrastructure.Options;

public class StorageOptions
{
    public const string Section = "Storage";

    public string Provider { get; set; } = "Local"; // "Local" or "S3"
    public LocalStorageOptions Local { get; set; } = new();
    public S3StorageOptions S3 { get; set; } = new();
}

public class LocalStorageOptions
{
    public string BasePath { get; set; } = "/app/uploads";
    public string BaseUrl { get; set; } = "http://localhost:5000/uploads";
}

public class S3StorageOptions
{
    public string BucketName { get; set; } = string.Empty;
    public string Region { get; set; } = string.Empty;
    public string AccessKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string? Endpoint { get; set; } // For MinIO / R2
    public string PublicBaseUrl { get; set; } = string.Empty;
}
