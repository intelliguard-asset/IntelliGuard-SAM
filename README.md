<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/sam-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/sam-logo-light.svg">
    <img alt="SAM - Smart Asset Manager" src="docs/assets/sam-logo-light.svg" width="200">
  </picture>
</p>

# IntelliGuard - Smart Asset Manager (SAM)

Self-hosted IT asset manager for tracking hardware with QR codes, scanning receipts with OCR, and locking stolen Windows PCs.

[![CI status](https://github.com/intelliguard-asset/IntelliGuard-SAM/actions/workflows/ci.yml/badge.svg)](https://github.com/intelliguard-asset/IntelliGuard-SAM/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-022f35.svg)](LICENSE)

## Architecture

```mermaid
flowchart LR
  Client["Expo Mobile & Web UI"] -->|JWT Bearer| API[".NET 10 Web API (:8080)"]
  API --> DB[("PostgreSQL 18")]
  API -->|"127.0.0.1:5001"| OCR["FastAPI + Tesseract OCR"]
  Agent["Windows Agent Service"] -->|"X-Agent-Key (15s heartbeat)"| API
```

- Role-based (`Administrator`, `Staff`) inventory tracking with serial lookup, user assignments, warranty dates, and audit logs.
- Invoice OCR extracts `vendorName`, `invoiceDate`, and `totalAmount` from receipt photos using FastAPI, OpenCV, and Tesseract.
- When an asset is marked `Stolen`, the Windows agent locks active console sessions within 5 seconds and keeps the lock across reboots even offline.
- One Docker container serves the .NET 10 API, Expo web build, and internal OCR service alongside PostgreSQL 18.

## Quick start

### Prerequisites

- Docker and Docker Compose

### Deploy with Docker Compose

1. Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD`, `JWT_SECRET` (32+ characters), and `ADMIN_INITIAL_PASSWORD`:

```bash
cp .env.example .env
docker compose up -d --build
```

2. Check that the API and database are healthy, then open `http://localhost:8080`:

```bash
curl http://localhost:8080/api/health
```

> [!NOTE]
> The `app` container bundles the .NET API, Expo web build, and Python OCR service. Rebuild with `docker compose up -d --build` after any source change.

## Windows agent enrollment

Target Windows 10/11 PCs do not need the .NET runtime installed. Publish the self-contained binary and enroll it against your self-hosted server with a one-time Admin enrollment token (`Connect Device` in the UI or `POST /api/agents/enrollment-tokens`):

```bash
dotnet publish windows-agent/IntelliGuard.WindowsAgent/IntelliGuard.WindowsAgent/IntelliGuard.WindowsAgent.csproj -p:PublishProfile=win-x64
```

Copy `IntelliGuard.WindowsAgent.exe`, `appsettings.json` (with `Agent:BaseUrl` set to your server), and `windows-agent/scripts/install-agent.ps1` to the target PC, then run in an elevated PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\install-agent.ps1 -EnrollmentToken "ig_enr_..."
```

The service runs as `LocalSystem` so the lock command can disconnect active Windows console sessions. See [the Windows Agent guide](windows-agent/README.md) for offline lockdown behavior and uninstall steps.

## Components

| Component | Stack | Documentation |
| --- | --- | --- |
| Backend API | .NET 10, EF Core, PostgreSQL 18 | [Backend API guide](backend/README.md) |
| Mobile & Web Client | React Native, Expo Router, TypeScript | [Mobile client guide](mobile/README.md) |
| Invoice OCR Service | Python 3.12, FastAPI, OpenCV, Tesseract | [AI OCR service guide](ai-service/README.md) |
| Windows Agent | C# .NET Windows Service | [Windows Agent guide](windows-agent/README.md) |
| Showcase Site | Static HTML/CSS/JS | [Showcase website](website/index.html) |

## Running tests

Run the same suites executed by [the CI workflow](.github/workflows/ci.yml):

```bash
# Backend API & Windows Agent (.NET 10 SDK)
dotnet test backend/IntelliGuard.API.Tests/IntelliGuard.API.Tests.csproj
dotnet test windows-agent/IntelliGuard.WindowsAgent/IntelliGuard.WindowsAgent.Tests/IntelliGuard.WindowsAgent.Tests.csproj

# Mobile & Web client (Node 22)
cd mobile && npm ci && npm test && npx tsc --noEmit

# Invoice OCR service (Python 3.12 + tesseract-ocr)
cd ai-service && pip install -r requirements.txt -r requirements-dev.txt && python -m pytest
```

## License

Licensed under the [MIT License](LICENSE) © 2026 IntelliGuard Smart Asset Manager Team.
