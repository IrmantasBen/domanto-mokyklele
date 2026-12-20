# Domanto mokyklėlė

Mokomasis žaidimas 5 metų vaikui Android planšetei. Tai web programėlė (PWA), kuri įsidiegia į pagrindinį ekraną, atsidaro per visą ekraną ir veikia be interneto.

## Kas viduje

| Pasaulis | Žaidimai |
|---|---|
| 🔢 Skaičiai | Suskaičiuok (šeimos istorijos), Kas turi daugiau?, Balionai iš eilės, Sudėk ir atimk |
| 🔤 Raidės | Abėcėlė (32 lietuviškos raidės su žodžiais), Rask raidę, Pirmoji raidė |
| ✏️ Rašymas | Vedžiojimas pirštu: Mano vardas (DOMANTAS), Šeimos vardai, Raidės, Skaičiai |
| 📖 Skaitymas | Kas čia? (šeima), Skiemenys, Žodis ir paveikslėlis, Sudėliok žodį |
| 🔺 Figūros ir spalvos | Rask figūrą, Spalvos, Figūrų dėlionė |
| 🧠 Atmintis | Šeimos kortelės |
| 🧩 Galvosūkiai | Kas bus toliau?, Kas netinka?, Šešėliai |

- Vedlys yra gilė **Giliukas**. Visas užduotis jis pasako balsu, todėl vaikui skaityti nereikia.
- Kiekvienas žaidimas turi 3 lygius. Lygis keičiasi automatiškai (2 geri raundai – aukštyn, sunkus raundas – žemyn).
- Už kiekvieną raundą vaikas gauna žvaigždutes ir lipduką į albumą (iš viso 40 lipdukų).
- Žaidimuose dalyvauja šeima: tėtis Irmantas, mama Simona, Domantas ir Ąžuolas.

## Tėvų zona

Pagrindiniame ekrane **2 sekundes palaikykite 🔒** apatiniame dešiniajame kampe ir išspręskite daugybos užduotį.

- **Nuotraukos.** Piešti šeimos personažai pakeičiami tikromis nuotraukomis. Nuotraukos saugomos tik planšetėje.
- **Pagyrimai.** Įrašykite savo balsu, pvz., „Šaunuolis, Domantai!“. Žaidimas kartais juos paleis.
- **Pažanga.** Žvaigždutės, raundai ir lygiai. Lygį galima nustatyti rankiniu būdu.
- **Nustatymai.** Dienos žaidimo laiko riba, užrašai prie balso, pažangos ištrynimas.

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
  tts.ps1       – balso generavimas (Google Cloud TTS, lt-LT)
  make-icons.ps1 – ikonos
  serve.ps1     – vietinis serveris http://localhost:8765/
```

**Balso generavimas** (raktas `tools\tts-key.txt`, į GitHub nekeliamas):

```
cd tools
.\tts.ps1 -Voices                 # lietuviški balsai
.\tts.ps1 -Build                  # sugeneruoja tik naujas/pakeistas frazes
```

**Atnaujinus žaidimą** padidinkite `VERSION` faile `app\sw.js`, kitaip planšetė rodys seną versiją iš talpyklos.
