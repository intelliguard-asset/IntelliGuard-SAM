# Backend API (.NET Core)

IntelliGuard Smart Asset Manager - Backend API

## Local Development Setup

1. **Prerequisites:**
   - .NET 10 SDK installed
   - PostgreSQL 18+ running (local or cloud)
   - Database named `intelliguard` created

2. **Configure Database Connection:**
   - Update `IntelliGuard.API/appsettings.Development.json`
   - Set your PostgreSQL connection string

3. **Run Migrations:**
```cmd
cd IntelliGuard.API
dotnet ef database update
```

4. **Start the API:**
```cmd
dotnet run
```

The API will start on `http://localhost:5236`

## API Endpoints

### Health Check
- `GET /api/health` - Check API and database connectivity

### Assets
- `GET /api/assets` - Get all assets
- `GET /api/assets/{id}` - Get asset by ID with audit logs
- `POST /api/assets` - Create new asset
- `PUT /api/assets/{id}` - Update asset
- `PUT /api/assets/{id}/mark-stolen` - Mark asset as stolen (triggers Kill Switch)

### Windows Agent
- `GET /api/agents/{agentId}/commands` - Agent polls for pending commands
- `POST /api/agents/{agentId}/commands/{commandId}/complete` - Mark command as executed
- `POST /api/agents/{agentId}/heartbeat` - Agent sends health report

## Sample Data

The database is automatically seeded with:
- 3 users (admin_01, staff_johnd, staff_johns)
- 2 assets (MacBook Pro, Dell XPS)
- Default passwords: `Admin123!` (admin) or `Staff123!` (staff)

## Testing Locally

Test the health endpoint:
```cmd
curl http://localhost:5236/api/health
```

Get all assets:
```cmd
curl http://localhost:5236/api/assets
```

## Team Testing

For team members to test:
1. Pull the latest `dev` branch
2. Update connection string to point to the shared cloud database
3. Run `dotnet run` in IntelliGuard.API folder
4. Test endpoints at `http://localhost:5236`
