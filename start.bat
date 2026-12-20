@echo off
title APEX 40+ Placement Command Center
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Error: Node.js 24+ is required. Download from https://nodejs.org/
  pause
  exit /b 1
)
echo Starting APEX 40+ Millisecond Placement Tracker on http://localhost:4040 ...
node server/index.js --open
pause
