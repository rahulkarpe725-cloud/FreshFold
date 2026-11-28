using LaundryManagement.Api.Data;
using LaundryManagement.Api.Repositories;
using LaundryManagement.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("LaundryDatabase")
    ?? throw new InvalidOperationException(
        "Connection string 'LaundryDatabase' is missing. Configure ConnectionStrings__LaundryDatabase.");

builder.Services.AddDbContext<LaundryDbContext>(options =>
    options.UseSqlServer(connectionString));
builder.Services.AddScoped<ILaundryRepository, EfLaundryRepository>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddScoped<CustomerService>();
builder.Services.AddScoped<BranchService>();
builder.Services.AddScoped<ServiceCatalogService>();
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors("Frontend");
var webRootPath = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(webRootPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(webRootPath),
    RequestPath = ""
});
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapGet("/health", () => TypedResults.Ok(new { status = "ok" }))
    .WithName("HealthCheck")
    .WithTags("Health");
app.MapControllers();

app.Run();

public partial class Program;
