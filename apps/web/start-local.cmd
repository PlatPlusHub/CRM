@echo off
setlocal
REM One-click local CRM: the local Supabase stack, the demo world and the app. Logic lives in scripts\start-local.ps1.
pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-local.ps1"
set "ORVION_EXIT=%ERRORLEVEL%"
if not "%ORVION_EXIT%"=="0" pause
exit /b %ORVION_EXIT%
