namespace LaundryManagement.Api.Contracts;

public sealed class CreateOrderRequest
{
    public Guid? CustomerId { get; init; }
    public string? CustomerName { get; init; }
    public string? CustomerLocalName { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }
    public string? BranchId { get; init; }
    public IReadOnlyList<OrderServiceLineRequest>? ServiceLines { get; init; }
    public string? Service { get; init; }
    public int Items { get; init; }
    public decimal Total { get; init; }
    public decimal Paid { get; init; }
    public string? PaymentMethod { get; init; }
    public string? FulfillmentMethod { get; init; }
    public string? DeliveryAddress { get; init; }
    public DateTimeOffset? NeededBy { get; init; }
}

public sealed record OrderServiceLineRequest(string? ServiceId, int Items);

public sealed class UpdateOrderRequest
{
    public IReadOnlyList<OrderServiceLineRequest>? ServiceLines { get; init; }
    public DateTimeOffset? NeededBy { get; init; }
    public string? FulfillmentMethod { get; init; }
    public string? DeliveryAddress { get; init; }
}

public sealed class UpdateOrderStatusRequest
{
    public string? Status { get; init; }
}

public sealed class RecordPaymentRequest
{
    public decimal Amount { get; init; }
    public string? PaymentMethod { get; init; }
    public string? Reference { get; init; }
}

public sealed class RecordCustomerPaymentRequest
{
    public IReadOnlyList<CustomerPaymentAllocationRequest>? Allocations { get; init; }
    public string? PaymentMethod { get; init; }
    public string? Reference { get; init; }
}

public sealed record CustomerPaymentAllocationRequest(Guid OrderId, decimal Amount);

public sealed class CreateServiceRequest
{
    public string? Name { get; init; }
    public string? LocalName { get; init; }
    public string? ImageUrl { get; init; }
    public decimal PricePerItem { get; init; }
}

public sealed class UpdateServiceRequest
{
    public string? LocalName { get; init; }
    public string? ImageUrl { get; init; }
    public decimal PricePerItem { get; init; }
    public bool IsActive { get; init; }
}

public sealed class ReorderServicesRequest
{
    public IReadOnlyList<string>? ServiceIds { get; init; }
}

public sealed record ServiceResponse(
    string Id,
    string Name,
    string? LocalName,
    string? ImageUrl,
    int DisplayOrder,
    decimal PricePerItem,
    bool IsActive);

public sealed record OrderResponse(
    Guid Id,
    string OrderNumber,
    Guid CustomerId,
    string CustomerName,
    string? CustomerLocalName,
    string Phone,
    string Service,
    int Items,
    IReadOnlyList<OrderServiceLineResponse> ServiceLines,
    decimal Total,
    decimal Paid,
    decimal Balance,
    string PaymentMethod,
    string FulfillmentMethod,
    string? DeliveryAddress,
    string Status,
    DateTimeOffset ReceivedAt,
    DateTimeOffset DueAt,
    DateTimeOffset? CompletedAt,
    string BranchId,
    string BranchName);

public sealed record OrderServiceLineResponse(
    string ServiceId,
    string ServiceName,
    int Items,
    decimal UnitPrice,
    decimal LineTotal);

public sealed record OrderListResponse(
    IReadOnlyList<OrderResponse> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed record PaymentResponse(
    Guid Id,
    Guid OrderId,
    decimal Amount,
    string PaymentMethod,
    string? Reference,
    DateTimeOffset PaidAt);

public sealed record CustomerPaymentAllocationResponse(OrderResponse Order, PaymentResponse Payment);

public sealed record CustomerPaymentResponse(
    decimal TotalAmount,
    IReadOnlyList<CustomerPaymentAllocationResponse> Allocations);

public sealed record CustomerListItemResponse(
    Guid Id,
    string Name,
    string? LocalName,
    string Phone,
    string? Email,
    int OrderCount,
    decimal LifetimeValue);

public sealed record PendingGarmentsResponse(string Service, int Items);

public sealed record CustomerDetailsResponse(
    Guid Id,
    string Name,
    string? LocalName,
    string Phone,
    string? Email,
    int OrderCount,
    decimal LifetimeValue,
    int PendingServiceOrders,
    int PendingPaymentOrders,
    decimal OutstandingBalance,
    IReadOnlyList<PendingGarmentsResponse> PendingGarmentsByService,
    IReadOnlyList<OrderResponse> Orders);

public sealed record BranchResponse(string Id, string Name, string Location);
