# Backend API (.NET Core)

IntelliGuard Smart Asset Manager - Backend API

## Setup

1. Install PostgreSQL and create a database named `intelliguard`
2. Update connection string in `IntelliGuard.API/appsettings.Development.json`
3. Run migrations:
```cmd
cd IntelliGuard.API
dotnet ef database update
```
4. Run the API:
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

The database is seeded with:
- 3 users (admin_01, staff_johnd, staff_johns)
- 2 assets (MacBook Pro, Dell XPS)
- Default password for all users: `Admin123!` or `Staff123!`

## Testing

Test the health endpoint:
```cmd
curl http://localhost:5236/api/health
```

Get all assets:
```cmd
curl http://localhost:5236/api/assets
```
