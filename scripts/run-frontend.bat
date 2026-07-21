@echo off
npm --prefix "%~dp0..\frontend" run dev > "%~dp0..\logs\frontend.log" 2>&1
