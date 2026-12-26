@echo off
setlocal
cd /d "%~dp0"
if not defined FRAMEFORGE_AUDIO_ROOT set "FRAMEFORGE_AUDIO_ROOT=H:\Frameforge\audio"
"%FRAMEFORGE_AUDIO_ROOT%\venv\Scripts\python.exe" -B native\install40.py
if errorlevel 1 (echo Installation incomplete. Check Setup Reader and the network.) else (echo Ready. Reload Story Spindle Reader and restart local Studio.)
pause
