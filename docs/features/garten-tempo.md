# Garten gestalten – flüssiger und griffiger (V20u)

Falko, 10.12.2026 (Fragen zum Anklicken, „wohin mit den nächsten Credits“): Schwerpunkt **Garten gestalten**; erst das Störende beheben,
dann Neues; es bremsen ihn **Ruckeln und Laden**, **Funktionen, die er nicht findet** („bestehende Gebäude verändern, verschieben“ – das
gab es seit V20t, aber hinter einem Schalter) und **hakeliges Greifen und Schieben**. Dies ist Schritt 1 der Reihenfolge im
Projektdokument `claude/pavillon-gartenplaner.md`: messen, die größten Bremsen beheben, das Vorhandene auffindbar machen.

## Gemessen (`viz3/test/garten_tempo.py`, Grafikstufe „schnell“, Texturen wie auf der Live-Seite)

| Was | vorher | V20u |
|---|---|---|
| Ein Bild im **Plan** (Start des Modus, fertiger Pavillon) | 2 060 Zeichenaufrufe, 2,76 Mio. Dreiecke | 1 089, 1,41 Mio. |
| Ein Bild im **Vogelblick** | 2 107 Aufrufe, 3,26 Mio. Dreiecke | 1 108, 1,58 Mio. |
| Rechenzeit je Zeigerschritt beim **Ziehen im Plan** (eine Laube, leerer Entwurf) | 14,6 ms | 3,7 ms (mit einer ganzen Idee im Entwurf 6,9 ms) |
| Bilder beim Ziehen mit stehender Kamera | volle Bilder (wie ein Standbild), höchstens alle 2,5 Bildzeiten | schnelle Bilder bei jedem Schritt (wie beim Gehen) |
| Zeiger wandert über den Vogelblick | jedes Mal ein neues volles Bild | kein neues Bild |
| Ein Gebäude von heute ziehen | bei jedem Schritt eine neue Schattenkarte | viermal in der Sekunde und beim Loslassen |

Die Zeiten des Testrechners (Software-Renderer) sind nicht die eines Laptops; die Zahl der Aufrufe, die Art der Bilder und die Rechenzeit
je Schritt sind es.

## Was die Ursachen waren

- **Alles wurde doppelt gezeichnet, sobald die Kompostsäcke der Werkstatt im Bild waren.** Das freie Modell bringt ein Material mit, das
  Licht durchlässt (glTF `KHR_materials_transmission`); dafür zeichnet three.js alles Undurchsichtige ein zweites Mal. Im Plan und im
  Vogelblick ist die Werkstatt immer im Bild, zu Fuß je nach Blick. Der Modell-Lader (`core/assets.js`, `loadModel` und `loadGLBRaw`)
  stellt das bei jedem geladenen Material ab – es ist das einzige Modell, das so etwas mitbringt. Das gilt für das ganze Spiel, nicht nur
  für den Gartenmodus.
- **Ziehen galt nicht als Bewegung.** Die Bildschleife (`game/game.js`) zeichnet schnelle Bilder (geringere Auflösung, ohne die teuren
  Schritte) nur, solange sich die Kamera bewegt; ein Ding, das bei stehender Kamera gezogen wird, bekam volle Bilder und davon wenige.
  `gg/gg_rahmen.js` meldet jetzt jeden Zeigerschritt mit gedrückter Taste (ein Ding, ein Griff, eine abgesteckte Linie) und jede Vorschau,
  die dem Zeiger folgt, als Bewegung (`MOTION.lastMove`, 400 ms lang von einem Takt frisch gehalten, weil ein Bild auf schwacher Grafik
  länger braucht als die 160 ms der Schleife). 160 ms nach dem letzten Schritt kommt das scharfe Bild.
- **Die Draufsicht zeichnete ihre Beschriftung dreimal je Zeigerschritt** und fragte dabei für jeden Punkt die Größe der Bühne beim
  Layout ab (nach jedem Schreiben legt der Browser die Seite dafür neu aus). `world/siteplan.js` merkt sich Größe und Lage der Bühne
  (frisch nach Größenänderung, Rollen, Zeigerdruck) und zeichnet die Beschriftung bei einer bloßen Frage nach dem Boden unter dem Zeiger
  (`SITEPLAN.ground`) nur noch, wenn sich die Kamera seit dem letzten Zeichnen bewegt hat. Neu: `SITEPLAN.wpp()` (Meter je Pixel).
- **Der Zeiger über dem Vogelblick** verlangte bei jeder Bewegung ein Bild (`gg/gg_griff.js`), obwohl seine Marken über dem Bild liegen.
- **Die erste gesetzte Pflanze übersetzte ein Programm** (seit V20s: das Material der Pflanzenbilder entstand erst mit ihr – ein Stocken
  mitten im Gestalten; die Tests `gartenplaner` und `garten_griff` zeigten es, sie liefen bei V20s und V20t nicht mit). `gbau/gb_karten.js`
  lädt die Bilder beim Start und legt ein Dreieck unter den Boden, das ihr Material trägt: das Programm wird mit allen anderen übersetzt.

## Bedienung – was neu ist

