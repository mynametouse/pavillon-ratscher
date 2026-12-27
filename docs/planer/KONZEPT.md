# Der Gartenplaner für jedes Grundstück: Konzept

Stand 27.12.2026, Straßen-Chat. Falkos Wortlaut: `docs/plans/auftraege/planer-welt.md`. „Geprüft“ heißt: am 27.12.2026 wirklich abgerufen, mit der Herkunft `https://mynametouse.github.io`, also so, wie es die Seite später tut.

## Das Ziel in einem Satz

Falko oder ein Freund gibt einen Ort in Deutschland ein, klickt sein Grundstück an, bestätigt, was der Planer dort gefunden hat, und steht nach höchstens zehn Minuten in seinem Garten von heute: in 3D, zu jeder Jahreszeit, und kann ihn umplanen wie Falko seinen.

## Was der Nutzer sieht

1. **Wo?** Ort oder Adresse eintippen, Enter. Die Karte zeigt das Luftbild.
2. **Welches Grundstück?** Ein Klick holt die amtliche Grenze. Mehrere Flurstücke lassen sich zusammenklicken, jeder Punkt lässt sich ziehen. Wo es keine offene Grenze gibt (Bayern, einzelne Kleingärten), zeichnet man Punkt für Punkt. Daneben stehen
   Fläche und Umfang.
3. **Das habe ich gefunden.** Häuser mit Dachform und Höhe, Bäume mit Krone, Hecken, Zäune, Wege, Bach, Gefälle, auf dem Luftbild eingezeichnet. Haken weg, was nicht stimmt; ziehen, was schief liegt; fehlende Bäume, Schuppen und Wege mit je einem Klick
   dazu. Unsicheres ist als unsicher gekennzeichnet.
4. **Hineingehen.** Das Grundstück im Detail, die Nachbarschaft schlicht drumherum.
5. **Planen, erleben, teilen** wie im heutigen Planer: Ideen und fertige Gärten, die zu Grenze, Größe und Klima passen; Pflanzen, die dort wachsen; versetzen, umbauen, abreißen; vorher und nachher; Jahreszeiten, Abend, Wetter, „Genießen“; als Datei oder
   Link weitergeben.

Fotos legt man später dazu, als Vergleich im Plan. Sie bleiben im Browser.

## Der Kern: Das Grundstück wird ein Datenpaket

Heute liest das Programm Ratscher aus `viz3/site.json`, aus `BUILD.*` (die Häuser) und aus Konstanten. Künftig kommt alles, was ein Ort ist, aus **einem Paket**, und Ratscher ist nur noch eines davon. So bleibt es ein Programm, und jede neue Pflanze, jedes
Bauteil und jede Verbesserung hilft beiden Seiten.

```js
{ v: 1, id, name,
  ort:      { lat, lon, land: 'DE', bundesland: 'TH', hoehe, zeitzone },
  grenze:   [[x, y], …],                      // echte Meter, x Ost, y Nord, Ursprung = ort
  gelaende: { x0, y0, schritt: 1, nx, ny, z },   // Höhen in cm über dem Ursprung; dazu ein gröberes Feld für die Umgebung
  bestand:  [ { typ: 'haus', grundriss, traufe, first, dach, funktion, quelle, sicher },
              { typ: 'baum', x, y, krone, hoehe, art }, { typ: 'hecke' | 'zaun' | 'weg' | 'wasser' | 'mauer', linie, breite, hoehe }, … ],
  umgebung: { radius, haeuser, baeume, wege },
  klima:    { zone, tmin, frostfrei: [von, bis], regen: [12], sonne: [12] },  boden: { art, ph, quelle },
  quellen:  [ { was, von, lizenz, stand, link } ],
  entwurf:  { … } }                           // was der Planer heute schon speichert
```

Ist das Paket einmal da, braucht der Garten kein Netz mehr für seine Daten. Amtliche Dienste fallen auch mal aus, deshalb werden sie nur beim Anlegen gefragt.

**Die Naht im Programm** (am Stand 5a7174360 gezählt): Oberfläche, Bauten und Pflanzen (`gg`, `gbau`, `gplan`) ziehen 775 der 1 138 Module mit, 510 000 Zeilen, 21 MB Quelltext. An Ratscher hängen darin nur wenige Stellen:

