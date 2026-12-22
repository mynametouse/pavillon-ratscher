# Echt bauen: planen, was wirklich passt, und zusehen, wie es entsteht

Stand 22.12.2026, Chat „Echt bauen“. Auftrag und Schnittstellen im Einzelnen: `docs/plans/auftraege/echt-bauen.md`; Klang, Sprüche und
Geschicklichkeit: `echt-bauen-spiel.md`; Werkpläne: `garten-werkplan.md`; Mauern, Terrassen, Wasser: `garten-gelaende.md`; Anbauten am
Haus: `garten-anbau.md`.

## Was Falko wollte (22.12.2026)

„… muss realistischer sein was Anbauten und Umbauten angeht. Ich möchte dass es mir als Laien hilft realistisch zu planen und erkennt wie
Objekte realistisch passen und sie ggf. anpassen … ein Wintergarten darf nicht durchs Dach ragen … (und das auch Stück für Stück nach
Bauphase zeigen können) dass er auch real gebaut werden könnte … auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung
das ganze Stück für Stück gut dokumentiert umsetzen.“ – „Es geht um das ganze Gelände, also auch Landschaftsbau, den Bach …“

Angeklickt: Wintergarten zuerst, am Bungalow am Südgiebel vor der Hintertür · Figuren bauen es vor **und** selbst mitbauen · Physik streng,
Recht als Hinweis · Holz von der eigenen Säge, alte Fensterflügel, neues Glas, Stegplatten · Bautrupp Falko, Christoph, Sarah, Ronald.

## Was es kann

| Wo | Was |
|---|---|
| Regal „Bauten“, Knopf **Was soll es werden?** | Fünf kurze Fragen (wofür, an welcher Wand, womit, wie groß), jede Wand mit Sonne, Platz und Höhe; danach drei Vorschläge, die dort passen, durchscheinend im Garten, mit Preis, Tagen und Schwierigkeit. Oder den Wunsch in eigenen Worten |
| Anbauten ans Haus ziehen | Das Ding erkennt die Wand, Türen, Fenster, Traufe und Ortgang des echten Hauses und wählt die Bauweise, die dort geht: am Giebel ein Satteldach unter dem Dachüberstand, an der Traufe ein Pultdach darunter, sonst ein Dach mit Wandanschluss. Was nicht geht, sagt es, mit dem Grund |
| Eigenschaften, Abschnitt **Echt bauen** | **Zuschauen** · **Selbst bauen** · **Bauheft** |
| **Zuschauen** | Vier Figuren bauen Schritt für Schritt: sie holen jedes Teil vom Stapel, tragen es (Schweres zu zweit), setzen es und befestigen es mit dem richtigen Werkzeug. Karte je Schritt: was, woran man sieht, dass es stimmt, häufiger Fehler, Sicherheit, Werkzeug, Material, Zeit. Leiste: vor, zurück, Tempo 1, 2, 4, Zeitleiste nach Phasen; Leertaste und Pfeiltasten gehen auch |
| **Selbst bauen** | Zu Fuß: Teil vom Stapel nehmen, zum gelben Umriss tragen, setzen, festschrauben. Die drei anderen arbeiten mit. Einen Handgriff oder den ganzen Schritt überlässt man ihnen mit „Überspringen“ und „Schritt fertig“ |
| **Bauheft** | Der ganze Bau als Heft zum Drucken: Übersicht mit Maßen, Material- und Einkaufsliste, Sägeplan, Werkzeug, jeder Schritt mit Bild, Pflege |
| Regal „Flächen & Wege“ | Trockenmauer, Hangterrasse, Treppe, Teiche, Bachlauf, Holzterrasse: mit Aushub, Schotter, Vlies, Folie, Stein für Stein |
| Regal „Baukasten“ | Frei bauen aus 18 echten Teilen (Fundament, Pfosten, Balken, Strebe, Dielen, Geländer, Treppe, Leiter, Dach, Platte, Glas, Rundholz, Stein, Seil, Hängesteg, Erde, Wasser), mit acht Anfängen vom Podest bis zur Seilbrücke. Das Programm rechnet sofort mit, ob es hält, und „Reparieren“ setzt die kleinste Änderung |
| Bungalow oder Waschhaus gewählt, Abschnitt **Fenster und Türen** | Fenster einsetzen, versetzen, ändern, schließen; heutige Türen versetzen; Dachüberstand kürzen; Durchgang zu einem Anbau an einer Tür, die es heute gibt. Mit Werkplan und „Zuschauen“ (abstützen, Sturz, dann erst öffnen) |
| `?szenario=wintergarten` | Der Wintergarten am Bungalow, die Schau läuft von selbst los (auch im Menü „Szenen“) |
| Am Handy | Zuschauen, Selbst bauen und Bauheft gehen auch hochkant; die Karte liegt eingeklappt oben, die Leiste unten in zwei Reihen. Geplant wird dort weiter im alten Fenster (Eigenschaften, Abschnitt „Echt bauen“); der Assistent, der Baukasten und die Fenster gibt es nur am Rechner |

## Wie es zusammenhängt

`GBBAU.build(typ, optionen)` gibt wie bisher Teile und Liste. Neu gibt `GBWERK.planVon(B)` dazu den **Werkplan**: jedes Teil genau einmal
gesetzt, in einer Reihenfolge, die steht, mit Handgriffen (wer, was, wo, von wo aus). Bühne, Mitbauen, Klang und Heft lesen nur diesen Plan.

