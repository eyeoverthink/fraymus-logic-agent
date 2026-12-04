@echo off
cd /d "%~dp0"
echo Starting FRAYMUS Logic Agent (Standalone)...
echo Open http://127.0.0.1:3001 in your browser.
start "" "http://127.0.0.1:3001"
node server\index.js
pause
