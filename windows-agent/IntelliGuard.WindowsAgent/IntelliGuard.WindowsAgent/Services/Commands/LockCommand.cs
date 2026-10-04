using Microsoft.Extensions.Logging;
using System;
using System.Runtime.InteropServices;

namespace IntelliGuard.WindowsAgent.Services.Commands
{
    internal class LockCommand
    {
        private readonly ILogger<LockCommand> _logger;

        public LockCommand(ILogger<LockCommand> logger)
        {
            _logger = logger;
        }

        // Gets the session ID of the user currently logged into
        // the physical/console session.
        [DllImport("kernel32.dll")]
        private static extern uint WTSGetActiveConsoleSessionId();

        // Disconnects the specified Windows session.
        [DllImport("wtsapi32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool WTSDisconnectSession(
            IntPtr hServer,
            uint sessionId,
            bool wait
        );

        private static readonly IntPtr WTS_CURRENT_SERVER_HANDLE = IntPtr.Zero;

        public bool Execute()
        {
            _logger.LogInformation(
                "Executing Windows lock command..."
            );

            uint sessionId = WTSGetActiveConsoleSessionId();

            // 0xFFFFFFFF means Windows could not identify
            // an active console session.
            if (sessionId == 0xFFFFFFFF)
            {
                _logger.LogError(
                    "No active Windows console session was found."
                );

                return false;
            }

            _logger.LogInformation(
                "Active Windows session found: {SessionId}",
                sessionId
            );

            bool success = WTSDisconnectSession(
                WTS_CURRENT_SERVER_HANDLE,
                sessionId,
                false
            );

            if (success)
            {
                _logger.LogInformation(
                    "Windows session {SessionId} was locked/disconnected successfully.",
                    sessionId
                );

                return true;
            }

            int errorCode = Marshal.GetLastWin32Error();

            _logger.LogError(
                "Failed to lock Windows session {SessionId}. Error code: {ErrorCode}",
                sessionId,
                errorCode
            );

            return false;
        }
    }
}