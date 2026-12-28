@echo off
cd /d "%~dp0"
if not exist .env copy /Y .env.example .env >nul
node --env-file=.env check-services.js
pause
