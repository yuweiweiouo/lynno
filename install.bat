@echo off
setlocal
cd /d "%~dp0"

echo Setting up PocketBase for background startup...

:: 1. Define paths
set "STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "VBS_NAME=start_pb_hidden.vbs"

:: 2. Create the hidden starter (No Chinese inside here)
echo Set WshShell = CreateObject("WScript.Shell") > "%VBS_NAME%"
echo WshShell.Run "cmd /c cd /d ""%~dp0"" && pocketbase.exe serve", 0, False >> "%VBS_NAME%"

:: 3. Move to startup folder
move /y "%VBS_NAME%" "%STARTUP_FOLDER%\" >nul

:: 4. Start it now
start "" "%STARTUP_FOLDER%\%VBS_NAME%"

echo -----------------------------------------------
echo DONE! PocketBase is running in background.
echo URL: http://127.0.0.1:8090/_/
echo -----------------------------------------------
timeout /t 2 >nul
exit