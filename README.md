# Domanto mokyklėlė

Mokomasis žaidimas 5 metų vaikui Android planšetei. Tai web programėlė (PWA), kuri įsidiegia į pagrindinį ekraną, atsidaro per visą ekraną ir veikia be interneto.

## Kas viduje

| Pasaulis | Žaidimai |
|---|---|
| 🔢 Skaičiai | Suskaičiuok, Krepšelis, Kas turi daugiau?, Balionai iš eilės, Praleistas skaičius, Sudėk ir atimk |
| 🔤 Raidės | Abėcėlė (32 lietuviškos raidės), Rask raidę, Raidžių burbulai, Pirmoji raidė |
| ✏️ Rašymas | Vedžiojimas pirštu: Mano vardas (DOMANTAS), Artimųjų vardai, Raidės, Skaičiai |
| 📖 Skaitymas | Kas čia?, Skiemenys, Kiek skiemenų?, Žodis ir paveikslėlis, Sudėliok žodį |
| 🔺 Figūros ir spalvos | Rask figūrą, Spalvos, Nuo mažo iki didelio, Figūrų dėlionė |
| 🧠 Atmintis ir dėmesys | Šeimos kortelės, Kas dingo?, Pakartok melodiją, Rask skirtumus |
| 🏡 Kasdienybė | Kiek valandų? (laikrodis), Parduotuvė, Kaip jaučiasi? |
| 🧩 Galvosūkiai | Vesk robotuką, Labirintas, Rūšiuok, Kas bus toliau?, Kas netinka?, Šešėliai |
| 🇬🇧 Anglų kalba | Klausyk ir rask, Kaip angliškai?, Angliškos poros, Skaičiai angliškai, Skaičiuok angliškai, Spalvos angliškai (kalba angliškas balsas) |
| 🏎️ Mašinos | Atspėk ženkliuką (20 markių), Kelio ženklai (21 ženklas), Išlaisvink mašiną (stumdomas galvosūkis), Mašinų viktorina |
| 🔮 Mįslės | 40 mįslių, po 8 kiekviename lygyje |
| 🏆 Viktorina | 14 temų: Lietuva, Vilnius, Apie viską, Gyvūnai, Gamta, Kosmosas, Kūnas ir sveikata, Saugumas, Dinozaurai, Pasakos, Sportas, Maistas, Profesijos, Muzika ir menas (po 30 klausimų) |
| 😂 Juokeliai | 80 vaikiškų anekdotų dviejuose rinkiniuose: „Pirmieji juokeliai“ ir „Nauji juokeliai“ |

- Vedlys yra gilė **Giliukas**. Visas užduotis jis pasako balsu, todėl vaikui skaityti nereikia.
- Kiekvienas žaidimas turi 5 vis sunkesnius lygius, kuriuos vaikas renkasi pats. Kitas lygis atsirakina, kai šis įveiktas bent 2 žvaigždutėmis.
- Meniu languose tyliai groja linksma muzika (sukurta šiam žaidimui). Žaidimų metu ji nutyla.
- Už kiekvieną raundą vaikas gauna žvaigždutes ir lipduką į albumą (iš viso 40 lipdukų).
- Žaidimuose dalyvauja: tėtis Irmantas, mama Simona, Domantas, Ąžuolas, senelis Danas, močiutė Sandra, giminaitis Vytis ir darželio draugai Mikas ir Benas.
- Automobilių ženkliukai yra supaprastinti, nupiešti šiam žaidimui. Markių pavadinimai ir ženklai priklauso jų savininkams.

## Tėvų zona

Pagrindiniame ekrane **2 sekundes palaikykite 🔒** viršutiniame dešiniajame kampe ir išspręskite daugybos užduotį.

- **Nuotraukos.** Piešti šeimos personažai pakeičiami tikromis nuotraukomis. Nuotraukos saugomos tik planšetėje.
- **Pagyrimai.** Įrašykite savo balsu, pvz., „Šaunuolis, Domantai!“. Žaidimas kartais juos paleis.
- **Pažanga.** Žvaigždutės, raundai ir atrakinti lygiai. Lygius galima atrakinti rankiniu būdu (po vieną arba visus).
- **Nustatymai.** Dienos žaidimo laiko riba, fono muzika, užrašai prie balso, pažangos ištrynimas.

## Įdiegimas planšetėje

1. Lenovo planšetėje Chrome naršyklėje atidarykite žaidimo nuorodą (GitHub Pages).
2. Meniu **⋮ → Įdiegti programą** (arba **Pridėti prie pagrindinio ekrano**).
3. Pagrindiniame ekrane atsiras **Mokyklėlė** ikona su gile.
4. Pirmą kartą atidarykite su internetu. Vėliau žaidimas veikia ir be jo.

Patarimas: Android nustatymuose įjunkite **Ekrano prisegimą** (Settings → Security → App pinning). Tada vaikas neišeis iš žaidimo.

## Kūrėjui

```
app\            – visa programėlė (tai, kas publikuojama)
  js\games\     – žaidimų moduliai
  data\phrases.json – visos įgarsinamos frazės (ID → tekstas)
  audio\        – sugeneruotas balsas (pack.bin + index.json)
tools\
  tts.ps1       – balso generavimas (Google Cloud TTS: lt-LT, o ID „en:“ – en-GB)
  autotest.js   – automatinis žaidėjas: sužaidžia visus žaidimus visuose lygiuose
  parking-gen.js – galvosūkių „Išlaisvink mašiną“ generatorius
  make-icons.ps1 – ikonos
  serve.ps1     – vietinis serveris http://localhost:8765/
```

**Balso generavimas** (raktas `tools\tts-key.txt`, į GitHub nekeliamas):

```
cd tools
.\tts.ps1 -Usage                  # kiek simbolių šį mėnesį išsiųsta Google
.\tts.ps1 -Voices                 # lietuviški balsai
.\tts.ps1 -Build                  # sugeneruoja tik naujas/pakeistas frazes
```

**Viktorinos klausimai ir juokeliai.** Klausimai ir mįslės surašyti failuose `tools/quiz.txt` ir `tools/quiz-2.txt` (viena eilutė – vienas klausimas, pirmas atsakymas teisingas, formatas aprašytas `tools/make-quiz.ps1` pradžioje), juokeliai – `app/data/jokes.json` ir `app/data/jokes2.json`, angliški žodžiai – `app/data/english.json`. Pakeitus paleiskite `.\tts.ps1 -Build`: jis patikrins failą, atnaujins žaidimo duomenis ir įgarsins tik naujas frazes.

Žaidimų „Kiek valandų?“, „Parduotuvė“, „Kaip jaučiasi?“, „Vesk robotuką“ ir „Rask skirtumus“ frazės yra faile `tools/phrases-more.json`, 4–5 lygių, anglų kalbos paaiškinimų ir mašinų – faile `tools/phrases-levels.json`.

**Nemokamas Google limitas.** Pats žaidimas Google nenaudoja: visos frazės sugeneruotos iš anksto. Simboliai naudojami tik paleidus `tts.ps1 -Build`, ir tik naujoms frazėms. Skriptas skaičiuoja kiekvieną išsiųstą simbolį ir sustoja ties 200 000 per mėnesį (nemokamai – 1 000 000).

**Atnaujinus žaidimą** padidinkite `VERSION` faile `app\sw.js`, kitaip planšetė rodys seną versiją iš talpyklos.
