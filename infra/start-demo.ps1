param([switch]$Fast)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Start Docker Desktop first." }
docker info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw "Docker Engine is not running." }
function New-Secret {
        $bytes = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes); return ([BitConverter]::ToString($bytes)).Replace("-", "").ToLowerInvariant() } finally { $rng.Dispose() }
    }
if (-not (Test-Path ".env.demo")) {
    @("DEMO_POSTGRES_PASSWORD=$(New-Secret)", "DEMO_APP_PASSWORD=$(New-Secret)") | Set-Content -Encoding ascii ".env.demo"
}
if (-not (Select-String -Path ".env.demo" -Pattern "^SIMPLE_ADMIN_PASSWORD=" -Quiet)) {
    Add-Content -Encoding ascii ".env.demo" @("SIMPLE_ADMIN_EMAIL=admin@ratvion.local", "SIMPLE_ADMIN_PASSWORD=$(New-Secret)")
}
if ($Fast) {
    Write-Host "Starting Codevia using existing images (build only if missing)..."
    docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo up -d
} else {
    Write-Host "Building updated Codevia images..."
    docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo up --build -d
}
if ($LASTEXITCODE -ne 0) { throw "Demo startup failed. Run docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo logs." }
$ready=$false
for ($i=0; $i -lt 90; $i++) {
    try {
        $health=Invoke-RestMethod -Uri "http://localhost:8082/actuator/health" -TimeoutSec 4
        if ($health.status -eq "UP") {
            $web=Invoke-WebRequest -UseBasicParsing -Uri "http://localhost:3001/" -TimeoutSec 5
            if ($web.StatusCode -eq 200) {$ready=$true;break}
        }
    } catch {}
    Start-Sleep -Seconds 2
}
if (-not $ready) {throw "Codevia web or API not ready. Run docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo logs frontend backend."}
Write-Host "Codevia: http://localhost:3001"
Write-Host "Sign up as a student. Super Admin credentials are stored locally in .env.demo. Existing data is preserved."
Write-Host "Student password reset inbox (local only): http://localhost:8025"
Start-Process "http://localhost:3001"
