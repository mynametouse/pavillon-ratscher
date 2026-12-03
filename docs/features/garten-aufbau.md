# „Aufbau zeigen“ – jeder geplante Bau Phase für Phase, mit Zuschnittliste (Branch `feat/garten-aufbau`)

Falko, 3.12.2026: die Bauten sollen echt sein „auch was den äußeren und inneren Aufbau angeht“ – und nützlich, um sie zu bauen: er sägt
sein Holz selbst. Die Konstruktion ist schon Teil für Teil beschrieben (`gbau/gb_bau.js`: eine Beschreibung für Modell, Kollision und
Liste). „Aufbau zeigen“ macht sie sichtbar und brauchbar: ein Regler baut das Gewählte vom Fundament bis zur Einrichtung auf, zu jeder
Phase gibt es einen kurzen Text (was getan wird, worauf man achtet), die Teile, die Kosten und eine Zuschnittliste zum Drucken.
Auftrag: `docs/plans/auftraege/garten-aufbau.md`, gemeinsamer Teil `garten-gemeinsam.md`.

## Stand

| Schritt | Stand | Inhalt |
|---|---|---|
| 1 Phasen | **fertig** (3.12.) | jedes Teil und jede Listenzeile trägt seine Phase (`ph`, markiert in `gb_bau.js`); `GBAUFBAU.phasen(typ, o)` mit Namen, Texten, Teilen, Zeilen, Kosten; Zuschnitt (`zuschnitt`, `text`, `blatt`) |
| 2 In 3D | **fertig** (3.12.) | `GBAUFBAU.zeige(id, n)`, „Röntgen“, Tür erst ab der Fassade, Abspielen; Bilder auf Actions (unten) |
| 3 Eigenschaften, Zuschnittliste | **fertig** (3.12.) | Abschnitt „Aufbau“ im Rahmen `GG` (order 30) mit Regler, Phasen, Text, Teilen, Kosten, „Röntgen“, „Zuschnittliste“ (Blatt zum Drucken); ohne Rahmen ein eigenes kleines Fenster |
| Konstruktion | **fertig** (3.12., Auftrag des Leads 13:25) | die Befunde aus den Phasenbildern in `gb_bau.js` behoben (markiert, Außenmaße unverändert), je ein Unit-Test |
| Rahmen V20l | **eingearbeitet** | `origin/feat/garten-rahmen` (a0c004358) in den Branch gemergt, ohne Konflikt; Browser-Test läuft mit `?gg=1` |

## Die Phasen

Reihenfolge, wie ein Zimmerer baut; ein Typ lässt aus, was er nicht hat. Die Nummer `ph` steht in jedem Teil und jeder Listenzeile
(`GBBAU.build(typ, o).parts[i].ph`, `.list[i].ph`), `n` ist die laufende Nummer im eigenen Ablauf des Baus (der Wert des Reglers).

| `ph` | geschlossene Häuser (`kind: 'haus'`) | offene Bauten (`'offen'`) |
|---|---|---|
| 1 | **Fundament** – Punkt-, Schraubfundamente, Gehwegplatten oder Betonplatte | **Fundament** – Punktfundamente mit Pfostenschuh |
| 2 | **Boden** – Lagerhölzer, Bodenbalken, Dielen bis an die Außenkante (Glashaus: Bodenplatten) | – |
| 3 | **Wandgerüst** – Schwelle, Pfosten, Riegel, Rähm; **dazu Pfosten, Rähm und Fußpfetten der Veranda** (sie tragen das Dach) | **Tragwerk** – Pfosten, Pfetten, Kopfbänder |
| 4 | **Dachstuhl** – Giebelpfosten, Sparren; im Glasdach Pfetten und Firstpfette | **Dachstuhl**, Pergola: **Auflagehölzer** |
| 5 | **Dachschalung und Deckung** (Glashaus: **Glasdach**) – Rauspund, Deckung, Ortgang- und Traufbretter, First | wie links |
| 6 | **Fassade, Fenster, Tür** (Glashaus: **Verglasung und Tür**) – Schalung mit Innenseite, Eckbretter, Giebel, Scheiben, Fenster, Zarge, Trittstufe | **Lattenwände** (Holzlager) |
| 7 | **Veranda und Regenrinne** – Terrassendielen, Geländer, Stufe; Rinne, Fallrohr, Regentonne | **Kiesboden** bzw. **Lagerhölzer**, dazu die Regenrinne |
| 8 | **Einrichtung** (Sauna: **Innenausbau und Ofen**; Gewächshaus: Beete; Orangerie: Kübelpflanzen) | **Tisch und Bänke**, Holzlager: **Brennholz** |

Kleines (`'klein'`) hat zwei oder drei eigene Schritte: Hochbeet (Kasten · Füllung · Bepflanzung), Kompost (Pfosten · Latten · Befüllen),
Feuerstelle (Kiesbett und Steinring · Sitzklötze und Holz), Badezuber (Fass · Ofen, Treppe, Wasser), Sitzplatz (Kiesbett · Tisch und Bänke),
Außendusche (Pfosten · Sichtschutz und Rost · Brause), Holzterrasse (Fundament · Unterkonstruktion · Dielen), Wassertank (Podest · Tank und
Hahn), Gartenbank (Seitenteile · Sitz und Lehne), Schaukel (Gestell · Sitze), Sandkasten (Kasten · Sand), Rosenbogen (Bogen ·
Kletterrosen), Frühbeet (Kasten · Fenster · Erde und Saat), Grillplatz (Fundament und Mauern · Feuerwanne und Rost), Insektenhotel
(Pfosten · Kasten und Füllung). **Flächen, Beete, Hecken und Zäune haben keine Phasen** (`phasen()` gibt `[]`, ihre Teile tragen `ph: 0`).

**Texte:** ein bis zwei Sätze je Phase, aus den Optionen gebaut (Fundamentart, Dachform, Deckung, Fassade, Veranda, Rinne, Einrichtung)
und mit Zahlen aus dem Modell („9 Punktfundamente“, „Abstand höchstens 68 cm“, „Die 3 Verandapfosten, ihr Rähm und links und rechts je
eine Fußpfette …“). Nur Handwerksregeln, die allgemein gelten (über Kreuz messen, Sperrbahn unter die Lagerhölzer, Gerüst aussteifen,
Deckleisten nur in der Fuge befestigen, Feder nach oben, Rinne mit 2–3 mm Gefälle je Meter, Schornsteinfeger vor dem ersten Anheizen …).
Was das Modell nicht zeichnet oder die Liste nicht nennt, sagt der Text dazu (Konter- und Dachlatten unter Ziegeln „stehen nicht in der
Liste“).

