using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Data;

public static class DbSeeder
{
    // Dev/test key only; never seeded in Production.
    public const string DevAgentKey = "ig_agt_dev_local_agent_1_key";

    public static async Task SeedAsync(
        ApplicationDbContext context,
        bool seedDemoData = false,
        string? initialAdminPassword = null)
    {
        if (await context.Users.AnyAsync())
        {
            await SyncIdentitySequencesAsync(context);
            return;
        }

        if (!seedDemoData)
        {
            if (!string.IsNullOrWhiteSpace(initialAdminPassword))
            {
                context.Users.Add(new User
                {
                    Username = "admin_01",
                    FullName = "Administrator",
                    Role = "Administrator",
                    Email = "admin@intelliguard.com",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(initialAdminPassword),
                    Department = "IT"
                });
                await context.SaveChangesAsync();
                await SyncIdentitySequencesAsync(context);
            }

            return;
        }

        var users = new List<User>
        {
            new User
            {
                UserId = 1,
                Username = "admin_01",
                FullName = "Administrator",
                Role = "Administrator",
                Email = "admin@intelliguard.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                Department = "IT"
            },
            new User
            {
                UserId = 2,
                Username = "staff_johnd",
                FullName = "John Doe",
                Role = "Staff",
                Email = "john.doe@company.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Staff123!"),
                Department = "Operations"
            },
            new User
            {
                UserId = 3,
                Username = "staff_johns",
                FullName = "John Smith",
                Role = "Staff",
                Email = "john.smith@company.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Staff123!"),
                Department = "IT"
            },
            new User
            {
                UserId = 4,
                Username = "staff_bobm",
                FullName = "Bob Marley",
                Role = "Staff",
                Email = "bob.marley@company.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Staff123!"),
                Department = "Engineering"
            }
        };

        await context.Users.AddRangeAsync(users);
        await context.SaveChangesAsync();

        var assets = new List<Asset>
        {
            new Asset
            {
                AssetId = 1001,
                SerialNumber = "SN-2024-001",
                ModelName = "HP EliteBook 8 G1i",
                CurrentStatus = AssetStatus.Active,
                AssignedUserId = 2,
                PurchaseDate = new DateTime(2025, 2, 20, 0, 0, 0, DateTimeKind.Utc),
                WarrantyExpiry = new DateTime(2026, 2, 20, 0, 0, 0, DateTimeKind.Utc)
            },
            new Asset
            {
                AssetId = 1002,
                SerialNumber = "SN-2024-002",
                ModelName = "Dell XPS 15",
                CurrentStatus = AssetStatus.Active,
                AssignedUserId = 4,
                PurchaseDate = new DateTime(2024, 1, 15, 0, 0, 0, DateTimeKind.Utc),
                WarrantyExpiry = new DateTime(2027, 1, 15, 0, 0, 0, DateTimeKind.Utc)
            }
        };

        await context.Assets.AddRangeAsync(assets);
        await context.SaveChangesAsync();

        var agent = new WindowsAgent
        {
            AgentId = 1,
            AssetId = 1002,
            LastCheckIn = DateTime.UtcNow,
            Status = "Online",
            Task = null,
            TokenHash = AgentKeyHasher.Hash(DevAgentKey),
            IsRevoked = false
        };
        await context.WindowsAgents.AddAsync(agent);
        await context.SaveChangesAsync();

        await SyncIdentitySequencesAsync(context);
    }

    private static async Task SyncIdentitySequencesAsync(ApplicationDbContext context)
    {
        if (!context.Database.IsRelational()
            || context.Database.ProviderName?.Contains("Npgsql", StringComparison.Ordinal) != true)
            return;

        foreach (var (table, column) in new (string Table, string Column)[]
        {
            ("Users", "UserId"),
            ("Assets", "AssetId"),
            ("AuditLogs", "LogId"),
            ("WindowsAgents", "AgentId"),
            ("Commands", "CommandId")
        })
        {
            var sql = string.Format(
                """
                SELECT setval(pg_get_serial_sequence('"{0}"', '{1}'), s.mx)
                FROM (SELECT MAX("{1}") AS mx FROM "{0}") s
                WHERE s.mx IS NOT NULL
                """,
                table,
                column);
            await context.Database.ExecuteSqlRawAsync(sql);
        }
    }
}
