@echo off
setlocal EnableExtensions
title Detener VIGILOS_ANTIGRAVITY

pushd "%~dp0.."
if errorlevel 1 (
  echo [ERROR] No se puede acceder a la carpeta del proyecto
  pause
  exit /b 1
)

echo =================================================================
echo   DETENIENDO VIGILOS_ANTIGRAVITY
echo =================================================================

taskkill /FI "WINDOWTITLE eq VIGILOS_ANTIGRAVITY Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq VIGILOS_ANTIGRAVITY Frontend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq VIGILOS_ANTIGRAVITY Bridge*" /F >nul 2>&1

call "%~dp0lib_detener_puertos.bat" 8000 5173 8080

if /I "%~1"=="--todo" call "%~dp0lib_detener_puertos.bat" 8001 5175 8081

where docker >nul 2>&1
if not errorlevel 1 docker compose -f docker-compose.cursor.yml down >nul 2>&1

popd

echo.
echo Listo. Puertos Cursor liberados.
echo   Para arrancar: iniciar_VIGILOS_ANTIGRAVITY.bat
echo =================================================================
if /I not "%~1"=="silent" pause
exit /b 0
