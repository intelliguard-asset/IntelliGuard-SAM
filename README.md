# IntelliGuard - Smart Asset Manager

## Deploy

One app container serves the API and the Expo web build, and runs the OCR service on `127.0.0.1:5001`. Postgres is a second container. A source change is in the image only after a rebuild.

```bash
cp .env.example .env   # set POSTGRES_PASSWORD and JWT_SECRET (32+ characters)
docker compose up -d --build
```

The app listens on port 8080. Point Nginx Proxy Manager at `http://<oracle-host>:8080`. Leave 8080 closed in the Oracle security list and on the host firewall. Open 80 and 443 only. In Cloudflare, add a proxied A record and set SSL to Full (strict). NPM terminates TLS.

`git pull && docker compose up -d --build` on the server ships later source changes. The `pgdata` volume keeps the database.

## Windows agent

On each PC, publish the agent, set `Agent:BaseUrl` in `appsettings.json` to `https://<domain>`, then install it as a service. LocalSystem is required so the lock command can disconnect the console session.

```bat
dotnet publish windows-agent\IntelliGuard.WindowsAgent\IntelliGuard.WindowsAgent\IntelliGuard.WindowsAgent.csproj -c Release -r win-x64 --self-contained -o C:\IntelliGuard\Agent
sc.exe create IntelliGuardAgent binPath= "C:\IntelliGuard\Agent\IntelliGuard.WindowsAgent.exe" start= delayed-auto
sc.exe failure IntelliGuardAgent reset= 86400 actions= restart/5000/restart/5000/restart/5000
sc.exe start IntelliGuardAgent
```

