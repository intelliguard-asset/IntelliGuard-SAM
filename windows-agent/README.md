# IntelliGuard Windows Agent (C# Service)

## Overview

The IntelliGuard Windows Agent is a background Windows Service responsible for communicating with the IntelliGuard backend API and executing device management commands.

The Agent is developed using C# and .NET and runs independently in the background, even when no user is actively using the application.

Its main purpose is to monitor an asset's status, process commands from the backend, and enforce security actions when a device is reported stolen.

The Agent now supports **persistent lockdown**, meaning a stolen device will continue to be locked even after a user signs back in, Windows restarts, or the backend connection is temporarily lost.

## Features

- **JWT Authentication:** Authenticates with the backend API before communicating with protected endpoints.
- **Heartbeat Monitoring:** Sends periodic heartbeats and receives the asset's current status from the backend.
- **Command Polling:** Checks the backend for pending commands through `/api/agents/{agentId}/commands`.
- **Command Execution:** Processes supported device commands, including Lock functionality.
- **Persistent Lockdown:** Continuously enforces Windows session locking while the asset is marked `Stolen`.
- **Local State Storage:** Saves the asset's lockdown status locally so enforcement can continue without backend connectivity.
- **Automatic Startup:** Runs as a Windows Service configured to start automatically when Windows boots.
- **Backend Recovery:** Resumes communication when the backend becomes available and updates the local lockdown state.
- **Command Status Reporting:** Reports command execution results to the backend.

## How It Works

### 1. Normal Operation

When the asset is marked `Active`, the Agent runs in the background and communicates with the backend API.

```text
Windows Agent starts
        ↓
Authenticates with backend using JWT
        ↓
Sends heartbeat
        ↓
Backend returns asset status: Active
        ↓
Agent saves local state: Active
        ↓
Agent polls for pending commands
        ↓
Waits 5 seconds and repeats
```

### 2. Persistent Lockdown

When an administrator marks an asset as `Stolen`, the backend returns the updated status through the heartbeat response.

The Agent saves the status locally and begins enforcing Windows session locking.

```text
Administrator marks asset as Stolen
        ↓
Backend database updates asset status
        ↓
Windows Agent sends heartbeat
        ↓
Backend returns asset status: Stolen
        ↓
Agent saves local lockdown state
        ↓
LockdownEnforcementService activates
        ↓
Windows session locks/disconnects
        ↓
User signs back in using PIN
        ↓
Agent locks session again
        ↓
Continues while asset remains Stolen
```

Lock enforcement runs approximately every 5 seconds while lockdown is active.

### 3. Backend Connection Loss

The Agent maintains its lockdown state locally.

If the backend becomes unavailable while an asset is marked `Stolen`, the Agent continues enforcing the lock using its saved state.

```text
Asset status: Stolen
        ↓
Agent saves lockdown.state
        ↓
Backend connection lost
        ↓
Agent cannot retrieve new status
        ↓
Local state remains Stolen
        ↓
Persistent locking continues
        ↓
Backend connection restored
        ↓
Agent resumes heartbeat communication
```

### 4. Restoring Normal Access

When an administrator changes the asset status back to `Active`, the Agent receives the updated status through its heartbeat response.

```text
Administrator marks asset as Active
        ↓
Backend updates asset status
        ↓
Agent receives Active status
        ↓
Local lockdown state updated
        ↓
Persistent locking stops
        ↓
User can access Windows normally
```

## Project Structure

```text
IntelliGuard.WindowsAgent/
│
├── Program.cs
│   # Windows Service host, logging and dependency injection
│
├── Services/
│   ├── ApiClient.cs
│   │   # Backend communication and JWT authentication
│   │
│   ├── WindowsAgentWorker.cs
│   │   # Heartbeats, command polling and execution reporting
│   │
│   ├── LockdownState.cs
│   │   # Manages and saves persistent lockdown status
│   │
│   ├── LockdownEnforcementService.cs
│   │   # Continuously enforces lockdown when required
│   │
│   └── Commands/
│       ├── CommandHandler.cs
│       ├── LockCommand.cs
│       └── WipeCommand.cs
│
├── Models/
│   ├── HeartbeatResponse.cs
│   ├── LoginResponse.cs
│   ├── UserDto.cs
│   ├── CommandsResponse.cs
│   └── CommandDto.cs
│
└── appsettings.json
    # Agent configuration
```

## Installation and Running

### Prerequisites

- Windows 10 or Windows 11
- .NET SDK for building the Agent
- Compatible .NET runtime on the client machine
- IntelliGuard backend API running and accessible over the network
- Administrator privileges to register the Windows Service

### 1. Configure the Agent

Update the `Agent` section in `appsettings.json`:

```json
{
  "Agent": {
    "BaseUrl": "http://192.168.0.28:5236",
    "AgentId": 1,
    "AssetId": 1002,
    "Username": "YOUR_USERNAME",
    "Password": "YOUR_PASSWORD"
  }
}
```

Replace the example values with your own configuration. Do not commit real credentials to GitHub.

The backend address must be reachable from the Windows machine running the Agent.

The current development setup uses HTTP on a private network. HTTPS should be used for production deployment.

### 2. Publish the Windows Agent

From the Windows Agent project directory, run:

```