**Kosten je Phase:** die Summen „bis hierher“ rechnet `GBLISTE.summe` über die Listenzeilen bis zu dieser Phase (dieselben Preise,
dieselbe Rundung auf 10 €), die Kosten einer Phase sind der Schritt zwischen zwei Summen – so ergeben die Phasen zusammen genau die
Summen der Holzliste, gekauft und mit eigenem Holz. Rundet das einmal „eigenes Holz“ einer Phase 10 € über „gekauft“, wandert der
Schritt in die nächste Phase mit Platz.

## In 3D (`gg/gg_aufbau.js`, `GGAUFBAU`)

- **Stellvertreter:** beim ersten `zeige` für ein Ding baut das Modul aus denselben Teilen (`GB3D.geoOf`, im Branch aus `gb_3d.js`
  exportiert) je Material und Phase ein Mesh in der Gruppe des Dings (`gbau-aufbau:<id>`); die eigenen Meshes des Dings ruhen so lange.
  Ein Phasenwechsel schaltet nur Sichtbarkeiten. „Wieder ganz“ (Regler am Ende ohne Röntgen, „Fertig“, andere Auswahl, Modus verlassen,
  Ding gelöscht) gibt alle Geometrien frei und zeigt die eigenen Meshes wieder. Vor dem ersten `zeige` existiert nichts, danach bleibt
  nichts (der Tick-Rückruf hängt nur, solange etwas gezeigt wird).
- **Röntgen:** Schalung, ihre Innenseite, Dachschalung und Deckung (`fassV`, `fassH`, `schal`, `dach_*` außer Glas) mit **einem**
  geteilten durchscheinenden Material (Deckkraft 0,17, ohne Schatten) – das Gerüst zeigt sich; geht mit jeder Phase.
- **Türflügel** hängen erst ab der Phase „Fassade“ (`DOORS[k].group.visible`).
- **Andere Optionen**, während eine Phase gezeigt wird: die Stellvertreter werden neu gebaut, die Phase bleibt, soweit es sie noch gibt.
- **Gemessen** (Actions, Laube mit Veranda, SwiftShader, Lauf 47128643185): einmal bauen 10–22 ms, 27 Meshes statt 19, 5 540 Dreiecke;
  ein Phasenwechsel 0,01–0,2 ms; kein neues Shader-Programm (191 → 191 über den ganzen Test, auch mit Röntgen).

## Bedienen

- **Im Rahmen `GG`** (V20l): ein Abschnitt der Eigenschaften (`GG.eigenschaften.teil`, `id: 'aufbau'`, `order: 30`, unter dem eigenen
  Abschnitt des Dings, durch eine Linie getrennt) für jeden geplanten Bau mit Phasen. Solange der Bau ganz steht: ein Knopf „Aufbau
  zeigen“. Offen: „1 von 8 Fundament“ und „Fertig“; ◀ Regler ▶ und „Abspielen“ (alle 1,25 s eine Phase, hält an der letzten); die
  Phasen als Marken (fertige grün, die aktuelle dunkel); der Text der Phase, ihre Teile (höchstens sieben Zeilen, „und n weitere – alle in
  der Zuschnittliste“), die Kosten der Phase und „bis hierher“, je gekauft und mit eigenem Holz; unten „Röntgen“ und „Zuschnittliste“.
- Der Vertrag des Rahmens: `klick` und `eingabe` (bei `change`) ändern den Stand und rufen `GG.neu()`; `live` (bei `input`, Regler wird
  gezogen) zeigt die Phase sofort in 3D und setzt Name, Marken und Text **im stehenden Element** (der Rahmen zeichnet nicht neu, solange
  ein Regler gehalten wird). Mit der Tastatur gedrückt, bekommt nach dem Neuzeichnen derselbe Knopf wieder den Fokus.
- Im Abschnitt kein `p`, `ul`, `h4`: `#ggeig` setzt deren Ränder per id; Knöpfe und Chips sind die des Rahmens (`.gg-btn`, `.gg-chip`
  aus `shell/css/gestalten.css`), der Rest steht in `shell/css/gg_aufbau.css` unter `.gg-aufbau…`.
- **Ohne Rahmen** (schmale Bildschirme, `?gartenalt=1`): `GGAUFBAU.oeffne(id)` zeigt denselben Abschnitt in einem kleinen Fenster unten
  links (`#ggaufbau`), × schließt es und zeigt den Bau ganz. Einen Knopf dafür im alten Fenster gibt es nicht – Vorschlag unter „Für den
  Lead“.
- **„Zuschnittliste“** öffnet das Blatt in einem eigenen Fenster (wie der Maßplan): „Aufbau in Phasen“ (Nr., Phase, Text, Teile, Kosten),
  darunter je Querschnitt die Stückliste und eine maßstäbliche Skizze jedes Holzes mit seinen Schnitten, der Rest schraffiert; „Drucken“
  oben, auch als PDF.

## Zuschnittliste

`GBAUFBAU.zuschnitt(typ, o)`: alle Hölzer der Liste nach Querschnitt (9/12 = 12/9), je Querschnitt die Längen mit Anzahl und Bauteil,
dazu ein einfacher Plan, aus welchen Hölzern von **3, 4 und 5 m** sie geschnitten werden (first fit decreasing, für jede der drei
Längen als Füll-Länge gerechnet, jedes Holz danach auf die kürzeste passende Länge gekürzt, der Plan mit dem wenigsten Holz gewinnt),
mit dem Rest. Je Schnitt 4 mm Sägefuge; 1 cm Überlänge der Hölzer ist angenommen (zwei Stücke von 2,00 m kommen aus einem Holz von
4 m, vier von 1,25 m nicht aus 5 m). Stücke über 5 m stehen als „Überlänge“ für sich. **Schräge Enden sind eingerechnet:** Sparren und
Ortgangbretter brauchen ihre Höhe × tan(Dachneigung) mehr (Lotschnitte), die Schrägstützen der Schaukel 5 cm – die Liste nennt die
Listenlänge und daneben „2,31 sägen“. Kopfbänder stehen seit der Korrektur in `gb_bau.js` mit ihrer Langkante in der Liste, ohne Zugabe.
Darunter die Bretter nach Fläche (Schalung, Dielen, Dachschalung, Bohlen) mit Dicke und m³ – dieselben, die die Holzliste ins Schnittholz
zählt (per Test gegen `GBLISTE.summe(B).bretter` gesichert).

