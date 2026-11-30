@echo off
title PRECICAST - West Bengal Rainfall Intelligence Platform
echo ===================================================
echo Starting PRECICAST Backend ML Engine (Port 8000)...
echo Starting PRECICAST Web Dashboard (Port 5173)...
echo Open your browser at: http://localhost:5173
echo ===================================================
start "PRECICAST Backend API" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
cd /d "%~dp0frontend"
npm run dev
pause
