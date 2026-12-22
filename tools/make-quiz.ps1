# Iš tools\quiz.txt, tools\phrases-more.json ir app\data\jokes.json sukuria app\data\quiz.json ir app\data\phrases-extra.json (tekstai įgarsinimui).
# Google nenaudoja. Paleidžiamas automatiškai kartu su  .\tts.ps1 -Build
#
# quiz.txt formatas:
#   # tema            (id iš QUIZ_TOPICS faile app\js\data.js)
#   ## 1              (lygis 1..3)
#   Klausimas? | paveikslėlis Teisingas atsakymas | paveikslėlis Neteisingas | ... | = Trumpas paaiškinimas.
# Pirmas atsakymas visada teisingas (žaidime atsakymai sumaišomi).
# Paveikslėlis: emoji, flag:LT, num:7, color:#22B24C arba piešinys iš app\js\pics.js (tower, stork, ...).
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object Text.UTF8Encoding $false

$drawn = [regex]::Matches([IO.File]::ReadAllText("$Root\app\js\pics.js"), '(?m)^  ([a-z]+): `') | ForEach-Object { $_.Groups[1].Value }
$quiz = [ordered]@{}; $phr = [ordered]@{}; $topic = ''; $level = 0; $lineNo = 0; $total = 0

foreach ($line in [IO.File]::ReadAllLines("$PSScriptRoot\quiz.txt")) {
    $lineNo++; $line = $line.Trim()
    if (-not $line) { continue }
    if ($line -match '^##\s*([123])$') { $level = [int]$Matches[1]; continue }
    if ($line -match '^#\s*([a-z]+)$') { $topic = $Matches[1]; $quiz[$topic] = @((New-Object Collections.ArrayList), (New-Object Collections.ArrayList), (New-Object Collections.ArrayList)); continue }
    $parts = $line -split '\s*\|\s*'
    if ($parts.Count -lt 5 -or $parts[-1] -notmatch '^=\s*\S') { throw "quiz.txt eilutė ${lineNo}: bloga struktūra" }
    $fact = $parts[-1].Substring(1).Trim()
    $answers = @(foreach ($p in $parts[1..($parts.Count - 2)]) {
        $pic, $text = $p -split '\s+', 2
        if (-not $text) { throw "quiz.txt eilutė ${lineNo}: atsakymui '$p' trūksta paveikslėlio arba teksto" }
        if ($pic -match '^[a-z]+$' -and $pic -notin $drawn) { throw "quiz.txt eilutė ${lineNo}: nėra piešinio '$pic'" }
        $phr["qa:$text"] = "$text."
        , @($pic, $text)
    })
    if (@($answers | ForEach-Object { $_[1] } | Select-Object -Unique).Count -ne $answers.Count) { throw "quiz.txt eilutė ${lineNo}: pasikartoja atsakymas" }
    $list = $quiz[$topic][$level - 1]
    $key = "${topic}:${level}:$($list.Count)"
    $phr["qz:$key"] = $parts[0]; $phr["qf:$key"] = $fact
    [void]$list.Add([ordered]@{ q = $parts[0]; f = $fact; a = $answers })
    $total++
}
foreach ($t in $quiz.Keys) { for ($l = 0; $l -lt 3; $l++) { if ($quiz[$t][$l].Count -lt 6) { throw "Temai '$t' $($l + 1) lygyje reikia bent 6 klausimų" } } }

$jokes = ConvertFrom-Json ([IO.File]::ReadAllText("$Root\app\data\jokes.json"))
for ($i = 0; $i -lt $jokes.Count; $i++) { $phr["jk:${i}:a"] = $jokes[$i].a; $phr["jk:${i}:b"] = $jokes[$i].b }

# kitų žaidimų frazės (laikrodis, parduotuvė, jausmai, robotukas, skirtumai)
foreach ($p in (ConvertFrom-Json ([IO.File]::ReadAllText("$PSScriptRoot\phrases-more.json"))).PSObject.Properties) {
    if ($phr.Contains($p.Name)) { throw "phrases-more.json: pasikartoja '$($p.Name)'" }
    $phr[$p.Name] = $p.Value
}

[IO.File]::WriteAllText("$Root\app\data\quiz.json", ($quiz | ConvertTo-Json -Depth 8 -Compress), $utf8)
[IO.File]::WriteAllText("$Root\app\data\phrases-extra.json", ($phr | ConvertTo-Json -Compress), $utf8)
$chars = ($phr.Values | Measure-Object -Property Length -Sum).Sum
Write-Host ("Viktorina: {0} temos, {1} klausimai; juokeliai: {2}; frazių {3}, {4} simb." -f $quiz.Count, $total, $jokes.Count, $phr.Count, $chars)