## Schnittstelle

```js
// viz3/src/gbau/gb_aufbau.js – rein, ohne Browser testbar (window.GBAUFBAU)
GBAUFBAU.phasen(typ, o)        // → [{ n, ph, id, name, kurz, text, teile, liste: { holz, fl }, zeilen, kurzzeilen, m3,
                               //      kosten: { alles, eigen }, bis: { alles, eigen, m3 } }]
GBAUFBAU.phasenVon(B)          // dasselbe für ein schon gebautes B = GBBAU.build(typ, o) (z. B. GBAU.built(item))
GBAUFBAU.zuschnitt(typ, o)     // → { gruppen: [{ q, name, stuecke: [{ len, zu, lang, n, bez, kat, ph }], n, lfm, m3,
                               //      plan: { staebe: [{ L, schnitte, rest, sonder }], zahl, lfm, rest, sonder } }],
                               //      lfm, n, kauf, rest, staebe, sonder, bretter: [{ kat, bez, m2, dicke, m3 }] }
GBAUFBAU.text(typ, o, opt)     // die Zuschnittliste als Text;  .textVon(B, opt)
GBAUFBAU.blatt(typ, o, opt)    // das Blatt zum Drucken (HTML);  .blattVon(B, opt)
GBAUFBAU.zeige(id, n)          // der geplante Bau `id` bis zu seiner Phase n (1 … phasen().length); null: wieder ganz
GBAUFBAU.roentgen(id, an)      // alles da, Schalung und Deckung durchscheinend
GBAUFBAU.stand()               // → { id, n, rx } – was gerade gezeigt wird
// viz3/src/gg/gg_aufbau.js – die Bühne in 3D und der Abschnitt (window.GGAUFBAU)
GGAUFBAU.oeffne(id, n = 1)     // ohne Rahmen: das eigene Fenster; .schliesse()
GGAUFBAU.html(id), .klick(t, id), .eingabe(t, id), .live(t, id)   // der Abschnitt (der Rahmen ruft sie über GG.eigenschaften.teil)
GGAUFBAU.drucke(id)            // das Blatt in einem eigenen Fenster
GGAUFBAU.S                     // { builds, ms, msPhase, meshes, tris } – was die Stellvertreter kosten
```

`id` der Phase: `fundament | boden | geruest | dachstuhl | dach | fassade | anbau | innen`, bei Kleinem `schritt1 … 3`.

## Konstruktion: was beim Durchgehen auffiel und jetzt stimmt

Auftrag des Leads (13:25): „fix them in gb_bau.js yourself, marked // garten-aufbau, each with a unit test … keep the catalogue's outer
sizes“. Alle Änderungen liegen innerhalb der bisherigen Umrisse; `viz3/test/unit/garten_aufbau_konstruktion.test.mjs` prüft sie für alle
Häuser bzw. offenen Bauten mit je bis zu 57 Optionssätzen – **alle fünf Tests sind auf dem Stand davor rot** (gegen 866d654ce geprüft).

1. **Sparrenfüße über der Veranda** (Satteldach): links und rechts eine **Fußpfette 9/12** vom Rahmen der Hauswand bis ans Rähm der
   Veranda, auf der Linie der Eckpfosten, oben bündig mit dem Rähm – Phase 3, Listenzeile „Veranda · Fußpfette 9/12 · 2 ×“. Test: jeder
   Sparren innerhalb von Wänden und Veranda liegt auf etwas (Satteldach: am Fuß; Pultdach: auf mindestens zwei Auflagern; der Sparren
   darf bis 4 cm eingekerbt sein oder bis 2 cm darüber liegen), über 2 000 Sparren.
2. **Schwelle schwebte 2,7 cm über den Bodenbalken:** die Dielen (bzw. Bodenplatten) laufen jetzt unter den Schwellen bis an die
   Außenkante des Gerüsts, Phase 2, die Fläche steht in der Liste (Laube mit Veranda: 8,5 statt 7,8 m²). Test: unter jeder Schwelle liegt
   über ihre ganze Länge Boden der Phase 2; gezeichnete Bodenfläche = Listenfläche.
3. **Schalung der Giebel fehlte in der Liste** (sie wurde nach `K.fl('Wände', …)` gezählt); ebenso die **Keile unter dem Pultdach**, die
   **Glaskeile** eines Glashauses mit Pultdach und die **Enden der Blockbohlen** (7 cm über die Ecke). Test: gelistete Schalung =
   gezeichnete Fläche × 1,08 für jede Wand- und Dachform; Glas gelistet ≥ gezeichnet (≤ +3 %: der Glasgiebel ist etwas großzügig gerechnet).
4. **Kopfband:** jetzt ein Holz 7 × 7 cm unter 45°, am Pfosten lotrecht, unter der Pfette waagerecht geschnitten (vorher 5,3 cm stark,
   Enden in der Luft waagerecht); Listenlänge = Langkante 0,78 → 0,80 m (vorher 0,75). Test: Anzahl gezeichnet = Liste, 45°, 7 cm stark,
   Schnitte an Pfostenfläche und Pfettenunterseite.
5. **Holzlager:** die Lagerhölzer 8/8 am Boden stehen in der Liste (Phase 7, Anzahl wie gezeichnet).

Noch offen (nicht im Auftrag, nur notiert):

- **Flugsparren im Giebelüberstand** hängen frei (bis 32 cm vor der Giebelwand): in echt trägt sie ein Leiterortgang oder ein
  durchlaufendes Rähm. Der Test oben nimmt sie aus.
- **Glashäuser:** Natursteinplatten liegen auf Bodenbalken im Abstand von 50 cm – ohne Unterlage (Splittbett oder Platte) trüge das nicht.
- **Sparren:** die Liste nennt die Länge an der Oberkante; die Zuschnittliste rechnet die Zugabe für die Lotschnitte dazu.

## Entscheidungen (3.12.2026)