| Was | Wie viele Module | Was es werden muss |
|---|---|---|
| `KERN.ground(x, y)`, die Geländehöhe | 92 | bleibt; die Funktion dahinter kommt aus dem Paket |
| `LAGE`, Zeichnung ↔ Welt | 75 | bleibt; für andere Orte die Identität |
| `GARAGE`, `BUILD`, `SITE` (Falkos Häuser und Grenze) | 24, 18, 22 | aus dem Paket; was es dort nicht gibt, fehlt ohne Fehler |
| Breite und Länge für die Sonne | 6 (`gplan_sun.js`, `daynight.js`, `vs_wetter.js`, `pf_plan.js`, `gg_wochenende_rein.js`, `wx_data.js`) | aus `ort` |
| Thüringer Nachbarrecht (`regeln.json`), Hinweis „Außenbereich“ | wenige | nach Bundesland, sonst schweigen |

204 dieser Module (142 000 Zeilen) rechnen rein, ohne Grafik und Seite, und laufen in node. Eine Probe vom 22.12. ließ die Rechenkerne über 300 erfundene Grundstücke laufen: 1 200 Prüfungen, kein Absturz, der Ideen-Geber lieferte 238 von 240 Gärten.
Bekannter Fehler dabei: Der Berater prüft nur die vier Ecken eines Baus; an einspringenden Ecken der Grenze übersieht er, was hinausragt (offen, trifft auch Ratscher).

**Zwei Wege für die Oberfläche**, in Etappe 0 zu entscheiden:

- **A (Vorschlag): dieselbe Oberfläche, eigener Eingang.** `viz3/planer/` baut aus denselben Quellen ein zweites Programm ohne Dorf, Straßen und Spiele; `viz3/src/grund/` legt das Paket ein, bevor der Rest startet. Alles, was es gibt, ist sofort da.
- **B: eine kleine neue Oberfläche auf den Rechenkernen.** Eine Probe vom 22.12. kam so auf 0,9 MB Programm und eine Sekunde bis zum ersten Bild, aber Texturen, Pflanzenbilder und Bedienung fehlten, und vieles entstünde doppelt.

A gilt, wenn ein erfundenes Grundstück darin auf Falkos Laptop in unter 15 Sekunden steht, höchstens 25 MB lädt und mindestens 40 Bilder in der Sekunde schafft. Sonst B für das Anlegen und A für das Begehen.

## Woher die Daten kommen

Alles Folgende geht ohne Schlüssel, ohne Kosten und ohne eigenen Server. „CORS“ heißt: Die Webseite darf es selbst lesen.

| Was | Quelle | Befund |
|---|---|---|
| **Häuser mit Dachform**, ganz Deutschland | basemap.de 3D-Gebäude, LoD2 (BKG): `https://sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/lod2_3857_null.json` | **geprüft, CORS.** Kacheln als b3dm (glTF), rund 1 km groß, 1,1 bis 1,5 MB, je Gebäude Kennung und Funktion, Dach und Wand getrennt. Einzelheiten unten |
| **Gelände** | Mapterhorn: `https://tiles.mapterhorn.com/{z}/{x}/{y}.webp` (Terrarium, 512 px) | **geprüft, CORS.** Stufe 16 (rund 0,8 m je Punkt) an allen sechs geprüften Orten (Ratscher, Berlin, Hamburg, München, Köln, Stuttgart); Stufe 17 nur in Stuttgart |
| **Grenze per Klick** | Flurstücke der Länder (WFS, OGC API) | **geprüft, CORS** für BW, BE, BB, HE, MV, NI, NW, RP, SL, SN, TH. HB, HH, SH, ST antworteten unter meiner Adresse nicht. Bayern gibt sie nicht frei |
| **Luftbild** 20 cm | WMS der Länder (DOP20) | **geprüft, CORS** für BB, BE, BW, BY, HE, MV, NI, RP, SL, SN, TH. HB, HH, NW, SH, ST fehlen noch. Weltweit als Rückfall Esri World Imagery (CORS), Bedingungen vorher lesen |
| **Wege, Bäche, Hecken, Zäune, Mauern, Hausnummern** | basemap.de Web Vektor: `…/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/{z}/{x}/{y}.pbf`, dazu OpenStreetMap über Overpass (`overpass.kumi.systems`) | **geprüft, CORS.** Ebenen u. a. `Gebaeudeflaeche` (mit Höhe), `Vegetationslinie`, `Vegetationspunkt`, `Barrierenlinie`, `Gewaesserlinie` (mit Breite), `Verkehrsflaeche`, `Adresse`. Wie vollständig in Gärten, ist offen |
| **Bäume** | Luftbild selbst: viele Länder haben Infrarot (CIR), darin hebt sich Laub klar ab. Weltweit 1-m-Kronenhöhen von Meta und WRI (CC BY 4.0) | offen: Der Speicher von Meta schickt **kein** CORS. Erst Spiegel suchen, sonst nur Luftbild. **Das ist der unsicherste Teil** |
| **Ort suchen** | Nominatim | **geprüft, CORS.** Höchstens eine Anfrage je Sekunde für die ganze App, keine Vorschläge beim Tippen: erst bei Enter suchen. Photon (Vorschläge erlaubt) antwortete von hier nicht |
| **Klima** | Open-Meteo, Archiv seit 1940 (CC BY 4.0, frei für nicht kommerzielle Nutzung) | von hier nicht erreichbar, im Browser prüfen. Daraus Winterhärtezone, frostfreie Zeit, Regen |
| **Boden** | SoilGrids (250 m) | antwortete heute, ist aber laut Betreiber wacklig: 5 Anfragen je Minute. Nur als Vorbelegung, der Nutzer wählt Sand, Lehm oder Ton |
| **Heimische Pflanzen** | GBIF, Funde im Umkreis | **geprüft, CORS** |

