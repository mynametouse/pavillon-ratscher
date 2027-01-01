# Bestand und Nachbarschaft in 3D (`viz3/src/grund/bau/`)

Aus dem Paket eines Grundstücks (`grund_schema.js`) werden Häuser, Pflanzen, Hecken, Zäune, Mauern, Wege, Gewässer und Flächen in 3D – mit den Modellen, Bildern und
Jahreszeiten des heutigen Planers. Ansehen: `…/planer/probe/bau3d.html?b=eben|hang|l-form` (`&licht=tag|abendsonne|daemmerung|nacht&tag=290&az=200&el=20&weit=40`).
Im großen Programm hängen sie als `src/grund/welt/haeuser.js` (Häuser, Mauern), `linien.js` (Zäune, Hecken) und `bach.js` (Gewässer).

## Aufruf

```js
const S = BAU.stoffe({ THREE, basis: '../' });              // Bilder der Website; S.zeit({ tag: 290, nacht: 1, uhr: 12.5 }) – Jahreszeit, Abend, laufendes Wasser
const B = BAU.baue(paket, { THREE, S, hoehe, fein: true }); // → { gruppe, dinge: Map(id → Object3D), umgebung, stuecke(linie), neu(id, ding | null), weg() }
scene.add(B.gruppe);
S.fertig().then(() => markDirty(true));                     // Bilder da: einmal neu zeichnen, sonst fehlen sie bis zur nächsten Bewegung
```

- `basis` ist der Weg zu `tex/`, `tree/`, `gbau/` der Website (von `/planer/` aus `../`). Statt `S` geht auch `stoff: name → Material`.
- `nur: ['haus', 'mauer']` baut nur diese Arten, `teil: 'bestand' | 'umgebung'` nur diese Hälfte.
- `oeffnungen: [[x, y, breite] …]`: Stellen, die Zaun, Hecke und Mauer offen lassen (das Tor des Besuchers). Wo ein Weg kreuzt, sind sie von selbst offen.
- `wege`, `beete`: Wege und Beete des Entwurfs (`welt/durchgang.js`). Die Wege öffnen Linien, den Beeten weicht der Torflügel aus. `linien`: Hecken, Zäune, Mauern, wie sie gerade stehen, falls anders als im Paket.
- `B.stuecke(d)`: die Linien, die von einem Zaun, einer Hecke, einer Mauer übrig sind (für die Kollision beim Gehen). `B.tore(d)`: die offenen Tore darin.
- `userData` eines Dings: `{ id, typ }`, beim Haus dazu `{ fuss, tueren: [{ x, y, z, az, breite, art, weit, an, balkon }], geschaetzt, offen }`. `offen`: Dach auf Pfosten, man geht darunter durch.
- `tueren` nennt die Stelle, an der man im Garten ankommt: x, y an der Wand, `weit` Meter davor (wo Stufen enden), z die Höhe dort. Daraus macht `grund_ideen.js` die Türen des Entwurfs. Wo Stufen hinabführen, steht die Tür selbst in `an: [x, y]` (eine Treppe an der Wand entlang endet bis zu 4 m daneben). `balkon: true`: Dort geht niemand in den Garten.
- Türen, die jemand gesetzt hat (`haus.tueren`, `docs/planer/paket.md`), sind so groß wie die geschätzten ihrer Art: Wer eine Schätzung bestätigt, ändert am Haus nichts. Das gilt für jede Art von Gebäude.

## Häuser am Hang

Kein Datensatz sagt, wie hoch die Fußböden eines Hauses liegen. `WANDPLAN.amHang` nimmt an, was man am Hang baut (nur Wohnhäuser; `traufe` und `first` bleiben, wie sie sind):

- Das Erdgeschoss liegt über dem Boden der Bergseite. Fällt der Boden am Haus um weniger als 1,60 m, führt aus der Terrassentür eine Treppe an der Wand entlang in den Garten (ab 75 cm).
- Fällt er um 1,60 m und mehr, liegt darunter ein Geschoss mit Fenstern und einer Tür auf Gartenhöhe; bei Straße unten und Garten oben umgekehrt.
- Reicht die Traufe nicht für zwei Geschosse (Bungalow), bleibt es bei einem.

Gemessen an 4.000 zufälligen Häusern auf 0 bis 45 % Gefälle: Bei 20 bis 30 % haben 98 von 100 eine Tür in den Garten (vorher 68), und keine Treppe endet in der Luft.

## Das offene Tor

In der Lücke eines Zauns, einer Hecke, einer Mauer stehen zwei Pfosten und ein Flügel, der nach innen offen steht: wo man hereinkommt, wo ein Weg den Garten verlässt, wo ein Zaun sein Tor hat (`zaun.tor`), und vor der Garage, dort breit und mit zwei Flügeln. Nur auf dem Grundstück selbst und nur an seiner Grenze.