- **Phase im Bauteil statt Regel im Nachhinein.** `K.phase(n)` in `gb_bau.js` steht dort, wo das Teil entsteht – wer die Konstruktion
  ändert, sieht die Phase daneben. Wo Teile mitten in einer Schleife früher oder später gebaut werden als ihre Nachbarn, nennt
  `K.phase(n, { Material oder Listenkategorie: andere Phase })` die Ausnahme.
- **Pfosten, Rähm und Fußpfetten der Veranda in Phase 3**, nicht bei „Veranda“: das Dach läuft über die Veranda, sie tragen es. Dielen,
  Geländer und Stufe kommen in Phase 7. **Giebelpfosten in Phase 4** (mit den Sparren). **Rinne, Fallrohr und Tonne in Phase 7**, nach der
  Fassade. **Trittstufe in Phase 6** (mit der Tür). **Offene Bauten: Kiesboden und Lagerhölzer erst nach dem Dach.** **Kleines: eigene
  Schrittnamen.**
- **Kosten über `GBLISTE.summe`**, nicht mit eigenen Preisen: ändert der Lead die Preise, folgen die Phasen von selbst.
- **Stellvertreter statt Eingriff in `gb_3d.js`:** `gb_3d.js` bekommt nur einen Export (`geoOf`), sonst nichts; das Aufbauen geschieht
  in `gg_aufbau.js` mit den Materialien von `GB3D.mat`. Keine neuen Lichter, ein einziges neues Material (Röntgen).
- **Der Regler beginnt bei Phase 1** (nicht „ganz“): wer „Aufbau zeigen“ drückt, will den Anfang sehen; „Fertig“ zeigt den Bau ganz.
- **`liner` (Innenverkleidung der Sauna) bleibt im Röntgen undurchsichtig** – sonst sähe man in Phase 8 nichts vom Innenausbau.
- **Eigene CSS-Datei** `shell/css/gg_aufbau.css` (steht nicht in der Eigentümer-Tabelle des Auftrags): alles unter `.gg-aufbau…`, nach
  `css/gartenbau.css` in `parts.txt`.
- **Fußpfette statt verlängertem Wandrähm:** das Rähm der Seitenwand endet an der Hauswand; ein eigener Balken bis zum Rähm der Veranda
  ändert nichts an den Wänden und steht als eigene Zeile in der Liste.

## Testen

- **Unit** (`tools/check.sh` läuft sie mit; 451 Unit-Tests grün, `check: ok`):
  - `viz3/test/unit/garten_aufbau.test.mjs` (9 Tests): für alle 40 Typen und je bis zu 49 Optionssätze **jedes Teil und jede
    Listenzeile in genau einer Phase**, Flächen ohne; Phasen in Baureihenfolge, mit Namen und Texten; **was trägt, steht vor dem
    Getragenen**; **die Kosten der Phasen ergeben `GBLISTE.summe`** (580 Bauten); **Zuschnitt**: Längen = laufende Meter der Liste, kein
    Holz überfüllt, jedes Stück genau einmal, nur 3, 4, 5 m oder Überlänge, kein kürzeres Holz hätte gereicht; Zugaben; Bretter nach
    Fläche; das Druckblatt (Summen aus `GBLISTE.summe`, nicht fest eingetragen); `zeige`/`roentgen` gegen eine Attrappe der Bühne.
  - `viz3/test/unit/garten_aufbau_konstruktion.test.mjs` (5 Tests): die fünf Korrekturen oben.
  - Die Tests des Leads (`viz3/test/unit/gbau.test.mjs`, 8 Tests) bleiben grün.
- **Browser** (`viz3/test/garten_aufbau.py`, auf Actions über `viz3/extra/garten-aufbau/tests.txt`; Bilder im Artefakt `out`,
  `garten_aufbau/`): mit `?gg=1`, also im Rahmen. Nichts beim Start, der Abschnitt mit order 30 angemeldet; Laube mit Veranda (gedreht,
  damit kein Baum vor der Front steht) in acht Phasen mit je einem Bild `a1_fundament … a8_innen`, dazu `a4_fusspfetten` (von der Seite
  und unten); Türflügel erst ab der Fassade; Zeit eines Phasenwechsels; Röntgen (`a_roentgen`, `a_roentgen_oben`, `a_roentgen_phase5`:
  ein Material, kein neues Programm, `check_gl`); wieder ganz (alle Geometrien freigegeben, per `dispose`-Ereignis gezählt); andere
  Optionen; andere Auswahl, Moduswechsel, Löschen; Hochbeet (`h1…h3`), Rasen ohne Phasen; Gewächshaus (`g3…g6`) und Pergola (`p1…p4`).
  **Der Abschnitt mit echter Maus**: Knopf, ▶, der Regler **gezogen und gehalten** (Phase folgt, Element bleibt) und losgelassen (neu
  gezeichnet), Marke, Röntgen, Abspielen, „Zuschnittliste“ (Fenster, `z_blatt.png`), „Fertig“; dann `GG.stop()` und das eigene Fenster.
  Seitenbilder (`u1`, `u3`, `u7`, `v1`) über `lib.page_shot` – nie Bedingung einer Prüfung.
- CI: Lauf 47104809009 (866d654ce, ohne Rahmen): 19/19. **Lauf 47128643185 (eea835003, im Rahmen): smoke grün, `garten_aufbau`
  20/20 in 951 s**, alle Seitenbilder kamen. Angesehen: jede Phase sieht aus wie die Baustelle in diesem Stand (nur Fundamente; Boden
  bis an die Außenkante, Veranda noch offen; Gerüst mit Verandapfosten, Rähm und Fußpfetten; Sparren auf den Fußpfetten; …), der
  Abschnitt im Rahmen und das eigene Fenster, das Blatt. Danach nur noch: Kamera der Pergola (stand hinter Bäumen) und die Kostenspalte
  des Blatts (lief rechts über) – **Lauf 47134631313 (e0ae801cb): grün, 20/20 in 647 s**; Pergola mit Kopfbändern 7/7 jetzt frei im
  Bild (`p1…p4`), das Blatt passt in die Breite. Danach nur noch der Merge von `origin/src` (V20l, gegenüber `feat/garten-rahmen` nur
  Doku) und diese Doku, beide `[skip ci]`.

## Für den Lead

Der Branch enthält `origin/feat/garten-rahmen` (a0c004358). Nach V20l auf `src` mergt er ohne Konflikt (geprüft: Merge ohne Konflikt;
`modules.txt` und `parts.txt` nur angehängt).

