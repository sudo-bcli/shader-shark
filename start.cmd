@echo off
cd /d "%~dp0"
if exist "%USERPROFILE%\anaconda3\python.exe" (
  "%USERPROFILE%\anaconda3\python.exe" serve.py
) else (
  py -3 -V >nul 2>nul
  if errorlevel 1 (
    python serve.py
  ) else (
    py -3 serve.py
  )
)
if errorlevel 1 pause
