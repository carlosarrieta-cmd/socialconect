@echo off
title UNO Social Connect - Starter
echo ===============================================
echo     UNO Social Connect - Iniciando Aplicacion
echo ===============================================
echo.

cd /d %~dp0

echo [1/2] Iniciando Socket Server...
start "Socket Server" cmd /k "npm run server"
timeout /t 2 /nobreak > nul

echo [2/2] Iniciando Next.js Dev Server...
start "Next.js Dev" cmd /k "npm run dev"
timeout /t 3 /nobreak > nul

echo.
echo ===============================================
echo     Servidores Iniciados!
echo ===============================================
echo.
echo   - Socket Server: http://localhost:3001
echo   - Next.js App:   http://localhost:3000
echo.
echo Presiona cualquier tecla para abrir la aplicacion...
pause > nul

start http://localhost:3000
