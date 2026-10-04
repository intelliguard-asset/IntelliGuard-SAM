using Microsoft.Extensions.Logging;

namespace IntelliGuard.WindowsAgent.Services.Commands
{
    internal class WipeCommand
    {
        private readonly ILogger<WipeCommand> _logger;

        public WipeCommand(ILogger<WipeCommand> logger)
        {
            _logger = logger;
        }

        public bool Execute()
        {
            // Wipe is intentionally not implemented
            // because it would be destructive.

            _logger.LogWarning(
                "Wipe command received. Wipe functionality is not implemented."
            );

            return false;
        }
    }
}