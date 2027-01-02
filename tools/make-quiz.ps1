# Iš tools\quiz.txt, quiz-2.txt, phrases-more.json, phrases-levels.json, phrases-play.json, phrases-lab.json, phrases-mine.json, phrases-praise.json ir app\data\jokes.json, jokes2.json, english.json, stories.json
# sukuria app\data\quiz.json ir app\data\phrases-extra.json (tekstai įgarsinimui; ID, prasidedantys „en:“, skaitomi anglišku balsu).
# ir app\data\encyclopedia.json (iš tools\encyclopedia.txt). Google nenaudoja. Paleidžiamas automatiškai kartu su  .\tts.ps1 -Build
#
# quiz.txt formatas:
#   # tema            (id iš QUIZ_TOPICS arba QUIZ_ELSEWHERE faile app\js\data.js)
#   ## 1              (lygis 1..5)
#   Klausimas? | paveikslėlis Teisingas atsakymas | paveikslėlis Neteisingas | ... | = Trumpas paaiškinimas.
# Pirmas atsakymas visada teisingas (žaidime atsakymai sumaišomi).
# Paveikslėlis: emoji, flag:LT, num:7, color:#22B24C arba piešinys iš app\js\pics.js (tower, stork, ...).
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object Text.UTF8Encoding $false

$drawn = [regex]::Matches([IO.File]::ReadAllText("$Root\app\js\pics.js"), '(?m)^  ([a-z]+): `') | ForEach-Object { $_.Groups[1].Value }
$quiz = [ordered]@{}; $phr = [ordered]@{}; $topic = ''; $level = 0; $lineNo = 0; $total = 0

foreach ($file in 'quiz.txt', 'quiz-2.txt', 'quiz-3.txt') { $lineNo = 0
foreach ($line in [IO.File]::ReadAllLines("$PSScriptRoot\$file")) {
    $lineNo++; $line = $line.Trim()
    if (-not $line) { continue }
    if ($line -match '^##\s*([1-5])$') { $level = [int]$Matches[1]; continue }
    if ($line -match '^#\s*([a-z]+)$') {
        $topic = $Matches[1]; $level = 0
        if (-not $quiz.Contains($topic)) { $quiz[$topic] = @(1..5 | ForEach-Object { , (New-Object Collections.ArrayList) }) }
        continue
    }
    if (-not $level) { throw "$file eilutė ${lineNo}: nenurodytas lygis" }
    # [paveikslėliai] prieš klausimą – scena klausimo kortelėje
    $scene = @(); if ($line -match '^\[([^\]]+)\]\s*(.+)$') { $scene = @($Matches[1] -split '\s+'); $line = $Matches[2] }
    $parts = $line -split '\s*\|\s*'
    if ($parts.Count -lt $(if ($topic -eq 'kodeksas') { 4 } else { 5 }) -or $parts[-1] -notmatch '^=\s*\S') { throw "$file eilutė ${lineNo}: bloga struktūra" }
    $fact = $parts[-1].Substring(1).Trim()
    $answers = @(foreach ($p in $parts[1..($parts.Count - 2)]) {
        $pic, $text = $p -split '\s+', 2
        if (-not $text) { throw "$file eilutė ${lineNo}: atsakymui '$p' trūksta paveikslėlio arba teksto" }
        if ($pic -match '^[a-z]+$' -and $pic -notin $drawn) { throw "$file eilutė ${lineNo}: nėra piešinio '$pic'" }
        $phr["qa:$text"] = "$text."
        , @($pic, $text)
    })
    if (@($answers | ForEach-Object { $_[1] } | Select-Object -Unique).Count -ne $answers.Count) { throw "$file eilutė ${lineNo}: pasikartoja atsakymas" }
    $list = $quiz[$topic][$level - 1]
    $key = "${topic}:${level}:$($list.Count)"
    $phr["qz:$key"] = $parts[0]; $phr["qf:$key"] = $fact
    $item = [ordered]@{ q = $parts[0]; f = $fact; a = $answers }; if ($scene) { $item.s = $scene }
    [void]$list.Add($item)
    $total++
} }
foreach ($t in $quiz.Keys) { for ($l = 0; $l -lt 5; $l++) { if ($quiz[$t][$l].Count -lt 6) { throw "Temai '$t' $($l + 1) lygyje reikia bent 6 klausimų" } } }