- **Was heute steht, lässt sich sofort ziehen.** Ein Gebäude oder ein kleines Ding von heute anklicken – „Verschieben“ ist damit an
  (der Knopf schaltet es für diese Auswahl aus, etwa um mit einem Zug darauf die Ansicht zu drehen). Im Plan und im Vogelblick ziehen
  verschiebt, **R** dreht, **Entf** reißt ab bzw. entfernt; die Zeile unter der Leiste sagt es. Ein Klick allein verschiebt nichts (erst
  ab 5 Pixeln). Steht ein geplantes Ding darauf (eine Bank auf der Terrasse von heute), nimmt der Zug das geplante Ding.
  **Esc** gibt die Auswahl frei (bisher: beendete zuerst das Verschieben).
- **Pfeiltasten schieben das Gewählte** um 10 cm, mit Umschalt um 1 m – rechts, links, hoch, runter wie im Bild (Plan: Osten rechts,
  Norden oben; Vogelblick: die Achse des Grundstücks, die dem Blick am nächsten liegt). Für geplante Dinge und für den Bestand. Eine
  Folge von Schüben ist **ein** Schritt von „Rückgängig“.
- **Kleine geplante Dinge** (Regentonne, Insektenhotel) werden im Plan bis 10 Pixel neben ihrem Umriss gegriffen (höchstens 60 cm).
- **Ein Hinweis beim Betreten des Modus** (einmal je Besuch, solange der Entwurf den Bestand nicht verändert hat): Auch was heute im
  Garten steht, lässt sich anklicken und verändern.

## Technik

| Datei | Änderung |
|---|---|
| `core/assets.js` (gemeinsam, markiert) | `transmission = 0` für jedes geladene glTF-Material |
| `world/siteplan.js` (gemeinsam, markiert) | gemerkte Bühnengröße (`sz`), `onCam` ohne doppeltes Zeichnen bei `ground`, `SITEPLAN.wpp` |
| `gg/gg_rahmen.js` | Ziehen als Bewegung (`GG.ziehtSeit`, `GG.bewegtSeit` für Tests), Pfeiltasten, ein Rückgängig-Schritt je Folge |
| `gg/gg_bestand.js` | `S.an` folgt der Auswahl (`S.aus`: abgeschaltet), 5-Pixel-Schwelle, geplante Dinge zuerst, `schiebe`, Hinweis |
| `gbau/gb_bestand.js` | `setze(…, { leicht, schatten })` – eine Schattenkarte nur, wenn verlangt |
| `gbau/gb_modus.js` | `GBAU.treffer(gp)`, Greifen neben dem Umriss, `wpp` aus der Draufsicht |
| `gg/gg_griff.js` | ein neues Bild beim Zeigerschritt nur mit Vorschau oder Zug |

## Tests

- `viz3/test/garten_flott.py` (10 Prüfungen, echte Maus und Tasten): kein durchlässiges Material und ein Durchgang je Bild; der wandernde
  Zeiger verlangt kein Bild; Ziehen zählt als Bewegung, Loslassen und bloßes Wandern nicht; die weiße Bank gewählt ist sofort ziehbar,
  ein Klick verschiebt sie nicht; beim Ziehen wenige Schattenkarten; die geplante Bank auf der Terrasse geht vor; Pfeiltasten im Plan
  und am Bestand, ein Rückgängig-Schritt; Greifen neben dem Umriss.
- `viz3/test/garten_tempo.py` – die Messung (kein Bestehen oder Durchfallen): `bash tools/browser_lock.sh python3
  viz3/test/garten_tempo.py 8966 schnell <name> '&tex2=0'`, mit `TEMPO_NUR=laden` nur der Start mit Profil.
- Angepasst: `garten_bestand.py`, `garten_heute.py` (kein Klick mehr auf „Verschieben“; Esc gibt die Auswahl frei), `garten_rahmen.py`
  (ein Zug am gewählten Gebäude von heute verschiebt es – bis V20t: die Draufsicht), `gartenplaner.py` (zählt die Pflanzschritte, nicht
  die gleichnamigen Rückgängig-Meldungen; schlug schon bei V20t fehl), `garten_griff.py` und `gartenplaner.py` nennen ein neu
  übersetztes Programm beim Namen.

## Offen – was die Messung noch zeigt

- **Start:** 224 Abrufe, rund 65 MB beim ersten Besuch (Modelle 16, Texturen 16, die Seite 12,6 roh, Figuren 8,6, Umgebung 7). Am
  Testrechner 27 s Rechenzeit auf dem Hauptfaden, davon 6 s Programme übersetzen und 5 s Texturen hochladen. Die komprimierten Texturen
  (KTX2, `core/assets.js` `TEX2_LIVE`) sind gebaut, auf der Live-Seite aber aus, bis Falko sie auf Laptop und iPhone geprüft hat
  (`?tex2=1`). Im Gartenmodus werden Figuren und Fahrzeuge mitgeladen, die er nicht braucht.
- **Zeichenaufrufe:** rund 1 100 je Bild im Plan und Vogelblick. Davon sind etwa 450 zusammengefasste Teile (je Möbel und je Ding eigene
  Stapel, 350 davon unter 300 Dreiecken) und 460 nicht zusammengefasste (glTF-Dinge, „noMerge“, später Gebautes). Der nächste Hebel wäre,
  kleine stehende Dinge über ihre Wurzeln hinweg zu bündeln (`render/zmerge.js`) und im Plan auszulassen, was unter Dächern steht.
- Der Vogelblick greift nur mit der Maus (`gg/gg_griff.js`: kein Finger) – gehört zum Telefon-Layout.
