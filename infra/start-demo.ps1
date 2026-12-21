param([switch]$Fast, [switch]$Database, [switch]$CopyReader)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
if ($CopyReader) {
    $line=(Select-String -Path ".env.demo" -Pattern "^CODEVIA_READER_PASSWORD=" | Select-Object -Last 1).Line
    if (-not $line) { throw "Start pgadmin.cmd first." }
    Set-Clipboard -Value ($line.Split('=')[1].Trim())
    Write-Host "Reader password copied. Paste in the Codevia connection prompt with Ctrl+V."
    exit 0
}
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
    Write-Host "Starting CodeFledge using existing images (build only if missing)..."
    docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo up -d
} else {
    Write-Host "Building updated CodeFledge images..."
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
if (-not $ready) {throw "CodeFledge web or API not ready. Run docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo logs frontend backend."}
if ($Database) {
    foreach ($key in @("CODEVIA_PGADMIN_PASSWORD", "CODEVIA_READER_PASSWORD")) {
        if (-not (Select-String -Path ".env.demo" -Pattern "^$key=" -Quiet)) {
            Add-Content -Encoding ascii ".env.demo" "`r`n$key=$(New-Secret)"
        }
    }
    docker compose --env-file .env.demo -p ratvion-demo -f compose.demo.yaml -f compose.pgadmin.yaml up -d pgadmin
    if ($LASTEXITCODE -ne 0) { throw "pgAdmin failed to start. Check Docker Desktop and local port 5050." }
    $available=$false
    for ($i=0; $i -lt 60; $i++) {
        try {
            $ping=Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:5050/misc/ping" -TimeoutSec 3
            if ($ping.StatusCode -eq 200) { $available=$true;break }
        } catch {}
        Start-Sleep -Seconds 2
    }
    if (-not $available) {throw "pgAdmin did not become ready. Check the pgadmin container logs."}
    $line=(Select-String -Path ".env.demo" -Pattern "^CODEVIA_PGADMIN_PASSWORD=" | Select-Object -Last 1).Line
    Set-Clipboard -Value ($line.Split('=')[1].Trim())
    Write-Host "pgAdmin login: admin@example.com  Password copied. Paste with Ctrl+V."
    Write-Host "For the second password, run pgadmin.cmd reader and paste with Ctrl+V."
    Write-Host "Servers > Codevia > Databases > ratvion_demo > Schemas > app_v2 > Tables"
    Start-Process "http://localhost:5050"
    exit 0
}
Write-Host "CodeFledge: http://localhost:3001"
Write-Host "Sign up as a student. Super Admin credentials are stored locally in .env.demo. Existing data is preserved."
Write-Host "Student password reset inbox (local only): http://localhost:8025"
Start-Process "http://localhost:3001"
