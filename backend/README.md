# Backend API (.NET Core)

IntelliGuard Smart Asset Manager — Backend API

## Quick Start

### Prerequisites

- .NET 10 SDK
- Docker Desktop (for PostgreSQL)

### 1. Start PostgreSQL

```bash
docker start sam_postgres
```

> If this is a fresh clone, create the container first:
> ```bash
> docker run -d --name sam_postgres -p 5432:5432 \
>   -e POSTGRES_PASSWORD=ItIsAVeryStrongPassword! \
>   -e POSTGRES_DB=intelliguard \
>   postgres:18
> ```

### 2. Run Migrations

```bash
cd IntelliGuard.API
dotnet ef database update
```

### 3. Start the API

```bash
dotnet run
```

The API runs at **http://localhost:5236**

---

## Authentication

The API uses **JWT Bearer tokens**. To get a token, call the login endpoint:

```
POST http://localhost:5236/api/auth/login
Content-Type: application/json

{
  "username": "admin_01",
  "password": "Admin123!"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "userId": 1,
    "username": "admin_01",
    "fullName": "Administrator",
    "role": "Administrator",
    "email": "admin@intelliguard.com",
    "department": "IT"
  }
}
```

Use the token in subsequent requests:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

### Test Accounts

| Username | Password | Role |
|----------|----------|------|
| `admin_01` | `Admin123!` | Administrator |
| `staff_johnd` | `Staff123!` | Staff |
| `staff_johns` | `Staff123!` | Staff |

---

## API Endpoints

### Public (no token required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check (API + database status) |
| `POST` | `/api/auth/login` | Login and get JWT token |
| `GET` | `/api/assets` | List all assets |
| `GET` | `/api/assets/{id}` | Get asset by ID (includes audit logs) |
| `POST` | `/api/assets` | Create new asset |
| `PUT` | `/api/assets/{id}` | Update asset |

### Protected (token required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `PUT` | `/api/assets/{id}/mark-stolen` | Mark asset as stolen (triggers Kill Switch) |
| `GET` | `/api/agents/{agentId}/commands` | Agent polls for pending commands |
| `POST` | `/api/agents/{agentId}/commands/{commandId}/complete` | Mark command as executed |
| `POST` | `/api/agents/{agentId}/heartbeat` | Agent sends health report |

---

## Sample Requests

### Create an Asset
```
POST http://localhost:5236/api/assets
Content-Type: application/json

{
  "serialNumber": "SN-2024-003",
  "modelName": "HP EliteBook 850"
}
```

### Mark Asset as Stolen (requires token)
```
PUT http://localhost:5236/api/assets/1001/mark-stolen
Authorization: Bearer <your-token-here>
```

### Agent Heartbeat (requires token)
```
POST http://localhost:5236/api/agents/1/heartbeat
Authorization: Bearer <your-token-here>
Content-Type: application/json

{
  "status": "Online",
  "batteryHealth": 85
}
```

---

## Seed Data

The database is automatically seeded on first run with:

- **3 users** — admin_01, staff_johnd, staff_johns
- **2 assets** — MacBook Pro 16-inch (Active), Dell XPS 15 (Stolen)
- **2 audit logs** — StatusChange + LockCommand for the stolen Dell XPS

---

## For Team Members

1. Pull the latest `main` branch
2. Make sure Docker is running and `sam_postgres` container is started
3. Run `dotnet ef database update` in `IntelliGuard.API` folder
4. Run `dotnet run`
5. Test at `http://localhost:5236`

### Mobile App (Ricardo)
- Login with `POST /api/auth/login` to get a JWT token
- Use the token for protected endpoints
- Asset CRUD endpoints work without a token

### Windows Agent (Haroleon)
- Login first to get a JWT token
- Poll commands: `GET /api/agents/{agentId}/commands` with token
- Complete commands: `POST /api/agents/{agentId}/commands/{commandId}/complete` with token
- Send heartbeat: `POST /api/agents/{agentId}/heartbeat` with token

### AI/OCR Service (Daniel)
- Use `POST /api/auth/login` (with a system/admin account credentials) to get a JWT token.
- Send OCR data to `POST /api/invoices` with `Authorization: Bearer <token>`.
- **Payload format:**
  ```json
  {
    "enterpriseName": "Vendor Name",
    "totalAmount": 123.45,
    "imageUrl": "https://storage.domain/image.jpg"
  }
  ```
