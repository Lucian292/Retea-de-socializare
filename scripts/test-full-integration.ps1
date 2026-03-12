$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$backendPath = Join-Path $root "backend"
$frontendPath = Join-Path $root "frontend"
$backendSolution = Join-Path $backendPath "SocialNetwork.sln"
$apiE2eScript = Join-Path $PSScriptRoot "test-e2e.ps1"

$pass = 0
$fail = 0

function StepOk([string]$label) {
    Write-Host "  [PASS] $label" -ForegroundColor Green
    $script:pass++
}

function StepFail([string]$label, [string]$detail) {
    Write-Host "  [FAIL] $label - $detail" -ForegroundColor Red
    $script:fail++
}

function Invoke-Step {
    param(
        [string]$Label,
        [scriptblock]$Action
    )

    Write-Host "`n[ $Label ]" -ForegroundColor Yellow
    try {
        & $Action
        if ($LASTEXITCODE -ne 0) {
            throw "Exit code $LASTEXITCODE"
        }
        StepOk $Label
    }
    catch {
        StepFail $Label $_.Exception.Message
        throw
    }
}

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host " Full Integration Test Suite" -ForegroundColor Cyan
Write-Host "============================================`n" -ForegroundColor Cyan

# Pre-check backend
Write-Host "[ Pre-check ]" -ForegroundColor Yellow
try {
    $resp = Invoke-WebRequest -Uri "http://localhost:5000/swagger" -UseBasicParsing -TimeoutSec 8
    if ($resp.StatusCode -eq 200) {
        StepOk "Backend API reachable"
    }
    else {
        throw "Backend responded with HTTP $($resp.StatusCode)"
    }
}
catch {
    StepFail "Backend API reachable" "http://localhost:5000/swagger is not reachable. Start full stack first."
    exit 1
}

# Pre-check frontend
try {
    $resp = Invoke-WebRequest -Uri "http://localhost:3000/login" -UseBasicParsing -TimeoutSec 8
    if ($resp.StatusCode -eq 200) {
        StepOk "Frontend reachable"
    }
    else {
        throw "Frontend responded with HTTP $($resp.StatusCode)"
    }
}
catch {
    StepFail "Frontend reachable" "http://localhost:3000/login is not reachable. Start full stack first."
    exit 1
}

Invoke-Step "Backend unit + integration tests (dotnet test)" {
    Push-Location $backendPath
    try {
        dotnet test $backendSolution --nologo
    }
    finally {
        Pop-Location
    }
}

Invoke-Step "Backend full API E2E (PowerShell script)" {
    powershell -ExecutionPolicy Bypass -File $apiE2eScript
}

Invoke-Step "Frontend full E2E (Playwright)" {
    Push-Location $frontendPath
    try {
        npm run test:e2e
    }
    finally {
        Pop-Location
    }
}

Write-Host "`n============================================" -ForegroundColor Cyan
if ($fail -eq 0) {
    Write-Host " ALL $pass CHECKS PASSED" -ForegroundColor Green
}
else {
    Write-Host " $pass passed, $fail failed" -ForegroundColor Yellow
}
Write-Host "============================================" -ForegroundColor Cyan

if ($fail -gt 0) { exit 1 }
exit 0
