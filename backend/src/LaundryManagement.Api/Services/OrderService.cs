using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Models;
using LaundryManagement.Api.Repositories;

namespace LaundryManagement.Api.Services;

public sealed class OrderService(ILaundryRepository repository)
{
    private const decimal MaximumAmount = 9_999_999_999.99m;

    public async Task<ServiceResult<OrderListResponse>> SearchAsync(
        string? branchId,
        string? status,
        string? search,
        int? page,
        int? pageSize,
        CancellationToken cancellationToken)
    {
        var currentPage = page ?? 1;
        var currentPageSize = pageSize ?? 50;
        if (currentPage < 1)
        {
            return ServiceResult<OrderListResponse>.Invalid("page", "Page must be greater than zero.");
        }

        if (currentPageSize is < 1 or > 100)
        {
            return ServiceResult<OrderListResponse>.Invalid("pageSize", "Page size must be between 1 and 100.");
        }

        if (currentPage > int.MaxValue / currentPageSize)
        {
            return ServiceResult<OrderListResponse>.Invalid("page", "Page number is too large.");
        }

        if (status is not null && !LaundryMappings.IsOneOf(status, OrderValues.Statuses))
        {
            return ServiceResult<OrderListResponse>.Invalid("status", "The order status is not supported.");
        }

        var result = await repository.SearchOrdersAsync(
            new OrderSearchCriteria(branchId, status, search, currentPage, currentPageSize),
            cancellationToken);

        return ServiceResult<OrderListResponse>.Success(new OrderListResponse(
            result.Orders.Select(order => order.ToResponse()).ToArray(),
            result.TotalCount,
            currentPage,
            currentPageSize));
    }

    public async Task<OrderResponse?> GetAsync(Guid orderId, CancellationToken cancellationToken)
    {
        var order = await repository.GetOrderAsync(orderId, cancellationToken);
        return order?.ToResponse();
    }

