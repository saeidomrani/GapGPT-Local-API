@echo off
chcp 65001 >nul
title GapGPT Local API Server
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found! Please install Node.js 22+ from nodejs.org
    pause
    exit /b 1
)

echo Stopping any previous instance on port 8080...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo Starting GapGPT Local API Server...
node server.mjs
pause
