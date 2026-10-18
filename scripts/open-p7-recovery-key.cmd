@echo off
setlocal
cd /d "%~dp0.."
"C:\Users\onoto\AppData\Local\Programs\node\node.exe" scripts\profile-p7-portable-recovery.mjs --prepare-owner-key
echo.
echo Keep the recovery key private. Report only Done or a non-secret error.
pause
endlocal
