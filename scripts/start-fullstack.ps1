$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path -Parent $PSScriptRoot
Set-Location $workspaceRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker CLI is not available in PATH. Install Docker Desktop and retry."
    exit 1
}

if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "Created .env from .env.example. Review .env values before production use." -ForegroundColor Yellow
    }
    else {
        Write-Error "Missing .env and .env.example. Cannot continue."
        exit 1
    }
}

Write-Host "Starting full stack with Docker Compose..." -ForegroundColor Cyan

docker compose --env-file .env up -d --build
if ($LASTEXITCODE -ne 0) {
    Write-Error "docker compose up failed."
    exit $LASTEXITCODE
}

Write-Host "\nServices status:" -ForegroundColor Green
docker compose --env-file .env ps

Write-Host "\nApplication URLs:" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000"
Write-Host "Backend API: http://localhost:5000"
Write-Host "Swagger: http://localhost:5000/swagger"
