$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path -Parent $PSScriptRoot
Set-Location $workspaceRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker CLI is not available in PATH."
    exit 1
}

Write-Host "Stopping full stack..." -ForegroundColor Cyan
docker compose --env-file .env down
if ($LASTEXITCODE -ne 0) {
    Write-Error "docker compose down failed."
    exit $LASTEXITCODE
}

Write-Host "Stack stopped." -ForegroundColor Green
