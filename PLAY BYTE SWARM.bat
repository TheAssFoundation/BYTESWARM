
@echo off
setlocal
start "Byte Swarm Offline Server" powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0offline-launcher.ps1"
exit /b 0

