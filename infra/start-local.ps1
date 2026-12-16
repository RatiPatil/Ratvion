$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Docker Desktop with Compose must be installed." }
docker compose version
if ($LASTEXITCODE -ne 0) { throw "Docker Compose unavailable." }
if (-not (Test-Path ".env")) {
    function New-Secret { $bytes = New-Object byte[] 32; $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); try { $rng.GetBytes($bytes); return ([BitConverter]::ToString($bytes)).Replace("-", "").ToLowerInvariant() } finally { $rng.Dispose() } }
    @(
        "POSTGRES_PASSWORD=$(New-Secret)"
        "KEYCLOAK_ADMIN_PASSWORD=$(New-Secret)"
        "APP_DATABASE_PASSWORD=$(New-Secret)"
        "RATVION_JUDGE_URL="
        "RATVION_JUDGE_TOKEN="
        "RATVION_AI_URL="
        "AI_INTERNAL_TOKEN=$(New-Secret)"
        "OLLAMA_URL="
        "OLLAMA_MODEL=qwen2.5-coder:1.5b"
    ) | Set-Content -Encoding ascii ".env"
    Write-Host "Created local .env with unique credentials. Keep it private."
}
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { throw "Compose startup failed. Inspect docker compose logs." }
Write-Host "Application: http://localhost:3000"
Write-Host "Identity admin: http://localhost:8080/admin (bootstrap password in .env)"
Write-Host "Preparing your local RATVION owner account..."
& (Join-Path $PSScriptRoot "setup-owner.ps1")
Write-Host "Sign in at http://localhost:3000/admin. Judge0/Ollama remain optional external services."
