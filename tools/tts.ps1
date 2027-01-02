# Lietuviško balso generatorius (Google Cloud Text-to-Speech, lt-LT).
# API raktas: tools\tts-key.txt (viena eilutė). Raktas niekur nespausdinamas.
# Naudojimas:
#   .\tts.ps1 -Voices                                         # parodo prieinamus lt-LT balsus
#   .\tts.ps1 -Text "Labas, Domantai!" -Out test.ogg          # viena frazė (kaip žaidime; test.mp3 – prastesnės kokybės)
#   .\tts.ps1 -Build                                          # visos frazės: phrases.json -> app\audio\pack.bin + index.json,
#                                                             # viktorina ir juokeliai (phrases-extra.json) -> extra.bin + extra.json,
#                                                             # nuo 1.17.0 pridėtos frazės (phrases-more.json) -> more.bin + more.json
#   .\tts.ps1 -Usage                                          # kiek simbolių šį mėnesį jau išsiųsta
#
# NEMOKAMAS LIMITAS: Google Chirp 3 HD balsams nemokamai duoda 1 000 000 simbolių per mėnesį.
# Šis skriptas pats skaičiuoja kiekvieną išsiųstą simbolį (ir pakartojimus) faile tools\tts-usage.json ir
# sustoja PRIEŠ siųsdamas, jei būtų viršyta $MonthlyLimit riba (800 000, t. y. 80 % nemokamo kiekio).
# Pats žaidimas Google nenaudoja: visos frazės sugeneruotos iš anksto ir groja iš planšetės.
param(
    [string]$Text,
    [string]$Out,
    [switch]$Build,
    [switch]$Voices,
    [switch]$Usage,
    [int]$MonthlyLimit = 800000,
    [string]$Voice = 'lt-LT-Chirp3-HD-Achird',         # bendras balsas – drakoniuko Liepsniaus (nuo 1.14.0; anksčiau Leda, MP3, tempas 0.92)
    [string]$EnglishVoice = 'en-GB-Chirp3-HD-Achird',  # frazėms, kurių ID prasideda „en:“
    [double]$Rate = 1.0,
    [double]$SlowRate = 0.92                            # raidės, skiemenys, skaitomi žodžiai, skaičiai ir angliški žodžiai – lėčiau
)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Root = Split-Path $PSScriptRoot -Parent
$keyFile = Join-Path $PSScriptRoot 'tts-key.txt'
if (-not (Test-Path $keyFile)) { throw "Nerastas API rakto failas: $keyFile" }
$Key = (Get-Content $keyFile -Raw).Trim()
$Api = 'https://texttospeech.googleapis.com/v1'

# Vedlių balsai (guide-voices.json: vedlys -> balso vardas): jais sakomi prisistatymai mas:<vedlys> ir pagyrimai prm:<vedlys>:<nr.>
$GuideVoices = @{}
(ConvertFrom-Json ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'guide-voices.json')))).PSObject.Properties | ForEach-Object { $GuideVoices[$_.Name] = "lt-LT-Chirp3-HD-$($_.Value)" }
function Get-Style([string]$id) {
    $slow = $id -cmatch '^(abc|l|find|syl|w|n|en)(:|$)' -and $id -notmatch '^en:pr(:|$)'
    $name = if ($id.StartsWith('en:')) { $EnglishVoice } elseif ($id -match '^(?:mas|prm):([a-z]+)' -and $GuideVoices[$Matches[1]]) { $GuideVoices[$Matches[1]] } else { $Voice }
    @{ Voice = $name; Rate = $(if ($slow) { $SlowRate } else { $Rate }) }
}

# ---- nemokamo limito saugiklis ----
$FreeChars = 1000000
if ($MonthlyLimit -gt $FreeChars * 0.9) { throw "MonthlyLimit negali viršyti 90 % nemokamo kiekio ($FreeChars simbolių)." }
foreach ($v in @($Voice, $EnglishVoice) + @($GuideVoices.Values)) {
    if ($v -notmatch '^(lt-LT|en-GB)-(Chirp3-HD|Standard|Wavenet)-') { throw "Balsas $v neleidžiamas: žinomą nemokamą kiekį turi tik Chirp3-HD, Standard ir Wavenet." }
}
$usageFile = Join-Path $PSScriptRoot 'tts-usage.json'

