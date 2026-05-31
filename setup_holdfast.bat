@echo off
:: HOLDFAST — Folder Structure Creator
:: Run this in Command Prompt (not PowerShell)
:: Double-click or run: setup_holdfast.bat
:: Creates the full project structure at C:\Users\USER\Documents\GEN Layer projects\holdfast

set BASE=C:\Users\USER\Documents\GEN Layer projects\holdfast

echo Creating HOLDFAST project structure...
echo.

:: Root folder
mkdir "%BASE%"

:: Top-level source folders
mkdir "%BASE%\Contracts"
mkdir "%BASE%\app"
mkdir "%BASE%\lib"
mkdir "%BASE%\components"

echo Folders created:
echo   %BASE%\
echo   %BASE%\Contracts\
echo   %BASE%\app\
echo   %BASE%\lib\
echo   %BASE%\components\
echo.
echo Done. Open the holdfast folder in VS Code:
echo   code "%BASE%"
echo.
pause
