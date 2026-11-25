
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
        private readonly LockdownState _lockdownState;

        private readonly int _agentId;
        private readonly int _assetId;
        private readonly string _username;
        private readonly string _password;

        public WindowsAgentWorker(
            ApiClient apiClient,
            CommandHandler commandHandler,
            LockdownState lockdownState,
            ILogger<WindowsAgentWorker> logger,
            IConfiguration configuration)
        {
            _apiClient = apiClient;
            _commandHandler = commandHandler;
            _lockdownState = lockdownState;
            _logger = logger;

            // Agent configuration
            _agentId = configuration.GetValue<int>("Agent:AgentId", 1);
            _assetId = configuration.GetValue<int>("Agent:AssetId");

            if (_assetId <= 0)
            {
                throw new InvalidOperationException(
                    "Agent:AssetId must be configured with a valid asset ID."
                );
            }

            _username = configuration["Agent:Username"]
                ?? throw new InvalidOperationException(
                    "Agent:Username is not configured.");

            _password = configuration["Agent:Password"]
                ?? throw new InvalidOperationException(
                    "Agent:Password is not configured.");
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

                    // Authenticate only when no cached token is present (cleared on 401)
                    if (!_apiClient.IsAuthenticated)
                    {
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
                    }

                    // Send heartbeat and retrieve asset status
                    var heartbeat = await _apiClient.SendHeartbeatAsync(
                        _agentId,
                        "Online",
                        85
                    );

                    bool validHeartbeat =
                        heartbeat != null &&
                        heartbeat.AgentId == _agentId &&
                        heartbeat.AssetId == _assetId;

                    if (validHeartbeat)
                    {
                        // Save status locally for persistent lockdown
                        _lockdownState.UpdateStatus(heartbeat!.AssetStatus);

                        _logger.LogInformation(
                            "Heartbeat sent. Asset {AssetId} status: {AssetStatus}. Lockdown: {IsLocked}",
                            heartbeat.AssetId,
                            heartbeat.AssetStatus,
                            _lockdownState.IsLocked
                        );
                    }
                    else
                    {
                        _logger.LogWarning(
                            "Heartbeat failed or returned invalid agent/asset information."
                        );
                    }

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

                        bool isLockCommand = string.Equals(
                            command.CommandList,
                            "Lock",
                            StringComparison.OrdinalIgnoreCase
                        );

                        // Only execute a new Lock command when
                        // the authenticated heartbeat confirms Stolen.
                        bool canExecuteLock =
                            validHeartbeat &&
                            string.Equals(
                                heartbeat!.AssetStatus,
                                "Stolen",
                                StringComparison.OrdinalIgnoreCase
                            );

                        if (isLockCommand && !canExecuteLock)
                        {
                            _logger.LogWarning(
                                "Skipping Lock command because the heartbeat did not confirm Stolen status."
                            );
                        }
                        else
                        {
                            // Execute command using existing CommandHandler
                            bool success = _commandHandler.Execute(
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
                    }
                    else
                    {
                        _logger.LogInformation("No commands.");
                    }
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error: {Message}",
                        ex.Message
                    );
                }

                _logger.LogInformation("Waiting 5 seconds...");

                try
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(5),
                        stoppingToken
                    );
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
            }
        }
    }
}