### 1 Neue Dateien (nur meine)

`viz3/src/gbau/gb_aufbau.js`, `viz3/src/gg/gg_aufbau.js`, `viz3/shell/css/gg_aufbau.css`, `viz3/test/unit/garten_aufbau.test.mjs`,
`viz3/test/unit/garten_aufbau_konstruktion.test.mjs`, `viz3/test/garten_aufbau.py`, `viz3/extra/garten-aufbau/tests.txt`, dieses Dokument.

### 2 Gemeinsame Listen und neue Namen

```diff
--- a/viz3/src/modules.txt
+++ b/viz3/src/modules.txt
@@ -174,2 +174,5 @@
 gbau/gb_modus.js            # feat/gartenbau the mode: bar, catalogue, properties, plan view hooks, the saved plan pav-gbau-v1 (GBAU)
+# feat/garten-aufbau: „Aufbau zeigen“ – a planned building phase by phase, with a cutting list (after the gbau/ modules it reads)
+gbau/gb_aufbau.js           # feat/garten-aufbau the phases of every planned building: names, texts, parts, rows, cost; the cutting list – pure (GBAUFBAU)
+gg/gg_aufbau.js             # feat/garten-aufbau a planned thing shown up to a building phase, X-ray; the section of the properties, the print sheet (GGAUFBAU)
--- a/viz3/shell/parts.txt
+++ b/viz3/shell/parts.txt
@@ -25,2 +25,3 @@
 css/gartenbau.css
+css/gg_aufbau.css
 css/gestalten.css
```

Neue `window`-Namen: `GBAUFBAU`, `GGAUFBAU`; `gg_aufbau.js` hängt sich über `window.GGQ` an den Rahmen (importiert ihn nicht). Keine
Speicher-Schlüssel, keine Fremdquellen, keine Assets, kein neues Licht. Beim Laden geschieht nur Anmelden (GGQ, `KERN.on`, die Bühne bei
`GBAUFBAU`); gerechnet und gebaut wird erst beim ersten „Aufbau zeigen“.

### 3 `viz3/src/gbau/gb_3d.js` (ein Export)

```diff
@@ -490,3 +490,13 @@ export const GB3D = (() => {
   };
-  return { S, sync, move, info, mat, LIVE, toSite, rotOf };
+  return {
+    S,
+    sync,
+    move,
+    info,
+    mat,
+    LIVE,
+    toSite,
+    rotOf,
+    geoOf, // garten-aufbau: the geometry of one part in the group's frame – gg/gg_aufbau.js builds a thing's phases from it
+  };
 })();
```

### 4 Optional: Knopf im alten Fenster (ohne Rahmen)

In `gb_modus.js`, Kopf der Auswahl (Zeile ~1018) ein Knopf und in `onClick` (Zeile ~1425) sein Fall – nicht eingebaut, die Datei gehört
dem Lead:

```js
// in the header of the selection, after „Löschen“:
(window.GGAUFBAU && window.GBAUFBAU.phasenVon(built(it)).length ? '<button type="button" data-gb="aufbau" title="Phase für Phase aufbauen">Aufbau</button>' : '')
// in onClick:
else if (d.gb === 'aufbau' && it && window.GGAUFBAU) GGAUFBAU.oeffne(it.id);
```

### 5 Hinweis für `innen` (zweite Welle)

`GBAUFBAU.zeige(id, n)` zeigt **alles bis** Phase n – ein Haus „mit Wänden, aber ohne Dach“ gibt es so nicht (die Fassade, Phase 6,
kommt nach Dachstuhl und Deckung). Für „Einrichten von oben“ reicht der Filter auf die Teile: `B.parts.filter(p => p.ph !== 4 && p.ph !== 5)`
(Sparren, Giebelpfosten, Dachschalung, Deckung, Ortgang); Giebeldreiecke sind Phase 6 mit Material `fassV`/`fassH` und `t: 'prism'`.
Brauchen beide dieselbe Bühne, ließe sich `zeige` um eine Auswahl von Phasen erweitern – nicht gebaut.

### 6 `viz3/src/gbau/gb_bau.js` – markierte Änderungen (105 Zeilen hinzugefügt, 3 geändert: das Kopfband)

`GBBAU.build` liefert dasselbe wie vorher, dazu `ph` in jedem Teil und jeder Listenzeile (0 = keine Phase: Flächen) und die fünf
Korrekturen oben. **Wer einen neuen Typ oder neue Teile baut:** `K.phase(n)` davor setzen – sonst meldet der Unit-Test „a part without a
phase“; Namen und Texte neuer kleiner Dinge stehen in `KLEIN` in `gbau/gb_aufbau.js`. Der Diff gegen `origin/feat/garten-rahmen`
(`git diff -U1 origin/feat/garten-rahmen -- viz3/src/gbau/gb_bau.js`):

