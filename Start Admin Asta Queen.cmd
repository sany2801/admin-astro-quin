@echo off
title Admin Asta Queen
cd /d "%~dp0"
echo Admin Asta Queen
echo Keep this window open while using the admin panel.
echo Close this window to stop the server.
echo.
call npm.cmd run dev -- --open
echo.
echo Server stopped.
pause
