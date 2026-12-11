@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo ==================================================
echo   KND-PSKX Windows One-Click Packaging
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js 20+ first.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VER=%%v
echo [1/4] Node.js detected: %NODE_VER%

if not exist "node_modules" (
  echo [2/4] node_modules not found, installing dependencies...
  call npm install --no-audit --no-fund --prefer-offline --maxsockets=6 --fetch-timeout=300000
  if errorlevel 1 (
    echo [WARN] Default registry timed out, retrying with Tencent mirror...
    call npm install --no-audit --no-fund --registry=https://mirrors.cloud.tencent.com/npm/ --maxsockets=6 --fetch-timeout=300000
    if errorlevel 1 (
      echo [ERROR] npm install failed. Check network or proxy settings.
      pause
      exit /b 1
    )
  )
) else (
  echo [2/4] Dependencies ready.
)

node -e "require('@rollup/rollup-win32-x64-msvc')" >nul 2>nul
if errorlevel 1 (
  echo [2.5/4] Repairing Windows native Rollup/Esbuild binaries...
  for /f "tokens=*" %%r in ('node -p "require('./node_modules/rollup/package.json').version"') do set ROLLUP_VER=%%r
  for /f "tokens=*" %%e in ('node -p "require('./node_modules/esbuild/package.json').version"') do set ESBUILD_VER=%%e
  call npm install --no-save --no-audit --no-fund @rollup/rollup-win32-x64-msvc@!ROLLUP_VER! @esbuild/win32-x64@!ESBUILD_VER!
)

if "%ELECTRON_MIRROR%"=="" set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
if "%ELECTRON_BUILDER_BINARIES_MIRROR%"=="" set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/

set TARGET=%~1
if "%TARGET%"=="" set TARGET=all

if /i "%TARGET%"=="portable" (
  set NPM_SCRIPT=build:win-portable
) else if /i "%TARGET%"=="dir" (
  set NPM_SCRIPT=build:win-dir
) else if /i "%TARGET%"=="x32" (
  set NPM_SCRIPT=build:win-x32
) else (
  set NPM_SCRIPT=build:win
)

echo [3/4] Running npm run %NPM_SCRIPT% ...
call npm run %NPM_SCRIPT%
if errorlevel 1 (
  echo [ERROR] Windows build failed! Check logs above.
  pause
  exit /b 1
)

echo.
echo [4/4] Windows package created successfully!
echo Output directory: "%~dp0release"
for /d %%D in ("%~dp0release\v*-win32") do (
  echo Opening: "%%D"
  start "" explorer "%%D"
)

echo.
pause
endlocal
