@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if /I "%~1"=="reader" (
    powershell -NoProfile -ExecutionPolicy Bypass -File infra\start-demo.ps1 -CopyReader
    exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File infra\start-demo.ps1 -Fast -Database
exit /b %errorlevel%
