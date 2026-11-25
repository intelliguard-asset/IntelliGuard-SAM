using IntelliGuard.API.Data;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class AgentEndpoints
{
    public static void MapAgentEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/agents")
            .WithTags("Agents")
            .RequireAuthorization();

        group.MapGet("/{agentId}/commands", async (int agentId, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var agent = await db.WindowsAgents
                .Include(a => a.Asset)
                .FirstOrDefaultAsync(a => a.AgentId == agentId, cancellationToken);

            if (agent == null)
                return Results.NotFound(new { message = "Agent not found" });

            agent.LastCheckIn = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);

            var pendingCommands = await db.Commands
                .Where(c => c.AgentId == agentId && !c.IsExecuted)
                .OrderBy(c => c.CreatedAt)
                .Select(c => new
                {
                    c.CommandId,
                    c.CommandList,
                    c.CreatedAt,
                    c.IsExecuted
                })
                .ToListAsync(cancellationToken);

            return Results.Ok(new
            {
                agentId = agent.AgentId,
                assetStatus = agent.Asset?.CurrentStatus,
                commands = pendingCommands,
                timestamp = DateTime.UtcNow
            });
        })
        .WithName("GetAgentCommands");

        group.MapPost("/{agentId}/commands/{commandId}/complete", async (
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

        group.MapPost("/{agentId}/heartbeat", async (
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

            agent.LastCheckIn = DateTime.UtcNow;
            agent.Status = request.Status ?? "Online";

            var report = await db.HealthReports
                .FirstOrDefaultAsync(r => r.AssetId == agent.AssetId, cancellationToken);
            if (report == null)
            {
                db.HealthReports.Add(new HealthReport
                {
                    AssetId = agent.AssetId,
                    CurrentStatus = agent.Status,
                    BatteryHealth = request.BatteryHealth,
                    ReportDate = DateTime.UtcNow
                });
            }
            else
            {
                report.CurrentStatus = agent.Status;
                report.BatteryHealth = request.BatteryHealth;
                report.ReportDate = DateTime.UtcNow;
            }

            await db.SaveChangesAsync(cancellationToken);

            return Results.Ok(new
            {
                message = "Heartbeat received",
                agentId = agent.AgentId,
                assetId = agent.AssetId,
                assetStatus = agent.Asset?.CurrentStatus,
                timestamp = DateTime.UtcNow
            });
        })
        .WithName("AgentHeartbeat");
    }
}

public record CommandResultRequest(string Result);
public record HeartbeatRequest(string? Status, int? BatteryHealth);
