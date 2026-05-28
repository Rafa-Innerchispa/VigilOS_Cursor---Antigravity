@echo off
echo Deteniendo procesos VigilOS_Cursor en puertos 8001 y 5175...

for %%P in (8001 5175) do (
  for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%%P ^| findstr LISTENING') do (
    echo Matando PID %%a (puerto %%P)
    taskkill /PID %%a /F >nul 2>&1
  )
)

docker compose -f "%~dp0..\docker-compose.cursor.yml" down >nul 2>&1
echo Listo.
