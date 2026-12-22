# Fenster, Türen und Dachüberstand an den Häusern von heute (Echt bauen, Thema `umbau`)

Falko, 22.12.2026: „Umbauten in jeglicher Form“ an den echten Gebäuden. Bis dahin waren sie feste Hüllen. Umgestellt sind **Waschhaus** und **Bungalow**: Ihre Wände sind Daten, die Hülle
entsteht aus den Öffnungen. Oberste Regel: Ohne Änderung im Entwurf ist alles, wie es war.

| Datei | Aufgabe |
|---|---|
| `garden/huelle.js` (HUELLE) | Wände als Daten; `baue(key, stand, dach, roh)` lässt die alten Teile aus den verschmolzenen Netzen weg (Index über dieselben Punkte) und baut geänderte Wände neu; `offen(key, z)` blendet aus, was höher reicht |
| `gbau/gb_huelle_rein.js` (GBHREIN) | Regeln: 25 cm zur Ecke, 15 cm zwischen Öffnungen, Rähm bleibt ganz, nichts Festes davor; Sturz C24 überschlagen |
| `gbau/gb_huelle.js` (GBHUELLE) | wendet den Entwurf an, Materialliste, Anschluss an `gb_passung.js` (Anbauten sehen die neuen Öffnungen) |
| `gbau/gb_huelle_werk.js` (GBHWERK) | Rat, Mengen, Preis, Stunden (angenommen) |
| `gbau/gb_huelle_plan.js` (GBHPLAN) | Werkplan je Öffnung: abstützen, Stiele, Sturz, erst dann außen aufschneiden, Stützen lösen, einsetzen, anschließen |
| `gg/gg_huelle.js` (GGHUELLE) | „Fenster und Türen“ in den Eigenschaften, Durchgang im Abschnitt „Anbau“ |
| `gg/gg_huelle_schau.js` (GGHUSCHAU) | „Zuschauen“ beim Umbau auf der Bühne von `gg_schau.js` |

**Format im Entwurf:** `GBAU.state.best.oeff[key] = { zu: [Öffnung von heute …], neu: [{ id, w, art, a, b, s, h, von?, band? }], dach?: { Wand: Meter } }`. Alte Pläne ohne `oeff` gelten weiter.

**Zusatz zum Vertrag `WERKPLAN`:** Teile mit `da: true` stehen schon vor dem ersten Schritt (mit `hilf` werden sie weggenommen, sonst bleiben sie); `fest: true` ist nur Auflager und wird nicht
gezeichnet. `plan.feld` nennt das Stück Wand, das die Teile des Plans füllen, `plan.ort` die Lage des Rahmens.

**Ein weiteres Haus umstellen:** `HUELLE.haus()` anlegen, jede Wand mit `H.wand()`, Schichten mit `H.lw/H.trap/H.flaeche`, Kollision mit `H.lwc`, Rahmen und Tür mit `H.kleid/H.tuer`, Dach mit
`H.dach`. Prüfstein ist der erste Test in `test/unit/garten_huelle.test.mjs`: jedes Netz, jede Kollision, jeder Boden und jede Tür genau wie vorher.

**Angenommen:** Ständer alle 62,5 cm, Hölzer 6 × 6 cm, Preise und Zeiten. Nichts davon ist eine Statik; bei tragenden Wänden schicken die Texte zum Zimmermann.

**Tests:** `test/unit/garten_huelle.test.mjs`, `test/garten_huelle.py` (Teile `wasch`, `bung`, `schau`), Liste `viz3/extra/eb-umbau/tests.txt`.

- **OFFEN:** Ganz neue Türen finden heute an keinem der beiden Häuser Platz, weil Möbel davorstehen oder die Wand zu niedrig ist (nur versetzen und ändern geht). Abhilfe: Möbel im Modell versetzbar machen.
- **OFFEN:** Holzhaus und Werkstatt sind noch feste Hüllen.
- **OFFEN:** Dachüberstand kürzen hat noch keinen eigenen Werkplan, nur Menge und Preis.
- **OFFEN:** Beim Zuschauen bleiben die Möbel stehen: Am Westfenster des Bungalows steht eine Stütze im Sofa, und am Sturz arbeiten die Leute von außen, weil innen kein Platz ist. Der Text sagt „Zuerst das Sofa wegräumen“.
- **OFFEN:** Beim Zuschauen fehlen Gardinen, Läden und Blumenkästen des alten Fensters von Anfang an; neue Fenster bekommen keine Gardinen.
- **OFFEN:** „Selbst bauen“ und „Bauheft“ für einen Umbau (`GGHUSCHAU.L(id)` liefert ihnen, was sie brauchen).
