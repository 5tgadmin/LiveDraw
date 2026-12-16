@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo LiveDraw has not been set up. Run: uv sync --python 3.14
  pause
  exit /b
)
echo Open http://127.0.0.1:9000 in Edge or Chrome.
echo Keep this window open while using LiveDraw. Ctrl+C stops the server.
".venv\Scripts\python.exe" app.py
