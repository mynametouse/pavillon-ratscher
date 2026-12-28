// probe: the doors of step 3 (…/planer/probe/karte_tueren.html) – a house with a corner on a slope, a neighbour's wall against it, a rose at its wall, a garage, a shed. Invented; no
// service is asked.
//   ?hang=0   on level ground
// window.PROBE: { karte, funde, paket, fertig: the packet „Weiter“ has handed over, gebaut(packet, id): the doors the 3D house has, lies, noch(packet): the step once more }
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { FUNDE } from '../../src/grund/baeume/funde.js';
import { MUSTERKARTE } from '../../src/grund/baeume/musterkarte.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const Q = new URLSearchParams(location.search),
  ort = { lat: 50.98, lon: 11.33, bundesland: 'TH', land: 'DE' },
  R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  WINKEL = [[-8, 2], [2, 2], [2, 6], [7, 6], [7, 13], [-8, 13]], // prettier-ignore
  NACHBAR = R(-17, 3, -8, 13),
  // the ground falls to the south, a metre in five
  gelaende = { x0: -40, y0: -40, schritt: 4, nx: 21, ny: 21, z: Array.from({ length: 441 }, (_, i) => (Q.get('hang') === '0' ? 0 : Math.floor(i / 21) * 0.8)) }, // prettier-ignore
  paket = GRUND.lies({
    v: 1, id: 'probe-tueren', name: 'Türen', ort, grenze: R(-8, -22, 14, 19), gelaende,
    bestand: [
      { typ: 'haus', id: 'haus', funktion: 'wohnhaus', quelle: 'basemap', grundriss: WINKEL, dach: 'sattel', az: 90, traufe: 4.4, first: 8.2 },
      { typ: 'haus', id: 'garage', funktion: 'garage', quelle: 'basemap', grundriss: R(9, 9, 13, 16), dach: 'flach', traufe: 2.6, first: 2.6 },
      { typ: 'haus', id: 'huette', funktion: 'schuppen', quelle: 'hand', sicher: 1, grundriss: R(6, -18, 10, -15), dach: 'pult', az: 90, traufe: 2.1, first: 2.6 },
    ],
    umgebung: { radius: 40, haeuser: [{ grundriss: NACHBAR, traufe: 4.6, first: 8.4, dach: 'sattel', az: 0 }], wege: [{ art: 'strasse', linie: [[-40, 23], [40, 23]], breite: 6 }], baeume: [] },
  }).paket, // prettier-ignore
  // what the photo shows besides: a tree, a rose at the wall
  PFLANZEN = [
    { typ: 'baum', sicher: 0.8, x: 8, y: -4, krone: 5, hoehe: 7 },
    { typ: 'strauch', sicher: 0.9, x: -1, y: 1.6, krone: 1, hoehe: 1.5 },
  ],
  feld = document.body.appendChild(document.createElement('main')),
  seite = document.body.appendChild(document.createElement('aside'));
document.body.style.cssText = 'display:flex;overflow:hidden';
feld.style.cssText = 'flex:1;min-width:0;position:relative';
seite.style.cssText = 'flex:none;width:320px;height:100%';
function luftbild(m = 0.2) {
  const n = 60 / m,
    data = new Uint8ClampedArray(n * n * 4),
    F = [...paket.bestand, ...paket.umgebung.haeuser].filter(d => d.grundriss).map(d => d.grundriss);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, y] = [-30 + (i + 0.5) * m, 30 - (j + 0.5) * m],
        z = ((i * 7919 + j * 104729) % 23) - 11,
        c = Math.abs(y - 23) < 3 ? [120, 120, 124] : F.some(P => GBFORM.drin(P, x, y)) ? [150, 84, 66] : [92, 122, 74];
      data.set([...c.map(v => v + z), 255], (j * n + i) * 4);
    }
  return { data: { width: n, height: n, data }, x0: -30, y0: 30, mProPx: m };
}
const karte = MUSTERKARTE.baue(feld, { ort, bild: luftbild() }),
  PROBE = (window.PROBE = {
    karte,
    paket,
    fertig: null,
    lies: GRUND.lies,
    gebaut(p, id) {
      const d = p.bestand.find(q => q.id === id);
      return BAUHAUS.netz(d, { hoehe: GRUND.hoehe(p), land: BAULOOK.land(p.ort), paket: p, fein: true }).daten.tueren;
    },
    noch(p) {
      if (PROBE.funde) PROBE.funde.weg();
      PROBE.funde = FUNDE.baue(seite, karte, p, { finde: () => PFLANZEN, fertig: q => (PROBE.fertig = q) });
      return PROBE.funde.gesucht;
    },
  });
await PROBE.noch(paket);
window.PROBE_FERTIG = true;
