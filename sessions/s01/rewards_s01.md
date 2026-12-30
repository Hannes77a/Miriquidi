# Belohnungskarten – Session 01: Schatten am Alten Grenzweg

> Jede Karte folgt den Regeln aus `rules_cards.md`: **2 Effekte** (1× Fertigkeit generieren + 1× nützlicher Zweit-Effekt), erlaubte Würfelkombinationen, `size` (`S`/`M`/`L`), Tier-Trait und realistische Materialien ohne Magie.
> Geeignet für den Import in den `rewards_staging`-Tab des Google Sheets / Dextrous (3×3 A4-Export).

---

## 1. Übersicht der 10 Reward-Karten (je 1 pro Tier)

| ID | Tier / Charakter | Größe | Kartentitel | Typ / Traits | Effekt 1 (Fertigkeit) | Effekt 2 (Zweit-Effekt) | Flavor / Herkunft |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `S01_R01` | **Bramble** (Dachs) | `L` | **Eisenbeschlagener Ast** | Einhand-Waffe, `Bramble` | `4/5`: 1 `strength` \| `Paar (A+A)`: 4 `strength` | `6`: Generiere 2 Block. | Aus der geretteten Kiste der Bruchstein-Gilde. |
| `S01_R02` | **Finn** (Rotfuchs) | `L` | **Mantel aus Dornengrund-Leinen** | Oberkörper, `Finn` | `1/2/3`: 1 `finesse` \| `Paar (A+A)`: 3 `finesse` | `4`: Ändere einen deiner Würfel um +1 oder -1. | Abgetragenes Tuch, leise im Unterholz. |
| `S01_R03` | **Pippa** (Igel) | `M` | **Bemooster Knopf-Buckler** | Einhand-Schild, `Pippa` | `2/3`: 1 `sense` \| `Zwei Paar`: 6 `sense` | `5`: Generiere 2 Block (einmal pro Runde). | Ein alter Messingknopf vom Alten Grenzweg. |
| `S01_R04` | **Elara** (Waldkauz) | `M` | **Schimmernde Elsterfeder** | Kette / Zeichen, `Elara` | `3/4`: 1 `sense` \| `Paar (A+A)`: 4 `sense` | `1/2`: Sieh die obersten 3 Karten an; nimm 1 auf die Hand. | Beweisstück der Silberfedern vom Überfallort. |
| `S01_R05` | **Tock** (Waschbär) | `M` | **Gilden-Feile & Zange** | Werkzeug (Einhand), `Tock` | `4/5`: 1 `dexterity` \| `Kleine Straße`: 7 `dexterity` | `6`: Würfle bis zu 2 deiner Würfel neu. | Ein Dankeschön von Dachs Tarek. |
| `S01_R06` | **Hazel** (Eichhörnchen) | `S` | **Harzbeschmierte Kralle** | Schuhwerk / Kletterhilfe, `Hazel` | `1/2`: 1 `motion` \| `Paar (A+A)`: 4 `motion` | `3`: Ziehe 1 Karte, wirf 1 Karte ab. | Rutschfest auf nassem Buchenholz. |
| `S01_R07` | **Torben** (Rothirsch) | `L` | **Doppelriemen-Geschirr** | Oberkörper / Tragehilfe, `Torben` | `5+6`: 3 `strength` \| `Dreierpasch`: 9 `strength` | `4`: Ein Nachbar erhält 2 Block. | Gefertigt für schwere Kisten und lange Wege. |
| `S01_R08` | **Milla** (Waldmaus) | `S` | **Spinnenseiden-Bündel** | Verbrauch / Heilbeutel, `Milla` | `2/3`: 1 `dexterity` \| `Paar (A+A)`: 3 `dexterity` | `1`: Heile dich oder einen Nachbarn um 2. | Harz, Ringelblume und feine Seide aus der Wachtwurzel. |
| `S01_R09` | **Rurik** (Laubfrosch) | `S` | **Knoten-Talisman** | Kette / Zeichen, `Rurik` | `3/4`: 1 `charisma` \| `Paar (A+A)`: 4 `charisma` | `5`: Tausche einen Würfel mit einem beliebigen Spieler. | Ein geheimnisvoller Doppelknoten der Nebelkrallen. |
| `S01_R10` | **Liora** (Rotkehlchen) | `S` | **Morgenlied-Pfeife** | Kette / Instrument, `Liora` | `1/2`: 1 `charisma` \| `Zwei Paar`: 6 `charisma` | `6`: Alle Spieler dürfen eine 1 oder 2 neu würfeln. | Geschnitzt aus hellem Weidenholz nach der Schlacht. |

---

## 2. CSV-Vorlage (für `rewards_staging` in Google Sheets / Dextrous)

```csv
id,session,character,size,title,type,effect,rarity,art_url
S01_R01,S01,Bramble,L,Eisenbeschlagener Ast,Einhand-Waffe,"4/5: 1 Stärke | Paar: 4 Stärke. [6]: +2 Block.",Ungewöhnlich,
S01_R02,S01,Finn,L,Mantel aus Dornengrund-Leinen,Oberkörper,"1/2/3: 1 Finesse | Paar: 3 Finesse. [4]: Würfel +1/-1.",Ungewöhnlich,
S01_R03,S01,Pippa,M,Bemooster Knopf-Buckler,Einhand-Schild,"2/3: 1 Spürsinn | 2 Paar: 6 Spürsinn. [5]: +2 Block (1x/Runde).",Ungewöhnlich,
S01_R04,S01,Elara,M,Schimmernde Elsterfeder,Kette,"3/4: 1 Spürsinn | Paar: 4 Spürsinn. [1/2]: Top 3 ansehen, 1 ziehen.",Selten,
S01_R05,S01,Tock,M,Gilden-Feile & Zange,Werkzeug,"4/5: 1 Geschick | Kl. Straße: 7 Geschick. [6]: 2 eigene Würfel neuwürfeln.",Ungewöhnlich,
S01_R06,S01,Hazel,S,Harzbeschmierte Kralle,Schuhwerk,"1/2: 1 Bewegung | Paar: 4 Bewegung. [3]: 1 ziehen, 1 abwerfen.",Ungewöhnlich,
S01_R07,S01,Torben,L,Doppelriemen-Geschirr,Oberkörper,"5+6: 3 Stärke | Dreierpasch: 9 Stärke. [4]: Nachbar +2 Block.",Ungewöhnlich,
S01_R08,S01,Milla,S,Spinnenseiden-Bündel,Heilbeutel,"2/3: 1 Geschick | Paar: 3 Geschick. [1]: Heile dich/Nachbar um 2.",Ungewöhnlich,
S01_R09,S01,Rurik,S,Knoten-Talisman,Kette,"3/4: 1 Charisma | Paar: 4 Charisma. [5]: Würfel mit Spieler tauschen.",Selten,
S01_R10,S01,Liora,S,Morgenlied-Pfeife,Kette,"1/2: 1 Charisma | 2 Paar: 6 Charisma. [6]: Alle dürfen 1en/2en neuwürfeln.",Ungewöhnlich,
```
