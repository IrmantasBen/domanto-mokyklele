# Paskelbimas į GitHub Pages: išsaugo pakeitimus (main) ir app\ aplanką išstumia į gh-pages šaką.
# Naudojimas:  .\tools\deploy.ps1 "Kas pakeista"
#               .\tools\deploy.ps1 -CheckOnly    (tik patikrina versiją ir įrašo balso žymę, nieko neskelbia)
param([string]$Message = 'Atnaujinimas', [switch]$CheckOnly)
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

# Versija turi būti vienoda dviejose vietose, o balso žymė sw.js – atitikti balso failus (kitaip planšetė jų neatnaujintų)
$sw = Join-Path $PWD 'app\sw.js'; $swText = [IO.File]::ReadAllText($sw)
$v1 = [regex]::Match($swText, "VERSION = 'dm-v([\d.]+)'").Groups[1].Value
$v2 = [regex]::Match([IO.File]::ReadAllText((Join-Path $PWD 'app\js\main.js')), "VERSION = '([\d.]+)'").Groups[1].Value
if (-not $v1 -or $v1 -ne $v2) { Write-Host "KLAIDA: nesutampa versijos: sw.js $v1, main.js $v2" -ForegroundColor Red; exit 1 }
$hashes = 'index.json', 'pack.bin', 'extra.json', 'extra.bin' | ForEach-Object { (Get-FileHash (Join-Path $PWD "app\audio\$_") -Algorithm SHA1).Hash }
$sha = [Security.Cryptography.SHA1]::Create()
$mark = -join ($sha.ComputeHash([Text.Encoding]::ASCII.GetBytes($hashes -join '|')) | Select-Object -First 4 | ForEach-Object { $_.ToString('x2') })
$new = [regex]::Replace($swText, "dm-audio-[0-9a-f]+", "dm-audio-$mark")
if ($new -ne $swText) { [IO.File]::WriteAllText($sw, $new, (New-Object Text.UTF8Encoding $false)); Write-Host "Balsas pasikeitė: dm-audio-$mark" }
if ($CheckOnly) { Write-Host "Versija $v1, balsas dm-audio-$mark"; exit 0 }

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