- **Passend zum Zaun:** alle elf Arten haben ihren eigenen Flügel und Pfosten. In Hecke und Mauer hängt ein schlichter aus Holz oder Stahl, 0,85 bis 1,20 m hoch.
- **Der Flügel** sucht sich den Pfosten, an dem er frei steht. In einer Mauer, einem Haus, im Wasser, an einem Stamm oder außerhalb der Grenze hängt er nie, einem Beet und einem Weg weicht er aus, so weit es geht (64 bis 88 Grad offen). Steigt der Boden dahinter, hängt er höher. Findet er keinen Platz, bleibt die Lücke, wie sie war.
- **Ein Durchgang, ein Tor:** Stehen Zaun und Hecke hintereinander, hat es der Zaun. Zwischen zwei Hecken, die links und rechts des Eingangs enden, steht ebenfalls eins.
- **Gemessen** an 98 Flügeln in den fertigen Gärten aller erfundenen Grundstücke: keiner in einem Beet, einer Hecke, an einem Baum oder Möbel; am steilen Hang stehen 28 ein Stück über dem Weg, der dort gleich hinter dem Tor an der Grenze entlangführt.
- **Kosten:** kein neuer Stoff, also kein neues Zeichenprogramm. Eine Linie ohne Lücke ist Zahl für Zahl dieselbe (Prüfsumme im Test).
- **Wer zu Fuß geht,** stößt an den Flügel (`HAUSREIN.fluegel`). Im Plan von oben und auf dem gedruckten Plan steht das Tor als Strich mit Viertelkreis (`BAULINIETOR.plan`).

## Aufbau

Ein Macher ist eine reine Funktion `netz(ding, H) → Sack | null`; `H = { hoehe(x, y), land: 'TH', paket, fein, fern }`. Höhen im Sack sind absolut (Gelände schon darin).
`fein: false` heißt: so wenig Dreiecke und Stoffe wie möglich, alles Nachbarliche wird je Stoff zu einem Mesh.

| Datei | Aufgabe |
|---|---|
| `bau_schicht.js` BAUSCHICHT | die dünne Schicht: aus Säcken werden Meshes; `neu({ haus, linie, boden, baum })` nimmt nur die Macher, die gebraucht werden |
| `bau.js` BAU, `bau_fest.js` BAUFEST | alle Macher; nur Häuser und Linien (für das große Programm, das Boden und Pflanzen selbst hat) |
| `bau_netz.js` BAUNETZ | rein: Sack voller Dreiecke, sortiert nach Stoffnamen; Koordinaten des Pakets (x Ost, y Nord, z hoch), uv in Metern |
| `bau_haus.js` BAUHAUS | rein: ein Haus aus Dach, Wand und Look; Dächer auf Pfosten, Innenhöfe (`loecher`) |
| `bau_dach.js`, `bau_dach_haut.js` | rein: Dachflächen aus `flaechen` oder aus Umriss + Dachform, Überstand, Haut, Rinne, Schornstein |
| `bau_look.js` BAULOOK | rein: Art und Aussehen eines Hauses, von dem nur Umriss, Höhen und Zweck bekannt sind (erfunden, aber immer gleich); `HINWEIS` sagt das |
| `bau_aussehen.js` AUSSEHEN | rein: was jemand über das Aussehen weiß, geht vor (`haus.aussehen`, Form in `aussehen_form.js`): Klinker bringt seinen Sockel mit, dunkles Holz helle Ecken; `wahl` sagt, was zu so einem Gebäude zur Auswahl steht |
| `bau_wand_plan.js`, `bau_wand.js` | rein: wo Fenster, Türen, Tore sitzen; Wände mit Sockel, Laibung, Zimmer dahinter |
| `bau_linie.js`, `bau_linie_teile.js` | rein: Hecken, Zäune, Mauern (aus `gbau/gb_linie*.js`), Blatt für Blatt |
| `bau_luecke.js` BAULUECKE | rein: wo eine Linie offen bleibt (Weg, Bach, Haus, Tor), und wofür |
| `bau_linie_tor.js` BAULINIETOR | rein: das offene Tor in der Lücke |
| `bau_boden*.js` BAUBODEN | rein: Gelände, Wege, Wasser, Flächen, Beete, Uferpflanzen |
| `bau_bett.js` BAUBETT | rein: Betten von Bach und Teich in einem Gelände, das jemand anders zeichnet (`GELAENDEREIN.netz` → dasselbe Netz mit feinen Feldern am Wasser); Becken schneidet es als Loch heraus |
| `bau_baum*.js` BAUBAUM | Bäume und Sträucher aus dem Baum-Baukasten des heutigen Planers |
| `bau_stoff.js`, `*_stoff.js` | Stoffname → Material (jeder Macher bringt seine Tafel `STOFFE` mit) |
| `bau_buehne.js` BUEHNE | Himmel, Sonne, Bildlicht, Kamera für die Probe-Seite |

