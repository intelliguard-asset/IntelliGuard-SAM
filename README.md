# IntelliGuard - Smart Asset Manager

## Deploy

One app container serves the API and the Expo web build, and runs the OCR service on `127.0.0.1:5001`. Postgres is a second container. A source change is in the image only after a rebuild.

```bash
cp .env.example .env   # set POSTGRES_PASSWORD and JWT_SECRET (32+ characters)
docker compose up -d --build
```

## Windows agent (test-only)

On each PC, publish the agent, set `Agent:BaseUrl`, `Agent:AgentId`, `Agent:AssetId`, `Agent:Username`, and `Agent:Password` in `appsettings.json`, then install it as a service. LocalSystem is required so the lock command can disconnect the console session.

```bat
dotnet publish windows-agent\IntelliGuard.WindowsAgent\IntelliGuard.WindowsAgent\IntelliGuard.WindowsAgent.csproj -c Release -r win-x64 --self-contained -o C:\IntelliGuard\Agent
sc.exe create IntelliGuardAgent binPath= "C:\IntelliGuard\Agent\IntelliGuard.WindowsAgent.exe" start= delayed-auto
sc.exe failure IntelliGuardAgent reset= 86400 actions= restart/5000/restart/5000/restart/5000
sc.exe start IntelliGuardAgent
```

