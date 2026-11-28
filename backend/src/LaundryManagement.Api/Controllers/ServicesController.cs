using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LaundryManagement.Api.Controllers;

[Route("api/services")]
public sealed class ServicesController(
    ServiceCatalogService serviceCatalogService,
    IWebHostEnvironment environment) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ServiceResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ServiceResponse>>> GetServices(
        [FromQuery] bool includeInactive,
        CancellationToken cancellationToken)
    {
        var services = await serviceCatalogService.GetAllAsync(includeInactive, cancellationToken);
        return Ok(services);
    }

    [HttpGet("{serviceId}")]
    [ProducesResponseType<ServiceResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ServiceResponse>> GetService(
        string serviceId,
        CancellationToken cancellationToken)
    {
        var service = await serviceCatalogService.GetAsync(serviceId, cancellationToken);
        return service is null ? NotFound() : Ok(service);
    }

    [HttpPut("order")]
    [ProducesResponseType<IReadOnlyList<ServiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<ServiceResponse>>> ReorderServices(
        [FromBody] ReorderServicesRequest request,
        CancellationToken cancellationToken)
    {
        var result = await serviceCatalogService.ReorderAsync(request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<ServiceResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ServiceResponse>> CreateService(
        [FromForm] string? name,
        [FromForm] string? localName,
        [FromForm] decimal pricePerItem,
        [FromForm] IFormFile? image,
        CancellationToken cancellationToken)
    {
        var imageUrlResult = await SaveImageAsync(image, cancellationToken);
        if (imageUrlResult.Error is not null)
        {
            ModelState.AddModelError("image", imageUrlResult.Error);
            return ValidationProblem(ModelState);
        }

        var request = new CreateServiceRequest
        {
            Name = name,
            LocalName = localName,
            ImageUrl = imageUrlResult.Value,
            PricePerItem = pricePerItem
        };
        var result = await serviceCatalogService.CreateAsync(request, cancellationToken);
        if (result.Error is not null)
        {
            DeleteImage(imageUrlResult.Value);
            return ToActionResult(result);
        }

        return CreatedAtAction(
            nameof(GetService),
            new { serviceId = result.Value!.Id },
            result.Value);
    }

    [HttpPut("{serviceId}")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<ServiceResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ServiceResponse>> UpdateService(
        string serviceId,
        [FromForm] string? localName,
        [FromForm] decimal pricePerItem,
        [FromForm] bool isActive,
        [FromForm] IFormFile? image,
        CancellationToken cancellationToken)
    {
        var imageUrlResult = await SaveImageAsync(image, cancellationToken);
        if (imageUrlResult.Error is not null)
        {
            ModelState.AddModelError("image", imageUrlResult.Error);
            return ValidationProblem(ModelState);
        }

        var existing = await serviceCatalogService.GetAsync(serviceId, cancellationToken);
        var request = new UpdateServiceRequest
        {
            LocalName = localName,
            ImageUrl = imageUrlResult.Value,
            PricePerItem = pricePerItem,
            IsActive = isActive
        };
        var result = await serviceCatalogService.UpdateAsync(serviceId, request, cancellationToken);
        if (result.Succeeded && imageUrlResult.Value is not null)
        {
            DeleteImage(existing?.ImageUrl);
        }
        else if (!result.Succeeded)
        {
            DeleteImage(imageUrlResult.Value);
        }
        return ToActionResult(result);
    }

    private async Task<(string? Value, string? Error)> SaveImageAsync(
        IFormFile? image,
        CancellationToken cancellationToken)
    {
        if (image is null)
        {
            return (null, null);
        }

        var extension = Path.GetExtension(image.FileName).ToLowerInvariant();
        if (!new[] { ".jpg", ".jpeg", ".png", ".webp" }.Contains(extension))
        {
            return (null, "Service image must be a JPG, PNG, or WebP file.");
        }

        if (image.Length <= 0 || image.Length > 5 * 1024 * 1024)
        {
            return (null, "Service image must be greater than 0 bytes and no larger than 5 MB.");
        }

        var webRoot = Path.Combine(environment.ContentRootPath, "wwwroot");
        var directory = Path.Combine(webRoot, "uploads", "services");
        Directory.CreateDirectory(directory);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var physicalPath = Path.Combine(directory, fileName);
        await using var stream = System.IO.File.Create(physicalPath);
        await image.CopyToAsync(stream, cancellationToken);
        return ($"/uploads/services/{fileName}", null);
    }

    private void DeleteImage(string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl) || !imageUrl.StartsWith("/uploads/services/", StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var webRoot = Path.Combine(environment.ContentRootPath, "wwwroot");
        var physicalPath = Path.Combine(webRoot, imageUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        if (System.IO.File.Exists(physicalPath))
        {
            System.IO.File.Delete(physicalPath);
        }
    }
}
