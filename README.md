# SocialNetwork

Full-stack social network project built as a modular monolith with a Next.js frontend and ASP.NET Core backend.

## AI Disclosure

This project was created as an experiment.

Acest proiect a fost creat ca experiment si este TOTAL creat si testat prin intermediul AI-ului.

Important note for contributors:
- treat the repository as experimental software
- validate critical behavior manually before production usage
- review security-sensitive paths before deployment

## Current Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS, Zustand |
| Backend | ASP.NET Core 9, C#, SignalR |
| Data | PostgreSQL 16, EF Core |
| Cache / Presence | Redis 7 |
| Media | Local filesystem in dev, S3-compatible provider support |
| Containerization | Docker Compose |
| E2E | Playwright |

## Main Functionalities

- Authentication with JWT + refresh token
- User profiles with avatar, cover, bio, location, website, birth date
- Follow, unfollow, block
- Feed with post CRUD, media uploads, likes, comments, replies, saved posts
- Profile photo gallery behavior via persistent media posts
- Stories with 24h expiration from publish time
- Real-time messaging and notifications via SignalR
- Notification badge counters for unread items
- Notifications page with deep links to related entities (post/profile)
- Search endpoints for users/posts

## Repository Structure

```text
.
|- backend/
|  |- src/
|  |  |- SocialNetwork.API/
|  |  |- SocialNetwork.Application/
|  |  |- SocialNetwork.Domain/
|  |  |- SocialNetwork.Infrastructure/
|  |- tests/
|     |- SocialNetwork.UnitTests/
|     |- SocialNetwork.IntegrationTests/
|- frontend/
|  |- src/
|  |  |- app/
|  |  |- components/
|  |  |- hooks/
|  |  |- services/
|  |  |- store/
|  |  |- types/
|- scripts/
|- docker-compose.yml
|- docker-compose.override.yml
|- .env.example
```

## Required Tools

Minimum tools for local development and test:

- Git
- Docker Desktop (recommended path)
- .NET SDK 9.0+
- Node.js 20+ and npm 10+
- PowerShell (Windows PowerShell 5.1 or PowerShell 7)

Optional but recommended:

- VS Code with C# and TypeScript tooling
- Playwright browsers: `npx playwright install`

## Setup And Run

### 1. Configure environment

From repository root:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set at least:

- `POSTGRES_PASSWORD`
- `Jwt__Secret` (long random value, minimum 64 chars)

### 2. Start full stack with Docker (recommended)

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-fullstack.ps1
```

App URLs:

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Swagger: http://localhost:5000/swagger

Stop stack:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\stop-fullstack.ps1
```

### 3. Run locally without app containers (hybrid)

Use Docker only for data services:

```powershell
docker compose up -d postgres redis
```

Start backend:

```powershell
dotnet run --project .\backend\src\SocialNetwork.API
```

Start frontend:

```powershell
cd .\frontend
npm install
npm run dev
```

## Testing

Backend build:

```powershell
dotnet build .\backend\SocialNetwork.sln
```

Backend tests:

```powershell
dotnet test .\backend\SocialNetwork.sln --nologo
```

Backend API endpoint regression script:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\test-backend-all-endpoints.ps1
```

Frontend E2E:

```powershell
cd .\frontend
npm run test:e2e
```

Full integration script:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\test-full-integration.ps1
```

## Database Migrations

```powershell
dotnet ef database update --project .\backend\src\SocialNetwork.Infrastructure --startup-project .\backend\src\SocialNetwork.API
```

Create migration:

```powershell
dotnet ef migrations add YourMigrationName --project .\backend\src\SocialNetwork.Infrastructure --startup-project .\backend\src\SocialNetwork.API
```

## GitHub Upload Checklist

Before first push:

1. Confirm `.env` is not committed.
2. Confirm generated folders are ignored (`bin`, `obj`, `.next`, `node_modules`, Playwright output).
3. Run backend build and at least core tests.
4. Verify Docker start script works from clean clone.
5. Update this README when major features or commands change.

## Related Docs

- `QUICK_REFERENCE.md` for command cheat sheet
- `CONTRIBUTING.md` for contribution flow
- `E2E_TESTING_SUMMARY.md` for E2E history and notes
- `IMPLEMENTATION_ROADMAP.md` for roadmap context
