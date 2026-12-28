@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or later to start LeadLoop.
  pause
  exit /b 1
)
if not exist "node_modules\firebase-admin\package.json" (
  echo Preparing Firebase dependencies for this copy of LeadLoop...
  call npm ci --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
set PORT=4321
node -e "fetch('http://127.0.0.1:4321/api/info').then(r=>r.json()).then(s=>process.exit(s.accounts?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4321/"
  exit /b
)
echo LeadLoop runs only on this computer. Keep this window open while you use it.
echo Open http://127.0.0.1:4321/ in your browser. Press Ctrl+C to stop.
node server.js
pause
