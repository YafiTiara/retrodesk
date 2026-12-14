@echo off
set "SCRIPT=%~dp0Sync-Calendar.ps1"
schtasks /Create /TN "RetroDeskCalendarSync" /TR "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"%SCRIPT%\"" /SC MINUTE /MO 5 /F
echo.
echo Auto-sync Google Calendar setiap 5 menit sudah aktif!
pause
