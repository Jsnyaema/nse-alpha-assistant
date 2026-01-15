@echo off
setlocal

start "Backend" cmd /k "py -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000"
start "Frontend" cmd /k "npm run dev"

endlocal
