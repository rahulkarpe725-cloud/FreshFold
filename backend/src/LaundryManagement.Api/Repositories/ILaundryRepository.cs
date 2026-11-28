using LaundryManagement.Api.Models;

namespace LaundryManagement.Api.Repositories;

public sealed record OrderSearchCriteria(
    string? BranchId,
    string? Status,
    string? Search,
    int Page,
    int PageSize);

public sealed record CustomerSummary(
    Guid Id,
    string Name,
    string? LocalName,
    string Phone,
    string? Email,
    int OrderCount,
    decimal LifetimeValue);

public enum CustomerPaymentSaveResult
{
    Saved,
    InvalidAllocation,
    BalanceChanged
}

public interface ILaundryRepository
{
    Task<IReadOnlyList<Branch>> GetActiveBranchesAsync(CancellationToken cancellationToken);
    Task<Branch?> GetActiveBranchAsync(string branchId, CancellationToken cancellationToken);
    Task<IReadOnlyList<LaundryService>> GetServicesAsync(bool includeInactive, CancellationToken cancellationToken);
    Task<LaundryService?> GetServiceAsync(string serviceId, CancellationToken cancellationToken);
    Task<bool> ServiceNameExistsAsync(string name, CancellationToken cancellationToken);
    Task<int> GetNextServiceDisplayOrderAsync(CancellationToken cancellationToken);
    Task<bool> ReorderServicesAsync(IReadOnlyList<string> serviceIds, CancellationToken cancellationToken);
    Task AddServiceAsync(LaundryService service, CancellationToken cancellationToken);
    Task SaveServiceAsync(LaundryService service, CancellationToken cancellationToken);
    Task<IReadOnlyList<CustomerSummary>> SearchCustomersAsync(string? search, CancellationToken cancellationToken);
    Task<Customer?> GetCustomerAsync(
        Guid customerId,
        bool includeOrders,
        bool tracking,
        CancellationToken cancellationToken);
    Task<Customer?> GetCustomerByPhoneAsync(string phone, CancellationToken cancellationToken);
    Task<(IReadOnlyList<LaundryOrder> Orders, int TotalCount)> SearchOrdersAsync(
        OrderSearchCriteria criteria,
        CancellationToken cancellationToken);
    Task<LaundryOrder?> GetOrderAsync(Guid orderId, CancellationToken cancellationToken);
    Task<IReadOnlyList<OrderPayment>?> GetOrderPaymentsAsync(
        Guid orderId,
        CancellationToken cancellationToken);
    Task AddOrderAsync(LaundryOrder order, OrderPayment? initialPayment, CancellationToken cancellationToken);
    Task<bool> UpdateOrderStatusAsync(LaundryOrder order, CancellationToken cancellationToken);
    Task<bool> UpdateOrderAsync(LaundryOrder order, CancellationToken cancellationToken);
    Task<bool> RecordPaymentAsync(
        LaundryOrder order,
        OrderPayment payment,
        CancellationToken cancellationToken);
    Task<CustomerPaymentSaveResult> RecordCustomerPaymentsAsync(
        Guid customerId,
        IReadOnlyList<OrderPayment> payments,
        CancellationToken cancellationToken);
}
