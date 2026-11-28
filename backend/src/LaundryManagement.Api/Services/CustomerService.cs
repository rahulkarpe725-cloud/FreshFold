using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Models;
using LaundryManagement.Api.Repositories;

namespace LaundryManagement.Api.Services;

public sealed class CustomerService(ILaundryRepository repository)
{
    private const decimal MaximumAmount = 9_999_999_999.99m;

    public async Task<IReadOnlyList<CustomerListItemResponse>> SearchAsync(
        string? search,
        CancellationToken cancellationToken)
    {
        var customers = await repository.SearchCustomersAsync(search, cancellationToken);
        return customers
            .Select(customer => new CustomerListItemResponse(
                customer.Id,
                customer.Name,
                customer.LocalName,
                customer.Phone,
                customer.Email,
                customer.OrderCount,
                customer.LifetimeValue))
            .ToArray();
    }

    public async Task<CustomerDetailsResponse?> GetDetailsAsync(
        Guid customerId,
        CancellationToken cancellationToken)
    {
        var customer = await repository.GetCustomerAsync(customerId, true, false, cancellationToken);
        if (customer is null)
        {
            return null;
        }

        var orders = customer.Orders
            .OrderByDescending(order => order.ReceivedAt)
            .ToArray();
        var pendingServiceOrders = orders
            .Where(order => order.Status != OrderValues.Completed)
            .ToArray();
        var pendingPayments = orders
            .Where(order => order.PaidTotal < order.Total)
            .ToArray();
        var garmentsByService = pendingServiceOrders
            .SelectMany(order => order.ServiceLines)
            .GroupBy(line => line.ServiceName)
            .Select(group => new PendingGarmentsResponse(group.Key, group.Sum(line => line.Items)))
            .OrderByDescending(item => item.Items)
            .ThenBy(item => item.Service)
            .ToArray();

        return new CustomerDetailsResponse(
            customer.Id,
            customer.Name,
            customer.LocalName,
            customer.Phone,
            customer.Email,
            orders.Length,
            orders.Sum(order => order.Total),
            pendingServiceOrders.Length,
            pendingPayments.Length,
            pendingPayments.Sum(order => order.Total - order.PaidTotal),
            garmentsByService,
            orders.Select(order => order.ToResponse(customer)).ToArray());
    }

    public async Task<ServiceResult<CustomerPaymentResponse>> RecordPaymentsAsync(
        Guid customerId,
        RecordCustomerPaymentRequest request,
        CancellationToken cancellationToken)
    {
        var customer = await repository.GetCustomerAsync(customerId, true, false, cancellationToken);
        if (customer is null)
        {
            return ServiceResult<CustomerPaymentResponse>.Missing();
        }

        var allocations = request.Allocations;
        if (allocations is null || allocations.Count == 0 || allocations.Count > customer.Orders.Count ||
            allocations.Select(allocation => allocation.OrderId).Distinct().Count() != allocations.Count)
        {
            return ServiceResult<CustomerPaymentResponse>.Invalid(
                "allocations",
                "Allocate the payment to one or more distinct orders for this customer.");
        }

        if (!LaundryMappings.IsOneOf(request.PaymentMethod, OrderValues.PaymentMethods))
        {
            return ServiceResult<CustomerPaymentResponse>.Invalid(
                "paymentMethod",
                "Choose Cash, Card, UPI, or Online.");
        }

        if (request.Reference?.Length > 100)
        {
            return ServiceResult<CustomerPaymentResponse>.Invalid(
                "reference",
                "Payment reference cannot exceed 100 characters.");
        }

        var ordersById = customer.Orders.ToDictionary(order => order.Id);
        foreach (var allocation in allocations)
        {
            if (allocation.Amount < 0.01m || allocation.Amount > MaximumAmount ||
                allocation.Amount != decimal.Round(allocation.Amount, 2))
            {
                return ServiceResult<CustomerPaymentResponse>.Invalid(
                    "allocations",
                    "Each allocated amount must be between ₹0.01 and ₹9,999,999,999.99 with at most two decimal places.");
            }

            if (!ordersById.TryGetValue(allocation.OrderId, out var order))
            {
                return ServiceResult<CustomerPaymentResponse>.Invalid(
                    "allocations",
                    "Each allocated order must belong to this customer.");
            }

            if (allocation.Amount > order.Total - order.PaidTotal)
            {
                return ServiceResult<CustomerPaymentResponse>.Invalid(
                    "allocations",
                    $"An allocation cannot exceed the remaining balance of order {order.OrderNumberValue}.");
            }
        }

        var payments = allocations.Select(allocation => new OrderPayment
        {
            OrderId = allocation.OrderId,
            Amount = allocation.Amount,
            PaymentMethod = request.PaymentMethod!,
            Reference = string.IsNullOrWhiteSpace(request.Reference) ? null : request.Reference.Trim(),
            PaidAt = DateTimeOffset.UtcNow
        }).ToArray();

        var saveResult = await repository.RecordCustomerPaymentsAsync(
            customerId,
            payments,
            cancellationToken);
        if (saveResult != CustomerPaymentSaveResult.Saved)
        {
            var error = saveResult == CustomerPaymentSaveResult.BalanceChanged
                ? "An order balance changed while recording payment. Reload and try again."
                : "One or more allocations exceed the current order balance. Reload and try again.";
            return ServiceResult<CustomerPaymentResponse>.Invalid("allocations", error);
        }

        var responseAllocations = allocations.Select((allocation, index) =>
        {
            var order = ordersById[allocation.OrderId];
            order.PaidTotal += allocation.Amount;
            return new CustomerPaymentAllocationResponse(
                order.ToResponse(customer),
                payments[index].ToResponse());
        }).ToArray();

        return ServiceResult<CustomerPaymentResponse>.Success(
            new CustomerPaymentResponse(allocations.Sum(allocation => allocation.Amount), responseAllocations));
    }
}