**Zu den 3D-Gebäuden** (nirgends erklärt, am 27.12. herausgefunden): Die Datei oben nennt 115 Blöcke, `box: [x, y, breite, hoehe, z, "lod2_3857_null_data/red_external_<n>.json"]`. Jeder Block listet Kacheln `b: [dx, dy, "<nummer>"]`; ihre Mitte liegt bei
`root.box[0] + dx`, `root.box[1] + dy` (bezogen auf die **Wurzel**, nicht auf den Block). Inhalt: `lod2_3857_null_data/tiles/<nummer>.b3dm` (glTF 2.0 hinter dem b3dm-Kopf; `_BATCHID` je Punkt, dazu `gml_id`, `gebaeudefunktion`, `surface` = roof, wall oder bridge). Die Punkte
sind schon auf die Wurzel bezogen: Ost = `root.box[0] + x`, Nord = `root.box[1] − z`, Höhe über dem Boden = `y + root.box[4]` (573,385). Zwei Fallen: Web-Mercator streckt x und y um 1/cos(Breite), in Thüringen um das 1,57-Fache, und dieser Dienst die Höhen gleich mit (geprüft an 1100 Häusern in vier Ländern, 27.12.2026, docs/planer/daten.md).
Und „null“ heißt, jedes Haus steht auf Höhe null und muss aufs Gelände gesetzt werden. Lizenz und Quellenvermerk stehen auf https://basemap.de/produkte-und-dienste/3d/ („3D-Beta“). **Gelesen am 27.12.2026, Punkt 2.3:** Die Daten dürfen nur in Verbindung
mit dem Dienst genutzt und nicht gespeichert werden. Darum steht im gespeicherten Garten, in der Datei und im Link nur der Umriss aus der offenen Karte (CC BY 4.0) mit einem üblichen Dach; das echte Dach holt der 3D-Garten bei jedem Öffnen frisch
(`grund/daten/frisch.js`) und vergisst es wieder.

**KI:** Für den Anfang braucht es keine. Später gern ein kleines Modell zum Umreißen per Klick (SlimSAM, 14 MB, läuft im Browser auch ohne Grafikkarte), erst auf Knopfdruck geladen. Aus Fotos lernt der Planer am ehesten über einen Claude-Chat, der daraus ein Paket
macht, nicht über einen Schlüssel in der Seite.

## Etappen

Jede endet mit etwas, das Falko ansehen kann, live unter `/planer/`.

