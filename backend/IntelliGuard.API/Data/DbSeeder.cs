using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(ApplicationDbContext context)
    {
        // Check if data already exists
        if (await context.Users.AnyAsync())
        {
            return; // Database already seeded
        }

        // Seed Users
        var users = new List<User>
        {
            new User
            {
                UserId = 1,
                Username = "admin_01",
                FullName = "Administrator",
                Role = "Administrator",
                Email = "admin@intelliguard.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"), // Temporary password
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
            }
        };

        await context.Users.AddRangeAsync(users);
        await context.SaveChangesAsync();

        // Seed Assets
        var assets = new List<Asset>
        {
            new Asset
            {
                AssetId = 1001,
                SerialNumber = "SN-2024-001",
                ModelName = "MacBook Pro 16-inch",
                CurrentStatus = "Active",
                AssignedUserId = 2,
                PurchaseDate = new DateTime(2024, 2, 20, 0, 0, 0, DateTimeKind.Utc)
            },
            new Asset
            {
                AssetId = 1002,
                SerialNumber = "SN-2024-002",
                ModelName = "Dell XPS 15",
                CurrentStatus = "Stolen",
                AssignedUserId = 3,
                PurchaseDate = new DateTime(2024, 1, 15, 0, 0, 0, DateTimeKind.Utc)
            }
        };

        await context.Assets.AddRangeAsync(assets);
        await context.SaveChangesAsync();

        // Seed AuditLogs
        var auditLogs = new List<AuditLog>
        {
            new AuditLog
            {
                LogId = 501,
                AssetId = 1002,
                ActionType = "StatusChange",
                Details = "Marked as Stolen by Admin",
                Timestamp = new DateTime(2026, 2, 5, 10, 30, 0, DateTimeKind.Utc)
            },
            new AuditLog
            {
                LogId = 502,
                AssetId = 1002,
                ActionType = "LockCommand",
                Details = "Device Locked via Agent",
                Timestamp = new DateTime(2026, 2, 5, 10, 30, 45, DateTimeKind.Utc)
            }
        };

        await context.AuditLogs.AddRangeAsync(auditLogs);
        await context.SaveChangesAsync();

        //seed WindowsAgent
        var agent = new List<WindowsAgent>
        {
            new WindowsAgent
            {
                AgentId = 1,
                AssetId = 1002,
                LastCheckIn = DateTime.UtcNow,
                Status = "Online",
                Task = null
            }
        };
        await context.WindowsAgents.AddRangeAsync(agent);
        await context.SaveChangesAsync();

        // seed commands
        var commands = new List<Command>
        {
            new Command
            {
                CommandId = 1,
                CommandList = "Mark as stolen" ,
                AgentId = 1,
                CreatedAt = DateTime.UtcNow,
                IsExecuted = false,

            }
        }; 
        await context.Commands.AddRangeAsync(commands);
        await context.SaveChangesAsync();
    }   
}
