namespace LaundryManagement.Api.Services;

public sealed record ServiceError(string Field, string Message);

public sealed record ServiceResult<T>(T? Value, ServiceError? Error, bool NotFound = false)
{
    public bool Succeeded => Error is null && !NotFound;

    public static ServiceResult<T> Success(T value) => new(value, null);
    public static ServiceResult<T> Invalid(string field, string message) =>
        new(default, new ServiceError(field, message));
    public static ServiceResult<T> Missing() => new(default, null, true);
}
