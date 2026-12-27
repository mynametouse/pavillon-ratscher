# Paket A: Ort suchen, Luftbild, Grenze

Ordner `viz3/src/grund/karte/`, Seite `…/planer/neu.html` (`viz3/planer/start.js`, `stil.css`). Tests: `viz3/test/unit/planer_karte.test.mjs` (Rechnen), `viz3/test/planer_karte.py` (Bedienung, mit den erfundenen Antworten aus `planer_karte_muster.py`),
`viz3/test/planer_karte_dienste.py` (echte Dienste, nur auf GitHub und nur auf `planer/karte`). Probe-Seite: `…/planer/probe/karte.html` fragt jedes Land einmal nach einem öffentlichen Park (`?nur=TH,BY`, `?ohne=HE`).

## Aufruf

```js
const karte = KARTE.baue(el, { ort: [11.03, 50.98], zoom: 18 }); // el braucht position und Größe
karte.schicht({ male(ctx, karte, t) {}, maus({ typ, px, e }, karte) { return verbraucht; } }); // → { neu(), weg() }; die letzte Schicht bekommt die Maus zuerst
await karte.bild({ ort, kasten: [w, s, o, n], mProPx: 0.2, infrarot: false }); // Luftbild als Pixel, Meter um ort, erste Zeile Nord; null: kein Infrarot dort
const sammler = FLUR.sammler(), grenze = GRENZE.baue(karte, { sammler });
grenze.paket({ id, name, bundesland, quellen }); // → { paket, fehler, hinweise }, Ursprung in der Mitte der Grenze
```

`…/planer/neu.html#ort=52.4036,13.0386,18` öffnet dort. Was nach der Grenze kommt, hängt in `viz3/planer/weiter.js`. In Tests: `window.PLANER`, `karte.fertig()` (nichts mehr unterwegs).

## Aufbau

| Datei | Was |
|---|---|
| `karte.js` | `KARTE`: Kacheln auf einer Leinwand, ziehen, zoomen, fliegen, Maßstab, Quellen, Ausfallhinweis |
| `luftbild.js` | `LUFTBILD.LAND`: ein Eintrag je Land (WMS, Ebene, Infrarot, Vermerk, Lizenz); Grundkarte; `bild()` |
| `laender.js`, `laender_form.js` | `LAND.bei(lon, lat, km)`: welches Land, an der Grenze beide. Umrisse grob (Natural Earth, gemeinfrei), geschrieben von `viz3/extra/planer-karte/laender.mjs` |
| `suche.js` | `SUCHE`: Koordinaten in vielen Schreibweisen, sonst Nominatim. `SUCHE.dienst = ''` schaltet den Dienst ab, eine andere Adresse tauscht ihn |
| `flurstuecke.js` | `FLUR.LAND`: ein Eintrag je Land (WFS); liest GML und GeoJSON; `sammler` fragt Kästen von 240 m, jeden einmal |
| `umriss.js` | `UMRISS`: rein; einrasten, vereinigen, Kreuzungen, Verlauf |
| `grenze.js` | `GRENZE`: anklicken und zeichnen. Der Ursprung der Meter gehört zu jedem Schritt im Verlauf |

## Was die Dienste antworten

Gefragt am 27.12.2026 mit Chromium auf GitHub, je ein öffentlicher Park.

| Land | Luftbild | Infrarot | Flurstücke |
|---|---|---|---|
| BW, BE, BB, NI, RP | ja | – | ja |
| MV, SL, SN, TH | ja | ja (MV 40 cm) | ja |
| BY | ja | ja | gibt Bayern nicht frei |
| HB | keine Antwort | – | ja |
| HH, NW, ST, SH | keine Antwort | – | keine Antwort |
| HE | nicht gefragt | nicht gefragt | nicht gefragt |

- „Keine Antwort“: 25 s ohne Reaktion. Dieselben fünf Länder waren auch für ein zweites Abrufwerkzeug nicht erreichbar. **Vermutung:** Sie sperren Rechenzentren. Die Adressen stammen aus Verzeichnissen (OSM-Layer-Index, GeoBasis_Loader) und sind bis zu einem Aufruf von einem Anschluss zu Hause ungeprüft.
- Hessen: `robots.txt` schließt automatische Abrufe aus, deshalb fragt kein Test dort. Im Browser des Nutzers wird der Dienst ganz normal benutzt.
- Grundkarte: basemap.de (BKG, CC BY 4.0), bis Zoom 19, erst y, dann x. Sie liegt unter jedem Luftbild und bleibt, wenn eines ausfällt.
- **Esri World Imagery ist absichtlich nicht dabei:** Die [Kurzfassung der Bedingungen](https://www.esri.com/content/dam/arcgisonline/docs/tou_summary.pdf) verlangt Esri-Software oder ein Abo; eine Erlaubnis zum Abzeichnen eigener Grenzen fand sich nicht. Den vollen Vertrag hat niemand gelesen.
- Lizenznamen in MV und TH (CC BY 4.0 oder dl-de/by-2-0) und HE nennen verschiedene Quellen verschieden. Vor einer Werbung für den Planer noch einmal bei den Ländern nachlesen.
- Nominatim: [Regeln](https://operations.osmfoundation.org/policies/nominatim/) – nur bei Enter, höchstens eine Anfrage je Sekunde, Antworten merken, Quelle zeigen, abschaltbar. `SUCHE.wo` schickt nur drei Nachkommastellen (rund 100 m).

## Fallen

- **Jede Lage hat ihre eigenen Plätze in der Warteschlange.** Mit gemeinsamen Plätzen blockiert ein Luftbilddienst, der nie antwortet, auch die Grundkarte.
- Kacheln sind `<img>` ohne `crossOrigin`: Die Leinwand der Karte lässt sich nicht auslesen. Pixel gibt es nur über `karte.bild()` (`fetch`, braucht CORS).
- WMS 1.3.0 mit `EPSG:3857`: Reihenfolge x, y. `STYLES` braucht so viele Einträge wie `LAYERS` (Bremen hat zwei).
- WFS: Manche Länder wollen das Koordinatensystem als `urn:…` hinter dem Kasten, manche als `EPSG:…` (`srs`). Berlin bekommt den Kasten in Grad.
- Saarland schreibt ein geteiltes Flurstück als mehrere Objekte mit demselben Kennzeichen; `FLUR.lies` legt sie zusammen.
- Ein Park hat schnell 700 Ecken: Kreuzungen werden je Punktliste einmal gerechnet.
- Der Testserver verbietet fremde Adressen: `b.new_context(bypass_csp=True)` und `planer_karte_muster.route(ctx)`. Eine Kachel, die nie antwortet, hält in Playwright auch `wait_until='load'` auf.

## Offen

Hausnummern und Straßennamen über dem Luftbild · Aufnahmedatum · Bayerns Parzellarkarte (nur ein Bild) zum Abzeichnen · der Test von einem Anschluss zu Hause.
