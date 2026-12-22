@echo off
chcp 65001 >nul
title GapGPT Local API Server
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js 22+ is required.
    pause
    exit /b 1
)
node -e "if (+process.versions.node.split('.')[0] < 22) process.exit(1)"
if errorlevel 1 (
    echo [ERROR] Node.js 22+ is required.
    pause
    exit /b 1
)
echo Starting local server. If another process owns the port, startup will fail without stopping it.
echo To stop this instance, press Ctrl+C in this window.
node server.mjs
set "EXIT_CODE=%ERRORLEVEL%"
pause
exit /b %EXIT_CODE%