```diff
--- a/viz3/src/gbau/gb_bau.js
+++ b/viz3/src/gbau/gb_bau.js
@@ -63,2 +63,21 @@ export const GBBAU = (() => {
     };
+    // garten-aufbau (to the end mark): every part and every list row carries the building phase it belongs to (`ph`;
+    // gbau/gb_aufbau.js names the phases). K.phase(n) sets it for what follows; K.phase(n, { material or list category:
+    // phase }) for the parts among them that are built earlier or later. 0 = no phase (areas).
+    let ph = 0,
+      phBy = null;
+    K.phase = (n, by) => {
+      ph = n;
+      phBy = by || null;
+    };
+    for (const f of ['box', 'prism', 'pipe', 'ball', 'plane', 'holz', 'fl']) {
+      const put = K[f],
+        A = f === 'holz' || f === 'fl' ? L : P;
+      K[f] = (...a) => {
+        const n = A.length;
+        put(...a);
+        if (A.length > n) A[n].ph = phBy && phBy[a[0]] != null ? phBy[a[0]] : ph;
+      };
+    }
+    // garten-aufbau end
     return K;
@@ -142,2 +161,3 @@ export const GBBAU = (() => {
     for (const f of faces) {
+      K.phase(4); // garten-aufbau: the rafters (and the purlin under a glass roof)
       for (const a of raft) K.prism(glass ? 'trim' : 'holz', R.ax, a - 0.03, a + 0.03, quad(f, 0, tv));
@@ -146,2 +166,3 @@ export const GBBAU = (() => {
       if (!glass) {
+        K.phase(5); // garten-aufbau: sheathing
         K.prism('schal', R.ax, R.a0, R.a1, quad(f, tv, tv + ts));
@@ -158,2 +179,3 @@ export const GBBAU = (() => {
       }
+      K.phase(5); // garten-aufbau: covering, barge and eaves boards
       K.prism(
@@ -195,2 +217,3 @@ export const GBBAU = (() => {
     } else if (R.kind === 'sattel' && glass) {
+      K.phase(4); // garten-aufbau: the ridge purlin
       const zr = R.zE + R.half * tan + tv;
@@ -202,2 +225,3 @@ export const GBBAU = (() => {
     if (o.regen) {
+      K.phase(7); // garten-aufbau: gutters, downpipe, rain barrel
       faces.forEach((f, i) => {
@@ -254,2 +278,3 @@ export const GBBAU = (() => {
       fy = spread(-hd + 0.15, hd - 0.15 + ver, 1.5);
+    K.phase(1); // garten-aufbau: foundation
     if (o.fund === 'beton') {
@@ -266,2 +291,3 @@ export const GBBAU = (() => {
     // floor frame: bearers along x under the joists' ends and at every row of foundations, joists along y
+    K.phase(2); // garten-aufbau: floor
     for (const y of fy) K.box('holz', -hw + 0.02, hw - 0.02, y - 0.04, y + 0.04, zs, zs + 0.05, 'x');
@@ -340,2 +366,4 @@ export const GBBAU = (() => {
     const postLen = [];
+    // garten-aufbau: the frame; panes and cladding come later, the floor's strips under the sills belong to the floor
+    K.phase(3, { glas: 6, fassV: 6, fassH: 6, schal: 6, boden: 2, platte: 2, Boden: 2 });
     for (const k of ['v', 'h', 'l', 'r']) {
@@ -354,2 +382,7 @@ export const GBBAU = (() => {
         wb('holz', Wl, p, q, CL, T, zf, zf + F, Wl.run);
+      // garten-aufbau: the floor runs on under the sills – they used to float 27 mm above the joists
+      for (const [p, q] of gaps(i0, i1, k === 'v' ? [door] : [])) {
+        wb(stone ? 'platte' : 'boden', Wl, p, q, CL, T, zs + 0.1, zf, Wl.run, { cast: false });
+        K.fl('Boden', stone ? 'Bodenplatten (Naturstein)' : 'Dielen 27 mm', (q - p) * F);
+      }
       wb('holz', Wl, i0, i1, CL, T, zt - F, zt, Wl.run);
@@ -420,2 +453,3 @@ export const GBBAU = (() => {
     // corners: corner boards on boarded walls, crossed plank ends on a block house
+    K.phase(6); // garten-aufbau: façade
     if (!glasW)
@@ -430,2 +464,4 @@ export const GBBAU = (() => {
             K.box(fass, ...bx(x - sx * 0.045, x), ...bx(y, y + sy * 0.07), zs + 0.02, zt, 'y');
+            // garten-aufbau: the planks run on 7 cm past the corner – those ends are plank too
+            cladArea += 2 * 0.07 * (zt - zs - 0.02);
           } else {
@@ -437,3 +473,5 @@ export const GBBAU = (() => {
         }
+    K.phase(3); // garten-aufbau: the posts' row belongs to the frame
     K.holz('Wände', glasW ? 'Pfosten (gehobelt, gestrichen)' : 'Pfosten', [7, 7], Math.max(...postLen), postLen.length);
+    K.phase(6); // garten-aufbau: cladding, windows, the door
     if (cladArea > 0)
@@ -538,2 +576,3 @@ export const GBBAU = (() => {
     const gableM = glasW ? 'glas' : fass;
+    K.phase(6, { holz: 4, trim: 4, Wände: 4 }); // garten-aufbau: gables; king posts with the rafters
     if (sattel) {
@@ -645,2 +684,8 @@ export const GBBAU = (() => {
     }
+    // garten-aufbau: the gables' boards – and the side walls' wedges under a mono-pitch roof, of boards or of glass – belong to the
+    // list too: the cladding's row was written before them
+    K.phase(6);
+    if (!glasW)
+      K.fl('Wände', GBKAT.nameOf(GBKAT.WAENDE, o.wand), (sattel ? 2 * R.half * R.half * tan : o.d * rise) * 1.08);
+    else if (!sattel) glassArea += (o.d - 2 * T) * (o.d - T) * tan;
     if (glassArea > 0) K.fl('Glas', glasW ? 'Verglasung der Wände (ESG 4 mm)' : 'Fensterglas', glassArea);
@@ -648,2 +693,3 @@ export const GBBAU = (() => {
     if (ver > 0) {
+      K.phase(7); // garten-aufbau: the porch's boards
       K.box('boden', -hw, hw, hd, hd + ver, zs + 0.1, zf, 'x');
@@ -653,2 +699,3 @@ export const GBBAU = (() => {
         zt = sattel ? zE : zE + (o.d + ver - 0.06) * tan;
+      K.phase(3); // garten-aufbau: its posts and plate carry the roof – they stand with the walls' frame
       for (const x of px) {
@@ -660,2 +707,10 @@ export const GBBAU = (() => {
       K.holz('Veranda', 'Rähm', [9, 12], o.w, 1);
+      // garten-aufbau: under a saddle roof the eaves run on over the porch – a purlin on each side, hung between the house wall and
+      // the porch's plate, carries the rafters' feet there (they used to hang in the air)
+      if (sattel) {
+        for (const x of [-hw + 0.06, hw - 0.06])
+          K.box('holz', x - 0.045, x + 0.045, hd - CL, hd + ver - 0.105, zt - 0.12, zt, 'y');
+        K.holz('Veranda', 'Fußpfette', [9, 12], ver - 0.105 + CL, 2);
+      }
+      K.phase(7); // garten-aufbau: railings and the step
       // railings at both sides, the front stays open
@@ -691,2 +746,3 @@ export const GBBAU = (() => {
       topOf = y => (pult ? zE + (y + hd) * tan : zE);
+    K.phase(3, { beton: 1, Fundament: 1 }); // garten-aufbau: posts, beams and braces; their footings first
     for (const y of rows)
@@ -707,7 +763,9 @@ export const GBBAU = (() => {
             if (x + s * 0.6 < -hw - 0.2 || x + s * 0.6 > hw + 0.2) continue;
+            // garten-aufbau: a timber of 7 × 7 cm at 45°, cut plumb at the post and level under the beam (it was 5.3 cm thin, its
+            // ends cut level in the air)
             K.prism('holz', 'y', y - 0.035, y + 0.035, [
               [x + s * ps * 0.5, zt - 0.14 - 0.55],
-              [x + s * (ps * 0.5 + 0.07), zt - 0.14 - 0.55],
               [x + s * (ps * 0.5 + 0.55), zt - 0.14],
-              [x + s * (ps * 0.5 + 0.48), zt - 0.14],
+              [x + s * (ps * 0.5 + 0.55 - 0.07 * Math.SQRT2), zt - 0.14],
+              [x + s * ps * 0.5, zt - 0.14 - 0.55 + 0.07 * Math.SQRT2],
             ]);
@@ -716,3 +774,3 @@ export const GBBAU = (() => {
     K.holz('Tragwerk', 'Pfette', [8, 14], o.w + 0.5, 2);
-    if (!o.latten) K.holz('Tragwerk', 'Kopfband', [7, 7], 0.75, px.length * 4 - 4);
+    if (!o.latten) K.holz('Tragwerk', 'Kopfband', [7, 7], 0.55 * Math.SQRT2, px.length * 4 - 4); // garten-aufbau: its long edge
     let RF = null,
@@ -720,2 +778,3 @@ export const GBBAU = (() => {
     if (o.dach === 'pergola') {
+      K.phase(4); // garten-aufbau: the pergola's cross beams
       const xs = spread(-hw - 0.1, hw + 0.1, 0.48);
@@ -750,2 +809,3 @@ export const GBBAU = (() => {
     if (o.latten) {
+      K.phase(6, { holz: 7, Boden: 7 }); // garten-aufbau: slatted walls; the bearers on the ground come last
       // slatted walls at the back and both sides, the floor of slats on bearers
@@ -766,3 +826,6 @@ export const GBBAU = (() => {
         K.box('holz', -hw + 0.03, hw - 0.03, y - 0.04, y + 0.04, 0.02, 0.1, 'x');
+      // garten-aufbau: the bearers under the stack are timber to saw too – they were missing in the list
+      K.holz('Boden', 'Lagerholz', [8, 8], o.w - 0.06, spread(-hd + 0.12, hd - 0.12, 0.45).length);
     } else if (o.dach !== 'pergola') {
+      K.phase(7); // garten-aufbau: the gravel floor after the roof
       K.box('kies', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0, 0.035, 'x', { cast: false });
@@ -1546,2 +1609,3 @@ export const GBBAU = (() => {
         z1 = h - 0.14;
+      K.phase(1, { stahl: 2, tank: 2, sack: 2, tomate: 2 }); // garten-aufbau: the stand; then tank, cage and tap
       for (const x of [-tw / 2 + 0.06, 0, tw / 2 - 0.06])
@@ -1577,2 +1641,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Podest (Kanthölzer)', [10, 10], tw, 2);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', `IBC-Tank ${liter} l im Gitterkorb (gebraucht, lebensmittelecht)`, 1, 'Stück');
@@ -1582,3 +1647,5 @@ export const GBBAU = (() => {
       const bw = hw - 0.06;
+      K.phase(2); // garten-aufbau: the seat's slats
       slat(K, -bw, bw, -0.08, 0.3, 0.45, { legs: false });
+      K.phase(1); // garten-aufbau: the two side frames
       for (const s of [-1, 1]) {
@@ -1590,2 +1657,3 @@ export const GBBAU = (() => {
       }
+      K.phase(2); // garten-aufbau: the back's slats
       for (let i = 0; i < 3; i++)
@@ -1593,3 +1661,5 @@ export const GBBAU = (() => {
       K.col(-hw, hw, -0.22, 0.32, 0, 0.5);
+      K.phase(1); // garten-aufbau
       K.holz('Garten', 'Bank: Beine und Pfosten', [6, 6], 0.9, 4);
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Bank: Latten für Sitz und Lehne', [9, 2.8], o.w, 7);
@@ -1600,2 +1670,3 @@ export const GBBAU = (() => {
         seats = o.w >= 2.6 ? [-0.55, 0.55] : [0];
+      K.phase(1, { stab: 2, moebel: 2 }); // garten-aufbau: the frame; then ropes and seats
       for (const s of [-1, 1]) {
@@ -1620,4 +1691,6 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Schaukel: Balken', [12, 9], o.w, 1);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Schaukelsitze mit Seil und Schaukelhaken', seats.length, 'Satz');
     } else if (T0.id === 'sandkasten') {
+      K.phase(1, { sand: 2, bl_rot: 2, bl_blau: 2 }); // garten-aufbau: the box; then the sand
       for (const s of [-1, 1]) {
@@ -1657,2 +1730,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Lärchenbohlen 4 cm', 2 * (o.w + o.d) * (h + 0.14));
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Spielsand 0/2, gewaschen', +((o.w - 0.08) * (o.d - 0.08) * (h - 0.11)).toFixed(2), 'm³');
@@ -1671,2 +1745,3 @@ export const GBBAU = (() => {
       };
+      K.phase(1, { blatt: 2, blattdunkel: 2, blatthell: 2, bl_rosa: 2, bl_weiss: 2 }); // garten-aufbau: arch; roses
       for (const s of [-1, 1]) {
@@ -1720,2 +1795,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Rosenbogen: Bögen und Sprossen (Stahl oder gebogene Leisten)', 1, 'Satz');
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Kletterrosen im Container', 2, 'Stück');
@@ -1726,2 +1802,3 @@ export const GBBAU = (() => {
         lw = o.w / n;
+      K.phase(1, { glas: 2, trimw: 2, erde: 3, blatthell: 3 }); // garten-aufbau: the box; the lids; soil and seedlings
       K.box('moebel', -hw, hw, -hd, -hd + 0.03, 0, h, 'x');
@@ -1756,2 +1833,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Lärchenbohlen 3 cm für den Kasten', o.w * (h + zf) + o.d * (h + zf));
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Frühbeetfenster (altes Fenster oder Stegplatte im Rahmen)', n, 'Stück');
@@ -1762,2 +1840,3 @@ export const GBBAU = (() => {
         gx1 = gx0 + gw;
+      K.phase(1, { ofen: 2, glut: 2, stahl: 2, moebel: 2 }); // garten-aufbau: the walls; then tray, grate and worktop
       K.box('klinker', gx0, gx0 + 0.115, -hd, hd, 0, 0.85, 'z');
@@ -1781,3 +1860,5 @@ export const GBBAU = (() => {
       );
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Grillrost und Feuerwanne aus Stahl', 1, 'Satz');
+      K.phase(1); // garten-aufbau
       K.fl('Garten', 'Streifenfundament, frostfrei 80 cm tief', +((gw + 2 * o.d) * 0.3 * 0.8).toFixed(2), 'm³');
@@ -1788,2 +1869,3 @@ export const GBBAU = (() => {
         cw = bw - 0.02;
+      K.phase(1, { moebel: 2, scheitend: 2, stroh: 2, ton: 2, dach_pappe: 2 }); // garten-aufbau: post; box
       K.box('holz', -0.045, 0.045, -0.045, 0.045, 0, z0, 'z');
@@ -1821,2 +1903,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [9, 9], z0 + 0.6, 1);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Insektenhotel: Bretter, Hartholzklötze mit Bohrlöchern 2–9 mm, Schilfhalme, Lehm', 1, 'Satz');
@@ -1827,2 +1910,3 @@ export const GBBAU = (() => {
         fy = spread(-hd + 0.15, hd - 0.15, 1.4);
+      K.phase(2, { beton: 1, boden: 3 }); // garten-aufbau: the joists; their footings before, the boards after
       for (let i = 0; i < nj; i++) {
@@ -1869,3 +1953,5 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Unterkonstruktion', [6, 12], o.d, nj);
+      K.phase(3); // garten-aufbau
       K.fl('Garten', 'Dielen Lärche 28 mm', o.w * o.d);
+      K.phase(1); // garten-aufbau
       K.fl('Garten', 'Punktfundamente (Schraubfundament oder Beton im Schalrohr)', fx.length * fy.length, 'Stück');
@@ -1875,2 +1961,3 @@ export const GBBAU = (() => {
       // larch planks 4 cm on corner posts, a rim board to sit on, soil to a hand below the rim; lettuce, herbs, two tomatoes
+      K.phase(1, { erde: 2, stab: 3, blatt: 3, blattdunkel: 3, blatthell: 3, tomate: 3 }); // garten-aufbau
       for (const s of [-1, 1]) {
@@ -1923,2 +2010,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Eckpfosten', [7, 7], h, 4);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Erde, Kompost, Häcksel (unten Äste)', +(o.w * o.d * (h - 0.07)).toFixed(1), 'm³');
@@ -1929,2 +2017,3 @@ export const GBBAU = (() => {
         cw = o.w / n;
+      K.phase(1, { moebel: 2, erde: 3, laub: 3, blatthell: 3 }); // garten-aufbau: posts; slats; first filling
       for (let i = 0; i <= n; i++) {
@@ -1951,2 +2040,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [7, 7], h, 2 * (n + 1));
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Latten', [10, 2.4], o.w, Math.round(h / 0.14) + Math.round((h * 0.55) / 0.14));
@@ -1955,2 +2045,3 @@ export const GBBAU = (() => {
       const R = Math.min(hw, hd);
+      K.phase(1, { asche: 2, scheit: 2, glut: 2, stamm: 2, scheitend: 2 }); // garten-aufbau: bed and ring; the rest
       K.pipe('kies', 'z', [0, 0, 0.02], 0.04, R, { cap: true, seg: 28 });
@@ -1986,2 +2077,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Kies 8/16, 5 cm', Math.PI * R * R);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Sitzklötze (Stammabschnitte 40 cm)', ns, 'Stück');
@@ -1993,2 +2085,3 @@ export const GBBAU = (() => {
         cy = -hd + r + 0.1;
+      K.phase(1, { wasser: 2 }); // garten-aufbau: the tub; its water comes last
       K.pipe('moebel', 'z', [cx, cy, h / 2 + 0.03], h, r, { cap: true, seg: 28 });
@@ -1998,2 +2091,3 @@ export const GBBAU = (() => {
       // the stove beside the tub: fed from outside, two pipes carry the water through it; its flue with a rain cap
+      K.phase(2); // garten-aufbau: stove, flue and steps
       const sx = cx + r + 0.32;
@@ -2015,2 +2109,3 @@ export const GBBAU = (() => {
       const liter = Math.PI * (r - 0.07) ** 2 * (h - 0.2) * 1000;
+      K.phase(1); // garten-aufbau
       K.fl(
@@ -2021,2 +2116,3 @@ export const GBBAU = (() => {
       );
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Außenofen aus Edelstahl mit Ofenrohr', 1, 'Stück');
@@ -2026,2 +2122,3 @@ export const GBBAU = (() => {
     } else if (T0.id === 'sitzplatz') {
+      K.phase(1, { moebel: 2, ton: 2, blatthell: 2 }); // garten-aufbau: the gravel bed; then table and benches
       K.box('kies', -hw, hw, -hd, hd, 0, 0.035, 'x', { cast: false });
@@ -2033,2 +2130,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Einfassung aus Randsteinen oder Stahlband', 2 * (o.w + o.d), 'm');
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Tisch und zwei Bänke aus Bohlen', 1, 'Satz');
@@ -2037,2 +2135,3 @@ export const GBBAU = (() => {
       const zt = Math.min(1.9, h - 0.25);
+      K.phase(1, { fassH: 2, moebel: 2, stahl: 3, sack: 3 }); // garten-aufbau: the posts; screen and grate; the shower
       for (const [x, y] of [
@@ -2058,4 +2157,6 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [9, 9], h, 4);
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Latten', [8, 2.2], o.w, Math.round((zt - 0.25) / 0.11));
       K.holz('Garten', 'Latten', [8, 2.2], o.d, Math.round((zt - 0.25) / 0.11));
+      K.phase(3); // garten-aufbau
       K.fl('Garten', 'Solardusche (Sack oder Tank 20–35 l), Brausearm', 1, 'Satz');
@@ -2072,2 +2173,3 @@ export const GBBAU = (() => {
     let extra = null;
+    K.phase(8); // garten-aufbau: furnishing
     if (T0.kind !== 'klein' && o.innen && o.innen !== 'leer' && INNEN[o.innen]) extra = INNEN[o.innen](K, o, B) || null;
```
