@echo off
setlocal
cd /d "%~dp0" || exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File infra\start-demo.ps1 -Fast -Database
exit /b %errorlevel%
