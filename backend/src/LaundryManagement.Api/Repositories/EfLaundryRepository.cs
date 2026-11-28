using LaundryManagement.Api.Data;
using LaundryManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LaundryManagement.Api.Repositories;

public sealed class EfLaundryRepository(LaundryDbContext db) : ILaundryRepository
{
    public async Task<IReadOnlyList<Branch>> GetActiveBranchesAsync(
        CancellationToken cancellationToken) =>
        await db.Branches
            .AsNoTracking()
            .Where(branch => branch.IsActive)
            .OrderBy(branch => branch.Name)
            .ToListAsync(cancellationToken);

    public Task<Branch?> GetActiveBranchAsync(string branchId, CancellationToken cancellationToken) =>
        db.Branches.SingleOrDefaultAsync(
            branch => branch.Id == branchId && branch.IsActive,
            cancellationToken);

    public async Task<IReadOnlyList<LaundryService>> GetServicesAsync(
        bool includeInactive,
        CancellationToken cancellationToken)
    {
        var query = db.Services.AsNoTracking().AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(service => service.IsActive);
        }

        return await query
            .OrderBy(service => service.DisplayOrder)
            .ThenBy(service => service.Name)
            .ToListAsync(cancellationToken);
    }

    public Task<LaundryService?> GetServiceAsync(string serviceId, CancellationToken cancellationToken) =>
        db.Services.SingleOrDefaultAsync(service => service.Id == serviceId, cancellationToken);

    public Task<bool> ServiceNameExistsAsync(string name, CancellationToken cancellationToken) =>
        db.Services.AnyAsync(service => service.Name == name, cancellationToken);

    public async Task<int> GetNextServiceDisplayOrderAsync(CancellationToken cancellationToken) =>
        await db.Services.CountAsync(cancellationToken);

    public async Task<bool> ReorderServicesAsync(
        IReadOnlyList<string> serviceIds,
        CancellationToken cancellationToken)
    {
        var services = await db.Services
            .Where(service => serviceIds.Contains(service.Id))
            .ToListAsync(cancellationToken);
        if (services.Count != serviceIds.Count)
        {
            return false;
        }

        for (var index = 0; index < serviceIds.Count; index++)
        {
            var service = services.Single(item => item.Id == serviceIds[index]);
            service.DisplayOrder = index;
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }


    public async Task AddServiceAsync(LaundryService service, CancellationToken cancellationToken)
    {
        db.Services.Add(service);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task SaveServiceAsync(LaundryService service, CancellationToken cancellationToken)
    {
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<CustomerSummary>> SearchCustomersAsync(
        string? search,
        CancellationToken cancellationToken)
    {
        var query = db.Customers.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(customer =>
                customer.Name.Contains(term) ||
                customer.Phone.Contains(term) ||
                (customer.Email != null && customer.Email.Contains(term)));
        }

        return await query
            .OrderBy(customer => customer.Name)
            .Select(customer => new CustomerSummary(
                customer.Id,
                customer.Name,
                customer.LocalName,
                customer.Phone,
                customer.Email,
                customer.Orders.Count,
                customer.Orders.Sum(order => (decimal?)order.Total) ?? 0))
            .Take(100)
            .ToListAsync(cancellationToken);
    }

    public Task<Customer?> GetCustomerAsync(
        Guid customerId,
        bool includeOrders,
        bool tracking,
        CancellationToken cancellationToken)
    {
        var query = tracking
            ? db.Customers.AsQueryable()
            : db.Customers.AsNoTracking().AsQueryable();
        if (includeOrders)
        {
            query = query
                .Include(customer => customer.Orders)
                .ThenInclude(order => order.Branch)
                .Include(customer => customer.Orders)
                .ThenInclude(order => order.ServiceLines);
        }

        return query.SingleOrDefaultAsync(customer => customer.Id == customerId, cancellationToken);
    }

    public Task<Customer?> GetCustomerByPhoneAsync(
        string phone,
        CancellationToken cancellationToken) =>
        db.Customers.SingleOrDefaultAsync(customer => customer.Phone == phone, cancellationToken);

    public async Task<(IReadOnlyList<LaundryOrder> Orders, int TotalCount)> SearchOrdersAsync(
        OrderSearchCriteria criteria,
        CancellationToken cancellationToken)
    {
        var query = db.Orders
            .AsNoTracking()
            .Include(order => order.Customer)
            .Include(order => order.Branch)
            .Include(order => order.ServiceLines)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(criteria.BranchId))
        {
            query = query.Where(order => order.BranchId == criteria.BranchId);
        }

        if (criteria.Status is not null)
        {
            query = query.Where(order => order.Status == criteria.Status);
        }

        if (!string.IsNullOrWhiteSpace(criteria.Search))
        {
            var term = criteria.Search.Trim();
            var orderNumberTerm = term.StartsWith("LD-", StringComparison.OrdinalIgnoreCase)
                ? term[3..]
                : term;
            var hasOrderNumber = long.TryParse(orderNumberTerm, out var orderNumber);

            query = query.Where(order =>
                order.Customer.Name.Contains(term) ||
                order.Customer.Phone.Contains(term) ||
                order.Service.Contains(term) ||
                (hasOrderNumber && order.OrderNumberValue == orderNumber));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var orders = await query
            .OrderByDescending(order => order.ReceivedAt)
            .Skip((criteria.Page - 1) * criteria.PageSize)
            .Take(criteria.PageSize)
            .ToListAsync(cancellationToken);

        return (orders, totalCount);
    }

    public Task<LaundryOrder?> GetOrderAsync(Guid orderId, CancellationToken cancellationToken) =>
        db.Orders
            .Include(order => order.Customer)
            .Include(order => order.Branch)
            .Include(order => order.ServiceLines)
            .SingleOrDefaultAsync(order => order.Id == orderId, cancellationToken);

    public async Task<IReadOnlyList<OrderPayment>?> GetOrderPaymentsAsync(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        if (!await db.Orders.AnyAsync(order => order.Id == orderId, cancellationToken))
        {
            return null;
        }

        return await db.OrderPayments
            .AsNoTracking()
            .Where(payment => payment.OrderId == orderId)
            .OrderByDescending(payment => payment.PaidAt)
            .ToListAsync(cancellationToken);
    }

    public async Task AddOrderAsync(
        LaundryOrder order,
        OrderPayment? initialPayment,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.Orders.Add(order);
        if (initialPayment is not null)
        {
            db.OrderPayments.Add(initialPayment);
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<bool> UpdateOrderStatusAsync(
        LaundryOrder order,
        CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }

    public async Task<bool> UpdateOrderAsync(LaundryOrder order, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }

    public async Task<bool> RecordPaymentAsync(
        LaundryOrder order,
        OrderPayment payment,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        order.PaidTotal += payment.Amount;
        db.OrderPayments.Add(payment);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }

    public async Task<CustomerPaymentSaveResult> RecordCustomerPaymentsAsync(
        Guid customerId,
        IReadOnlyList<OrderPayment> payments,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var orderIds = payments.Select(payment => payment.OrderId).ToArray();
        var orders = await db.Orders
            .Include(order => order.Customer)
            .Include(order => order.Branch)
            .Include(order => order.ServiceLines)
            .Where(order => orderIds.Contains(order.Id) && order.CustomerId == customerId)
            .ToListAsync(cancellationToken);

        if (orders.Count != payments.Count ||
            orders.Any(order => payments
                .Where(payment => payment.OrderId == order.Id)
                .Sum(payment => payment.Amount) > order.Total - order.PaidTotal))
        {
            return CustomerPaymentSaveResult.InvalidAllocation;
        }

        var ordersById = orders.ToDictionary(order => order.Id);
        foreach (var payment in payments)
        {
            var order = ordersById[payment.OrderId];
            order.PaidTotal += payment.Amount;
            payment.Order = order;
            db.OrderPayments.Add(payment);
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return CustomerPaymentSaveResult.Saved;
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(cancellationToken);
            return CustomerPaymentSaveResult.BalanceChanged;
        }
    }
}
