using IntelliGuard.API.Data;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class AgentEndpoints
{
    public static void MapAgentEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/agents").WithTags("Agents").RequireAuthorization();

        // GET /api/agents/{agentId}/commands - Agent polls for pending commands
        group.MapGet("/{agentId}/commands", async (int agentId, ApplicationDbContext db) =>
        {
            var agent = await db.WindowsAgents
                .Include(a => a.Asset)
                .Include(a => a.Commands)
                .FirstOrDefaultAsync(a => a.AgentId == agentId);

            if (agent == null)
                return Results.NotFound(new { message = "Agent not found" });

            // Update last check-in time
            agent.LastCheckIn = DateTime.UtcNow;
            await db.SaveChangesAsync();

            // Get pending commands
            var pendingCommands = agent.Commands
                .Where(c => !c.IsExecuted)
                .Select(c => new
                {
                    c.CommandId,
                    c.CommandList,
                    c.CreatedAt,
                    c.IsExecuted
                })
                .ToList();

            return Results.Ok(new
            {
                agentId = agent.AgentId,
                assetStatus = agent.Asset?.CurrentStatus,
                commands = pendingCommands,
                timestamp = DateTime.UtcNow
            });
        })
        .WithName("GetAgentCommands")
        .WithOpenApi();

        // POST /api/agents/{agentId}/commands/{commandId}/complete - Mark command as executed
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

            // Create audit log
            var auditLog = new AuditLog
            {
                AssetId = command.Agent!.AssetId,
                ActionType = $"{command.CommandList}Command",
                Details = $"Command executed: {command.CommandList}. Result: {request.Result}",
                Timestamp = DateTime.UtcNow
            };
            db.AuditLogs.Add(auditLog);

            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                message = "Command marked as executed",
                commandId,
                command.CommandList
            });
        })
        .WithName("CompleteCommand")
        .WithOpenApi();

        // POST /api/agents/{agentId}/heartbeat - Agent sends health report
        group.MapPost("/{agentId}/heartbeat", async (
            int agentId,
            HeartbeatRequest request,
            ApplicationDbContext db) =>
        {
            var agent = await db.WindowsAgents
                .Include(a => a.Asset)
                .FirstOrDefaultAsync(a => a.AgentId == agentId);

            if (agent == null)
                return Results.NotFound(new { message = "Agent not found" });

            agent.LastCheckIn = DateTime.UtcNow;
            agent.Status = request.Status ?? "Online";

            // Create health report
            var healthReport = new HealthReport
            {
                AssetId = agent.AssetId,
                CurrentStatus = request.Status ?? "Online",
                BatteryHealth = request.BatteryHealth,
                ReportDate = DateTime.UtcNow
            };
            db.HealthReports.Add(healthReport);

            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                message = "Heartbeat received",
                agentId,
                timestamp = DateTime.UtcNow
            });
        })
        .WithName("AgentHeartbeat")
        .WithOpenApi();
    }
}

public record CommandResultRequest(string Result);
public record HeartbeatRequest(string? Status, int? BatteryHealth);
