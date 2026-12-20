# Paskelbimas į GitHub Pages: išsaugo pakeitimus (main) ir app\ aplanką išstumia į gh-pages šaką.
# Naudojimas:  .\tools\deploy.ps1 "Kas pakeista"
param([string]$Message = 'Atnaujinimas')
# 'Continue': git eigą rašo į stderr, o PS 5.1 su 'Stop' tai palaikytų klaida. Tikrinam $LASTEXITCODE.
$ErrorActionPreference = 'Continue'
$git = 'C:\Program Files\Git\cmd\git.exe'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Assert-Git([string]$step) {
    if ($LASTEXITCODE -ne 0) { Write-Host "KLAIDA: $step (kodas $LASTEXITCODE)" -ForegroundColor Red; exit 1 }
}

# Google raktas niekada neturi patekti į viešą repozitoriją
& $git check-ignore -q tools/tts-key.txt
Assert-Git 'tools/tts-key.txt neignoruojamas - skelbimas sustabdytas'

& $git add -A
Assert-Git 'git add'
& $git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    & $git commit -q -m $Message
    Assert-Git 'git commit'
}
& $git push -q origin main
Assert-Git 'git push main'

# app\ aplanko turinys -> gh-pages šaka
$split = & $git subtree split -q --prefix app HEAD
Assert-Git 'git subtree split'
& $git push -q -f origin "$($split | Select-Object -Last 1):refs/heads/gh-pages"
Assert-Git 'git push gh-pages'
Write-Host 'Paskelbta. GitHub Pages atsinaujins per ~1 min.'
