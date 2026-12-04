using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Microsoft.Extensions.Logging;

namespace IntelliGuard.WindowsAgent.Services.Commands
{
    internal class LockCommand
    {
        private readonly ILogger<LockCommand> _logger;

        public LockCommand(ILogger<LockCommand> logger)
        {
            _logger = logger;
        }

        [DllImport("kernel32.dll")]
        private static extern uint WTSGetActiveConsoleSessionId();

        [DllImport("wtsapi32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool WTSDisconnectSession(
            IntPtr hServer,
            uint sessionId,
            bool wait
        );

        [DllImport("wtsapi32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool WTSEnumerateSessions(
            IntPtr hServer,
            int reserved,
            int version,
            out IntPtr ppSessionInfo,
            out int pCount
        );

        [DllImport("wtsapi32.dll")]
        private static extern void WTSFreeMemory(IntPtr pMemory);

        [StructLayout(LayoutKind.Sequential)]
        private struct WTS_SESSION_INFO
        {
            public uint SessionID;
            public IntPtr pWinStationName;
            public WTS_CONNECTSTATE_CLASS State;
        }

        private enum WTS_CONNECTSTATE_CLASS
        {
            WTSActive = 0,
            WTSConnected = 1,
            WTSConnectQuery = 2,
            WTSShadow = 3,
            WTSDisconnected = 4,
            WTSIdle = 5,
            WTSListen = 6,
            WTSReset = 7,
            WTSDown = 8,
            WTSInit = 9
        }

        private static readonly IntPtr WTS_CURRENT_SERVER_HANDLE = IntPtr.Zero;

        public virtual bool Execute()
        {
            _logger.LogInformation("Executing Windows lock command across all active/connected sessions...");

            var sessionIds = GetLockableSessionIds();
            if (sessionIds.Count == 0)
            {
                uint consoleSession = WTSGetActiveConsoleSessionId();
                if (consoleSession == 0xFFFFFFFF)
                {
                    _logger.LogInformation("No active or connected Windows user sessions to lock.");
                    return true;
                }
                sessionIds.Add(consoleSession);
            }

            var allSucceeded = true;
            foreach (var sessionId in sessionIds)
            {
                if (WTSDisconnectSession(WTS_CURRENT_SERVER_HANDLE, sessionId, false))
                {
                    _logger.LogInformation("Disconnected Windows session {SessionId}.", sessionId);
                }
                else
                {
                    allSucceeded = false;
                    _logger.LogError(
                        "Failed to disconnect Windows session {SessionId}. Error code: {ErrorCode}",
                        sessionId,
                        Marshal.GetLastWin32Error());
                }
            }

            return allSucceeded;
        }

        private static List<uint> GetLockableSessionIds()
        {
            var result = new List<uint>();
            if (!WTSEnumerateSessions(WTS_CURRENT_SERVER_HANDLE, 0, 1, out var buffer, out var count))
                return result;

            try
            {
                var stride = Marshal.SizeOf<WTS_SESSION_INFO>();
                for (var i = 0; i < count; i++)
                {
                    var info = Marshal.PtrToStructure<WTS_SESSION_INFO>(IntPtr.Add(buffer, i * stride));
                    if (info.SessionID != 0 &&
                        (info.State == WTS_CONNECTSTATE_CLASS.WTSActive ||
                         info.State == WTS_CONNECTSTATE_CLASS.WTSConnected))
                    {
                        result.Add(info.SessionID);
                    }
                }
            }
            finally
            {
                WTSFreeMemory(buffer);
            }

            return result;
        }
    }
}
