using IntelliGuard.API.Data;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class AssetEndpoints
{
    public static void MapAssetEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/assets")
            .WithTags("Assets")
            .RequireAuthorization();

        group.MapGet("/", async (ApplicationDbContext db) =>
        {
            var assets = await db.Assets
                .Include(a => a.AssignedUser)
                .Select(a => new
                {
                    a.AssetId,
                    a.SerialNumber,
                    a.ModelName,
                    a.CurrentStatus,
                    a.PurchaseDate,
                    AssignedUser = a.AssignedUser != null ? new
                    {
                        a.AssignedUser.UserId,
                        a.AssignedUser.FullName,
                        a.AssignedUser.Email
                    } : null
                })
                .ToListAsync();

            return Results.Ok(assets);
        })
        .WithName("GetAllAssets");

        group.MapGet("/{id}", async (int id, ApplicationDbContext db) =>
        {
            var asset = await db.Assets
                .Include(a => a.AssignedUser)
                .Include(a => a.AuditLogs)
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.AssetId == id);

            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            return Results.Ok(new
            {
                asset.AssetId,
                asset.SerialNumber,
                asset.ModelName,
                asset.CurrentStatus,
                asset.PurchaseDate,
                AssignedUser = asset.AssignedUser != null ? new
                {
                    asset.AssignedUser.UserId,
                    asset.AssignedUser.FullName,
                    asset.AssignedUser.Email
                } : null,
                AuditLogs = asset.AuditLogs.Select(log => new
                {
                    log.LogId,
                    log.ActionType,
                    log.Details,
                    log.Timestamp
                }).OrderByDescending(l => l.Timestamp).ToList(),
                Agent = asset.WindowsAgent != null ? new
                {
                    asset.WindowsAgent.AgentId,
                    asset.WindowsAgent.LastCheckIn,
                    asset.WindowsAgent.Status
                } : null
            });
        })
        .WithName("GetAssetById");

        group.MapPost("/", async (CreateAssetRequest request, ApplicationDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(request.SerialNumber) || string.IsNullOrWhiteSpace(request.ModelName))
                return Results.BadRequest(new { message = "Serial number and model name are required" });

            var status = request.CurrentStatus ?? AssetStatus.Active;
            if (!AssetStatus.IsAllowed(status))
                return Results.BadRequest(new { message = "Status must be Active, Stolen, or Maintenance" });

            var serialNumber = request.SerialNumber.Trim();
            if (await db.Assets.AnyAsync(a => a.SerialNumber == serialNumber))
                return Results.Conflict(new { message = "An asset with this serial number already exists" });

            var asset = new Asset
            {
                SerialNumber = serialNumber,
                ModelName = request.ModelName.Trim(),
                CurrentStatus = status,
                AssignedUserId = request.AssignedUserId,
                PurchaseDate = request.PurchaseDate ?? DateTime.UtcNow
            };

            db.Assets.Add(asset);

            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Results.Conflict(new { message = "An asset with this serial number already exists" });
            }

            db.AuditLogs.Add(new AuditLog
            {
                AssetId = asset.AssetId,
                ActionType = "Created",
                Details = "Asset created",
                Timestamp = DateTime.UtcNow
            });
            await db.SaveChangesAsync();

            return Results.Created($"/api/assets/{asset.AssetId}", new
            {
                asset.AssetId,
                asset.SerialNumber,
                asset.ModelName,
                asset.CurrentStatus,
                asset.PurchaseDate
            });
        })
        .WithName("CreateAsset");

        group.MapPut("/{id}", async (int id, UpdateAssetRequest request, ApplicationDbContext db) =>
        {
            var asset = await db.Assets.FindAsync(id);
            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            if (request.CurrentStatus != null && !AssetStatus.IsAllowed(request.CurrentStatus))
                return Results.BadRequest(new { message = "Status must be Active, Stolen, or Maintenance" });

            var changes = new List<string>();

            if (request.ModelName != null && asset.ModelName != request.ModelName)
            {
                changes.Add($"ModelName: {asset.ModelName} -> {request.ModelName}");
                asset.ModelName = request.ModelName;
            }

            if (request.CurrentStatus != null && asset.CurrentStatus != request.CurrentStatus)
            {
                changes.Add($"Status: {asset.CurrentStatus} -> {request.CurrentStatus}");
                asset.CurrentStatus = request.CurrentStatus;
            }

            if (request.AssignedUserId.HasValue && asset.AssignedUserId != request.AssignedUserId)
            {
                changes.Add($"AssignedUserId: {asset.AssignedUserId} -> {request.AssignedUserId}");
                asset.AssignedUserId = request.AssignedUserId;
            }

            await db.SaveChangesAsync();

            if (changes.Count > 0)
            {
                db.AuditLogs.Add(new AuditLog
                {
                    AssetId = asset.AssetId,
                    ActionType = "Updated",
                    Details = string.Join(", ", changes),
                    Timestamp = DateTime.UtcNow
                });
                await db.SaveChangesAsync();
            }

            return Results.Ok(new
            {
                asset.AssetId,
                asset.SerialNumber,
                asset.ModelName,
                asset.CurrentStatus,
                asset.AssignedUserId
            });
        })
        .WithName("UpdateAsset");

        group.MapPut("/{id}/mark-stolen", async (int id, ApplicationDbContext db) =>
        {
            var asset = await db.Assets
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.AssetId == id);

            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            asset.CurrentStatus = AssetStatus.Stolen;

            db.AuditLogs.Add(new AuditLog
            {
                AssetId = asset.AssetId,
                ActionType = "StatusChange",
                Details = "Marked as Stolen by Admin",
                Timestamp = DateTime.UtcNow
            });

            if (asset.WindowsAgent != null)
            {
                db.Commands.Add(new Command
                {
                    AgentId = asset.WindowsAgent.AgentId,
                    CommandList = "Lock",
                    CreatedAt = DateTime.UtcNow,
                    IsExecuted = false
                });
            }

            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                message = "Asset marked as stolen. Lock command queued.",
                asset.AssetId,
                asset.CurrentStatus,
                hasAgent = asset.WindowsAgent != null
            });
        })
        .WithName("MarkAssetStolen")
        .RequireAuthorization("Admin");
    }
}

public record CreateAssetRequest(
    string SerialNumber,
    string ModelName,
    string? CurrentStatus,
    int? AssignedUserId,
    DateTime? PurchaseDate
);

public record UpdateAssetRequest(
    string? ModelName,
    string? CurrentStatus,
    int? AssignedUserId
);
