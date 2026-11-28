using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Models;

namespace LaundryManagement.Api.Services;

internal static class LaundryMappings
{
    public static OrderResponse ToResponse(this LaundryOrder order, Customer? customer = null)
    {
        var orderCustomer = customer ?? order.Customer;
        var serviceLines = order.ServiceLines
            .OrderBy(line => line.Id)
            .Select(line => new OrderServiceLineResponse(
                line.ServiceId,
                line.ServiceName,
                line.Items,
                line.UnitPrice,
                line.LineTotal))
            .ToArray();
        var serviceSummary = serviceLines.Length > 1
            ? "Multiple services"
            : serviceLines.Length == 1
                ? serviceLines[0].ServiceName
                : order.Service;
        return new OrderResponse(
            order.Id,
            $"LD-{order.OrderNumberValue:D4}",
            order.CustomerId,
            orderCustomer.Name,
            orderCustomer.LocalName,
            orderCustomer.Phone,
            serviceSummary,
            serviceLines.Length > 0 ? serviceLines.Sum(line => line.Items) : order.Items,
            serviceLines,
            order.Total,
            order.PaidTotal,
            Math.Max(0, order.Total - order.PaidTotal),
            order.PaymentMethod,
            order.FulfillmentMethod,
            order.DeliveryAddress,
            order.Status,
            order.ReceivedAt,
            order.DueAt,
            order.CompletedAt,
            order.BranchId,
            order.Branch.Name);
    }

    public static PaymentResponse ToResponse(this OrderPayment payment) =>
        new(
            payment.Id,
            payment.OrderId,
            payment.Amount,
            payment.PaymentMethod,
            payment.Reference,
            payment.PaidAt);

    public static bool IsOneOf(string? value, IEnumerable<string> allowedValues) =>
        value is not null && allowedValues.Contains(value, StringComparer.Ordinal);
}
