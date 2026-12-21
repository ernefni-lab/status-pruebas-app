@echo off
title Status Pruebas App (Puerto 8765)
cd /d "%~dp0"
python server.py 8765
pause
