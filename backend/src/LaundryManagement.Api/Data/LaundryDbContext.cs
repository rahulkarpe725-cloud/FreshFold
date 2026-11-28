using LaundryManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LaundryManagement.Api.Data;

public sealed class LaundryDbContext(DbContextOptions<LaundryDbContext> options)
    : DbContext(options)
{
    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<LaundryOrder> Orders => Set<LaundryOrder>();
    public DbSet<OrderPayment> OrderPayments => Set<OrderPayment>();
    public DbSet<OrderServiceLine> OrderServiceLines => Set<OrderServiceLine>();
    public DbSet<LaundryService> Services => Set<LaundryService>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Branch>(entity =>
        {
            entity.ToTable("Branches");
            entity.HasKey(branch => branch.Id);
            entity.Property(branch => branch.Id).HasMaxLength(50);
            entity.Property(branch => branch.Name).HasMaxLength(100).IsRequired();
            entity.Property(branch => branch.Location).HasMaxLength(200).IsRequired();
            entity.Property(branch => branch.IsActive).HasDefaultValue(true);
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.ToTable("Customers");
            entity.HasKey(customer => customer.Id);
            entity.Property(customer => customer.Id).HasDefaultValueSql("NEWSEQUENTIALID()");
            entity.Property(customer => customer.Name).HasMaxLength(150).IsRequired();
            entity.Property(customer => customer.LocalName).HasMaxLength(150);
            entity.Property(customer => customer.Phone).HasMaxLength(32).IsRequired();
            entity.Property(customer => customer.Email).HasMaxLength(254);
            entity.Property(customer => customer.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");
            entity.HasIndex(customer => customer.Phone);
            entity.HasIndex(customer => customer.Name);
        });

        modelBuilder.Entity<LaundryOrder>(entity =>
        {
            entity.ToTable("Orders", table =>
            {
                table.HasCheckConstraint("CK_Orders_Items", "[Items] > 0");
                table.HasCheckConstraint("CK_Orders_Total", "[Total] > 0");
                table.HasCheckConstraint("CK_Orders_PaidTotal", "[PaidTotal] >= 0 AND [PaidTotal] <= [Total]");
                table.HasCheckConstraint(
                    "CK_Orders_Status",
                    "[Status] IN ('Received', 'In progress', 'Ready', 'Completed', 'Overdue')");
                table.HasCheckConstraint(
                    "CK_Orders_PaymentMethod",
                    "[PaymentMethod] IN ('Cash', 'Card', 'UPI', 'Online')");
                table.HasCheckConstraint(
                    "CK_Orders_FulfillmentMethod",
                    "[FulfillmentMethod] IN ('Store drop-off', 'Pickup & delivery')");
            });
            entity.HasKey(order => order.Id);
            entity.Property(order => order.Id).HasDefaultValueSql("NEWSEQUENTIALID()");
            entity.Property(order => order.OrderNumberValue).UseIdentityColumn(2049, 1);
            entity.Property(order => order.Service).HasMaxLength(50).IsRequired();
            entity.Property(order => order.BranchId).HasMaxLength(50).IsRequired();
            entity.Property(order => order.Total).HasPrecision(12, 2);
            entity.Property(order => order.PaidTotal).HasPrecision(12, 2);
            entity.Property(order => order.PaymentMethod).HasMaxLength(12).IsRequired();
            entity.Property(order => order.FulfillmentMethod).HasMaxLength(24).IsRequired();
            entity.Property(order => order.DeliveryAddress).HasMaxLength(400);
            entity.Property(order => order.Status).HasMaxLength(20).HasDefaultValue(OrderValues.Received);
            entity.Property(order => order.ReceivedAt).HasDefaultValueSql("SYSUTCDATETIME()");
            entity.Property(order => order.RowVersion).IsRowVersion();
            entity.HasIndex(order => order.OrderNumberValue).IsUnique();
            entity.HasIndex(order => new { order.BranchId, order.ReceivedAt });
            entity.HasIndex(order => new { order.CustomerId, order.ReceivedAt });
            entity.HasIndex(order => new { order.Status, order.DueAt });
            entity.HasOne(order => order.Customer)
                .WithMany(customer => customer.Orders)
                .HasForeignKey(order => order.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(order => order.Branch)
                .WithMany(branch => branch.Orders)
                .HasForeignKey(order => order.BranchId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderPayment>(entity =>
        {
            entity.ToTable("OrderPayments", table =>
            {
                table.HasCheckConstraint("CK_OrderPayments_Amount", "[Amount] > 0");
                table.HasCheckConstraint(
                    "CK_OrderPayments_PaymentMethod",
                    "[PaymentMethod] IN ('Cash', 'Card', 'UPI', 'Online')");
            });
            entity.HasKey(payment => payment.Id);
            entity.Property(payment => payment.Id).HasDefaultValueSql("NEWSEQUENTIALID()");
            entity.Property(payment => payment.Amount).HasPrecision(12, 2);
            entity.Property(payment => payment.PaymentMethod).HasMaxLength(12).IsRequired();
            entity.Property(payment => payment.Reference).HasMaxLength(100);
            entity.Property(payment => payment.PaidAt).HasDefaultValueSql("SYSUTCDATETIME()");
            entity.HasIndex(payment => new { payment.OrderId, payment.PaidAt });
            entity.HasOne(payment => payment.Order)
                .WithMany(order => order.Payments)
                .HasForeignKey(payment => payment.OrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderServiceLine>(entity =>
        {
            entity.ToTable("OrderServiceLines", table =>
            {
                table.HasCheckConstraint("CK_OrderServiceLines_Items", "[Items] > 0");
                table.HasCheckConstraint("CK_OrderServiceLines_UnitPrice", "[UnitPrice] >= 0");
                table.HasCheckConstraint("CK_OrderServiceLines_LineTotal", "[LineTotal] >= 0");
            });
            entity.HasKey(line => line.Id);
            entity.Property(line => line.Id).UseIdentityColumn();
            entity.Property(line => line.ServiceId).HasMaxLength(50).IsRequired();
            entity.Property(line => line.ServiceName).HasMaxLength(50).IsRequired();
            entity.Property(line => line.UnitPrice).HasPrecision(12, 4);
            entity.Property(line => line.LineTotal).HasPrecision(12, 2);
            entity.HasIndex(line => new { line.OrderId, line.Id });
            entity.HasOne(line => line.Order)
                .WithMany(order => order.ServiceLines)
                .HasForeignKey(line => line.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<LaundryService>(entity =>
        {
            entity.ToTable("Services", table =>
                table.HasCheckConstraint("CK_Services_PricePerItem", "[PricePerItem] >= 0"));
            entity.HasKey(service => service.Id);
            entity.Property(service => service.Id).HasMaxLength(50);
            entity.Property(service => service.Name).HasMaxLength(50).IsRequired();
            entity.Property(service => service.LocalName).HasMaxLength(100);
            entity.Property(service => service.ImageUrl).HasMaxLength(500);
            entity.Property(service => service.DisplayOrder).HasDefaultValue(0);
            entity.Property(service => service.PricePerItem).HasPrecision(12, 2);
            entity.Property(service => service.IsActive).HasDefaultValue(true);
            entity.HasIndex(service => service.Name).IsUnique();
        });
    }
}
