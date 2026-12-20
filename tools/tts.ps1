# Lietuviško balso generatorius (Google Cloud Text-to-Speech, lt-LT).
# API raktas: tools\tts-key.txt (viena eilutė). Raktas niekur nespausdinamas.
# Naudojimas:
#   .\tts.ps1 -Voices                                         # parodo prieinamus lt-LT balsus
#   .\tts.ps1 -Text "Labas, Domantai!" -Out test.mp3          # viena frazė
#   .\tts.ps1 -Build                                          # visos frazės iš app\data\phrases.json -> app\audio\pack.bin + index.json
param(
    [string]$Text,
    [string]$Out,
    [switch]$Build,
    [switch]$Voices,
    [string]$Voice = 'lt-LT-Chirp3-HD-Leda',
    [double]$Rate = 0.92
)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Root = Split-Path $PSScriptRoot -Parent
$keyFile = Join-Path $PSScriptRoot 'tts-key.txt'
if (-not (Test-Path $keyFile)) { throw "Nerastas API rakto failas: $keyFile" }
$Key = (Get-Content $keyFile -Raw).Trim()
$Api = 'https://texttospeech.googleapis.com/v1'

function Get-Body([string]$text) {
    @{
        input       = @{ text = $text }
        voice       = @{ languageCode = 'lt-LT'; name = $Voice }
        audioConfig = @{ audioEncoding = 'MP3'; speakingRate = $Rate; sampleRateHertz = 24000 }
    } | ConvertTo-Json -Depth 5
}

function Invoke-Tts([string]$text) {
    $body = Get-Body $text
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
    $json = [IO.File]::ReadAllText((Join-Path $Root 'app\data\phrases.json'), [Text.Encoding]::UTF8)
    $items = (ConvertFrom-Json $json).PSObject.Properties | ForEach-Object {
        [pscustomobject]@{ Id = $_.Name; Text = $_.Value }
    }

    # Labai trumpoms frazėms („E.“, „ma“) paslauga kartais grąžina tuščią įrašą (<= 1344 B; tikri >= 1728 B) – tokias kartojam.
    $MinBytes = 1500
    $todo = @()
    foreach ($it in $items) {
        $file = Join-Path $cacheDir ((Get-Hash "$Voice|$Rate|$($it.Text)") + '.mp3')
        $it | Add-Member File $file
        if ((Test-Path $file) -and (Get-Item $file).Length -lt $MinBytes) { Remove-Item $file }
        if (-not (Test-Path $file)) { $todo += $it }
    }
    $new = $todo.Count

    Add-Type -AssemblyName System.Net.Http
    $http = New-Object Net.Http.HttpClient
    $http.DefaultRequestHeaders.Add('X-Goog-Api-Key', $Key)
    $Parallel = 8; $MaxTries = 12
    for ($try = 1; $try -le $MaxTries -and $todo.Count; $try++) {
        $again = @(); $lastError = ''
        for ($i = 0; $i -lt $todo.Count; $i += $Parallel) {
            $batch = @($todo[$i..([Math]::Min($i + $Parallel, $todo.Count) - 1)])
            $tasks = @($batch | ForEach-Object {
                $content = New-Object Net.Http.StringContent((Get-Body $_.Text), [Text.Encoding]::UTF8, 'application/json')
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
        }
        Write-Host ("{0} bandymas: liko {1} {2}" -f $try, $again.Count, $lastError)
        if ($lastError) { Start-Sleep -Seconds 5 }
        $todo = $again
    }
    if ($todo.Count) { throw "Nepavyko sugeneruoti: $(($todo | ForEach-Object Id) -join ', ')" }

    $outDir = Join-Path $Root 'app\audio'
    New-Item -ItemType Directory -Force $outDir | Out-Null
    $pack = New-Object IO.MemoryStream
    $index = [ordered]@{}
    foreach ($it in $items) {
        $b = [IO.File]::ReadAllBytes($it.File)
        $index[$it.Id] = @([int]$pack.Position, $b.Length)
        $pack.Write($b, 0, $b.Length)
    }
    [IO.File]::WriteAllBytes((Join-Path $outDir 'pack.bin'), $pack.ToArray())
    $json = $index | ConvertTo-Json -Compress
    [IO.File]::WriteAllText((Join-Path $outDir 'index.json'), $json, (New-Object Text.UTF8Encoding $false))
    Write-Host ("Done: {0} phrases ({1} new), {2:N1} MB" -f $items.Count, $new, ($pack.Length / 1MB))
}
