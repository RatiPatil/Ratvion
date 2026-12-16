@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if /I "%~1"=="update" goto update
if not "%~1"=="" (
    echo Usage: run.cmd [update]
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File infra\start-demo.ps1 -Fast
exit /b %errorlevel%
:update
for /f "delims=" %%B in ('git branch --show-current') do set "BRANCH=%%B"
if /I not "%BRANCH%"=="development" (
    echo Switch to the development branch before updating.
    exit /b 1
)
git pull --ff-only origin development || exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File infra\start-demo.ps1
exit /b %errorlevel%
