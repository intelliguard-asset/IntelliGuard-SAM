using Microsoft.Extensions.Logging;
using System;

namespace IntelliGuard.WindowsAgent.Services.Commands
{
    internal class CommandHandler
    {
        private readonly LockCommand _lockCommand;
        private readonly WipeCommand _wipeCommand;
        private readonly ILogger<CommandHandler> _logger;

        public CommandHandler(
            LockCommand lockCommand,
            WipeCommand wipeCommand,
            ILogger<CommandHandler> logger)
        {
            _lockCommand = lockCommand;
            _wipeCommand = wipeCommand;
            _logger = logger;
        }

        public bool Execute(string command)
        {
            if (string.IsNullOrWhiteSpace(command))
            {
                _logger.LogWarning("Empty command received.");
                return false;
            }

            if (command.Equals(
                "Lock",
                StringComparison.OrdinalIgnoreCase))
            {
                return _lockCommand.Execute();
            }

            if (command.Equals(
                "Wipe",
                StringComparison.OrdinalIgnoreCase))
            {
                return _wipeCommand.Execute();
            }

            _logger.LogWarning(
                "Unknown command received: {Command}",
                command
            );

            return false;
        }
    }
}