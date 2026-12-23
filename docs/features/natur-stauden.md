# natur-stauden: Blumen, Stauden, Kräuter, Gräser aus der Nähe echt

Falko, 22.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Zweig `feat/natur-stauden`.

## Für andere Helfer: was man benutzen kann

**Geschnittene Stiele** (Vase, Strauß, Korb, Ernte) – `GBSTAUDE.stiel(art, k, { l })` → `{ geo, mat, l, blueten }`

- `art`: `lavendel katzenminze salbei sonnenhut_rot sonnenhut_gelb margerite aster rose fetthenne rittersporn frauenmantel storchschnabel chinaschilf reitgras lampenputzer federgras`
  (Liste zur Laufzeit: `GBSTAUDE.STIELE`; unbekannt → `null`). `k`: Zufallszahl, jeder Stiel ein wenig anders, bei Rosen, Astern, Rittersporn auch die Farbe. `l`: Länge in m (ohne Angabe die übliche).
- `geo` steht mit dem Schnitt bei 0, wächst nach oben (three: y), 10 bis 140 Dreiecke, `mat` ist das gemeinsame Material aller nahen Stauden (kein neues Programm, kein neues Bild). Mehrere Stiele
  mit `BufferGeometryUtils.mergeGeometries` zu einem Netz zusammenlegen: ein Zeichenaufruf je Strauß.
- `blueten`: offene Blüten `{ x, y, z, n, r, art }` im Rahmen der Geometrie (für Insekten), auch als `geo.userData.blueten`.
- Schatten: `mesh.castShadow = true; mesh.customDepthMaterial = GBSTAUDE.tiefe(false)`.
- Rechnen ohne Bild (Tests): `GBSTAUDEBAU.stiel(art, k, l)`.

**Ganze Pflanzen** irgendwo hinstellen: wie bisher `K.pflanze(art, c, h, k)` in `gb_bau.js` oder ein Teil `{ t: 'gruen', liste: [{ art, x, y, z, h, k }] }`. Ohne Bauplan:
`const g = GBSTAUDE.geo([{ art, c: [x, y, z], s: 1, k: 7 }], GBKARTEN.doy())`, `const m = GBSTAUDE.netz(new THREE.Mesh(g, GBSTAUDE.material()))`, in die Szene, `GBSTAUDE.dazu(m)` (beim Wegnehmen `GBSTAUDE.weg(m)`).

**Blüten für Insekten:** jedes Netz mit Stauden trägt `geometry.userData.blueten = [{ x, y, z, n: [nx, ny, nz], r, art }]` in seinem Rahmen (three-Achsen, Meter), nur offene Blüten, höchstens 24 je Pflanze. Die Liste
füllt sich, sobald die Modelle da sind (Bruchteil einer Sekunde nach dem Setzen), und folgt dem Boden.

## Was neu ist

(folgt mit dem Abschluss)
