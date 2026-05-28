@echo off
setlocal EnableExtensions
title VigilOS_Cursor Launcher

set "ROOT=%~dp0.."
for %%I in ("%ROOT%") do set "ROOT=%%~fI"

set "BACKEND_PORT=8001"
set "FRONTEND_PORT=5175"
set "BRIDGE_PORT=8081"

echo =================================================================
echo   VIGILOS_CURSOR - Linea independiente (puertos %BACKEND_PORT% / %FRONTEND_PORT%)
echo =================================================================
echo Raiz: %ROOT%
echo.

if exist "%ROOT%\.env" (
  echo [+] Usando %ROOT%\.env
) else (
  echo [!] Falta .env - copia .env.cursor.example a .env
)

echo [+] Backend FastAPI :%BACKEND_PORT%
start "VigilOS_Cursor Backend" cmd /k "cd /d \"%ROOT%\backend\" && set PYTHONPATH=src && set PORT=%BACKEND_PORT% && .venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port %BACKEND_PORT%"

timeout /t 3 /nobreak >nul

echo [+] Frontend Vite :%FRONTEND_PORT%
start "VigilOS_Cursor Frontend" cmd /k "cd /d \"%ROOT%\frontend\" && set VITE_API_BASE_URL=http://localhost:%BACKEND_PORT% && npm run dev -- --port %FRONTEND_PORT% --strictPort"

timeout /t 2 /nobreak >nul

echo [+] Bridge Docker :%BRIDGE_PORT% (opcional)
start "VigilOS_Cursor Bridge" cmd /k "cd /d \"%ROOT%\" && docker compose -f docker-compose.cursor.yml up"

echo.
echo URLs locales:
echo   Frontend: http://localhost:%FRONTEND_PORT%
echo   Backend:  http://localhost:%BACKEND_PORT%/health
echo   Bridge:   http://localhost:%BRIDGE_PORT%/health
echo.
echo Para QR en celular (HTTPS):
echo   npx cloudflared tunnel --url http://localhost:%FRONTEND_PORT%
echo.
pause
