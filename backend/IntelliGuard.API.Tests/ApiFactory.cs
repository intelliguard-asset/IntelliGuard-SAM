using IntelliGuard.API.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace IntelliGuard.API.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"IntelliGuardTests-{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:SecretKey", "IntelliGuard_Test_SecretKey_Must_Be_At_Least_32_Chars!");
        builder.UseSetting("Jwt:Issuer", "IntelliGuard.API");
        builder.UseSetting("Jwt:Audience", "IntelliGuard.Clients");
        builder.UseSetting("Jwt:ExpirationMinutes", "60");
        builder.UseSetting("ConnectionStrings:DefaultConnection", "Host=localhost;Database=unused");

        builder.ConfigureTestServices(services =>
        {
            RemoveDbContext(services);

            services.AddDbContext<ApplicationDbContext>(options =>
                options.UseInMemoryDatabase(_databaseName));
        });
    }

    private static void RemoveDbContext(IServiceCollection services)
    {
        var remove = services
            .Where(d =>
                d.ServiceType == typeof(ApplicationDbContext) ||
                d.ServiceType == typeof(DbContextOptions) ||
                d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>) ||
                d.ServiceType == typeof(IDbContextOptionsConfiguration<ApplicationDbContext>) ||
                (d.ServiceType.IsGenericType &&
                 d.ServiceType.GetGenericArguments().Contains(typeof(ApplicationDbContext))))
            .ToList();

        foreach (var descriptor in remove)
            services.Remove(descriptor);
    }
}
