@echo off
title PRECICAST - Backend API Server
echo ===================================================
echo Starting PRECICAST Machine Learning API Engine...
echo API documentation available at: http://localhost:8000/docs
echo ===================================================
cd /d "%~dp0backend"
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
pause
