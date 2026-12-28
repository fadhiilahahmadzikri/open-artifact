# Prepares a Windows 11 development machine. Safe to run again.
$ErrorActionPreference = 'Stop'
$BunVersion = '1.4.5'

function Install-WithWinget([string]$Id, [string[]]$Extra = @()) {
    winget list --id $Id -e --accept-source-agreements | Out-Null
    if ($LASTEXITCODE -eq 0) { Write-Host "OK       $Id"; return }
    Write-Host "Install  $Id"
    winget install --id $Id -e -s winget --accept-package-agreements --accept-source-agreements @Extra
    if ($LASTEXITCODE -ne 0) { throw "winget could not install $Id" }
}

Install-WithWinget 'Git.Git'
Install-WithWinget 'Microsoft.PowerShell'
Install-WithWinget 'Microsoft.VisualStudio.2022.BuildTools' @(
    '--override', '--quiet --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended')
Install-WithWinget 'Rustlang.Rustup'
Install-WithWinget 'JRSoftware.InnoSetup.7'

$bun = Get-Command bun -ErrorAction SilentlyContinue
if (-not $bun -or (& bun --version) -ne $BunVersion) {
    Write-Host "Install  Bun $BunVersion"
    Invoke-Expression "& {$(Invoke-RestMethod https://bun.sh/install.ps1)} -Version $BunVersion"
}

Write-Host "`nDone. Open a new terminal, then run:  bun install; bun run verify"