| | Was entsteht | Fertig, wenn |
|---|---|---|
| **0 Fundament** | eigener Speicherraum · Paket und Naht (`viz3/src/grund/`) · der heutige Planer startet mit einem **erfundenen** Grundstück ohne Ratscher · Messung · Entscheidung A oder B | drei erfundene Grundstücke (eben, Hang, L-Form) stehen ohne Codeänderung, kein `pav-…` angefasst, Zahlen gemessen |
| **1 Grundstück anlegen** | die Schritte 1 bis 3 von oben für Deutschland | zehn öffentliche Orte in zehn Bundesländern gehen; Falko legt eines in unter zehn Minuten an, ohne Hilfe |
| **2 Hineingehen** | Bestand und Nachbarschaft in 3D, echtes Gelände, Jahreszeiten, Abend, „Genießen“; Bestand versetzen, abreißen, richtigstellen | es sieht so gut aus wie Falkos Garten und läuft auf seinem Laptop flüssig |
| **3 Was hier passt** | Klimazone und Boden · die 137 Pflanzen nach Frosthärte, Licht und Boden gefiltert, dazu fehlende Arten · fertige Gärten und Stile auf jede Grenze · Hinweise je Bundesland mit Link | fünf sehr verschiedene Grundstücke bekommen je drei Vorschläge ohne Fehler des Beraters |
| **4 Teilen** | Datei, Link, Fotos als Vergleich, Boden modellieren | ein Freund öffnet Falkos Link und plant weiter |
| **5 Welt** | Luftbild, Gelände und Häuser weltweit gröber, Pflanzen anderer Klimazonen, Englisch | je ein Garten am Mittelmeer und in Übersee |
| **später** | Häuser und Räume auf mehreren Etagen, Werkstätten an anderen Orten (`fert/`, `gg_werk*` als Grundlage) | eigener Auftrag |

**Etappe 0 im Einzelnen**

1. **Der Speicher.** `core/save.js` bekommt einen Raum: Alles, was über `SAVE` läuft, heißt unter `/planer/` anders (`gp-…` statt `pav-…`), Vorgabe leer, also für Ratscher unverändert. Auch IndexedDB (`gg/gg_tagebuch_speicher.js`) und die wenigen Stellen, die
   `localStorage` direkt benutzen. Dazu ein Test, der unter `/planer/` alles anklickt und danach zeigt, dass kein `pav-…` geschrieben wurde. Das ist die erste Änderung an gemeinsamem Code (START.md, Nichts doppelt, Punkt 4).
2. **Der zweite Eingang.** `viz3/planer/bauen.sh` baut aus denselben Quellen; Bilder, Texturen und Modelle kommen von `../` (`window.ASSET_BASE = '../'`), nichts wird kopiert: Die Website ist mit 1,8 GB schon über dem, was GitHub empfiehlt (1 GB).
3. **Das Paket.** `viz3/src/grund/grund_schema.js` (rein, mit Prüfung und Tests), drei erfundene Pakete in `viz3/planer/beispiele/`.
4. **Die Naht**, Stelle für Stelle aus der Tabelle oben, jede mit heutigem Verhalten als Vorgabe.
5. **Messen:** Ladezeit, Datenmenge, Bilder je Sekunde, Zeichenaufrufe. Dann A oder B, mit einem Bild an Falko.

## Woran es scheitern kann

- **Zwei Konten laufen auseinander.** Gegenmittel: `src` nach jedem Livegang holen, gemeinsame Änderungen klein und zügig zurück.
- **Bäume** sind aus Daten allein nicht verlässlich. Deshalb Vorschläge zum Bestätigen und ein sehr schnelles Setzen von Hand.
- **Dienste ändern sich.** Jede Quelle hat einen Rückfall und eine klare Meldung; am Ende geht immer Zeichnen von Hand.
- **Rechte:** Quellen und Lizenzen stehen in der App. Alles hier gilt für nicht kommerzielle Nutzung im Freundeskreis; ein Produkt daraus wäre neu zu prüfen.

## Vier Fragen an Falko (mit Empfehlung)

1. **Mit welchem Garten zuerst testen?** Empfehlung: öffentliche Orte und erfundene Grundstücke, sobald Etappe 1 steht ein Garten eines Freundes, den Falko selbst in der App eingibt.
2. **Teilen wie?** Empfehlung: als Datei und als langer Link, ohne Anmeldung und ohne Server. Alternative: ein kleiner kostenloser Dienst für kurze Links; dann lägen die Gärten der Freunde bei einem Anbieter.
3. **Bäume finden wie?** Empfehlung: Vorschläge aus dem Luftbild, dann bestätigen und mit einem Klick ergänzen. Alternative: gleich mit dem KI-Modell zum Umreißen (14 MB mehr beim ersten Mal).
4. **Sprache?** Empfehlung: Deutsch, Texte aber von Anfang an so ablegen, dass Englisch in Etappe 5 ohne Umbau dazukommt.
