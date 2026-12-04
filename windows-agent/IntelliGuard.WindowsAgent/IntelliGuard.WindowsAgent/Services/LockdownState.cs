
using System;
using System.IO;
using System.Security.AccessControl;
using System.Security.Principal;

namespace IntelliGuard.WindowsAgent.Services
{
    internal class LockdownState
    {
        private readonly string _filePath;
        private readonly object _sync = new();

        private bool _isLocked;

        public bool IsLocked
        {
            get
            {
                lock (_sync)
                {
                    return _isLocked;
                }
            }
        }

        public string DirectoryPath { get; }

        public LockdownState(string? directoryOverride = null)
        {
            var directory = directoryOverride ?? Path.Combine(
                Environment.GetFolderPath(
                    Environment.SpecialFolder.CommonApplicationData),
                "IntelliGuard",
                "Agent"
            );
            DirectoryPath = directory;

            Directory.CreateDirectory(directory);

            // Restrict access to SYSTEM and Administrators.
            if (OperatingSystem.IsWindows())
            {
                var security = new DirectorySecurity();

                security.SetAccessRuleProtection(
                    isProtected: true,
                    preserveInheritance: false
                );

                foreach (var sidType in new[]
                {
                    WellKnownSidType.LocalSystemSid,
                    WellKnownSidType.BuiltinAdministratorsSid
                })
                {
                    var sid = new SecurityIdentifier(sidType, null);

                    security.AddAccessRule(
                        new FileSystemAccessRule(
                            sid,
                            FileSystemRights.FullControl,
                            InheritanceFlags.ContainerInherit |
                            InheritanceFlags.ObjectInherit,
                            PropagationFlags.None,
                            AccessControlType.Allow
                        )
                    );
                }

                new DirectoryInfo(directory).SetAccessControl(security);
            }

            _filePath = Path.Combine(
                directory,
                "lockdown.state"
            );

            try
            {
                if (File.Exists(_filePath))
                {
                    var savedStatus = File.ReadAllText(
                        _filePath
                    ).Trim();

                    // Only a saved Active state disables lockdown.
                    _isLocked = !savedStatus.Equals(
                        "Active",
                        StringComparison.OrdinalIgnoreCase
                    );
                }
            }
            catch (IOException)
            {
                // If the state cannot be read, retain lockdown.
                _isLocked = true;
            }
            catch (UnauthorizedAccessException)
            {
                _isLocked = true;
            }
        }

        public void UpdateStatus(string? assetStatus)
        {
            bool newLockedState;

            if (string.Equals(
                assetStatus,
                "Stolen",
                StringComparison.OrdinalIgnoreCase))
            {
                newLockedState = true;
            }
            else if (string.Equals(
                assetStatus,
                "Active",
                StringComparison.OrdinalIgnoreCase)
                || string.Equals(
                assetStatus,
                "Maintenance",
                StringComparison.OrdinalIgnoreCase))
            {
                newLockedState = false;
            }
            else
            {
                // Unknown status: keep existing state.
                return;
            }

            lock (_sync)
            {
                var temporaryPath = _filePath + ".tmp";

                try
                {
                    // Write the new state to a temporary file.
                    File.WriteAllText(
                        temporaryPath,
                        newLockedState ? "Stolen" : "Active"
                    );

                    // Replace the existing state atomically
                    // when supported by the filesystem.
                    File.Move(
                        temporaryPath,
                        _filePath,
                        overwrite: true
                    );

                    _isLocked = newLockedState;
                }
                finally
                {
                    if (File.Exists(temporaryPath))
                    {
                        File.Delete(temporaryPath);
                    }
                }
            }
        }
    }
}