$jokeCount = 0
foreach ($set in @(@('jk', 'jokes.json'), @('jk2', 'jokes2.json'))) {
    $jokes = ConvertFrom-Json ([IO.File]::ReadAllText("$Root\app\data\$($set[1])"))
    for ($i = 0; $i -lt $jokes.Count; $i++) { $phr["$($set[0]):${i}:a"] = $jokes[$i].a; $phr["$($set[0]):${i}:b"] = $jokes[$i].b }
    $jokeCount += $jokes.Count
}

# kitų žaidimų frazės (laikrodis, parduotuvė, jausmai, robotukas, skirtumai; 4–5 lygiai, mašinos; piešimas, judėjimas, žaidimas dviese;
# namelis, muzikos studija, tyrinėtojas, šeimos klausimai; knygelės, augintinis, misijos; pagyrimai)
foreach ($file in 'phrases-more.json', 'phrases-levels.json', 'phrases-play.json', 'phrases-lab.json', 'phrases-mine.json', 'phrases-praise.json', 'phrases-life.json', 'phrases-world.json', 'phrases-town.json') {
    foreach ($p in (ConvertFrom-Json ([IO.File]::ReadAllText("$PSScriptRoot\$file"))).PSObject.Properties) {
        if ($phr.Contains($p.Name)) { throw "${file}: pasikartoja '$($p.Name)'" }
        $phr[$p.Name] = $p.Value
    }
}

# miestų, kūno dalių, organų ir sistemų pavadinimai bei klausimai „Kur yra …?“ (pavadinimai imami iš pačių žaidimų failų)
function Add-Name([string]$pre, [string]$id, [string]$name, [bool]$ask) { $phr["${pre}:n:$id"] = "$name."; if ($ask) { $phr["${pre}:q:$id"] = "Kur yra $(if ($pre -eq 'ct') { $name } else { $name.Substring(0, 1).ToLower() + $name.Substring(1) })?" } }
$cities = [regex]::Matches([IO.File]::ReadAllText("$Root\app\js\games\cities.js"), "([a-z]+): \['([^']+)', [\d.]+, [\d.]+,")
foreach ($m in $cities) { Add-Name 'ct' $m.Groups[1].Value $m.Groups[2].Value $true; if (-not $phr["ct:f:$($m.Groups[1].Value)"]) { throw "miestui '$($m.Groups[2].Value)' trūksta fakto" } }
$bodyJs = [IO.File]::ReadAllText("$Root\app\js\games\body.js"); $artJs = [IO.File]::ReadAllText("$Root\app\js\body-art.js")
foreach ($m in [regex]::Matches($bodyJs, "([a-z]+): \['([^']+)', (?:\[\[|both)")) { Add-Name 'bp' $m.Groups[1].Value $m.Groups[2].Value $true }
foreach ($m in [regex]::Matches($artJs, "(?m)([a-z]+): \{ name: '([^']+)', box")) { Add-Name 'bo' $m.Groups[1].Value $m.Groups[2].Value $true }
foreach ($m in [regex]::Matches($artJs, "([a-z]+): \['([^']+)', \[")) { Add-Name 'bo' $m.Groups[1].Value $m.Groups[2].Value $false }
foreach ($m in [regex]::Matches($artJs, "([a-z]+): \{ name: '([^']+)', icon")) { Add-Name 'bs' $m.Groups[1].Value $m.Groups[2].Value $false; $phr["bs:q:$($m.Groups[1].Value)"] = "Kur čia $($m.Groups[2].Value.ToLower())?" }

