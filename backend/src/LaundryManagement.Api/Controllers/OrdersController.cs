using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LaundryManagement.Api.Controllers;

[Route("api/orders")]
public sealed class OrdersController(OrderService orderService) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<OrderListResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OrderListResponse>> GetOrders(
        [FromQuery] string? branchId,
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        CancellationToken cancellationToken)
    {
        var result = await orderService.SearchAsync(
            branchId,
            status,
            search,
            page,
            pageSize,
            cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{orderId:guid}")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderResponse>> GetOrder(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var order = await orderService.GetAsync(orderId, cancellationToken);
        return order is null ? NotFound() : Ok(order);
    }

    [HttpPost]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderResponse>> CreateOrder(
        [FromBody] CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        var result = await orderService.CreateAsync(request, cancellationToken);
        if (result.NotFound)
        {
            return NotFound(new { message = "Customer was not found." });
        }

        if (result.Error is not null)
        {
            return ToActionResult(result);
        }

        return CreatedAtAction(
            nameof(GetOrder),
            new { orderId = result.Value!.Id },
            result.Value);
    }

    [HttpPut("{orderId:guid}")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderResponse>> UpdateOrder(
        Guid orderId,
        [FromBody] UpdateOrderRequest request,
        CancellationToken cancellationToken)
    {
        var result = await orderService.UpdateAsync(orderId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPatch("{orderId:guid}/status")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderResponse>> UpdateOrderStatus(
        Guid orderId,
        [FromBody] UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        var result = await orderService.UpdateStatusAsync(orderId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{orderId:guid}/payments")]
    [ProducesResponseType<IReadOnlyList<PaymentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<PaymentResponse>>> GetPayments(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var result = await orderService.GetPaymentsAsync(orderId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("{orderId:guid}/payments")]
    [ProducesResponseType<RecordedPaymentResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<RecordedPaymentResponse>> RecordPayment(
        Guid orderId,
        [FromBody] RecordPaymentRequest request,
        CancellationToken cancellationToken)
    {
        var result = await orderService.RecordPaymentAsync(orderId, request, cancellationToken);
        return ToActionResult(result);
    }
}
