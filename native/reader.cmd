@echo off
setlocal
if not defined FRAMEFORGE_AUDIO_ROOT set "FRAMEFORGE_AUDIO_ROOT=H:\Frameforge\audio"
"%FRAMEFORGE_AUDIO_ROOT%\venv\Scripts\python.exe" -B "%~dp0reader.py" "%~1"
