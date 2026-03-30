@echo off
setlocal

echo Removing PocketBase background service...

:: 1. Kill the process
taskkill /f /im pocketbase.exe >nul 2>&1

:: 2. Remove the startup file
set "VBS_PATH=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\start_pb_hidden.vbs"

if exist "%VBS_PATH%" (
    del /f /q "%VBS_PATH%"
    echo [OK] Startup script removed.
) else (
    echo [INFO] Startup script not found.
)

echo -----------------------------------------------
echo Uninstall finished.
echo -----------------------------------------------

timeout /t 2 >nul
exit