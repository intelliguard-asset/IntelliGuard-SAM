using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Text;

namespace IntelliGuard.WindowsAgent.Services
{
    internal class WindowsAgentWorker : BackgroundService
    {
        private readonly ApiClient _apiClient;
        private readonly ILogger<WindowsAgentWorker> _logger;
        private readonly int _agentId = 1;

        public WindowsAgentWorker(ApiClient apiClient, ILogger<WindowsAgentWorker> logger)
        {
            _apiClient = apiClient;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Windows Agent started...");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    _logger.LogInformation("---- New Cycle ----");

                    var loggedIn = await _apiClient.LoginAsync("admin_01", "Admin123!");
                    if (!loggedIn)
                    {
                        _logger.LogWarning("Login failed.");
                        await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
                        continue;
                    }

                    _logger.LogInformation("Login success.");

                    var heartbeatSent = await _apiClient.SendHeartbeatAsync(_agentId, "Online", 85);
                    _logger.LogInformation(heartbeatSent ? "Heartbeat sent." : "Heartbeat failed.");

                    var commands = await _apiClient.GetCommandsAsync(_agentId);

                    if (commands != null && commands.Count > 0)
                    {
                        var command = commands[0];
                        _logger.LogInformation("Command received: {Command}", command.CommandList);

                        if (command.CommandList.Equals("Lock", StringComparison.OrdinalIgnoreCase))
                        {
                            _logger.LogInformation("Simulating system lock...");
                        }
                        else if (command.CommandList.Equals("Wipe", StringComparison.OrdinalIgnoreCase))
                        {
                            _logger.LogInformation("Simulating system wipe...");
                        }
                        else
                        {
                            _logger.LogInformation("Unknown command. Simulating generic execution...");
                        }

                        var completed = await _apiClient.CompleteCommandAsync(
                            _agentId,
                            command.CommandId,
                            "Command executed successfully"
                        );

                        _logger.LogInformation(completed
                            ? "Command marked as completed."
                            : "Failed to complete command.");
                    }
                    else
                    {
                        _logger.LogInformation("No commands.");
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error: {Message}", ex.Message);
                }

                _logger.LogInformation("Waiting 5 seconds...\n");
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
        }
    }
}