| Schicht | Module |
|---|---|
| Passen | `gbau/gb_passung_rein.js`, `gb_passung.js` (Haus an einer Wand aus seinen Dreiecken gemessen), `gb_platz*.js` (Tisch und Stühle aus dem Weg räumen) |
| Bauen | `gbau/gb_wg.js`, `gb_wg_plan.js` (Wintergarten, Raum, Veranda, Vordach am Giebel), `gb_werk*.js` (alle Häuser, Lauben, Schuppen, Kleines), `gb_gelaende*.js`, `gb_mulde.js` (Mauern, Terrassen, Wasser) |
| Zeigen | `gg/gg_schau*.js` (Bühne `GGSCHKERN`, Drehbuch, Wege, Karte), `gg_hand*.js`, `gg_werkzeug.js` (Figuren, die das Teil wirklich anfassen), `gg_loch*.js`, `gg_mulde.js` (Löcher mit Tiefe) |
| Mitbauen | `gg/gg_mitbau.js` |
| Umbauen | `garden/huelle.js` (Wände eines Hauses von heute als Funktion ihrer Öffnungen; `garden/bungalow.js`, `washhouse.js`), `gbau/gb_huelle*.js`, `gg/gg_huelle*.js` |
| Frei bauen | `gbau/gb_frei*.js` (Teile, Einrasten, Rechnung, Reparieren, Werkplan), `gg/gg_frei.js` |
| Leben | `gg/gg_schau_klang.js`, `gg_schau_ton.js`, `gg_schau_texte.js`, `gg_schau_leben.js`, `gg_schau_spiel.js` |
| Fragen | `gbau/gb_assistent*.js`, `gg/gg_assistent*.js` |
| Drucken | `gbau/gb_heft*.js`, `gg/gg_heft.js` |

**Gesetze jedes Plans** (`GBWERK.pruefe`, Unit-Tests über alle Typen in mehreren Formen): jedes Teil einmal gesetzt; was trägt, steht vorher;
nichts hängt in der Luft (sonst Stütze oder Helfer); Hilfsteile werden wieder weggenommen; Schweres trägt niemand allein; am Ende steht genau
der fertige Bau. Für Anbauten zusätzlich: überall mindestens 8 cm unter dem Dachrand des Hauses, Türen und Fenster bleiben frei.

## Was angenommen ist

- **Bungalow:** Maße aus dem Modell. Dachüberstand am Südgiebel und die genaue Höhe des Dachrands sind geschätzt. Die Wand gilt als Brettern auf
  Holzgerüst (Falko); der Anbau steht deshalb auf eigenen Pfosten und hängt nicht am Haus.
- **Lasten und Querschnitte** sind für Schnee und Wind am Ort überschlagen (Zone 2, rund 400 m), kein Nachweis. Glas über Kopf, geänderte Sparren
  und tragende Wände: vorher einen Zimmermann oder Statiker fragen. Das steht so auch im Programm.
- **Zeiten** sind Faustwerte für vier Laien, **Preise** Richtwerte.

Vor dem echten Wintergarten messen: Dachüberstand am Südgiebel · Unterkante Ortgangbrett an drei Stellen · Höhe der Schwelle über dem Boden ·
Gefälle des Bodens über die ersten 3 m · Größe der alten Fensterflügel. „Stimmen diese Maße?“ im Assistenten nimmt sie auf und passt den Bau an.

## Prüfen

- Browser-Tests: `garten_echt_bauen` (alle Themen zusammen, Bilder), `garten_schau`, `garten_leben`, `garten_gelaende`, `garten_assistent`,
  `garten_heft`, `garten_huelle`, `garten_frei`, `garten_echt_handy` (iPhone hoch und quer), dazu die bisherigen `garten_*`. Unit-Tests `viz3/test/unit/garten_{wg,werk,passung,gelaende,hand,leben,loch,platz,assistent,heft}.test.mjs`.
- **In Tests steht die Bildschleife** (`FREEZE`): nie auf `KERN.until` oder `scenario().run()` warten, sondern `lib.until(pg, bedingung, sekunden)`.
- Werkbank ohne die ganze App: `tools/werkbank/` (`README.md` dort); Musterheft als PDF: `tools/heft/`.

## Offen (Stand 22.12.2026)

- **Holzhaus und Werkstatt** haben noch keine umbaubaren Wände; ganz neue Türen finden am Bungalow und am Waschhaus heute keinen freien Platz (Möbel, Wandhöhe).
- **Erdwall, Findlinge, Treppe in der Böschung, Senkgarten** liegen fertig gezeichnet, aber ungeprüft auf `feat/eb-gelaende-v2`.
- **Holzterrasse unter 28 cm:** Modell und Liste haben Betonplatten auf Schotter, der Bauplan lässt noch Löcher graben.
- **Baukasten:** Teile lassen sich nicht am Haus oder an einem Baum befestigen.
- **Alte Fensterflügel:** Größe und Anzahl lassen sich noch nicht eingeben; der Plan nimmt 43 × 98 cm an.
- **Nicht gemessen:** Tempo auf Falkos Laptop und iPhone.
