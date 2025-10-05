@echo off
setlocal

echo Smart City Platform - Windows Deployment
echo ==========================================

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please download and install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js is installed
echo.

:: Check if required files exist
if not exist "package.json" (
    echo ERROR: package.json not found!
    pause
    exit /b 1
)

if not exist "server.js" (
    echo ERROR: server.js not found!
    pause
    exit /b 1
)

if not exist "index.html" (
    echo ERROR: index.html not found!
    pause
    exit /b 1
)

echo All required files found
echo.

:: Install dependencies
echo Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies!
    pause
    exit /b 1
)

echo Dependencies installed successfully
echo.

:: Start the application
echo Starting Smart City Platform...
echo.

:: Start the server in background
start /b "Smart City Server" node server.js

:: Wait a moment for server to start
timeout /t 3 /nobreak >nul

:: Open the application in default browser
echo Opening Smart City Platform in your browser...
start "" "file://%CD%/index.html"

echo.
echo Smart City Platform is now running!
echo.
echo Application URL: file://%CD%/index.html
echo WebSocket Server: ws://localhost:3001/ws
echo API Endpoint: http://localhost:3001/api
echo.
echo Press any key to stop the server...
pause >nul

:: Kill the server process
taskkill /f /im node.exe >nul 2>&1

echo Server stopped.
pause