    public async Task<ServiceResult<OrderResponse>> CreateAsync(
        CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.BranchId))
        {
            return ServiceResult<OrderResponse>.Invalid("branchId", "A branch is required.");
        }

        var requestedLines = request.ServiceLines ?? (string.IsNullOrWhiteSpace(request.Service)
            ? []
            : [new OrderServiceLineRequest(request.Service, request.Items)]);
        if (requestedLines.Count is < 1 or > 30)
        {
            return ServiceResult<OrderResponse>.Invalid("serviceLines", "An order must contain between 1 and 30 service lines.");
        }

        var lineBuild = await BuildServiceLinesAsync(requestedLines, null, cancellationToken);
        if (lineBuild.Error is not null)
        {
            return ServiceResult<OrderResponse>.Invalid(lineBuild.Error.Field, lineBuild.Error.Message);
        }

        var serviceLines = lineBuild.Lines!;
        var total = serviceLines.Sum(line => line.LineTotal);
        if (total < 0.01m || total > MaximumAmount)
        {
            return ServiceResult<OrderResponse>.Invalid(
                "total",
                "The total for this order must be between ₹0.01 and ₹9,999,999,999.99.");
        }

        if (request.ServiceLines is null &&
            (request.Total < 0.01m || request.Total > MaximumAmount ||
             request.Total != decimal.Round(request.Total, 2) || request.Total != total))
        {
            return ServiceResult<OrderResponse>.Invalid(
                "total",
                "Order total must match the current catalog price for the selected service.");
        }

        if (request.Paid < 0 || request.Paid > total ||
            request.Paid != decimal.Round(request.Paid, 2))
        {
            return ServiceResult<OrderResponse>.Invalid(
                "paid",
                "Initial payment must be between zero and the order total with at most two decimal places.");
        }

        if (!LaundryMappings.IsOneOf(request.PaymentMethod, OrderValues.PaymentMethods))
        {
            return ServiceResult<OrderResponse>.Invalid("paymentMethod", "Choose Cash, Card, UPI, or Online.");
        }

        if (!LaundryMappings.IsOneOf(request.FulfillmentMethod, OrderValues.FulfillmentMethods))
        {
            return ServiceResult<OrderResponse>.Invalid("fulfillmentMethod", "Choose a supported fulfillment method.");
        }

        if (request.FulfillmentMethod == "Pickup & delivery" &&
            string.IsNullOrWhiteSpace(request.DeliveryAddress))
        {
            return ServiceResult<OrderResponse>.Invalid(
                "deliveryAddress",
                "An address is required for pickup and delivery.");
        }

        var now = DateTimeOffset.UtcNow;
        if (request.NeededBy is null || request.NeededBy <= now)
        {
            return ServiceResult<OrderResponse>.Invalid("neededBy", "Needed-by time must be in the future.");
        }

        if (request.DeliveryAddress?.Length > 400)
        {
            return ServiceResult<OrderResponse>.Invalid("deliveryAddress", "Address cannot exceed 400 characters.");
        }

        var branch = await repository.GetActiveBranchAsync(request.BranchId, cancellationToken);
        if (branch is null)
        {
            return ServiceResult<OrderResponse>.Invalid(
                "branchId",
                "The selected branch does not exist or is inactive.");
        }

        Customer? customer;
        if (request.CustomerId is Guid customerId)
        {
            customer = await repository.GetCustomerAsync(customerId, false, true, cancellationToken);
            if (customer is null)
            {
                return ServiceResult<OrderResponse>.Missing();
            }
        }
        else
        {
            var name = request.CustomerName?.Trim();
            var phone = request.Phone?.Trim();
            if (string.IsNullOrWhiteSpace(name) || name.Length > 150)
            {
                return ServiceResult<OrderResponse>.Invalid(
                    "customerName",
                    "Customer name is required and must be at most 150 characters.");
            }

            if (string.IsNullOrWhiteSpace(phone) || phone.Length > 32)
            {
                return ServiceResult<OrderResponse>.Invalid(
                    "phone",
                    "Customer phone is required and must be at most 32 characters.");
            }

            if (request.Email?.Length > 254)
            {
                return ServiceResult<OrderResponse>.Invalid("email", "Email cannot exceed 254 characters.");
            }

            if (request.CustomerLocalName?.Length > 150)
            {
                return ServiceResult<OrderResponse>.Invalid(
                    "customerLocalName",
                    "Local language name cannot exceed 150 characters.");
            }

            customer = await repository.GetCustomerByPhoneAsync(phone, cancellationToken);
            if (customer is null)
            {
                customer = new Customer
                {
                    Name = name,
                    LocalName = string.IsNullOrWhiteSpace(request.CustomerLocalName)
                        ? null
                        : request.CustomerLocalName.Trim(),
                    Phone = phone,
                    Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
                    CreatedAt = now
                };
            }
            else if (!string.IsNullOrWhiteSpace(request.CustomerLocalName))
            {
                customer.LocalName = request.CustomerLocalName.Trim();
            }
        }

        var order = new LaundryOrder
        {
            Customer = customer,
            Branch = branch,
            BranchId = branch.Id,
            Service = serviceLines.Count == 1 ? serviceLines[0].ServiceName : "Multiple services",
            Items = serviceLines.Sum(line => line.Items),
            Total = total,
            PaidTotal = request.Paid,
            PaymentMethod = request.PaymentMethod!,
            FulfillmentMethod = request.FulfillmentMethod!,
            DeliveryAddress = string.IsNullOrWhiteSpace(request.DeliveryAddress)
                ? null
                : request.DeliveryAddress.Trim(),
            Status = OrderValues.Received,
            ReceivedAt = now,
            DueAt = request.NeededBy.Value
        };
        foreach (var line in serviceLines)
        {
            order.ServiceLines.Add(line);
        }
        OrderPayment? initialPayment = request.Paid > 0
            ? new OrderPayment
            {
                Order = order,
                Amount = request.Paid,
                PaymentMethod = order.PaymentMethod,
                PaidAt = now
            }
            : null;

        await repository.AddOrderAsync(order, initialPayment, cancellationToken);
        return ServiceResult<OrderResponse>.Success(order.ToResponse());
    }

    public async Task<ServiceResult<OrderResponse>> UpdateAsync(
        Guid orderId,
        UpdateOrderRequest request,
        CancellationToken cancellationToken)
    {
        var order = await repository.GetOrderAsync(orderId, cancellationToken);
        if (order is null)
        {
            return ServiceResult<OrderResponse>.Missing();
        }

        if (order.Status == OrderValues.Completed)
        {
            return ServiceResult<OrderResponse>.Invalid("order", "Completed orders cannot be edited.");
        }

        if (request.ServiceLines is null || request.ServiceLines.Count is < 1 or > 30)
        {
            return ServiceResult<OrderResponse>.Invalid(
                "serviceLines",
                "An order must contain between 1 and 30 service lines.");
        }

        if (request.NeededBy is null || request.NeededBy <= DateTimeOffset.UtcNow)
        {
            return ServiceResult<OrderResponse>.Invalid("neededBy", "Needed-by time must be in the future.");
        }

        if (!LaundryMappings.IsOneOf(request.FulfillmentMethod, OrderValues.FulfillmentMethods))
        {
            return ServiceResult<OrderResponse>.Invalid(
                "fulfillmentMethod",
                "Choose a supported fulfillment method.");
        }

        if (request.FulfillmentMethod == "Pickup & delivery" &&
            string.IsNullOrWhiteSpace(request.DeliveryAddress))
        {
            return ServiceResult<OrderResponse>.Invalid(
                "deliveryAddress",
                "An address is required for pickup and delivery.");
        }

        if (request.DeliveryAddress?.Length > 400)
        {
            return ServiceResult<OrderResponse>.Invalid("deliveryAddress", "Address cannot exceed 400 characters.");
        }

        var lineBuild = await BuildServiceLinesAsync(request.ServiceLines, order.ServiceLines, cancellationToken);
        if (lineBuild.Error is not null)
        {
            return ServiceResult<OrderResponse>.Invalid(lineBuild.Error.Field, lineBuild.Error.Message);
        }

        var serviceLines = lineBuild.Lines!;
        var total = serviceLines.Sum(line => line.LineTotal);
        if (total < 0.01m || total > MaximumAmount)
        {
            return ServiceResult<OrderResponse>.Invalid("total", "The order total is outside the allowed range.");
        }

        if (total < order.PaidTotal)
        {
            return ServiceResult<OrderResponse>.Invalid(
                "serviceLines",
                $"The edited total cannot be less than the amount already paid (₹{order.PaidTotal:0.00}).");
        }

        order.ServiceLines.Clear();
        foreach (var line in serviceLines)
        {
            order.ServiceLines.Add(line);
        }

        order.Service = serviceLines.Count == 1 ? serviceLines[0].ServiceName : "Multiple services";
        order.Items = serviceLines.Sum(line => line.Items);
        order.Total = total;
        order.DueAt = request.NeededBy.Value;
        order.FulfillmentMethod = request.FulfillmentMethod!;
        order.DeliveryAddress = string.IsNullOrWhiteSpace(request.DeliveryAddress)
            ? null
            : request.DeliveryAddress.Trim();

        return await repository.UpdateOrderAsync(order, cancellationToken)
            ? ServiceResult<OrderResponse>.Success(order.ToResponse())
            : ServiceResult<OrderResponse>.Invalid(
                "order",
                "The order changed while you were editing it. Reload and try again.");
    }

    private async Task<(List<OrderServiceLine>? Lines, ServiceError? Error)> BuildServiceLinesAsync(
        IReadOnlyList<OrderServiceLineRequest> requestedLines,
        IEnumerable<OrderServiceLine>? existingLines,
        CancellationToken cancellationToken)
    {
        var lines = new List<OrderServiceLine>(requestedLines.Count);
        var existingByServiceId = existingLines?.ToDictionary(line => line.ServiceId, StringComparer.Ordinal)
            ?? new Dictionary<string, OrderServiceLine>(StringComparer.Ordinal);
        var seenServiceIds = new HashSet<string>(StringComparer.Ordinal);

        foreach (var requestedLine in requestedLines)
        {
            var serviceId = requestedLine.ServiceId?.Trim();
            if (string.IsNullOrWhiteSpace(serviceId) || serviceId.Length > 50)
            {
                return (null, new ServiceError("serviceLines", "Choose a valid service for every line."));
            }

            if (!seenServiceIds.Add(serviceId))
            {
                return (null, new ServiceError(
                    "serviceLines",
                    "Each service can appear once per order; adjust its item quantity instead."));
            }

            if (requestedLine.Items is < 1 or > 100_000)
            {
                return (null, new ServiceError("serviceLines", "Each service must have between 1 and 100,000 items."));
            }

            var catalogService = await repository.GetServiceAsync(serviceId, cancellationToken);
            decimal unitPrice;
            string serviceName;
            if (existingByServiceId.TryGetValue(serviceId, out var existingLine))
            {
                unitPrice = existingLine.UnitPrice;
                serviceName = existingLine.ServiceName;
            }
            else if (catalogService is { IsActive: true })
            {
                unitPrice = catalogService.PricePerItem;
                serviceName = catalogService.Name;
            }
            else
            {
                return (null, new ServiceError("serviceLines", "A selected service is unavailable."));
            }

            var lineTotal = unitPrice * requestedLine.Items;
            lines.Add(new OrderServiceLine
            {
                ServiceId = serviceId,
                ServiceName = serviceName,
                Items = requestedLine.Items,
                UnitPrice = unitPrice,
                LineTotal = existingByServiceId.TryGetValue(serviceId, out var originalLine) &&
                    originalLine.Items == requestedLine.Items
                    ? originalLine.LineTotal
                    : lineTotal
            });
        }

        if (lines.Sum(line => line.LineTotal) > MaximumAmount)
        {
            return (null, new ServiceError("total", "The order total exceeds the allowed amount."));
        }

        return (lines, null);
    }

    public async Task<ServiceResult<OrderResponse>> UpdateStatusAsync(
        Guid orderId,
        UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (!LaundryMappings.IsOneOf(request.Status, OrderValues.Statuses))
        {
            return ServiceResult<OrderResponse>.Invalid("status", "Choose a supported order status.");
        }

        var order = await repository.GetOrderAsync(orderId, cancellationToken);
        if (order is null)
        {
            return ServiceResult<OrderResponse>.Missing();
        }

        order.Status = request.Status!;
        order.CompletedAt = order.Status == OrderValues.Completed
            ? order.CompletedAt ?? DateTimeOffset.UtcNow
            : null;

        return await repository.UpdateOrderStatusAsync(order, cancellationToken)
            ? ServiceResult<OrderResponse>.Success(order.ToResponse())
            : ServiceResult<OrderResponse>.Invalid(
                "order",
                "The order changed while you were updating it. Reload and try again.");
    }

    public async Task<ServiceResult<IReadOnlyList<PaymentResponse>>> GetPaymentsAsync(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var payments = await repository.GetOrderPaymentsAsync(orderId, cancellationToken);
        if (payments is null)
        {
            return ServiceResult<IReadOnlyList<PaymentResponse>>.Missing();
        }

        return ServiceResult<IReadOnlyList<PaymentResponse>>.Success(
            payments.Select(payment => payment.ToResponse()).ToArray());
    }

    public async Task<ServiceResult<RecordedPaymentResponse>> RecordPaymentAsync(
        Guid orderId,
        RecordPaymentRequest request,
        CancellationToken cancellationToken)
    {
        if (request.Amount < 0.01m || request.Amount > MaximumAmount ||
            request.Amount != decimal.Round(request.Amount, 2))
        {
            return ServiceResult<RecordedPaymentResponse>.Invalid(
                "amount",
                "Payment amount must be between ₹0.01 and ₹9,999,999,999.99 with at most two decimal places.");
        }

        if (!LaundryMappings.IsOneOf(request.PaymentMethod, OrderValues.PaymentMethods))
        {
            return ServiceResult<RecordedPaymentResponse>.Invalid(
                "paymentMethod",
                "Choose Cash, Card, UPI, or Online.");
        }

        if (request.Reference?.Length > 100)
        {
            return ServiceResult<RecordedPaymentResponse>.Invalid(
                "reference",
                "Payment reference cannot exceed 100 characters.");
        }

        var order = await repository.GetOrderAsync(orderId, cancellationToken);
        if (order is null)
        {
            return ServiceResult<RecordedPaymentResponse>.Missing();
        }

        var balance = order.Total - order.PaidTotal;
        if (request.Amount > balance)
        {
            return ServiceResult<RecordedPaymentResponse>.Invalid(
                "amount",
                $"Payment cannot exceed the remaining balance of {balance:0.00}.");
        }

        var payment = new OrderPayment
        {
            Order = order,
            Amount = request.Amount,
            PaymentMethod = request.PaymentMethod!,
            Reference = string.IsNullOrWhiteSpace(request.Reference) ? null : request.Reference.Trim(),
            PaidAt = DateTimeOffset.UtcNow
        };

        if (!await repository.RecordPaymentAsync(order, payment, cancellationToken))
        {
            return ServiceResult<RecordedPaymentResponse>.Invalid(
                "amount",
                "The order balance changed while recording payment. Reload and try again.");
        }

        return ServiceResult<RecordedPaymentResponse>.Success(
            new RecordedPaymentResponse(order.ToResponse(), payment.ToResponse()));
    }
}

public sealed record RecordedPaymentResponse(OrderResponse Order, PaymentResponse Payment);