# enciklopedija:  # id | pavadinimas | ženkliukas | spalva,  toliau 10 eilučių:  paveikslėlis Pavadinimas | tekstas | klausimas
$ency = New-Object Collections.ArrayList; $lineNo = 0
$ecArt = [regex]::Matches([IO.File]::ReadAllText("$Root\app\js\encyc-art.js"), "(?m)^  ([a-z]+): ") | ForEach-Object { 'ec:' + $_.Groups[1].Value }
$pagesJs = [IO.File]::ReadAllText("$Root\app\js\pages-more.js") + [IO.File]::ReadAllText("$Root\app\js\pages-art.js")
foreach ($line in [IO.File]::ReadAllLines("$PSScriptRoot\encyclopedia.txt")) {
    $lineNo++; $line = $line.Trim(); if (-not $line) { continue }
    $p = $line -split '\s*\|\s*'
    if ($line.StartsWith('# ')) {
        if ($p.Count -ne 4) { throw "enciklopedija, eilutė ${lineNo}: temai reikia 4 dalių" }
        $cur = [ordered]@{ id = $p[0].Substring(2).Trim(); title = $p[1]; icon = $p[2]; color = $p[3]; facts = New-Object Collections.ArrayList }
        [void]$ency.Add($cur); $phr["ec:t:$($cur.id)"] = "$($p[1])."; continue
    }
    $pic, $title = $p[0] -split '\s+', 2
    if ($p.Count -ne 3 -or -not $title -or $p[2] -notmatch '\?$') { throw "enciklopedija, eilutė ${lineNo}: bloga struktūra" }
    if (($pic -match '^[a-z]+$' -and $pic -notin $drawn) -or ($pic.StartsWith('ec:') -and $pic -notin $ecArt) -or ($pic.StartsWith('pg:') -and $pagesJs -notmatch "(?m)^  $($pic.Split('.')[1]): ")) { throw "enciklopedija, eilutė ${lineNo}: nėra piešinio '$pic'" }
    $key = "$($cur.id):$($cur.facts.Count)"
    $phr["qa:$title"] = "$title."; $phr["ec:f:$key"] = $p[1]; $phr["ec:q:$key"] = $p[2]
    [void]$cur.facts.Add([ordered]@{ p = $pic; t = $title; f = $p[1]; q = $p[2] })
}
foreach ($t in $ency) { if ($t.facts.Count -ne 10) { throw "enciklopedija, tema '$($t.id)': reikia 10 faktų, yra $($t.facts.Count)" } }
[IO.File]::WriteAllText("$Root\app\data\encyclopedia.json", (ConvertTo-Json @($ency) -Depth 6 -Compress), $utf8)

# pasakos: scenos, pasirinkimai ir klausimai (kartu patikrinama, ar visi keliai kur nors veda)
$stories = ConvertFrom-Json ([IO.File]::ReadAllText("$Root\app\data\stories.json"))
foreach ($s in $stories) {
    $phr["st:$($s.id)"] = "$($s.title)."
    $names = @($s.scenes.PSObject.Properties.Name); $reached = @{ start = $true }
    foreach ($n in $names) {
        $sc = $s.scenes.$n; $phr["st:$($s.id):$n"] = $sc.t
        foreach ($p in $sc.p) { if ($p[0] -match '^[a-z]+$' -and $p[0] -notin $drawn) { throw "pasaka $($s.id), scena ${n}: nėra piešinio '$($p[0])'" } }
        $to = @(); if ($sc.next) { $to += $sc.next }
        for ($i = 0; $i -lt @($sc.ch).Count; $i++) { if ($sc.ch) { $phr["sc:$($s.id):${n}:$i"] = "$($sc.ch[$i][1])."; $to += $sc.ch[$i][2] } }
        if (-not $to -and -not $sc.end) { throw "pasaka $($s.id), scena ${n}: nėra tęsinio" }
        foreach ($t in $to) { if ($t -notin $names) { throw "pasaka $($s.id), scena ${n}: nėra scenos '$t'" }; $reached[$t] = $true }
    }
    foreach ($n in $names) { if (-not $reached[$n]) { throw "pasaka $($s.id): į sceną '$n' niekas neveda" } }
    for ($i = 0; $i -lt $s.quiz.Count; $i++) {
        $phr["sq:$($s.id):$i"] = $s.quiz[$i].q
        if ($s.quiz[$i].if -and $s.quiz[$i].if -notin $names) { throw "pasaka $($s.id), klausimas ${i}: nėra scenos '$($s.quiz[$i].if)'" }
        foreach ($a in $s.quiz[$i].a) { $phr["qa:$($a[1])"] = "$($a[1])." }
    }
}

# kelionė po Lietuvą: pasakojimai, klausimai (po 2 kiekvienam iš 3 lygių) ir užduočių tekstai
$travel = ConvertFrom-Json ([IO.File]::ReadAllText("$Root\app\data\travel.json"))
foreach ($p in $travel) {
    $phr["tv:n:$($p.id)"] = "$($p.name)."; $phr["tv:go:$($p.id)"] = "Keliaujame į $($p.to)!"; $phr["tv:map:$($p.id)"] = "Kur žemėlapyje – $($p.name)?"
    $phr["tv:card:$($p.id)"] = "Surask atviruką: $($p.name)."; $phr["tv:cnt:$($p.id)"] = $p.cnt
    if ($p.s.Count -ne 3) { throw "kelionė, $($p.id): reikia 3 pasakojimo dalių" }
    for ($i = 0; $i -lt 3; $i++) { $phr["tv:s:$($p.id):$i"] = $p.s[$i][0] }
    foreach ($l in 1..3) { if (@($p.q | Where-Object { $_[0] -eq $l }).Count -lt 2) { throw "kelionė, $($p.id): $l lygiui reikia bent 2 klausimų" } }
    for ($i = 0; $i -lt $p.q.Count; $i++) {
        $phr["tv:q:$($p.id):$i"] = $p.q[$i][1]; $phr["tv:f:$($p.id):$i"] = $p.q[$i][2]
        foreach ($a in $p.q[$i][3..5]) {
            if ($a[0] -match '^[a-z]+$' -and $a[0] -notin $drawn) { throw "kelionė, $($p.id): nėra piešinio '$($a[0])'" }
            $phr["qa:$($a[1])"] = "$($a[1])."
        }
    }
}

