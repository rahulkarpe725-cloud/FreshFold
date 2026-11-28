using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Models;
using LaundryManagement.Api.Repositories;

namespace LaundryManagement.Api.Services;

public sealed class ServiceCatalogService(ILaundryRepository repository)
{
    private const decimal MaximumPrice = 9_999_999_999.99m;

    public async Task<IReadOnlyList<ServiceResponse>> GetAllAsync(
        bool includeInactive,
        CancellationToken cancellationToken)
    {
        var services = await repository.GetServicesAsync(includeInactive, cancellationToken);
        return services.Select(ToResponse).ToArray();
    }

    public async Task<ServiceResponse?> GetAsync(string serviceId, CancellationToken cancellationToken)
    {
        var service = await repository.GetServiceAsync(serviceId, cancellationToken);
        return service is null ? null : ToResponse(service);
    }

    public async Task<ServiceResult<ServiceResponse>> CreateAsync(
        CreateServiceRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        var localName = NormalizeLocalName(request.LocalName);
        if (string.IsNullOrWhiteSpace(name) || name.Length > 50)
        {
            return ServiceResult<ServiceResponse>.Invalid(
                "name",
                "English service name is required and must be at most 50 characters.");
        }

        if (localName?.Length > 100)
        {
            return ServiceResult<ServiceResponse>.Invalid(
                "localName",
                "Local-language service name must be at most 100 characters.");
        }

        if (!IsValidPrice(request.PricePerItem))
        {
            return ServiceResult<ServiceResponse>.Invalid(
                "pricePerItem",
                "Price must be greater than zero, at most ₹9,999,999,999.99, and have no more than two decimal places.");
        }

        if (await repository.ServiceNameExistsAsync(name, cancellationToken))
        {
            return ServiceResult<ServiceResponse>.Invalid("name", "A service with this English name already exists.");
        }

        var displayOrder = await repository.GetNextServiceDisplayOrderAsync(cancellationToken);
        var service = new LaundryService
        {
            Id = Guid.NewGuid().ToString("N"),
            Name = name,
            LocalName = localName,
            ImageUrl = request.ImageUrl,
            DisplayOrder = displayOrder,
            PricePerItem = request.PricePerItem,
            IsActive = true
        };
        await repository.AddServiceAsync(service, cancellationToken);
        return ServiceResult<ServiceResponse>.Success(ToResponse(service));
    }

    public async Task<ServiceResult<ServiceResponse>> UpdateAsync(
        string serviceId,
        UpdateServiceRequest request,
        CancellationToken cancellationToken)
    {
        var service = await repository.GetServiceAsync(serviceId, cancellationToken);
        if (service is null)
        {
            return ServiceResult<ServiceResponse>.Missing();
        }

        var localName = NormalizeLocalName(request.LocalName);
        if (localName?.Length > 100)
        {
            return ServiceResult<ServiceResponse>.Invalid(
                "localName",
                "Local-language service name must be at most 100 characters.");
        }

        if (!IsValidPrice(request.PricePerItem))
        {
            return ServiceResult<ServiceResponse>.Invalid(
                "pricePerItem",
                "Price must be greater than zero, at most ₹9,999,999,999.99, and have no more than two decimal places.");
        }

        service.LocalName = localName;
        if (request.ImageUrl is not null)
        {
            service.ImageUrl = request.ImageUrl;
        }
        service.PricePerItem = request.PricePerItem;
        service.IsActive = request.IsActive;
        await repository.SaveServiceAsync(service, cancellationToken);
        return ServiceResult<ServiceResponse>.Success(ToResponse(service));
    }

    private static bool IsValidPrice(decimal price) =>
        price is > 0 and <= MaximumPrice && price == decimal.Round(price, 2);

    private static string? NormalizeLocalName(string? localName) =>
        string.IsNullOrWhiteSpace(localName) ? null : localName.Trim();

    private static ServiceResponse ToResponse(LaundryService service) =>
        new(service.Id, service.Name, service.LocalName, service.ImageUrl, service.DisplayOrder, service.PricePerItem, service.IsActive);

    public async Task<ServiceResult<IReadOnlyList<ServiceResponse>>> ReorderAsync(
        ReorderServicesRequest request,
        CancellationToken cancellationToken)
    {
        if (request.ServiceIds is null || request.ServiceIds.Count == 0 ||
            request.ServiceIds.Distinct().Count() != request.ServiceIds.Count)
        {
            return ServiceResult<IReadOnlyList<ServiceResponse>>.Invalid(
                "serviceIds",
                "Provide each service exactly once.");
        }

        if (!await repository.ReorderServicesAsync(request.ServiceIds, cancellationToken))
        {
            return ServiceResult<IReadOnlyList<ServiceResponse>>.Invalid(
                "serviceIds",
                "One or more services could not be reordered.");
        }

        var services = await repository.GetServicesAsync(true, cancellationToken);
        return ServiceResult<IReadOnlyList<ServiceResponse>>.Success(
            services.Select(ToResponse).ToArray());
    }
}
