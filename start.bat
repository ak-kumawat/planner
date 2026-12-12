@echo off
title APEX 40+ Placement Command Center
cd /d "%~dp0"
echo Starting APEX 40+ Millisecond Placement Tracker on http://localhost:4040 ...
node server/index.js --open
pause
