using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using System.Runtime.InteropServices;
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

        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool GetSystemPowerStatus(out SYSTEM_POWER_STATUS lpSystemPowerStatus);

        [StructLayout(LayoutKind.Sequential)]
        private struct SYSTEM_POWER_STATUS
        {
            public byte ACLineStatus;
            public byte BatteryFlag;
            public byte BatteryLifePercent;
            public byte SystemStatusFlag;
            public int BatteryLifeTime;
            public int BatteryFullLifeTime;
        }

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

            _agentId = configuration.GetValue<int>("Agent:AgentId", 1);
            _assetId = configuration.GetValue<int>("Agent:AssetId");

            if (_assetId <= 0)
            {
                throw new InvalidOperationException(
                    "Agent:AssetId must be configured with a valid asset ID."
                );
            }
        }

        internal static int? ReadBatteryPercent()
        {
            if (!OperatingSystem.IsWindows())
                return null;

            if (!GetSystemPowerStatus(out var status))
                return null;

            // 128 = No system battery (desktop/VM); 255 = Unknown percentage
            if ((status.BatteryFlag & 128) != 0 || status.BatteryLifePercent == 255)
                return null;

            return Math.Clamp((int)status.BatteryLifePercent, 0, 100);
        }

        internal async Task RunCycleAsync()
        {
            _logger.LogInformation("---- New Cycle ----");

            var heartbeat = await _apiClient.SendHeartbeatAsync(
                _agentId,
                "Online",
                ReadBatteryPercent()
            );

            bool validHeartbeat =
                heartbeat != null &&
                heartbeat.AgentId == _agentId &&
                heartbeat.AssetId == _assetId;

            if (validHeartbeat)
            {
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

            var commands = heartbeat?.Commands ?? await _apiClient.GetCommandsAsync(_agentId);

            if (commands == null || commands.Count == 0)
            {
                _logger.LogInformation("No commands.");
                return;
            }

            foreach (var command in commands)
            {
                _logger.LogInformation(
                    "Command received: {Command}",
                    command.CommandList
                );

                bool isLockCommand = string.Equals(
                    command.CommandList,
                    "Lock",
                    StringComparison.OrdinalIgnoreCase
                );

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
                    continue;
                }

                bool success = _commandHandler.Execute(command.CommandList);

                if (success)
                {
                    var completed = await _apiClient.CompleteCommandAsync(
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
                else if (!isLockCommand)
                {
                    await _apiClient.CompleteCommandAsync(
                        _agentId,
                        command.CommandId,
                        $"Command '{command.CommandList}' failed or is not supported"
                    );
                    _logger.LogWarning(
                        "Command {Command} failed or is unsupported; marked complete to avoid blocking queue.",
                        command.CommandList
                    );
                }
                else
                {
                    _logger.LogWarning(
                        "Lock command execution failed. Will retry next cycle."
                    );
                }
            }
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Windows Agent started...");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await RunCycleAsync();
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

                _logger.LogInformation("Waiting 15 seconds...");

                try
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(15),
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
