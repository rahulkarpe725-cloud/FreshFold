using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LaundryManagement.Api.Controllers;

[Route("api/customers")]
public sealed class CustomersController(CustomerService customerService) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CustomerListItemResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CustomerListItemResponse>>> SearchCustomers(
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var customers = await customerService.SearchAsync(search, cancellationToken);
        return Ok(customers);
    }

    [HttpGet("{customerId:guid}")]
    [ProducesResponseType<CustomerDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CustomerDetailsResponse>> GetCustomer(
        Guid customerId,
        CancellationToken cancellationToken)
    {
        var customer = await customerService.GetDetailsAsync(customerId, cancellationToken);
        return customer is null ? NotFound() : Ok(customer);
    }

    [HttpPost("{customerId:guid}/payments")]
    [ProducesResponseType<CustomerPaymentResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CustomerPaymentResponse>> RecordPayment(
        Guid customerId,
        [FromBody] RecordCustomerPaymentRequest request,
        CancellationToken cancellationToken)
    {
        var result = await customerService.RecordPaymentsAsync(customerId, request, cancellationToken);
        return ToActionResult(result);
    }
}
