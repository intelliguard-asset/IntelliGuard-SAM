using System.Security.Claims;
using System.Text.Json;
using IntelliGuard.API.Data;
using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace IntelliGuard.API.Endpoints;

public static class AssetEndpoints
{
    public static void MapAssetEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/assets")
            .WithTags("Assets")
            .RequireAuthorization();

        group.MapGet("/", async (ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var assets = await db.Assets
                .OrderBy(a => a.AssetId)
                .Select(a => new
                {
                    a.AssetId,
                    a.SerialNumber,
                    a.ModelName,
                    a.CurrentStatus,
                    a.PurchaseDate,
                    a.Manufacturer,
                    a.Location,
                    a.WarrantyExpiry,
                    AssignedUser = a.AssignedUser != null ? new
                    {
                        a.AssignedUser.UserId,
                        a.AssignedUser.FullName,
                        a.AssignedUser.Email,
                        a.AssignedUser.Department
                    } : null
                })
                .ToListAsync(cancellationToken);

            return Results.Ok(assets);
        })
        .WithName("GetAllAssets");

        group.MapGet("/by-serial/{serial}", async (string serial, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var asset = await db.Assets
                .Include(a => a.AssignedUser)
                .Include(a => a.AuditLogs)
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.SerialNumber == serial, cancellationToken);

            return asset == null
                ? Results.NotFound(new { message = "Asset not found" })
                : Results.Ok(ToAssetResponse(asset));
        })
        .WithName("GetAssetBySerial");

        group.MapGet("/{id}", async (int id, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var asset = await db.Assets
                .Include(a => a.AssignedUser)
                .Include(a => a.AuditLogs)
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.AssetId == id, cancellationToken);

            return asset == null
                ? Results.NotFound(new { message = "Asset not found" })
                : Results.Ok(ToAssetResponse(asset));
        })
        .WithName("GetAssetById");

        group.MapPost("/", async (CreateAssetRequest request, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrWhiteSpace(request.SerialNumber) || string.IsNullOrWhiteSpace(request.ModelName))
                return Results.BadRequest(new { message = "Serial number and model name are required" });

            var status = request.CurrentStatus ?? AssetStatus.Active;
            if (!AssetStatus.IsAllowed(status))
                return Results.BadRequest(new { message = "Status must be Active, Stolen, or Maintenance" });

            if (string.Equals(status, AssetStatus.Stolen, StringComparison.OrdinalIgnoreCase))
                return Results.BadRequest(new { message = "Mark an asset stolen with PUT /api/assets/{id}/mark-stolen" });

            var assignedUserId = request.AssignedUserId == 0 ? null : request.AssignedUserId;
            if (assignedUserId is int userId
                && !await db.Users.AnyAsync(u => u.UserId == userId, cancellationToken))
                return Results.BadRequest(new { message = "Assigned user does not exist" });

            var serialNumber = request.SerialNumber.Trim();
            if (await db.Assets.AnyAsync(a => a.SerialNumber == serialNumber, cancellationToken))
                return Results.Conflict(new { message = "An asset with this serial number already exists" });

            var asset = new Asset
            {
                SerialNumber = serialNumber,
                ModelName = request.ModelName.Trim(),
                CurrentStatus = status,
                AssignedUserId = assignedUserId,
                PurchaseDate = AsUtc(request.PurchaseDate ?? DateTime.UtcNow),
                Manufacturer = EndpointHelpers.BlankToNull(request.Manufacturer),
                Location = EndpointHelpers.BlankToNull(request.Location),
                WarrantyExpiry = request.WarrantyExpiry is DateTime warranty ? AsUtc(warranty) : null
            };

            db.Assets.Add(asset);

            try
            {
                await db.SaveChangesAsync(cancellationToken);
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
            await db.SaveChangesAsync(cancellationToken);

            return Results.Created($"/api/assets/{asset.AssetId}", new
            {
                asset.AssetId,
                asset.SerialNumber,
                asset.ModelName,
                asset.CurrentStatus,
                asset.PurchaseDate,
                asset.Manufacturer,
                asset.Location,
                asset.WarrantyExpiry,
                asset.AssignedUserId
            });
        })
        .WithName("CreateAsset");

        group.MapPut("/{id}", async (
            int id,
            JsonElement rawPayload,
            IOptions<JsonOptions> jsonOptions,
            ApplicationDbContext db,
            ClaimsPrincipal user,
            CancellationToken cancellationToken) =>
        {
            var request = rawPayload.Deserialize<UpdateAssetRequest>(jsonOptions.Value.SerializerOptions)
                ?? throw new JsonException();

            var asset = await db.Assets.FindAsync([id], cancellationToken);
            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            if (request.CurrentStatus != null && !AssetStatus.IsAllowed(request.CurrentStatus))
                return Results.BadRequest(new { message = "Status must be Active, Stolen, or Maintenance" });

            if (string.Equals(request.CurrentStatus, AssetStatus.Stolen, StringComparison.OrdinalIgnoreCase))
                return Results.BadRequest(new { message = "Mark an asset stolen with PUT /api/assets/{id}/mark-stolen" });

            if (request.AssignedUserId is int assignedUserId and not 0
                && !await db.Users.AnyAsync(u => u.UserId == assignedUserId, cancellationToken))
                return Results.BadRequest(new { message = "Assigned user does not exist" });

            var changes = new List<string>();

            if (request.ModelName != null)
            {
                if (string.IsNullOrWhiteSpace(request.ModelName))
                    return Results.BadRequest(new { message = "Model name cannot be blank" });

                var modelName = request.ModelName.Trim();
                if (asset.ModelName != modelName)
                {
                    changes.Add($"ModelName: {asset.ModelName} -> {modelName}");
                    asset.ModelName = modelName;
                }
            }

            if (request.CurrentStatus != null && asset.CurrentStatus != request.CurrentStatus)
            {
                if (string.Equals(asset.CurrentStatus, AssetStatus.Stolen, StringComparison.OrdinalIgnoreCase))
                {
                    if (!user.IsInRole("Administrator"))
                        return Results.Forbid();

                    await ClearPendingLocksAsync(db, asset.AssetId, changes, cancellationToken);
                }

                changes.Add($"Status: {asset.CurrentStatus} -> {request.CurrentStatus}");
                asset.CurrentStatus = request.CurrentStatus;
            }

            if (request.AssignedUserId == 0)
            {
                if (asset.AssignedUserId != null)
                {
                    changes.Add($"AssignedUserId: {asset.AssignedUserId} -> none");
                    asset.AssignedUserId = null;
                }
            }
            else if (request.AssignedUserId.HasValue && asset.AssignedUserId != request.AssignedUserId)
            {
                changes.Add($"AssignedUserId: {asset.AssignedUserId} -> {request.AssignedUserId}");
                asset.AssignedUserId = request.AssignedUserId;
            }

            if (request.Manufacturer != null)
            {
                var manufacturer = EndpointHelpers.BlankToNull(request.Manufacturer);
                if (asset.Manufacturer != manufacturer)
                {
                    changes.Add($"Manufacturer: {asset.Manufacturer} -> {manufacturer}");
                    asset.Manufacturer = manufacturer;
                }
            }

            if (request.Location != null)
            {
                var location = EndpointHelpers.BlankToNull(request.Location);
                if (asset.Location != location)
                {
                    changes.Add($"Location: {asset.Location} -> {location}");
                    asset.Location = location;
                }
            }

            if (request.PurchaseDate is DateTime purchaseDate)
            {
                var utc = AsUtc(purchaseDate);
                if (asset.PurchaseDate != utc)
                {
                    changes.Add($"PurchaseDate: {asset.PurchaseDate:o} -> {utc:o}");
                    asset.PurchaseDate = utc;
                }
            }

            if (request.WarrantyExpiry is DateTime warrantyExpiry)
            {
                var utc = AsUtc(warrantyExpiry);
                if (asset.WarrantyExpiry != utc)
                {
                    changes.Add($"WarrantyExpiry: {asset.WarrantyExpiry:o} -> {utc:o}");
                    asset.WarrantyExpiry = utc;
                }
            }
            else if (EndpointHelpers.HasProperty(rawPayload, "warrantyExpiry") && asset.WarrantyExpiry != null)
            {
                changes.Add($"WarrantyExpiry: {asset.WarrantyExpiry:o} -> none");
                asset.WarrantyExpiry = null;
            }

            if (changes.Count > 0)
            {
                db.AuditLogs.Add(new AuditLog
                {
                    AssetId = asset.AssetId,
                    ActionType = "Updated",
                    Details = string.Join(", ", changes),
                    Timestamp = DateTime.UtcNow
                });
            }

            await db.SaveChangesAsync(cancellationToken);

            return Results.Ok(new
            {
                asset.AssetId,
                asset.SerialNumber,
                asset.ModelName,
                asset.CurrentStatus,
                asset.AssignedUserId,
                asset.PurchaseDate,
                asset.Manufacturer,
                asset.Location,
                asset.WarrantyExpiry
            });
        })
        .WithName("UpdateAsset");

        group.MapDelete("/{id}", async (int id, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var asset = await db.Assets.FindAsync([id], cancellationToken);
            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            db.Assets.Remove(asset);
            await db.SaveChangesAsync(cancellationToken);
            return Results.NoContent();
        })
        .WithName("DeleteAsset")
        .RequireAuthorization("Admin");

        group.MapPut("/{id}/mark-stolen", async (int id, ApplicationDbContext db, ClaimsPrincipal user, CancellationToken cancellationToken) =>
        {
            var asset = await db.Assets
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.AssetId == id, cancellationToken);

            if (asset == null)
                return Results.NotFound(new { message = "Asset not found" });

            if (!user.IsInRole("Administrator") && asset.AssignedUserId != user.GetUserId())
                return Results.Forbid();

            var alreadyStolen = string.Equals(asset.CurrentStatus, AssetStatus.Stolen, StringComparison.OrdinalIgnoreCase);
            if (!alreadyStolen)
            {
                asset.CurrentStatus = AssetStatus.Stolen;

                var reporter = user.FindFirstValue("fullName");
                if (string.IsNullOrWhiteSpace(reporter))
                    reporter = "user";

                db.AuditLogs.Add(new AuditLog
                {
                    AssetId = asset.AssetId,
                    ActionType = "StatusChange",
                    Details = $"Marked as Stolen by {reporter}",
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

                await db.SaveChangesAsync(cancellationToken);
            }

            return Results.Ok(new
            {
                message = alreadyStolen
                    ? "Asset is already marked as stolen."
                    : asset.WindowsAgent != null
                        ? "Asset marked as stolen. Lock command queued."
                        : "Asset marked as stolen.",
                asset.AssetId,
                asset.CurrentStatus,
                hasAgent = asset.WindowsAgent != null
            });
        })
        .WithName("MarkAssetStolen");
    }

    private static object ToAssetResponse(Asset asset) => new
    {
        asset.AssetId,
        asset.SerialNumber,
        asset.ModelName,
        asset.CurrentStatus,
        asset.PurchaseDate,
        asset.Manufacturer,
        asset.Location,
        asset.WarrantyExpiry,
        AssignedUser = asset.AssignedUser != null ? new
        {
            asset.AssignedUser.UserId,
            asset.AssignedUser.FullName,
            asset.AssignedUser.Email,
            asset.AssignedUser.Department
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
            isOnline = asset.WindowsAgent.LastCheckIn >= DateTime.UtcNow.AddSeconds(-45),
            status = asset.WindowsAgent.LastCheckIn >= DateTime.UtcNow.AddSeconds(-45) ? "Online" : "Offline",
            asset.WindowsAgent.Hostname,
            asset.WindowsAgent.OsVersion,
            asset.WindowsAgent.AgentVersion,
            asset.WindowsAgent.IsRevoked
        } : null
    };

    private static async Task ClearPendingLocksAsync(
        ApplicationDbContext db,
        int assetId,
        List<string> changes,
        CancellationToken cancellationToken)
    {
        var agentId = await db.WindowsAgents
            .Where(a => a.AssetId == assetId)
            .Select(a => (int?)a.AgentId)
            .FirstOrDefaultAsync(cancellationToken);

        if (agentId is null)
            return;

        var pending = await db.Commands
            .Where(c => c.AgentId == agentId && c.CommandList == "Lock" && !c.IsExecuted)
            .ToListAsync(cancellationToken);

        if (pending.Count == 0)
            return;

        foreach (var command in pending)
            command.IsExecuted = true;

        changes.Add("Cleared pending Lock commands");
    }

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(value, DateTimeKind.Utc)
            : value.ToUniversalTime();
}

public record CreateAssetRequest(
    string SerialNumber,
    string ModelName,
    string? CurrentStatus,
    int? AssignedUserId,
    DateTime? PurchaseDate,
    string? Manufacturer,
    string? Location,
    DateTime? WarrantyExpiry
);

public record UpdateAssetRequest(
    string? ModelName,
    string? CurrentStatus,
    int? AssignedUserId,
    DateTime? PurchaseDate,
    string? Manufacturer,
    string? Location,
    DateTime? WarrantyExpiry
);
