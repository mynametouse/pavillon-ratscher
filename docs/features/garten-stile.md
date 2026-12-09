# Garten gestalten – Stile, Varianten, Alter (feat/garten-stile, Stufe F)

Falko, 3.12.2026 („alle Vorschläge“): „**Stile** statt neun Reihen Schalter (Lärche natur, Schwedenrot, Schwarz geflämmt …;
‚Mehr einstellen‘ öffnet den Rest). **Varianten:** sechs Fassungen des gewählten Baus als Bilder.“ Dazu aus Vorschlag 5: „**Alter**
einstellbar (neu – vergraut – bemoost)“. Auftrag: `docs/plans/auftraege/garten-stile.md`; Rahmen und Vertrag:
`docs/features/garten-gestalten.md`.

## Bedienung

- **Stil** – in den Eigenschaften eines geplanten Hauses oder offenen Baus, direkt nach dem Abschnitt des Baus: neun Kacheln, jede mit
  einem kleinen Haus in den Farben des Stils (Wand, Kanten, Dach – das Dach so, wie es in diesem Stil würde: Satteldach, Pultdach,
  flach). Ein Klick stellt den Stil ein – **ein** Schritt von „Rückgängig“ (Strg+Z). Die Kachel des Stils, den der Bau hat, ist
  markiert, darüber steht sein Name. Ein frisch gesetzter Bau zeigt „wie im Katalog“ (wenn sein Katalog-Aussehen keinem Stil
  entspricht); wer danach von Hand etwas ändert (Farbe, Deckung …), sieht „eigener Stil“ und keine Kachel markiert. Größe und Lage
  gehören nicht zum Stil.
- Ein Klick auf den Stil, den der Bau schon hat, ändert nichts (kein leerer Schritt im Verlauf).

## Die Stile (`viz3/src/gbau/gb_stile.js`, `GBSTILE`, rein)

Jeder Stil ist eine Menge der Optionen, die der Katalog (`GBKAT`) für den Typ wirklich hat – nie ein Wert, den es dort nicht gibt.

| Stil | Farbe | Fassade | Deckung (die erste, die zur Neigung passt) | sonst |
|---|---|---|---|---|
| Lärche natur | Lärche natur | Boden-Deckel senkrecht | Gründach (bis 15°) · Bitumenschindeln · Blech | – |
| Schwedenrot | Schwedenrot (weiße Kanten) | Boden-Deckel senkrecht | Dachpappe | Brettertür |
| Schwarz geflämmt | Schwarz geflämmt | Stülpschalung waagerecht | Stehfalzblech · Dachpappe | Tür mit Glas |
| Weiß skandinavisch | Weiß | Stülpschalung | Dachpappe | Tür mit Glas |
| Grau modern | Silbergrau | Boden-Deckel | Blech · Gründach · Pappe | Satteldach → Pultdach (10°), Tür mit Glas, Fensterband (bodentief bleibt) |
| Schiefer und Holz | Honig lasiert | Stülpschalung | Stehfalzblech (schiefergrau) | Brettertür |
| Bauerngarten | Tannengrün (weiße Kanten) | Stülpschalung | Bitumenschindeln · Pappe | Brettertür |
| Waldhütte | Silbergrau (verwittert) | Blockbohlen | Dachpappe | Brettertür, kleine Fenster (Band/bodentief → eins) |
| Landhaus ocker | Ocker (weiße Kanten) | Stülpschalung | Dachziegel (ab 22°) · Pappe | Tür mit Glas |

Regeln, die ein Zimmermann einhält (Logik-Prüfung „könnte es so sein?“):

- Die Deckung passt zur Neigung (`DECKUNG` min/max): kein Gründach über 15°, Schindeln erst ab 15°, Ziegel ab 22° – sonst die nächste
  in der Liste des Stils. Der Berater warnt deshalb nie wegen eines Stils.
- Eine Doppeltür bleibt eine Doppeltür (der Stil wählt nur Glas oder Bretter); vorn zu schmal für zwei Flügel, macht der Katalog
  eine einfache daraus.
- Eine andere Dachform nur, wo der Stil sie verlangt (Grau modern: kein Satteldach) und der Typ sie erlaubt; die Neigung ist dann die
  übliche des Katalogs.
- **Glashäuser** (Gewächshaus, Orangerie) behalten Glaswände und Glasdach: ein Stil färbt nur den Rahmen (angeboten: Lärche natur,
  Schwarz geflämmt, Weiß skandinavisch, Grau modern, Bauerngarten).
- Ein Stil wird nur angeboten, wo seine Kern-Optionen frei sind (die Sauna hat feste Stülpschalung – keine Waldhütte; Schiefer und
  Holz braucht ein Dach – keine Pergola), und nie zwei Stile mit gleichem Ergebnis (die Pergola kennt nur die Farbe).
