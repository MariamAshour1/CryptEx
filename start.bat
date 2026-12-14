@echo off
echo ========================================================
echo   CRYPTEX - Three Algorithms. One Mystery.
echo   Encrypt. Decrypt. Protect.
echo ========================================================
echo.
echo Launching standalone CRYPTEX application...
start "" "%~dp0CRYPTEX.html"
echo.
echo CRYPTEX opened in your default browser!
echo If you wish to also run the live development server, press any key.
pause
start http://localhost:5173
call npm run dev