## Was echt ist und was geschätzt

Echt: Umriss, Traufe, First, Dachform, Dachflächen, Innenhöfe, Zweck – aus den Daten (`docs/planer/daten.md`). Geschätzt, aber bei jedem Aufruf gleich: Fenster, Türen, Farben,
Dachüberstand, Schornstein, Rinne. Fehlt die Dachform, steht `geschaetzt` in den `userData`. Die Wahl folgt der Gegend (`BAULOOK.land(ort)`: Bundesland, in NI, NW und BY auch
der Landesteil) und der Dichte: Wo Häuser wie in einer Altstadt stehen (`BAUHAUS.stadt`, über ein Viertel überbaut), sind sie meist alt, und „Gewerbe“ sind Häuser mit Schaufenstern.

## Zahlen (Probe-Seite, 27.12.2026)

Alle drei Beispiele unter 150 Zeichenaufrufen und 400 000 Dreiecken; ein Haus des Grundstücks etwa 6 000 bis 20 000 Dreiecke, eins der Nachbarschaft unter 1 000.

## Fallen

- **Stoffnamen** gelten über alle Macher hinweg: Zwei Stoffe mit einem Namen, und der Sockel ist aus Holz. Neue Namen vorher suchen.
- **`envMapIntensity`** wirkt in three 0.169 nicht auf `scene.environment`. Blätter im Schatten hellt der Shader auf (`reflectedLight.indirectDiffuse`).
- **`S.beiZeit(f)`** lässt sich nicht abmelden: einmal je Material, nicht je Ding.
- **Pultdach:** Die hohe Seite liegt links von `az`. `traufe` ist die Höhe, in der die Dachhaut die Wand schneidet.
- **Echte Dachflächen**, die weniger als 55 % des Umrisses decken, zählen nicht; dann gilt die Dachform.
- **Innenhof** nur mit echten Dachflächen: Ein erfundenes Dach deckt ihn zu.
- **Garage im Hang:** Das Gelände unter einem Haus ist aus der Umgebung geraten und liegt am Hang manchmal über dem flachen Dach. `BAUHAUS.fuss` hebt das Haus dann so weit, dass das Dach 15 cm frei liegt.
- **Flachdach mit Attika:** Fenster enden unter ihr, sonst schauen sie über das Dach.
- **Öffentliche Häuser** (Museum, Schule …): Geschosse teilen die Traufhöhe, sonst fehlt oben eine Reihe Fenster. Auch über einem niedrigeren Dachteil desselben Hauses (`BAUWAND.absaetze`) und im Giebel stehen Fenster.
- **Bilder mit Durchsicht** brauchen `premultiplyAlpha = true`, sonst haben Blätter helle Ränder.
- **`garden/trees.js`** lässt sich nicht einbinden (es pflanzt den anderen Garten); `eztree/textures.js` liest seinen Pfad nur einmal.
- **Bäume** sind `InstancedMesh`, auch ein einzelner; geteilte Formen tragen `userData.geteilt` und werden von `weg()` nicht gelöscht.
- **Trockenmauern** mit genau einer Öffnung bekommen sie vom Mauer-Macher selbst: Kurze Stücke haben feinere Steine und kosten mehr Dreiecke.
- **Ferne Fenster** flimmern, wenn Scheibe und Wand näher liegen als ein Tiefenschritt (z² / (near · 2²⁴): 2,4 cm auf 200 m): `VORN(n)` in `bau_wand_stoff.js` zieht sie vor.
- **Wasser an der Grenze** steht zweimal im Paket (Stück in `bestand`, ganzer Umriss in `umgebung`): `BAUBODEN.ganz(paket)` macht ein Wasser daraus, sonst liegt ein Ufer quer darin.
- **Nach einer Änderung** an Weg oder Wasser: `paket.bestand` ändern, `neu(id, d)`, dann das Gelände neu (die Öffnungen und das Bett hängen daran).

## Fehlt

Brücken über Flüsse, Gauben ohne echte Dachflächen, Wände aus echten Fassadendaten. Springt ein echtes Dach
an der Traufe, kann die Wand daneben darüber ragen (Dianatempel im Hofgarten München).

## Testen

```bash
node --no-warnings --test viz3/test/unit/planer_bau3d*.test.mjs
bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_bau3d
```

Echte Orte: `viz3/extra/planer-bau3d/tests.txt` nennt sie (`planer_bau3d_netz:goslar+,weimar`). Der Lauf auf GitHub lädt sie, prüft jedes Haus und schreibt das Ergebnis als Notiz an den
Lauf; mit `+` legt er das Paket gepackt dazu (`python3 viz3/test/planer_bau3d_netz.py aus <notizen.json>` packt es aus). In den großen Planer kommt alles über `viz3/planer/naht_bau3d.py`.
