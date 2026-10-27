using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using IntelliGuard.WindowsAgent.Services.Commands;

namespace IntelliGuard.WindowsAgent.Services
{
    internal class LockdownEnforcementService : BackgroundService
    {
        private readonly LockdownState _lockdownState;
        private readonly LockCommand _lockCommand;
        private readonly ILogger<LockdownEnforcementService> _logger;

        public LockdownEnforcementService(
            LockdownState lockdownState,
            LockCommand lockCommand,
            ILogger<LockdownEnforcementService> logger)
        {
            _lockdownState = lockdownState;
            _lockCommand = lockCommand;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "Persistent lockdown enforcement service started."
            );

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    if (_lockdownState.IsLocked)
                    {
                        _logger.LogInformation(
                            "Persistent lockdown active. Enforcing lock."
                        );

                        _lockCommand.Execute();
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error enforcing persistent lockdown."
                    );
                }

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