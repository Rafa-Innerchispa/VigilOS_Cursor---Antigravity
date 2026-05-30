@echo off

setlocal EnableExtensions

title VIGILOS_ANTIGRAVITY Bridge :8080



pushd "%~dp0.."

if errorlevel 1 (

  echo [ERROR] No se encuentra raiz del proyecto

  pause

  exit /b 1

)



set "ROOT=%CD%"

set "PORT=8080"

set "PY=%ROOT%\backend\.venv\Scripts\python.exe"



if exist "%ROOT%\.env" (

  for /f "usebackq tokens=1,* delims==" %%A in (`type "%ROOT%\.env" ^| findstr /R "^HIK_"`) do (

    set "%%A=%%B"

  )

)



echo =================================================================

echo   Bridge Hikvision - VIGILOS_ANTIGRAVITY

echo   URL: http://localhost:%PORT%/health

echo   Cam LPR: %HIK_CAM_IP%   Puerta: %HIK_DOOR_IP%   User: %HIK_USER%

echo =================================================================

echo.

echo NOTA: Se usa Python en tu PC (no Docker) para llegar a las IPs 192.168.x.x

echo.



if not exist "%PY%" (

  echo [ERROR] Falta backend\.venv - ejecute preparar_entorno_cursor.bat

  popd

  pause

  exit /b 1

)



"%PY%" -m pip install -q -r "%ROOT%\bridge\requirements.txt"

if errorlevel 1 (

  echo [ERROR] No se pudieron instalar dependencias del bridge

  popd

  pause

  exit /b 1

)



pushd "%ROOT%\bridge"

"%PY%" -m uvicorn main:app --host 127.0.0.1 --port %PORT%

popd

popd

if /I not "%VIGILOS_SILENT%"=="1" pause

