namespace LaundryManagement.Api.Models;

public sealed class Branch
{
    public required string Id { get; set; }
    public required string Name { get; set; }
    public required string Location { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<LaundryOrder> Orders { get; } = new List<LaundryOrder>();
}

public sealed class Customer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public string? LocalName { get; set; }
    public required string Phone { get; set; }
    public string? Email { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public ICollection<LaundryOrder> Orders { get; } = new List<LaundryOrder>();
}

public sealed class LaundryOrder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public long OrderNumberValue { get; set; }
    public Guid CustomerId { get; set; }
    public required string BranchId { get; set; }
    public required string Service { get; set; }
    public int Items { get; set; }
    public decimal Total { get; set; }
    public decimal PaidTotal { get; set; }
    public required string PaymentMethod { get; set; }
    public required string FulfillmentMethod { get; set; }
    public string? DeliveryAddress { get; set; }
    public string Status { get; set; } = OrderValues.Received;
    public DateTimeOffset ReceivedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset DueAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public Customer Customer { get; set; } = null!;
    public Branch Branch { get; set; } = null!;
    public ICollection<OrderPayment> Payments { get; } = new List<OrderPayment>();
    public ICollection<OrderServiceLine> ServiceLines { get; } = new List<OrderServiceLine>();
}

public sealed class OrderServiceLine
{
    public long Id { get; set; }
    public Guid OrderId { get; set; }
    public required string ServiceId { get; set; }
    public required string ServiceName { get; set; }
    public int Items { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public LaundryOrder Order { get; set; } = null!;
}

public sealed class OrderPayment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public decimal Amount { get; set; }
    public required string PaymentMethod { get; set; }
    public string? Reference { get; set; }
    public DateTimeOffset PaidAt { get; set; } = DateTimeOffset.UtcNow;

    public LaundryOrder Order { get; set; } = null!;
}

public sealed class LaundryService
{
    public required string Id { get; set; }
    public required string Name { get; set; }
    public string? LocalName { get; set; }
    public string? ImageUrl { get; set; }
    public int DisplayOrder { get; set; }
    public decimal PricePerItem { get; set; }
    public bool IsActive { get; set; } = true;
}

public static class OrderValues
{
    public const string Received = "Received";
    public const string InProgress = "In progress";
    public const string Ready = "Ready";
    public const string Completed = "Completed";
    public const string Overdue = "Overdue";

    public static readonly string[] Statuses =
    [
        Received,
        InProgress,
        Ready,
        Completed,
        Overdue
    ];

    public static readonly string[] PaymentMethods = ["Cash", "Card", "UPI", "Online"];
    public static readonly string[] FulfillmentMethods = ["Store drop-off", "Pickup & delivery"];
}
