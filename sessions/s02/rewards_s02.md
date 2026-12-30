# Belohnungskarten – Session 02: Der Preis der Wahrheit

> Jede Karte folgt den Regeln aus `rules_cards.md`: **2 Effekte** (1× Fertigkeit generieren + 1× nützlicher Zweit-Effekt), erlaubte Würfelkombinationen, `size` (`S`/`M`/`L`), Tier-Trait und realistische Materialien ohne Magie.
> Geeignet für den Import in den `rewards_staging`-Tab des Google Sheets / Dextrous (3×3 A4-Export).

---

## 1. Übersicht der 10 Reward-Karten (je 1 pro Tier)

| ID | Tier / Charakter | Größe | Kartentitel | Typ / Traits | Effekt 1 (Fertigkeit) | Effekt 2 (Zweit-Effekt) | Flavor / Herkunft |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `S02_R01` | **Bramble** (Dachs) | `L` | **Weidenholz-Brustschild** | Oberkörper, `Bramble` | `3/4`: 1 `strength` \| `Zwei Paar`: 7 `strength` | `5`: Generiere 2 Block. | Dicht geflochten von den Silberfedern. |
| `S02_R02` | **Finn** (Rotfuchs) | `L` | **Boten-Siegelring** | Kette / Zeichen, `Finn` | `2/3`: 1 `finesse` \| `Paar (A+A)`: 4 `finesse` | `6`: Tausche 1 Würfel mit einem beliebigen Spieler. | Öffnet Türen — und manchmal falsche Versprechen. |
| `S02_R03` | **Pippa** (Igel) | `M` | **Aussichts-Linse (Glasscherbe)** | Werkzeug, `Pippa` | `1/2`: 1 `sense` \| `Paar (A+A)`: 4 `sense` | `4`: Sieh die obersten 3 Karten an; nimm 1 auf die Hand. | Ein glatter Fundstück-Splitter aus den Kronen. |
| `S02_R04` | **Elara** (Waldkauz) | `M` | **Krähenfeder-Mantel** | Oberkörper, `Elara` | `4/5`: 1 `finesse` \| `Paar (A+A)`: 4 `finesse` | `3`: Ändere einen deiner Würfel um +1 oder -1. | Lautlos zwischen den Zweigen. |
| `S02_R05` | **Tock** (Waschbär) | `M` | **Messing-Rollenkapsel** | Werkzeug, `Tock` | `3/4`: 1 `dexterity` \| `Paar (A+A)`: 4 `dexterity` | `2`: Ziehe 1 Karte, wirf 1 Karte ab. | Wasserdicht und ideal für geheime Notizen. |
| `S02_R06` | **Hazel** (Eichhörnchen) | `S` | **Kronen-Fanghaken** | Einhand-Waffe / Werkzeug, `Hazel` | `4/5`: 1 `motion` \| `Kleine Straße`: 8 `motion` | `1`: Würfle 1 eigenen Würfel neu. | Sicherer Halt bei starkem Höhenwind. |
| `S02_R07` | **Torben** (Rothirsch) | `L` | **Faser-Seilrolle** | Werkzeug / Tragehilfe, `Torben` | `5/6`: 2 `strength` \| `Paar (A+A)`: 5 `strength` | `3`: Ein Nachbar erhält 2 Block. | Trägt auch schwere Stege im Wind. |
| `S02_R08` | **Milla** (Waldmaus) | `S` | **Silberkronen-Salbe** | Heilbeutel, `Milla` | `1/2`: 1 `sense` \| `Paar (A+A)`: 3 `sense` | `6`: Heile dich oder einen Nachbarn um 2. | Aus Moos, Fichtennadeln und kühlem Tau. |
| `S02_R09` | **Rurik** (Laubfrosch) | `S` | **Eichelhäher-Talisman** | Kette, `Rurik` | `2/3`: 1 `charisma` \| `Paar (A+A)`: 4 `charisma` | `5`: Alle Spieler dürfen eine 1 neu würfeln. | Ein ruhiges Zeichen für diplomatische Gespräche. |
| `S02_R10` | **Liora** (Rotkehlchen) | `S` | **Windglöckchen-Feder** | Kette / Instrument, `Liora` | `3/4`: 1 `charisma` \| `Zwei Paar`: 6 `charisma` | `4`: Ziehe 1 Karte. | Klares Signal über weite Baumkronen hinweg. |

---

## 2. CSV-Vorlage (für `rewards_staging` in Google Sheets / Dextrous)

```csv
id,session,character,size,title,type,effect,rarity,art_url
S02_R01,S02,Bramble,L,Weidenholz-Brustschild,Oberkörper,"3/4: 1 Stärke | 2 Paar: 7 Stärke. [5]: +2 Block.",Ungewöhnlich,
S02_R02,S02,Finn,L,Boten-Siegelring,Kette,"2/3: 1 Finesse | Paar: 4 Finesse. [6]: Würfel mit Spieler tauschen.",Selten,
S02_R03,S02,Pippa,M,Aussichts-Linse,Werkzeug,"1/2: 1 Spürsinn | Paar: 4 Spürsinn. [4]: Top 3 ansehen, 1 ziehen.",Ungewöhnlich,
S02_R04,S02,Elara,M,Krähenfeder-Mantel,Oberkörper,"4/5: 1 Finesse | Paar: 4 Finesse. [3]: Würfel +1/-1.",Ungewöhnlich,
S02_R05,S02,Tock,M,Messing-Rollenkapsel,Werkzeug,"3/4: 1 Geschick | Paar: 4 Geschick. [2]: 1 ziehen, 1 abwerfen.",Ungewöhnlich,
S02_R06,S02,Hazel,S,Kronen-Fanghaken,Werkzeug,"4/5: 1 Bewegung | Kl. Straße: 8 Bewegung. [1]: 1 eigenen Würfel neuwürfeln.",Ungewöhnlich,
S02_R07,S02,Torben,L,Faser-Seilrolle,Werkzeug,"5/6: 2 Stärke | Paar: 5 Stärke. [3]: Nachbar +2 Block.",Ungewöhnlich,
S02_R08,S02,Milla,S,Silberkronen-Salbe,Heilbeutel,"1/2: 1 Spürsinn | Paar: 3 Spürsinn. [6]: Heile dich/Nachbar um 2.",Ungewöhnlich,
S02_R09,S02,Rurik,S,Eichelhäher-Talisman,Kette,"2/3: 1 Charisma | Paar: 4 Charisma. [5]: Alle dürfen eine 1 neuwürfeln.",Selten,
S02_R10,S02,Liora,S,Windglöckchen-Feder,Kette,"3/4: 1 Charisma | 2 Paar: 6 Charisma. [4]: Ziehe 1 Karte.",Ungewöhnlich,
```
