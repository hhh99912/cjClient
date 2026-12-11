param(
  [ValidateSet("all", "portable", "dir", "x32")]
  [string]$Target = "all",
  [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  KND-PSKX Windows One-Click Packaging (PowerShell)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

$nodeVersion = node -v
Write-Host "[1/4] Node.js: $nodeVersion" -ForegroundColor Green

if (-not $SkipInstall -and -not (Test-Path "node_modules")) {
  Write-Host "[2/4] Installing npm dependencies..." -ForegroundColor Yellow
  npm install --no-audit --no-fund --prefer-offline --maxsockets=6 --fetch-timeout=300000
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[WARN] Default registry timed out, retrying with Tencent mirror..." -ForegroundColor Yellow
    npm install --no-audit --no-fund --registry=https://mirrors.cloud.tencent.com/npm/ --maxsockets=6 --fetch-timeout=300000
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
  }
} else {
  Write-Host "[2/4] Dependencies ready." -ForegroundColor Green
}

node -e "require('@rollup/rollup-win32-x64-msvc')" 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "[2.5/4] Repairing Windows native Rollup/Esbuild binaries..." -ForegroundColor Yellow
  $rollupVer = node -p "require('./node_modules/rollup/package.json').version"
  $esbuildVer = node -p "require('./node_modules/esbuild/package.json').version"
  npm install --no-save --no-audit --no-fund "@rollup/rollup-win32-x64-msvc@$rollupVer" "@esbuild/win32-x64@$esbuildVer"
  if ($LASTEXITCODE -ne 0) { throw "Failed to install Windows native binaries." }
}

if (-not $env:ELECTRON_MIRROR) {
  $env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
}
if (-not $env:ELECTRON_BUILDER_BINARIES_MIRROR) {
  $env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
}

$scriptName = switch ($Target) {
  "portable" { "build:win-portable" }
  "dir"      { "build:win-dir" }
  "x32"      { "build:win-x32" }
  default    { "build:win" }
}

Write-Host "[3/4] Building Windows package ($scriptName)..." -ForegroundColor Yellow
npm run $scriptName
if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE." }

Write-Host "[4/4] Done! Generated artifacts:" -ForegroundColor Green
$releaseDirs = Get-ChildItem -Path "release" -Directory -Filter "v*-win32" -ErrorAction SilentlyContinue
foreach ($dir in $releaseDirs) {
  Get-ChildItem -Path $dir.FullName -File | ForEach-Object {
    $mb = [math]::Round($_.Length / 1MB, 2)
    Write-Host ("  -> {0} ({1} MB)" -f $_.FullName, $mb) -ForegroundColor White
  }
}
