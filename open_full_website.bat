@echo off
title CryptEx - Complete Local Website
echo Starting CryptEx local web server...
python "%~dp0launch_cryptex_full.py"
if errorlevel 1 (
  echo.
  echo Failed to start with 'python'. Trying 'py'...
  py "%~dp0launch_cryptex_full.py"
)
pause