function Get-Usage {
    $all = @{}
    if (Test-Path $usageFile) {
        # sugadintas failas -> klaida ir sustojimas, o ne skaičiavimas nuo nulio
        (ConvertFrom-Json ([IO.File]::ReadAllText($usageFile))).PSObject.Properties | ForEach-Object { $all[$_.Name] = [int]$_.Value }
    }
    $all
}
# Užregistruoja simbolius PRIEŠ siunčiant; jei netelpa į ribą – klaida ir niekas neišsiunčiama
function Register-Chars([int]$chars) {
    $all = Get-Usage; $month = (Get-Date).ToString('yyyy-MM')
    $used = [int]$all[$month]
    if ($used + $chars -gt $MonthlyLimit) { throw "SUSTABDYTA: šį mėnesį išsiųsta $used simb., dar $chars viršytų ribą $MonthlyLimit. Niekas neišsiųsta." }
    $all[$month] = $used + $chars
    [IO.File]::WriteAllText($usageFile, ($all | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
}
function Show-Usage {
    $used = [int](Get-Usage)[(Get-Date).ToString('yyyy-MM')]
    Write-Host ("Šį mėnesį išsiųsta {0} simb. = {1:N2} % nemokamo kiekio ({2}); skripto riba {3}." -f $used, (100 * $used / $FreeChars), $FreeChars, $MonthlyLimit)
}
if ($Usage) { Show-Usage; return }

function Get-Body([string]$text, [string]$name = $Voice, [double]$speed = $Rate) {
    @{
        input       = @{ text = $text }
        voice       = @{ languageCode = $name.Substring(0, 5); name = $name }
        audioConfig = @{ audioEncoding = $(if ($Out -like '*.mp3') { 'MP3' } else { 'OGG_OPUS' }); speakingRate = $speed; sampleRateHertz = 24000 }
    } | ConvertTo-Json -Depth 5
}

function Invoke-Tts([string]$text) {
    $body = Get-Body $text
    Register-Chars $text.Length
    $resp = Invoke-RestMethod -Method Post -Uri "$Api/text:synthesize" -Headers @{ 'X-Goog-Api-Key' = $Key } `
        -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body))
    [Convert]::FromBase64String($resp.audioContent)
}

function Get-Hash([string]$s) {
    $sha = [Security.Cryptography.SHA1]::Create()
    -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($s)) | Select-Object -First 8 | ForEach-Object { $_.ToString('x2') })
}

if ($Voices) {
    (Invoke-RestMethod -Uri "$Api/voices?languageCode=lt-LT" -Headers @{ 'X-Goog-Api-Key' = $Key }).voices |
        Select-Object name, ssmlGender | Format-Table -AutoSize
    return
}

if ($Text) {
    [IO.File]::WriteAllBytes($Out, (Invoke-Tts $Text))
    Write-Host "OK -> $Out"
    return
}

if ($Build) {
    $cacheDir = Join-Path $PSScriptRoot 'cache'
    New-Item -ItemType Directory -Force $cacheDir | Out-Null
    & (Join-Path $PSScriptRoot 'make-quiz.ps1')
    $sets = @(
        @{ Src = 'phrases.json'; Pack = 'pack.bin'; Index = 'index.json' },
        @{ Src = 'phrases-extra.json'; Pack = 'extra.bin'; Index = 'extra.json' },
        @{ Src = 'phrases-more.json'; Pack = 'more.bin'; Index = 'more.json' }
    )
    $items = foreach ($set in $sets) {
        $json = [IO.File]::ReadAllText((Join-Path $Root "app\data\$($set.Src)"), [Text.Encoding]::UTF8)
        (ConvertFrom-Json $json).PSObject.Properties | ForEach-Object {
            $style = Get-Style $_.Name
            [pscustomobject]@{ Id = $_.Name; Text = $_.Value; Src = $set.Src; Voice = $style.Voice; Rate = $style.Rate }
        }
    }

    # Labai trumpoms frazėms („E.“, „ma“) paslauga kartais grąžina tuščią įrašą (<= 1344 B; tikri >= 1728 B) – tokias kartojam.
    $MinBytes = 1500
    $todo = @()
    foreach ($it in $items) {
        $file = Join-Path $cacheDir ((Get-Hash "$($it.Voice)|$($it.Rate)|$($it.Text)") + '.ogg')
        $it | Add-Member File $file
        if ((Test-Path $file) -and (Get-Item $file).Length -lt $MinBytes) { Remove-Item $file }
        if (-not (Test-Path $file)) { $todo += $it }
    }
    $todo = @($todo | Sort-Object File -Unique)     # vienodas tekstas siunčiamas tik kartą
    $new = $todo.Count
    if ($new) { Write-Host ("Nauja: {0} frazių, {1} simb." -f $new, ($todo | ForEach-Object { $_.Text.Length } | Measure-Object -Sum).Sum) }

    Add-Type -AssemblyName System.Net.Http
    $http = New-Object Net.Http.HttpClient
    $http.DefaultRequestHeaders.Add('X-Goog-Api-Key', $Key)
    $Parallel = 8; $MaxTries = 12
    for ($try = 1; $try -le $MaxTries -and $todo.Count; $try++) {
        $again = @(); $lastError = ''
        for ($i = 0; $i -lt $todo.Count; $i += $Parallel) {
            $batch = @($todo[$i..([Math]::Min($i + $Parallel, $todo.Count) - 1)])
            Register-Chars (($batch | ForEach-Object { $_.Text.Length } | Measure-Object -Sum).Sum)
            $tasks = @($batch | ForEach-Object {
                $content = New-Object Net.Http.StringContent((Get-Body $_.Text $_.Voice $_.Rate), [Text.Encoding]::UTF8, 'application/json')
                $http.PostAsync("$Api/text:synthesize", $content)
            })
            try { [Threading.Tasks.Task]::WaitAll($tasks) } catch { $lastError = $_.Exception.Message }
            for ($k = 0; $k -lt $batch.Count; $k++) {
                $bytes = $null
                if ($tasks[$k].Status -eq 'RanToCompletion') {
                    $resp = $tasks[$k].Result
                    $txt = $resp.Content.ReadAsStringAsync().Result
                    if ($resp.IsSuccessStatusCode) { $bytes = [Convert]::FromBase64String((ConvertFrom-Json $txt).audioContent) }
                    else { $lastError = "HTTP $([int]$resp.StatusCode)"; if ([int]$resp.StatusCode -in 400, 401, 403) { throw "$lastError : $txt" } }
                }
                if ($bytes -and $bytes.Length -ge $MinBytes) { [IO.File]::WriteAllBytes($batch[$k].File, $bytes) } else { $again += $batch[$k] }
            }
            if (@($tasks | Where-Object { $_.Status -eq 'RanToCompletion' -and [int]$_.Result.StatusCode -eq 429 }).Count) { Start-Sleep -Seconds 15 }   # per greitai – palaukiam
        }
        Write-Host ("{0} bandymas: liko {1} {2}" -f $try, $again.Count, $lastError)
        if ($lastError) { Start-Sleep -Seconds 5 }
        $todo = $again
    }
    if ($todo.Count) { throw "Nepavyko sugeneruoti: $(($todo | ForEach-Object Id) -join ', ')" }

    $outDir = Join-Path $Root 'app\audio'
    New-Item -ItemType Directory -Force $outDir | Out-Null
    foreach ($set in $sets) {
        $pack = New-Object IO.MemoryStream
        $index = [ordered]@{}
        $mine = @($items | Where-Object Src -eq $set.Src)
        foreach ($it in $mine) {
            $b = [IO.File]::ReadAllBytes($it.File)
            $index[$it.Id] = @([int]$pack.Position, $b.Length)
            $pack.Write($b, 0, $b.Length)
        }
        [IO.File]::WriteAllBytes((Join-Path $outDir $set.Pack), $pack.ToArray())
        $json = $index | ConvertTo-Json -Compress
        [IO.File]::WriteAllText((Join-Path $outDir $set.Index), $json, (New-Object Text.UTF8Encoding $false))
        Write-Host ("Done: {0} - {1} phrases, {2:N1} MB" -f $set.Pack, $mine.Count, ($pack.Length / 1MB))
    }
    Write-Host "New phrases: $new"
    Show-Usage
}
