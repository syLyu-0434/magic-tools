@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 preview.py
  if errorlevel 1 pause
  exit /b
)
where python >nul 2>nul
if not errorlevel 1 (
  python preview.py
  if errorlevel 1 pause
  exit /b
)
echo Python 3 is required. Install Python 3 or open this folder with VS Code Live Server.
pause
