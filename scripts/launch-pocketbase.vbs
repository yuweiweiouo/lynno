Set shell = CreateObject("WScript.Shell")
scriptPath = Replace(WScript.ScriptFullName, "launch-pocketbase.vbs", "launch-pocketbase.ps1")
command = "pwsh.exe -NoProfile -ExecutionPolicy Bypass -STA -File """ & scriptPath & """"
shell.Run command, 0, False