# anglų kalba: žodžiai, klausimai, skaičiai, spalvos, veiksmai
$en = ConvertFrom-Json ([IO.File]::ReadAllText("$Root\app\data\english.json"))
function Add-En([string]$id, [string]$t) { $phr["en:$id"] = $t.Substring(0, 1).ToUpper() + $t.Substring(1) }
foreach ($cat in 'animals', 'food', 'things', 'me', 'nature', 'polite') {
    foreach ($w in $en.$cat) {
        Add-En "w:$($w[0])" "$($w[0])."
        $phr["enlt:$($w[0])"] = "$($w[2])."
        $the = if ($w[0] -in 'mum', 'dad', 'grandma', 'grandpa') { '' } else { 'the ' }
        if ($cat -ne 'polite') { Add-En "q:$($w[0])" "Where is $the$($w[0])?" }
    }
}
$num = @{}; for ($i = 0; $i -lt $en.numbers.Count; $i++) { $num[$i] = $en.numbers[$i] }
foreach ($p in $en.tens.PSObject.Properties) { $num[[int]$p.Name] = $p.Value }
foreach ($n in ($num.Keys | Sort-Object)) { Add-En "n:$n" "$($num[$n])." }
foreach ($c in $en.colors) { Add-En "c:$c" "$c." }
foreach ($c in 'red', 'blue', 'yellow', 'green', 'orange', 'pink') { foreach ($s in $en.shapes) { $a = if ($c -eq 'orange') { 'an' } else { 'a' }; Add-En "cs:${c}:$s" "$a $c $s." } }
foreach ($n in 2..4) { foreach ($c in 'red', 'blue', 'yellow', 'green') { foreach ($s in $en.shapes) { Add-En "cn:${n}:${c}:$s" "$($num[$n]) $c ${s}s." } } }
foreach ($p in $en.plurals) { Add-En "howmany:$($p[0])" "how many $($p[0])?" }
foreach ($a in 1..6) { foreach ($b in 1..5) { if ($a + $b -le 10) { Add-En "sum:${a}:$b" "$($num[$a]) plus $($num[$b])?" } } }
foreach ($a in 4..10) { foreach ($b in 1..5) { if ($b -lt $a) { Add-En "sub:${a}:$b" "$($num[$a]) minus $($num[$b])?" } } }

[IO.File]::WriteAllText("$Root\app\data\quiz.json", ($quiz | ConvertTo-Json -Depth 8 -Compress), $utf8)
[IO.File]::WriteAllText("$Root\app\data\phrases-extra.json", ($phr | ConvertTo-Json -Compress), $utf8)

# Nuo 1.17.0 naujos frazės dedamos į atskirą paketą (more.bin), kad nesikeistų 65 MB extra.bin. Naujus failus pridėti ČIA, o ne aukščiau.
$new = [ordered]@{}
foreach ($file in @('phrases-jobs.json', 'phrases-pets.json', 'phrases-duel2.json')) {
    foreach ($p in (ConvertFrom-Json ([IO.File]::ReadAllText("$PSScriptRoot\$file"))).PSObject.Properties) {
        if ($phr.Contains($p.Name) -or $new.Contains($p.Name)) { throw "${file}: pasikartoja '$($p.Name)'" }
        $new[$p.Name] = $p.Value
    }
}
[IO.File]::WriteAllText("$Root\app\data\phrases-more.json", ($new | ConvertTo-Json -Compress), $utf8)
$chars = ($phr.Values | Measure-Object -Property Length -Sum).Sum
Write-Host ("Viktorina: {0} temos, {1} klausimai; juokeliai: {2}; frazių {3}, {4} simb." -f $quiz.Count, $total, $jokeCount, $phr.Count, $chars)
