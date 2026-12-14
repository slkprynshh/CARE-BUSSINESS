@echo off
cd /d "%~dp0mobile" || exit /b 1
node serve.mjs --open
if errorlevel 1 pause
