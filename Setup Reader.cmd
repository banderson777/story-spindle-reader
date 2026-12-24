@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0native\register.ps1" %*
if errorlevel 1 (
  pause
  exit /b 1
)
echo Load this folder in chrome://extensions using Load unpacked:
echo %~dp0extension
pause