- Kleine Dinge, Flächen, Hecken und Zäune haben keine Stile (alles fest außer Größe und Lage).
- Aus dem Katalog sind schon Stile: das Pultdach-Haus ist „Schwarz geflämmt“, der Kubus „Grau modern“, die Sauna mit Ruheveranda
  „Lärche natur“, das Gewächshaus „Weiß skandinavisch“, die Orangerie „Bauerngarten“.

Schnittstelle: `GBSTILE.fuer(typ)` → Liste · `GBSTILE.anwenden(it, stil)` → die Optionen (so, wie `GBKAT.opts` sie behält) ·
`GBSTILE.erkenne(it)` → Stil oder `null` · `GBSTILE.katalog(it)` (Katalog-Aussehen) · `GBSTILE.muster(it, stil)` / `GBSTILE.bild(m)`
(das kleine Haus als SVG).

## Aufbau

| Datei | Inhalt |
|---|---|
| `viz3/src/gbau/gb_stile.js` | `GBSTILE` – die Stile als Daten, angeboten / angewendet / erkannt; rein, ohne Browser getestet |
| `viz3/src/gg/gg_stile.js` | `GGSTILE` – der Abschnitt „Stil“ der Eigenschaften (`GG.eigenschaften.teil`, order 12, über `window.GGQ`); ein Klick = ein `GBAU.setze` = ein Schritt; ohne Rahmen `GGSTILE.anwenden(id, stil)`, `GGSTILE.erkenne(id)`, `GGSTILE.stand(id)` |
| `viz3/shell/css/gg_stile.css` | die Kacheln (Klassen `gg-stile-*`, Farben des Rahmens: `--gg-sel`, `--gg-feld`) |
| `viz3/test/unit/garten_stile.test.mjs` | jeder Stil gültig für jeden Typ, dem er angeboten wird (17 Ausgangslagen je Typ und Stil), Deckung passt zur Neigung, anwenden ↔ erkennen, zweimal anwenden ändert nichts, Hand-Änderung = kein Stil, echte Kombinationen |
| `viz3/test/garten_stile.py` | mit echter Maus und Tasten im Arbeitsplatz (`?gg=1`); Bilder in `out/garten_stile/` |

Nichts läuft vor dem Modus: das Modul meldet nur seinen Abschnitt an. Kosten: die Kacheln rechnen beim Zeichnen der Eigenschaften
neun Mal `GBKAT.opts` (unter 1 ms); keine Geometrie, kein Material, kein Shader.

## Für den Lead

1. **Zeilen** (Union-Merge, nur angehängt): `viz3/src/modules.txt` – Block `# feat/garten-stile` nach `gg/gg_ansicht.js` (vor dem
   Rahmen): `gbau/gb_stile.js`, `gg/gg_stile.js`. `viz3/shell/parts.txt` – `css/gg_stile.css` nach `css/gartenbau.css`.
2. **Neue `window`-Namen:** `GBSTILE`, `GGSTILE`. Kein Speicher-Schlüssel (die Stile stehen in den Optionen jedes Baus, also in
   `pav-gbau-v1`).
