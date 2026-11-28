using LaundryManagement.Api.Contracts;
using LaundryManagement.Api.Repositories;

namespace LaundryManagement.Api.Services;

public sealed class BranchService(ILaundryRepository repository)
{
    public async Task<IReadOnlyList<BranchResponse>> GetActiveBranchesAsync(
        CancellationToken cancellationToken)
    {
        var branches = await repository.GetActiveBranchesAsync(cancellationToken);
        return branches
            .Select(branch => new BranchResponse(branch.Id, branch.Name, branch.Location))
            .ToArray();
    }
}
