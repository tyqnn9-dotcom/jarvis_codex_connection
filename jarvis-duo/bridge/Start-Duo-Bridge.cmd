@echo off
rem Starts (or restarts) the JARVIS // DUO bridge + Cloudflare tunnel in the background (no console window).
set "PY=%~dp0..\..\mix3-voice\.venv\Scripts\pythonw.exe"
if not exist "%PY%" (
  echo Run codex\Install-Jarvis.ps1 first.
  exit /b 1
)
set "LOG=%LOCALAPPDATA%\JarvisDuo\bridge.log"
if not exist "%LOCALAPPDATA%\JarvisDuo" mkdir "%LOCALAPPDATA%\JarvisDuo"
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'duo_bridge\.py' -or $_.ExecutablePath -like '*jarvis-duo\bridge\bin\cloudflared.exe' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
start "" "%PY%" -B -X utf8 "%~dp0duo_bridge.py" --log-file "%LOG%"
echo JARVIS DUO bridge started. Log: %LOG%
echo Double-click Pair-Duo.cmd to see the address and a pairing code.
