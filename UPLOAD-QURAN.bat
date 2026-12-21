@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
node scripts\upload-tajweed.js tajweed-pages
pause
