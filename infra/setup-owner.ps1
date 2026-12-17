# Local development only: create a separate RATVION owner account using the
# existing Keycloak bootstrap administrator. Never print or commit auth tokens.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
$base = "http://localhost:8080"
$realm = "$base/admin/realms/ratvion"
$account = "ratvion-owner"
$credentialFile = ".env.local-admin"

if (-not (Test-Path ".env")) { throw "Start RATVION first to generate .env." }
$envLine = Get-Content ".env" | Where-Object { $_ -match '^KEYCLOAK_ADMIN_PASSWORD=' } | Select-Object -First 1
if (-not $envLine) { throw "KEYCLOAK_ADMIN_PASSWORD is missing from .env." }
$bootstrapPassword = $envLine.Substring("KEYCLOAK_ADMIN_PASSWORD=".Length)
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        Invoke-RestMethod -Uri "$base/realms/ratvion/.well-known/openid-configuration" -TimeoutSec 4 | Out-Null
        $ready = $true
        break
    } catch { Start-Sleep -Seconds 2 }
}
if (-not $ready) { throw "Keycloak is not ready. Check docker compose logs keycloak." }
try {
    $token = Invoke-RestMethod -Method Post -Uri "$base/realms/master/protocol/openid-connect/token" -ContentType "application/x-www-form-urlencoded" -Body @{
        client_id = "admin-cli"; grant_type = "password"; username = "admin"; password = $bootstrapPassword
    }
} catch { throw "Could not authenticate to local Keycloak using the existing bootstrap account. No user was changed." }
$headers = @{ Authorization = "Bearer $($token.access_token)" }
function Find-Owner {
    @(Invoke-RestMethod -Headers $headers -Uri "$realm/users?username=$account&exact=true") | Select-Object -First 1
}
$user = Find-Owner
if ($user) {
    $assigned = @(Invoke-RestMethod -Headers $headers -Uri "$realm/users/$($user.id)/role-mappings/realm")
    if (-not ($assigned | Where-Object { $_.name -eq "SUPER_ADMIN" })) {
        # Never elevate an existing unknown account. Resume only if the local
        # generated credential file indicates this script started the setup.
        if (-not (Test-Path $credentialFile)) { throw "The username already exists without the expected role. No existing account was modified." }
    } else {
        Write-Host "RATVION owner already exists. Existing password preserved."
        if (Test-Path $credentialFile) { Write-Host "Your private login file: $credentialFile" }
        else { Write-Host "Use the password previously set for $account." }
        return
    }
}
if (-not $user) {
    if (Test-Path $credentialFile) {
        $passwordLine = Get-Content $credentialFile | Where-Object { $_ -match '^RATVION_OWNER_PASSWORD=' } | Select-Object -First 1
        if (-not $passwordLine) { throw "Existing owner credential file is invalid. No account was created." }
        $password = $passwordLine.Substring("RATVION_OWNER_PASSWORD=".Length)
    } else {
        $bytes = New-Object byte[] 24
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $password = "Rv!" + ([BitConverter]::ToString($bytes)).Replace("-", "") + "a9"
        @("RATVION_OWNER_USERNAME=$account", "RATVION_OWNER_PASSWORD=$password") | Set-Content -Encoding ascii $credentialFile
    }
    $payload = @{
        username = $account; enabled = $true; firstName = "RATVION"; lastName = "Owner";
        email = "ratvion-owner@example.invalid"; emailVerified = $false;
        credentials = @(@{type="password"; value=$password; temporary=$false})
    }
    Invoke-RestMethod -Method Post -Uri "$realm/users" -Headers $headers -ContentType "application/json" -Body ($payload | ConvertTo-Json -Depth 6) | Out-Null
    $user = Find-Owner
}
if (-not $user) { throw "New RATVION owner could not be verified." }
$role = Invoke-RestMethod -Uri "$realm/roles/SUPER_ADMIN" -Headers $headers
Invoke-RestMethod -Method Post -Uri "$realm/users/$($user.id)/role-mappings/realm" -Headers $headers -ContentType "application/json" -Body (ConvertTo-Json -InputObject @($role) -Depth 6 -Compress) | Out-Null
$assigned = @(Invoke-RestMethod -Uri "$realm/users/$($user.id)/role-mappings/realm" -Headers $headers)
if (-not ($assigned | Where-Object { $_.name -eq "SUPER_ADMIN" })) { throw "Owner role assignment was not verified." }
Write-Host "RATVION owner: $account"
Write-Host "Password is in the private, Git-ignored file $credentialFile"
Write-Host "Sign in at http://localhost:3000/admin"
