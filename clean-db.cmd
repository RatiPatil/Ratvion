@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
if not exist ".env.demo" goto missing
if not exist "infra\clean-db.sql" goto missing
set "DC=docker compose --env-file .env.demo -p ratvion-demo -f compose.demo.yaml"
echo Checking PostgreSQL. If it is stopped, run run.cmd first.
%DC% exec -T postgres pg_isready -U ratvion_demo_owner -d ratvion_demo || exit /b 1
set "folder=%LOCALAPPDATA%\Codevia\Backups"
if not defined LOCALAPPDATA exit /b 1
if not exist "%folder%" mkdir "%folder%"
if not exist "%folder%" exit /b 1
set "stamp="
for /f %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss-fff"') do set "stamp=%%T"
if not defined stamp exit /b 1
set "backup=%folder%\codevia-%stamp%.dump"
if exist "%backup%" exit /b 1
echo Backing up Codevia before cleanup...
%DC% exec -T postgres pg_dump -U ratvion_demo_owner -d ratvion_demo -Fc > "%backup%"
if errorlevel 1 goto failed
%DC% exec -T postgres pg_restore --file=/dev/null < "%backup%"
if errorlevel 1 goto failed
echo Backup archive checked: "%backup%"
%DC% exec -T postgres psql -X -U ratvion_demo_owner -d ratvion_demo -v ON_ERROR_STOP=1 < "infra\clean-db.sql"
if errorlevel 1 exit /b 1
echo Done. Refresh Schemas in pgAdmin.
exit /b 0
:missing
echo Start Codevia with run.cmd first. No cleanup was performed.
exit /b 1
:failed
echo Backup or archive check failed. No cleanup was performed.
exit /b 1
