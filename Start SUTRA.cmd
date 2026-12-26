@echo off
cd /d "%~dp0"
title SUTRA
node serve.mjs --open
if errorlevel 1 pause