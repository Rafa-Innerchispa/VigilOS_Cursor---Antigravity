@echo off
title VigilOS_Cursor - Tunel Cloudflare API (TriggerWare)
color 0E
echo =================================================================
echo   Tunel RAPIDO Cloudflare - solo backend API puerto 8001
echo   Para TriggerWare custom connector (NO expone camaras Hikvision)
echo =================================================================
echo.
echo 1. Deje corriendo iniciar_vigilos_cursor.bat (backend en 8001)
echo 2. Abajo aparecera una URL https://....trycloudflare.com
echo 3. Copiela al .env:
echo    VIGILOS_PUBLIC_URL=https://....trycloudflare.com
echo 4. Reinicie el backend
echo 5. En TriggerWare custom connector use:
echo    %%VIGILOS_PUBLIC_URL%%/api/v1/triggerware/security-alerts
echo.
echo Las camaras siguen en http://localhost:8081 (red local).
echo =================================================================
echo.

echo [+] Ejecutando script de automatizacion autotunnel.py...
call "%~dp0..\backend\.venv\Scripts\python.exe" "%~dp0autotunnel.py"

pause
