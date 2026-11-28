using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LaundryManagement.Api.Controllers;

[Route("api/branches")]
public sealed class BranchesController(BranchService branchService) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<BranchResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BranchResponse>>> GetBranches(
        CancellationToken cancellationToken)
    {
        var branches = await branchService.GetActiveBranchesAsync(cancellationToken);
        return Ok(branches);
    }
}
