# Backend API (.NET 10)

IntelliGuard Smart Asset Manager API. Runs at **http://localhost:5236**.

## Quick Start

### Prerequisites

- .NET 10 SDK
- Docker Desktop (PostgreSQL)

### 1. Start PostgreSQL

```bash
docker start sam_postgres
```

If this is a fresh clone:

```bash
docker run -d --name sam_postgres -p 5432:5432 \
  -e POSTGRES_PASSWORD=ItIsAVeryStrongPassword! \
  -e POSTGRES_DB=intelliguard \
  postgres:18
```

### 2. Start the API

`dotnet run` uses Development and applies pending migrations before seed. Production does the same when the database is relational. Tests use an in-memory database and skip migrations.

```bash
cd IntelliGuard.API
dotnet run
```

### 3. Run tests

```bash
cd backend
dotnet test IntelliGuard.API.Tests/IntelliGuard.API.Tests.csproj
```

## Authentication

JWT Bearer. Login:

```
POST http://localhost:5236/api/auth/login
Content-Type: application/json

{
  "username": "admin_01",
  "password": "Admin123!"
}
```

Send the token on every request except health and login:

```
Authorization: Bearer <token>
```

### Test accounts

| Username | Password | Role |
|----------|----------|------|
| `admin_01` | `Admin123!` | Administrator |
| `staff_johnd` | `Staff123!` | Staff |
| `staff_johns` | `Staff123!` | Staff |

Login accepts a username or an email in the `username` field. A bad login returns `401` with `{ "message": "Invalid username or password" }`. Any signed-in user can mark an asset stolen. Administrator can delete assets, verify invoices, and delete invoices. Staff can read/create/update assets, list users, read invoices, and create invoices. Agent poll/heartbeat accepts any valid token.

## API endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check (API + database) |
| `POST` | `/api/auth/login` | Login and get JWT |

### Authenticated (any valid token)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/users` | List users (`userId`, `fullName`, `department`) |
| `GET` | `/api/assets` | List assets |
| `GET` | `/api/assets/by-serial/{serial}` | Get asset by serial number |
| `GET` | `/api/assets/{id}` | Get asset (includes audit logs) |
| `POST` | `/api/assets` | Create asset |
| `PUT` | `/api/assets/{id}` | Update asset. `assignedUserId: 0` clears assignment. Moving status off `Stolen` marks pending Lock commands executed |
| `PUT` | `/api/assets/{id}/mark-stolen` | Mark stolen and queue Lock. A second call returns `200` and does not queue another Lock |
| `GET` | `/api/invoices` | List invoices |
| `GET` | `/api/invoices/{id}` | Get invoice |
| `POST` | `/api/invoices/ocr` | Scan an invoice image. Requires ai-service on port 5001 |
| `POST` | `/api/invoices` | Store OCR invoice payload |
| `GET` | `/api/agents/{agentId}/commands` | Poll pending commands |
| `POST` | `/api/agents/{agentId}/commands/{commandId}/complete` | Mark command executed |
| `POST` | `/api/agents/{agentId}/heartbeat` | Send health report |

### Administrator only

| Method | Endpoint | Description |
|--------|----------|-------------|
| `DELETE` | `/api/assets/{id}` | Delete asset (cascades logs, agent, commands) |
| `PUT` | `/api/invoices/{id}/verify` | Mark invoice verified |
| `DELETE` | `/api/invoices/{id}` | Delete invoice |

Asset `currentStatus` must be `Active`, `Stolen`, or `Maintenance`. Duplicate serial numbers return `409`. A blank `purchaseDate` or `warrantyExpiry`, including the placeholder `yyyy-mm-dd`, is stored as no date. On create, a missing purchase date defaults to the current UTC time.

## Sample requests

### Create an asset

```
POST http://localhost:5236/api/assets
Authorization: Bearer <token>
Content-Type: application/json

{
  "serialNumber": "SN-2024-003",
  "modelName": "HP EliteBook 850",
  "manufacturer": "HP",
  "location": "Lab",
  "assignedUserId": 2,
  "purchaseDate": "2024-01-31",
  "warrantyExpiry": "2027-01-31"
}
```

### Mark asset stolen (any signed-in user)

```
PUT http://localhost:5236/api/assets/1001/mark-stolen
Authorization: Bearer <token>
```

### Agent heartbeat

```
POST http://localhost:5236/api/agents/1/heartbeat
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "Online",
  "batteryHealth": 85
}
```

### Scan an invoice image

Start ai-service so it listens on `http://127.0.0.1:5001`. The phone talks only to this API.

```
POST http://localhost:5236/api/invoices/ocr
Authorization: Bearer <token>
Content-Type: multipart/form-data

image: invoice.jpg
```

The response is `rawText`, `vendorName`, `invoiceDate`, and `totalAmount`. `totalAmount` is text, such as `"123.45"`. This call does not store an invoice.

### Create invoice (OCR)

```
POST http://localhost:5236/api/invoices
Authorization: Bearer <token>
Content-Type: application/json

{
  "enterpriseName": "Vendor Name",
  "totalAmount": 123.45,
  "imageUrl": "https://storage.domain/image.jpg"
}
```

## Seed data

On first run the database is seeded with:

- 3 users — admin_01, staff_johnd, staff_johns
- 2 assets — MacBook Pro 16-inch (Active), Dell XPS 15 (Stolen)
- 1 Windows agent on the stolen Dell XPS
- audit logs for the stolen asset

## For team members

1. Pull the latest `dev` branch (merge to `main` only after tests pass)
2. Start Docker and `sam_postgres`
3. `dotnet run` in `IntelliGuard.API` (applies pending migrations, then seeds)
4. `dotnet test` from `backend/`

### Mobile (Ricardo)

Asset endpoints now require a JWT. Login first, then send `Authorization: Bearer <token>` on list/create/update. `PUT /api/assets/{id}/mark-stolen` is open to Staff. Send `assignedUserId: 0` to unassign. Blank dates are accepted.

### Windows Agent (Haroleon)

Login, then poll / complete / heartbeat with the token as before.

### AI/OCR (Daniel)

Run ai-service on port 5001. Login, then `POST /api/invoices/ocr` with a multipart field named `image`. Store the result with `POST /api/invoices` (`enterpriseName`, `totalAmount`, `imageUrl`).
