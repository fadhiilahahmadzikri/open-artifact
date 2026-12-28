#Requires -Version 7
# Builds dist\installer\OpenArtifact-Setup-<version>.exe
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location (Join-Path $PSScriptRoot '..')

$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue

bun install --frozen-lockfile
bun install --cwd=packs/claude --frozen-lockfile --ignore-scripts
bun run build
bun run verify

cargo build --release --manifest-path native/launcher/Cargo.toml
Copy-Item native/launcher/target/release/open-artifactw.exe dist/

# Offline library pack: exact versions from its lockfile, no install scripts.
New-Item -ItemType Directory dist/packs/claude -Force | Out-Null
Get-ChildItem packs/claude -Exclude node_modules,stage | Copy-Item -Destination dist/packs/claude -Recurse -Force
bun install --cwd=dist/packs/claude --frozen-lockfile --ignore-scripts --backend=copyfile
bun run scripts/generate-notices.ts dist/THIRD_PARTY_NOTICES.txt

$iscc = @(
    "$env:ProgramFiles\Inno Setup 7\ISCC.exe",
    "$env:LOCALAPPDATA\Programs\Inno Setup 7\ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 7\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw 'ISCC.exe not found. Run scripts\setup-dev.ps1.' }

& $iscc "/DAppVersion=$version" installer/open-artifact.iss
Get-FileHash dist/installer/*.exe -Algorithm SHA256 | Format-List
Get-FileHash dist/THIRD_PARTY_NOTICES.txt -Algorithm SHA256 | Format-List
