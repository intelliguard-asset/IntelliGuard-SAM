using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using IntelliGuard.WindowsAgent.Services.Commands;

namespace IntelliGuard.WindowsAgent.Services
{
    internal class WindowsAgentWorker : BackgroundService
    {
        private readonly ApiClient _apiClient;
        private readonly CommandHandler _commandHandler;
        private readonly ILogger<WindowsAgentWorker> _logger;

        private readonly int _agentId;
        private readonly string _username;
        private readonly string _password;

        public WindowsAgentWorker(
            ApiClient apiClient,
            CommandHandler commandHandler,
            ILogger<WindowsAgentWorker> logger,
            IConfiguration configuration)
        {
            _apiClient = apiClient;
            _commandHandler = commandHandler;
            _logger = logger;
            _agentId = configuration.GetValue("Agent:AgentId", 1);
            _username = configuration["Agent:Username"]
                ?? throw new InvalidOperationException("Agent:Username is not configured.");
            _password = configuration["Agent:Password"]
                ?? throw new InvalidOperationException("Agent:Password is not configured.");
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            _logger.LogInformation("Windows Agent started...");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    _logger.LogInformation("---- New Cycle ----");

                    // Authenticate with backend
                    var loggedIn = await _apiClient.LoginAsync(
                        _username,
                        _password
                    );

                    if (!loggedIn)
                    {
                        _logger.LogWarning("Login failed.");

                        await Task.Delay(
                            TimeSpan.FromSeconds(5),
                            stoppingToken
                        );

                        continue;
                    }

                    _logger.LogInformation("Login success.");

                    // Send heartbeat
                    var heartbeatSent =
                        await _apiClient.SendHeartbeatAsync(
                            _agentId,
                            "Online",
                            85
                        );

                    _logger.LogInformation(
                        heartbeatSent
                            ? "Heartbeat sent."
                            : "Heartbeat failed."
                    );

                    // Poll backend for pending commands
                    var commands =
                        await _apiClient.GetCommandsAsync(_agentId);

                    if (commands != null && commands.Count > 0)
                    {
                        var command = commands[0];

                        _logger.LogInformation(
                            "Command received: {Command}",
                            command.CommandList
                        );

                        // Send command to CommandHandler
                        bool success =
                            _commandHandler.Execute(
                                command.CommandList
                            );

                        if (success)
                        {
                            // Report successful execution
                            var completed =
                                await _apiClient.CompleteCommandAsync(
                                    _agentId,
                                    command.CommandId,
                                    "Command executed successfully"
                                );

                            _logger.LogInformation(
                                completed
                                    ? "Command marked as completed."
                                    : "Failed to mark command as completed."
                            );
                        }
                        else
                        {
                            _logger.LogWarning(
                                "Command execution failed. Command was not marked as completed."
                            );
                        }
                    }
                    else
                    {
                        _logger.LogInformation("No commands.");
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error: {Message}",
                        ex.Message
                    );
                }

                _logger.LogInformation(
                    "Waiting 5 seconds...\n"
                );

                await Task.Delay(
                    TimeSpan.FromSeconds(5),
                    stoppingToken
                );
            }
        }
    }
}