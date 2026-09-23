# Windows Agent (C# Service)



**IntelliGuard Windows Agent**

Overview



The Windows Agent is the client-side component of the IntelliGuard Smart Asset Manager system. Its job is to continuously communicate with the backend API, monitor for commands, and execute them on the device.
This prototype focuses on proving the full command lifecycle from backend to agent and back.

**What It Does
**
The agent runs in a loop and performs the following:

Authenticates with the backend using JWT

Sends periodic heartbeat updates

Polls the API for pending commands

Simulates execution of received commands (e.g. Lock, Wipe)

Marks commands as completed after execution



This creates a full end-to-end flow between the backend and the device.



How It Works (Flow)

Agent starts and logs in to the API

Receives a JWT token for authentication

Sends a heartbeat to report device status

Polls for commands using /api/agents/{agentId}/commands

If a command exists:

Interprets the command type

Simulates execution

Sends completion request to backend

Waits and repeats the process

Example Flow

Backend: Mark asset as stolen

↓

Command created: "Lock"

↓

Agent polls API

↓

Agent receives command

↓

Agent simulates execution

↓

Agent marks command as completed

↓

Backend updates audit logs



**Project Structure**

IntelliGuard.WindowsAgent

├── Program.cs              # Main loop and agent workflow

├── Services

│   └── ApiClient.cs       # Handles API communication

└── Models

&#x20;   ├── LoginResponse.cs

&#x20;   ├── UserDto.cs

&#x20;   ├── CommandsResponse.cs

&#x20;   └── CommandDto.cs



**Running the Agent**

Prerequisites

.NET SDK installed

Backend API running (server VM)


**Steps**

Start the backend API:

dotnet run --urls "http://0.0.0.0:5236"

Update the base URL in the agent:

var baseUrl = "http://<SERVER\_VM\_IP>:5236";

Run the agent:

dotnet run


**Sample Output**

Windows Agent started...



\---- New Cycle ----

Login success.

Heartbeat sent.

Command received: Lock

Simulating system lock...

Command marked as completed.

Waiting 5 seconds...



**Notes**

Commands are processed one at a time (prototype behavior)

Execution is currently simulated for safety

Agent runs continuously using a timed loop

Authentication is handled using JWT tokens



**Future Improvements**

Convert Console App → Windows Service

Implement real system-level commands (e.g. LockWorkStation)

Add offline handling and retry logic

Improve command queue handling

Enhance logging and monitoring


**Summary**

This Windows Agent prototype demonstrates a command-driven architecture where backend events trigger actions on a client device through a secure and continuous communication loop.

