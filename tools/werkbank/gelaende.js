// Workbench page of the theme „gelaende“: GEL.zeig([[typ, o, x, y, az] …], von, nach, fov) – the things on the meadow, one look;
// GEL.bogen(typ, o, von, nach, fov, spalten, [steps]) – every state of its work plan on one sheet, pits as holes (the building's frame: az 90)
import { WB } from './buehne.js';
import { TEILE } from './teile.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
import { GBGEL } from '../../viz3/src/gbau/gb_gelaende.js';
import { GGLOCH } from '../../viz3/src/gg/gg_loch.js';
const LO = GGLOCH.feld(WB.mat(GGLOCH.MAT));
WB.scene.add(LO.g);
// the pits standing in a state of the plan (helpers named loch-…, gg/gg_loch.js draws them); seen: the camera
function loecher(T, von) {
  LO.leer();
  for (const t of T)
    if (/^loch-/.test(t.id)) {
      const a = t.p[0].a;
      LO.setze(t.id, { x0: a[0], x1: a[1], y0: a[2], y1: a[3], z: 0, tief: t.tief || 0.9, mulde: t.mulde });
    }
  LO.takt(von);
}
let da = [];
function weg() {
  for (const g of da) WB.scene.remove(g);
  da = [];
}
async function zeig(L, von, nach, fov = 34, o = {}) {
  weg();
  const out = [];
  for (const [typ, op, x = 0, y = 0, az = 90] of L) {
    const B = GBBAU.build(typ, op),
      parts = o.nur ? B.parts.filter(o.nur) : B.parts,
      G = TEILE.platz(TEILE.gruppe(parts, B.o), x, y, az);
    WB.scene.add(G);
    da.push(G);
    out.push({ typ, tris: G.userData.tris, parts: parts.length });
  }
  await TEILE.warten();
  WB.sonne(o.sx || 0, o.sy || 0, o.sr || 6);
  WB.blick(von, nach, fov);
  WB.bild();
  return out;
}
// a contact sheet of the states of a work plan
async function bogen(typ, op, von, nach, fov, spalten = 4, wahl = null) {
  weg();
  const B = GBBAU.build(typ, op),
    W = B.werk(),
    N = wahl || W.schritte.map((_, i) => i),
    TT = N.map(n => {
      const steht = new Set();
      W.schritte.slice(0, n + 1).forEach(s => {
        for (const t of s.nimmt || []) steht.delete(t);
        for (const t of s.setzt || []) steht.add(t);
      });
      return W.teile.filter(t => steht.has(t.id));
    }),
    G = TT.map(T => {
      const g = TEILE.gruppe(T.filter(t => !/^loch-/.test(t.id)).flatMap(t => t.p), B.o);
      g.visible = false;
      WB.scene.add(g);
      da.push(g);
      return g;
    });
  await TEILE.warten();
  WB.sonne(0, 0, 6);
  WB.tafel(
    N.map((n, i) => ({
      vor: () => {
        G.forEach((g, j) => (g.visible = j === i));
        loecher(TT[i], von);
      },
      von,
      nach,
      fov,
      text: n + 1 + ' ' + W.schritte[n].titel,
    })),
    spalten
  );
  loecher([], von);
  return W.schritte.map(s => s.titel);
}
window.GEL = { zeig, bogen, weg, GBGEL, GBBAU };
window.FERTIG = true;
