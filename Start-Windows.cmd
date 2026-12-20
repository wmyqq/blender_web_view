@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22.12 or newer first: https://nodejs.org/
  pause
  exit /b 1
)
if not defined BLENDER_BIN (
  where blender.exe >nul 2>&1
  if not errorlevel 1 set "BLENDER_BIN=blender.exe"
)
if not defined BLENDER_BIN (
  for /f "delims=" %%D in ('dir /b /ad /o-n "%ProgramFiles%\Blender Foundation\Blender*" 2^>nul') do (
    if not defined BLENDER_BIN if exist "%ProgramFiles%\Blender Foundation\%%D\blender.exe" set "BLENDER_BIN=%ProgramFiles%\Blender Foundation\%%D\blender.exe"
  )
)
if not defined BLENDER_BIN (
  echo Blender not found. Set BLENDER_BIN to your blender.exe path, then try again.
  pause
  exit /b 1
)
node server\preflight.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
if not defined PORT set "PORT=8787"
echo Open http://127.0.0.1:%PORT% after you see MODELER_READY.
node server\index.mjs --port %PORT%
if errorlevel 1 pause
