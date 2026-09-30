# Windows Agent (C# Service)



**IntelliGuard Windows Agent**

# IntelliGuard Windows Agent (C# Service)

## Overview
The Windows Agent is the client-side background service component of the IntelliGuard Smart Asset Manager system. Running natively as a Windows Service, its job is to continuously communicate with the backend API, monitor for device commands, and execute them safely. This prototype proves the full command lifecycle and cross-VM communication architecture from backend to agent and back.

## What It Does
The agent runs in a continuous background loop and performs the following:
* Authenticates with the backend API using JWT tokens.
* Sends periodic heartbeats to report device status.
* Polls the API for pending commands via `/api/agents/{agentId}/commands`.
* Simulates execution of received commands (e.g., Lock, Wipe).
* Marks commands as completed back on the backend after execution.

---

## How It Works (Flow)
```text
Backend: Mark asset as stolen
  ↓
Command created: "Lock"
  ↓
Windows Agent polls API
  ↓
Agent receives command
  ↓
Agent simulates execution
  ↓
Agent marks command as completed
  ↓
Backend updates audit logs


Project Structure
Plaintext
IntelliGuard.WindowsAgent
├── Program.cs                         # Service setup and dependency injection host
├── Services
│   ├── ApiClient.cs                   # Handles secure API communication & JWT
│   └── WindowsAgentWorker.cs          # Main background worker loop and execution logic
└── Models
    ├── LoginResponse.cs
    ├── UserDto.cs
    ├── CommandsResponse.cs
    └── CommandDto.cs
```
## How It Works (Flow)
```text
Backend: Mark asset as stolen
  ↓
Command created: "Lock"
  ↓
Windows Agent polls API
  ↓
Agent receives command
  ↓
Agent simulates execution
  ↓
Agent marks command as completed
  ↓
Backend updates audit logs


Project Structure
Plaintext
IntelliGuard.WindowsAgent
├── Program.cs                         # Service setup and dependency injection host
├── Services
│   ├── ApiClient.cs                   # Handles secure API communication & JWT
│   └── WindowsAgentWorker.cs          # Main background worker loop and execution logic
└── Models
    ├── LoginResponse.cs
    ├── UserDto.cs
    ├── CommandsResponse.cs
    └── CommandDto.cs
```
Installation & Running

Prerequisites
.NET SDK installed on the client machine/VM.

Backend API running on the Server VM (configured to listen on all interfaces, e.g., http://0.0.0.0:5236).

1. Build the Release Executable
Compile the project into a release build:

```text
Bash
dotnet publish -c Release -o bin\release
```

2. Register as a Windows Service
Open PowerShell as Administrator on your client machine and register the service using sc create (ensure the path matches your machine's layout):

```text
DOS
sc create IntelliGuardAgent binPath= "C:\path\to\your\bin\release\IntelliGuard.WindowsAgent.exe" start= auto
```
3. Start, Stop, and Manage the Service
Manage the background service lifecycle using standard Windows commands:

```text
DOS
# Start the service
sc start IntelliGuardAgent

# Stop the service
sc stop IntelliGuardAgent

# Check status
sc query IntelliGuardAgent
```

Configuration
Inside your agent configuration or ApiClient.cs, make sure your base URL points directly to your Server VM's IP address (avoiding localhost when crossing VMs):

```text
C#
var baseUrl = "[http://192.168.56.101:5236](http://192.168.56.101:5236)";
```

Sample Event Logs / Output
When running or viewing logs via Windows Event Viewer (eventvwr):


```text
Windows Agent started...
---- New Cycle ----
Login success.
Heartbeat sent.
Command received: Lock
Simulating system lock...
Command marked as completed.
Waiting 5 seconds...


