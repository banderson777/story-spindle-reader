@echo off
setlocal
cd /d "%~dp0"
if not defined FRAMEFORGE_AUDIO_ROOT set "FRAMEFORGE_AUDIO_ROOT=H:\Frameforge\audio"
"%FRAMEFORGE_AUDIO_ROOT%\venv\Scripts\python.exe" -B native\install41.py
if errorlevel 1 (echo Check the local audio installation and details above. & pause) else (echo Reload Reader and restart Studio. & pause)
