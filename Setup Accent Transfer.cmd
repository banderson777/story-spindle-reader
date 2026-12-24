@echo off
setlocal
if not defined FRAMEFORGE_AUDIO_ROOT set "FRAMEFORGE_AUDIO_ROOT=H:\Frameforge\audio"
"%FRAMEFORGE_AUDIO_ROOT%\venv\Scripts\python.exe" -B "%~dp0native\install_regional.py" %*
if errorlevel 1 (
  pause
  exit /b 1
)
pause
