namespace SocialNetwork.Application.Common;

/// <summary>
/// Unified result wrapper. Avoids throwing exceptions for expected business failures.
/// </summary>
public class Result
{
    protected Result(bool succeeded, IEnumerable<string> errors)
    {
        Succeeded = succeeded;
        Errors = errors.ToArray();
    }

    public bool Succeeded { get; }
    public bool Failed => !Succeeded;
    public string[] Errors { get; }

    public static Result Success() => new(true, Array.Empty<string>());
    public static Result Failure(params string[] errors) => new(false, errors);
    public static Result Failure(IEnumerable<string> errors) => new(false, errors);
}

/// <summary>
/// Result with a typed payload.
/// </summary>
public class Result<T> : Result
{
    private Result(T? value, bool succeeded, IEnumerable<string> errors)
        : base(succeeded, errors)
    {
        Value = value;
    }

    public T? Value { get; }

    public static Result<T> Success(T value) => new(value, true, Array.Empty<string>());
    public static new Result<T> Failure(params string[] errors) => new(default, false, errors);
    public static new Result<T> Failure(IEnumerable<string> errors) => new(default, false, errors);
}
