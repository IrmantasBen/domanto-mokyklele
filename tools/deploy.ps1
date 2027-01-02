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

# Kiek vietos užimta GitHub: svetainė iki 1 GB, vienas failas iki 100 MB, projektas su istorija – rekomenduojama iki 1 GB
function Show-Size {
    $files = Get-ChildItem (Join-Path $PWD 'app') -Recurse -File
    $big = $files | Sort-Object Length -Descending | Select-Object -First 1
    # tikrasis dydis GitHub serveryje (vietinė kopija mažiau suspausta, todėl didesnė – ji tik atsarginis variantas)
    $kb = 0; $where = 'GitHub'; $gh = 'C:\Program Files\GitHub CLI\gh.exe'
    if ((Test-Path $gh) -and "$(& $git remote get-url origin)" -match 'github\.com[:/](.+?)(\.git)?$') { $n = "$(& $gh api "repos/$($Matches[1])" --jq .size 2>$null)"; if ($n -match '^\d+$') { $kb = [int]$n } }
    if (-not $kb) { $where = 'vietinė kopija'; & $git count-objects -v | ForEach-Object { if ($_ -match '^size(-pack)?: (\d+)') { $kb += [int]$Matches[2] } } }
    foreach ($r in @('Svetainė', (($files | Measure-Object Length -Sum).Sum / 1MB), 1000), @("Didžiausias failas $($big.Name)", ($big.Length / 1MB), 100), @("Projektas su istorija ($where)", ($kb / 1KB), 1000)) {
        $pc = [int](100 * $r[1] / $r[2]); $t = "$($r[0]): $([int]$r[1]) MB iš $($r[2]) MB ($pc %)"
        if ($pc -ge 70) { Write-Host "DĖMESIO, artėja GitHub riba. $t" -ForegroundColor Yellow } else { Write-Host $t }
    }
}

# Google raktas niekada neturi patekti į viešą repozitoriją
& $git check-ignore -q tools/tts-key.txt
Assert-Git 'tools/tts-key.txt neignoruojamas - skelbimas sustabdytas'

# Versija turi būti vienoda dviejose vietose, o balso žymė sw.js – atitikti balso failus (kitaip planšetė jų neatnaujintų)
$sw = Join-Path $PWD 'app\sw.js'; $swText = [IO.File]::ReadAllText($sw)
$v1 = [regex]::Match($swText, "VERSION = 'dm-v([\d.]+)'").Groups[1].Value
$v2 = [regex]::Match([IO.File]::ReadAllText((Join-Path $PWD 'app\js\main.js')), "VERSION = '([\d.]+)'").Groups[1].Value
if (-not $v1 -or $v1 -ne $v2) { Write-Host "KLAIDA: nesutampa versijos: sw.js $v1, main.js $v2" -ForegroundColor Red; exit 1 }
# Kiekviena sw.js PACKS eilutė: 'dm-vardas-žymė': [failai]; žymė – tų failų turinio santrauka
$sha = [Security.Cryptography.SHA1]::Create(); $new = $swText; $marks = @()
foreach ($m in [regex]::Matches($swText, "'(dm-[a-z]+)-[0-9a-f]{8}': \[([^\]]+)\]")) {
    $hashes = [regex]::Matches($m.Groups[2].Value, "'([^']+)'") | ForEach-Object { (Get-FileHash (Join-Path $PWD "app\$($_.Groups[1].Value)") -Algorithm SHA1).Hash }
    $mark = "$($m.Groups[1].Value)-" + (-join ($sha.ComputeHash([Text.Encoding]::ASCII.GetBytes($hashes -join '|')) | Select-Object -First 4 | ForEach-Object { $_.ToString('x2') }))
    $new = [regex]::Replace($new, "$($m.Groups[1].Value)-[0-9a-f]{8}", $mark); $marks += $mark
}
if ($marks.Count -lt 2) { Write-Host 'KLAIDA: sw.js nerasti balso paketai (PACKS)' -ForegroundColor Red; exit 1 }
if ($new -ne $swText) { [IO.File]::WriteAllText($sw, $new, (New-Object Text.UTF8Encoding $false)); Write-Host "Balsas pasikeitė: $($marks -join ', ')" }
if ($CheckOnly) { Write-Host "Versija $v1, balsas $($marks -join ', ')"; Show-Size; exit 0 }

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
Show-Size
