# IntelliGuard — Current Status, Plan, and Improvements

**Capstone Project — Group 26**  
Last reviewed: 22 September 2026  
Scope: status only. No implementation in this document.

IntelliGuard is a Smart Asset Manager: track company devices, scan invoices with OCR, and remotely lock a stolen laptop. The pieces exist, but they still run as four separate prototypes rather than one product.

## Team

| Person | Role |
| --- | --- |
| Duc Tam Nguyen | Backend & Cloud Architect |
| Ricardo Villalta Urrutia | Mobile & Frontend |
| Daniel Guillaumont | AI & Computer Vision Specialist |
| Haroleon Lawrence | Systems & Security Engineer |

## How it works right now

Four services, one intended flow. Only the **backend ↔ Windows Agent** loop is actually wired.

```
Mobile (Expo)  ──not connected──►  .NET API  ◄──not connected──  Python OCR
                                       ▲
                                       │ JWT + poll/heartbeat
                                       ▼
                               Windows Agent (console)
```

### Backend (`/backend`) — .NET 10 + PostgreSQL

Most complete piece.

- JWT login works (`admin_01` / `Admin123!`, plus two staff accounts).
- List / create / update assets.
- Mark stolen queues a `Lock` command for the linked Windows Agent (kill switch).
- Agent command poll, command complete, and heartbeat endpoints.
- Invoice CRUD for OCR results.
- Seed data: 3 users, 2 assets, 1 agent, 1 pending command.

Gaps:

- Asset CRUD is public (no token).
- No delete-asset endpoint, no agent registration endpoint, no API to read health reports.
- Roles exist on users (`Administrator` / `Staff`) but are not enforced.

### Mobile (`/mobile`) — Expo / React Native

UI shell on mock data. README still says Ionic/Flutter; the app is Expo.

- Login always succeeds; auth is hardcoded to “logged out” on launch, then Sign In just navigates to tabs.
- Dashboard, inventory search, QR scan-to-search, add/edit/detail, and “report stolen” look real.
- Create / edit / delete / status change all `console.log` and keep using three hardcoded assets in `constants/MockData.ts`.
- Invoice upload only previews a photo; it never calls OCR or the API.
- App asset shape (manufacturer, location, warranty, department) does not match the backend (`SerialNumber`, `ModelName`, `CurrentStatus`, `AssignedUserId`, `PurchaseDate`).

### Windows Agent (`/windows-agent`) — C# console prototype

- Every 5 seconds: login as admin, heartbeat, take the first pending command, **simulate** Lock/Wipe, mark complete.
- Agent ID `1` and a VM IP are hardcoded.
- Not a Windows Service. Real lock/wipe is not implemented.

### OCR (`/ai-service`) — Flask + Tesseract

- Local tester on port 5001.
- Upload an invoice image, get `vendorName`, `invoiceDate`, `totalAmount`.
- Tesseract path is hardcoded to Windows (`C:\Program Files\Tesseract-OCR\tesseract.exe`).
- Does not POST to `/api/invoices`. Invoices are not tied to assets.

### Not started

- `/docs` and `/database` were empty placeholders (this file is the first real docs content).
- No docker-compose, no automated tests, no web dashboard, no CI.

## The plan

1. **Register** a device in the mobile app (optionally auto-fill from an invoice photo).
2. **Track** inventory, assignment, and status in the API.
3. **Protect:** admin marks stolen → API queues `Lock` → agent polls and locks the PC (kill switch).
4. **Audit** via logs and agent health/battery reports.

That is still the right product plan. The next work is glue, not new screens.

## What to improve (priority)

### 1. Connect the clients to the API

Mobile login, list, create, update, and mark-stolen should hit the real endpoints. Wire OCR → `POST /api/invoices` (and then into add-asset). Align the asset fields so forms and API match.

### 2. Close the kill-switch loop for real

Mark stolen from the app → command queued → agent actually locks (at least `LockWorkStation`) → audit log visible on the asset.

Today mark-stolen is API-only, agent execution is fake, and the app’s stolen toggle does nothing.

### 3. Auth and least privilege

- Protect asset CRUD.
- Stop the agent from logging in as `admin_01` every 5 seconds; give it its own credential/token.
- Enforce Admin vs Staff (only admin should mark stolen / wipe).
- Do not ship the JWT secret or DB password in repo files.

### 4. Schema and product gaps

- Link invoices to assets.
- Add manufacturer / location / warranty if the UI needs them.
- Add asset delete (or drop the button).
- Add agent registration instead of seeding agent `1`.
- Expose health reports on the dashboard.

### 5. Turn prototypes into deployable services

- Agent: Windows Service, config file, retry/offline, process a command queue not just the first item.
- OCR: portable Tesseract path; do not treat the Windows-only HTML tester as the main entry.
- Backend: docker-compose for Postgres; migrations as the source of truth.
- Fill this `docs/` folder with architecture notes and a short runbook.

### 6. Hygiene

- Root README is one line.
- Mobile README still says Ionic/Flutter.
- No tests.
- CORS is allow-any.
- Health reports grow forever with no retention.

## Bottom line

You can demo login, a mock inventory UI, OCR in a browser, and a fake lock command if the API and agent are both running.

You cannot yet register a real asset from the phone, scan an invoice into that asset, or actually lock a stolen laptop from the app.

Highest-leverage next slice: **mobile ↔ API auth + asset list**, then **mark stolen → agent lock**.
