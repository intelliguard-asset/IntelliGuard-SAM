using System.Security.Claims;
using System.Security.Cryptography;
using IntelliGuard.API.Data;
using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class AgentEndpoints
{
    public static void MapAgentEndpoints(this WebApplication app)
    {
        var adminGroup = app.MapGroup("/api/agents")
            .WithTags("Agents")
            .RequireAuthorization("Admin");

        adminGroup.MapPost("/enrollment-tokens", async (
            CreateEnrollmentTokenRequest? request,
            ApplicationDbContext db,
            ClaimsPrincipal user,
            CancellationToken cancellationToken) =>
        {
            var ttlMinutes = Math.Clamp(request?.TtlMinutes ?? 60, 1, 10080);
            var maxUses = Math.Clamp(request?.MaxUses ?? 1, 1, 1000);
            var allowReenroll = request?.AllowReenroll ?? false;

            var rawToken = $"ig_enr_{WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(24))}";
            var entity = new AgentEnrollmentToken
            {
                TokenHash = AgentKeyHasher.Hash(rawToken),
                ExpiresAt = DateTime.UtcNow.AddMinutes(ttlMinutes),
                MaxUses = maxUses,
                AllowReenroll = allowReenroll,
                CreatedByUserId = user.GetUserId(),
                CreatedAt = DateTime.UtcNow
            };

            db.AgentEnrollmentTokens.Add(entity);
            await db.SaveChangesAsync(cancellationToken);

            return Results.Created($"/api/agents/enrollment-tokens/{entity.Id}", new
            {
                entity.Id,
                token = rawToken,
                entity.ExpiresAt,
                entity.MaxUses,
                entity.AllowReenroll
            });
        })
        .WithName("CreateEnrollmentToken");

        adminGroup.MapPost("/{agentId:int}/revoke", async (
            int agentId,
            ApplicationDbContext db,
            CancellationToken cancellationToken) =>
        {
            var agent = await db.WindowsAgents.FindAsync([agentId], cancellationToken);
            if (agent is null)
                return Results.NotFound(new { message = "Agent not found" });

            agent.IsRevoked = true;
            await db.SaveChangesAsync(cancellationToken);

            return Results.Ok(new { message = "Agent key revoked", agent.AgentId, agent.IsRevoked });
        })
        .WithName("RevokeAgent");

        app.MapPost("/api/agents/enroll", async (
            EnrollAgentRequest request,
            ApplicationDbContext db,
            CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrWhiteSpace(request.EnrollmentToken) || string.IsNullOrWhiteSpace(request.SerialNumber))
                return Results.BadRequest(new { message = "EnrollmentToken and SerialNumber are required" });

            var tokenHash = AgentKeyHasher.Hash(request.EnrollmentToken.Trim());
            var token = await db.AgentEnrollmentTokens
                .FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);

            if (token is null || token.IsRevoked || token.ExpiresAt <= DateTime.UtcNow || token.UseCount >= token.MaxUses)
                return Results.Json(new { message = "Invalid, expired, or exhausted enrollment token" }, statusCode: StatusCodes.Status401Unauthorized);

            var serial = request.SerialNumber.Trim();
            var asset = await db.Assets
                .Include(a => a.WindowsAgent)
                .FirstOrDefaultAsync(a => a.SerialNumber == serial, cancellationToken);

            if (asset is null)
            {
                asset = new Asset
                {
                    SerialNumber = serial,
                    ModelName = EndpointHelpers.BlankToNull(request.ModelName)
                        ?? EndpointHelpers.BlankToNull(request.Hostname)
                        ?? "Windows Workstation",
                    CurrentStatus = AssetStatus.Active,
                    PurchaseDate = DateTime.UtcNow
                };
                db.Assets.Add(asset);
                await db.SaveChangesAsync(cancellationToken);
            }

            if (asset.WindowsAgent is not null && !asset.WindowsAgent.IsRevoked && !token.AllowReenroll)
                return Results.Conflict(new { message = "An active agent is already enrolled for this serial number" });

            var rawKey = $"ig_agt_{WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32))}";
            var keyHash = AgentKeyHasher.Hash(rawKey);

            var agent = asset.WindowsAgent;
            if (agent is null)
            {
                agent = new WindowsAgent
                {
                    AssetId = asset.AssetId
                };
                db.WindowsAgents.Add(agent);
            }

            agent.TokenHash = keyHash;
            agent.IsRevoked = false;
            agent.LastCheckIn = DateTime.UtcNow;
            agent.Hostname = EndpointHelpers.BlankToNull(request.Hostname);
            agent.OsVersion = EndpointHelpers.BlankToNull(request.OsVersion);
            agent.AgentVersion = EndpointHelpers.BlankToNull(request.AgentVersion);

            token.UseCount += 1;
            await db.SaveChangesAsync(cancellationToken);

            return Results.Ok(new
            {
                agentId = agent.AgentId,
                assetId = asset.AssetId,
                apiKey = rawKey
            });
        })
        .WithTags("Agents")
        .AllowAnonymous()
        .WithName("EnrollAgent");

        var agentGroup = app.MapGroup("/api/agents")
            .WithTags("Agents")
            .RequireAuthorization(policy =>
                policy.AddAuthenticationSchemes(AgentKeyAuthenticationHandler.SchemeName)
                      .RequireAuthenticatedUser())
            .AddEndpointFilter(async (context, next) =>
            {
                if (!context.HttpContext.Request.RouteValues.TryGetValue("agentId", out var rawRouteId)
                    || !int.TryParse(rawRouteId?.ToString(), out var routeAgentId))
                {
                    return Results.Forbid();
                }

                var claimAgentId = context.HttpContext.User.FindFirstValue("agent_id");
                if (!int.TryParse(claimAgentId, out var authedAgentId) || authedAgentId != routeAgentId)
                    return Results.Forbid();

                return await next(context);
            });

        agentGroup.MapGet("/{agentId:int}/commands", async (int agentId, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var agent = await db.WindowsAgents
                .Include(a => a.Asset)
                .FirstOrDefaultAsync(a => a.AgentId == agentId, cancellationToken);

            if (agent == null)
                return Results.NotFound(new { message = "Agent not found" });

            agent.LastCheckIn = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);

            var pendingCommands = await GetPendingCommandsAsync(db, agentId, cancellationToken);

            return Results.Ok(new
            {
                agentId = agent.AgentId,
                assetStatus = agent.Asset?.CurrentStatus,
                commands = pendingCommands,
                timestamp = DateTime.UtcNow
            });
        })
        .WithName("GetAgentCommands");

        agentGroup.MapPost("/{agentId:int}/commands/{commandId:int}/complete", async (
            int agentId,
            int commandId,
            CommandResultRequest request,
            ApplicationDbContext db) =>
        {
            var command = await db.Commands
                .Include(c => c.Agent)
                .ThenInclude(a => a!.Asset)
                .FirstOrDefaultAsync(c => c.CommandId == commandId && c.AgentId == agentId);

            if (command == null)
                return Results.NotFound(new { message = "Command not found" });

            if (command.IsExecuted)
                return Results.Ok(new
                {
                    message = "Command already marked as executed",
                    commandId,
                    command.CommandList
                });

            command.IsExecuted = true;

            db.AuditLogs.Add(new AuditLog
            {
                AssetId = command.Agent!.AssetId,
                ActionType = $"{command.CommandList}Command",
                Details = $"Command executed: {command.CommandList}. Result: {request.Result}",
                Timestamp = DateTime.UtcNow
            });

            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                message = "Command marked as executed",
                commandId,
                command.CommandList
            });
        })
        .WithName("CompleteCommand");

        agentGroup.MapPost("/{agentId:int}/heartbeat", async (
            int agentId,
            HeartbeatRequest request,
            ApplicationDbContext db,
            CancellationToken cancellationToken) =>
        {
            var agent = await db.WindowsAgents
                .Include(a => a.Asset)
                .FirstOrDefaultAsync(a => a.AgentId == agentId, cancellationToken);

            if (agent == null)
                return Results.NotFound(new { message = "Agent not found" });

            var now = DateTime.UtcNow;
            agent.LastCheckIn = now;

            // Only persist HealthReport when battery telemetry is provided and changed meaningfully (or stale > 5m).
            if (request.BatteryHealth.HasValue)
            {
                var report = await db.HealthReports
                    .FirstOrDefaultAsync(r => r.AssetId == agent.AssetId, cancellationToken);
                if (report == null)
                {
                    db.HealthReports.Add(new HealthReport
                    {
                        AssetId = agent.AssetId,
                        CurrentStatus = request.Status ?? "Online",
                        BatteryHealth = request.BatteryHealth,
                        ReportDate = now
                    });
                }
                else if (Math.Abs((report.BatteryHealth ?? -1) - request.BatteryHealth.Value) >= 5
                    || (now - report.ReportDate) >= TimeSpan.FromMinutes(5))
                {
                    report.CurrentStatus = request.Status ?? "Online";
                    report.BatteryHealth = request.BatteryHealth;
                    report.ReportDate = now;
                }
            }

            await db.SaveChangesAsync(cancellationToken);

            var pendingCommands = await GetPendingCommandsAsync(db, agentId, cancellationToken);

            return Results.Ok(new
            {
                message = "Heartbeat received",
                agentId = agent.AgentId,
                assetId = agent.AssetId,
                assetStatus = agent.Asset?.CurrentStatus,
                commands = pendingCommands,
                timestamp = now
            });
        })
        .WithName("AgentHeartbeat");
    }

    private static Task<List<PendingCommandDto>> GetPendingCommandsAsync(
        ApplicationDbContext db,
        int agentId,
        CancellationToken cancellationToken) =>
        db.Commands
            .Where(c => c.AgentId == agentId && !c.IsExecuted)
            .OrderBy(c => c.CreatedAt)
            .Select(c => new PendingCommandDto(c.CommandId, c.CommandList, c.CreatedAt, c.IsExecuted))
            .ToListAsync(cancellationToken);
}

public sealed record PendingCommandDto(int CommandId, string CommandList, DateTime CreatedAt, bool IsExecuted);
public record CreateEnrollmentTokenRequest(int? TtlMinutes, int? MaxUses, bool? AllowReenroll);
public record EnrollAgentRequest(
    string EnrollmentToken,
    string SerialNumber,
    string? ModelName,
    string? Hostname,
    string? OsVersion,
    string? AgentVersion);
public record CommandResultRequest(string Result);
public record HeartbeatRequest(string? Status, int? BatteryHealth);
