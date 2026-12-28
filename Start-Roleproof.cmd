@echo off
cd /d "%~dp0"
if not exist dist\index.html (
 echo Extract the entire ZIP first. For GitHub source, run npm ci and npm run build.
 pause
 exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 from nodejs.org and try again.
 pause
 exit /b 1
)
if not exist .env copy /Y .env.example .env >nul
echo Keep this window open. Press Ctrl+C to stop.
node --env-file=.env server.js --open
pause
