@echo off
setlocal
cd /d "%~dp0"
echo LeadLoop local gym pilot
echo Only use real enquiries with the gym and visitor's permission.
echo Keep the code below private. Press Ctrl+C to stop the server.
node server.js --pilot
pause