3. **Der Abschnitt sitzt nach dem ganzen Abschnitt „bau“** (order 10 enthält Kopf, Aktionen, Zeilen, „Mehr einstellen“, Kosten und
   Hinweise), also unter den Hinweisen des Beraters. Gedacht war „direkt unter dem Kopf“. Vorschlag: den Abschnitt „bau“ in zwei Teile
   schneiden – Kopf, Fakten, Aktionen (order 10) und der Rest (order 14) – und, sobald es Stile gibt, **Dach, Fassade, Farbe unter
   „Mehr einstellen“** (die Stile ersetzen genau diese drei Reihen; Größe, Drehen und „Dazu“ bleiben oben). Fertiger Diff für
   `viz3/src/gg/gg_eigenschaften.js`:

   ```diff
   -  const OBEN = ['gr', 'drehen', 'dach', 'wand', 'farbe', 'dazu'],
   -    MEHR = ['masse', 'first', 'neig', 'deck', 'tuer', 'tuerpos', 'fenster', 'veranda', 'fund', 'lage'];
   -  GG.eigenschaften.teil({
   -    id: 'bau',
   -    order: 10,
   -    fuer: s => s.art === 'bau',
   -    html(s) {
   -      const it = GBAU.state.items.find(q => q.id === s.id);
   -      if (!it) return '';
   -      const R = GBAU.selParts(it),
   -        rows = new Map(R.rows),
   -        row = k => rows.get(k) || '',
   -        mehr = MEHR.map(row).join('');
   -      return (
   -        kopf(R.B.facts.name, R.T.gruppe) +
   -        row('fakten') +
   -        `<div class="gg-akt">…</div>` +
   -        OBEN.map(row).join('') +
   -        (mehr
   -          ? `<details class="gg-mehr"${E.mehr ? ' open' : ''}><summary>Mehr einstellen</summary>${mehr}</details>`
   -          : '') +
   -        row('kosten') +
   -        row('warn')
   -      );
   -    },
   -    klick(t, s, e) { … },
   -    eingabe(t, s, e) { … },
   -  });
   +  // garten-stile: with the styles right under the head (section 'stile', order 12) roof, cladding and colour move under „Mehr einstellen“
   +  const stile = it => !!(window.GBSTILE && GBSTILE.fuer(it.typ).length),
   +    OBEN = it => (stile(it) ? ['gr', 'drehen', 'dazu'] : ['gr', 'drehen', 'dach', 'wand', 'farbe', 'dazu']),
   +    MEHR = it => (stile(it) ? ['dach', 'wand', 'farbe'] : []).concat(['masse', 'first', 'neig', 'deck', 'tuer', 'tuerpos', 'fenster', 'veranda', 'fund', 'lage']);
   +  const teile = s => {
   +    const it = GBAU.state.items.find(q => q.id === s.id);
   +    if (!it) return null;
   +    const R = GBAU.selParts(it),
   +      rows = new Map(R.rows);
   +    return { it, R, row: k => rows.get(k) || '' };
   +  };
   +  const bauKlick = (t, s, e) => {
   +    const b = t.closest('button');
   +    if (b && b.dataset.view) return void GG.ansicht({ plan: 'plan', '3d': 'vogel', walk: 'fuss' }[b.dataset.view]);
   +    GBAU.onClick(e);
   +  };
   +  GG.eigenschaften.teil({
   +    id: 'bau',
   +    order: 10,
   +    fuer: s => s.art === 'bau',
   +    html(s) {
   +      const P = teile(s);
   +      if (!P) return '';
   +      return kopf(P.R.B.facts.name, P.R.T.gruppe) + P.row('fakten') + `<div class="gg-akt">…</div>`;
   +    },
   +    klick: bauKlick,
   +    eingabe: (t, s, e) => GBAU.onChange(e),
   +  });
   +  GG.eigenschaften.teil({
   +    id: 'bau-mehr',
   +    order: 14,
   +    fuer: s => s.art === 'bau',
   +    html(s) {
   +      const P = teile(s);
   +      if (!P) return '';
   +      const mehr = MEHR(P.it).map(P.row).join('');
   +      return (
   +        OBEN(P.it).map(P.row).join('') +
   +        (mehr ? `<details class="gg-mehr"${E.mehr ? ' open' : ''}><summary>Mehr einstellen</summary>${mehr}</details>` : '') +
   +        P.row('kosten') +
   +        P.row('warn')
   +      );
   +    },
   +    klick: bauKlick,
   +    eingabe: (t, s, e) => GBAU.onChange(e),
   +  });
   ```

   (`…` = die bisherige Zeile der Aktionen unverändert.) Mit dem Schnitt braucht `garten_rahmen.py` vor dem Klick auf
   `[data-set=farbe]` / `[data-set=dach]` ein offenes „Mehr einstellen“ (`garten_stile.py` öffnet es schon selbst, wenn nötig), und der
   Rahmen könnte `#ggeig .gg-teil[data-teil=bau-mehr]` ohne Trennlinie zeichnen.
4. **Wünsche an den Katalog** (nicht nötig, nur schöner): eine Deckung „Schiefer“ (Thüringer Schiefer, dunkel blaugrau) – heute nimmt
   „Schiefer und Holz“ das graue Stehfalzblech; eine Farbe „Nussbraun“ für die Waldhütte (heute verwittertes Silbergrau);
   Holzschindeln für „Lärche natur“ auf steilen Dächern (heute grüne Bitumenschindeln); Fensterläden für „Bauerngarten“.
   „Landhaus ocker“ bringt auf steilen Dächern Ziegel – der Berater gibt dazu seinen Hinweis (schweres Dach), keine Warnung.

## Tests

- `node --test viz3/test/unit/garten_stile.test.mjs` (in `tools/check.sh`).
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_stile` (bei GitHub: `viz3/extra/garten-stile/tests.txt`).

## Stand

- Stufe 1 (Stile mit Kacheln in den Eigenschaften, ein Schritt im Verlauf): fertig.
- Stufe 2 (Varianten als Bilder) und Stufe 3 (Alter): in Arbeit.
