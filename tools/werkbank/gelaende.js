// Workbench page of the theme „gelaende“: GEL.zeig([[typ, o, x, y, az] …], von, nach, fov) – the things on the meadow, one look;
// GEL.schritt(typ, o, n, …) – the state after step n of its work plan; GEL.info() – triangles, parts
import { WB } from './buehne.js';
import { TEILE } from './teile.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
import { GBGEL } from '../../viz3/src/gbau/gb_gelaende.js';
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
// the state after step n (0-based) of the work plan: what was set and not taken away again
async function schritt(typ, op, n, von, nach, fov = 34, o = {}) {
  weg();
  const B = GBBAU.build(typ, op),
    W = B.werk(),
    steht = new Set();
  W.schritte.slice(0, n + 1).forEach(s => {
    for (const t of s.setzt || []) steht.add(t);
    for (const t of s.nimmt || []) steht.delete(t);
  });
  const parts = W.teile.filter(t => steht.has(t.id)).flatMap(t => t.p),
    G = TEILE.gruppe(parts, B.o);
  WB.scene.add(G);
  da.push(G);
  await TEILE.warten();
  WB.sonne(0, 0, o.sr || 6);
  WB.blick(von, nach, fov);
  WB.bild();
  return { titel: W.schritte[n].titel, was: W.schritte[n].was, n: W.schritte.length };
}
// a contact sheet of the states of a work plan
async function bogen(typ, op, von, nach, fov, spalten = 4, wahl = null) {
  weg();
  const B = GBBAU.build(typ, op),
    W = B.werk(),
    N = wahl || W.schritte.map((_, i) => i),
    G = N.map(n => {
      const steht = new Set();
      W.schritte.slice(0, n + 1).forEach(s => {
        for (const t of s.setzt || []) steht.add(t);
        for (const t of s.nimmt || []) steht.delete(t);
      });
      const g = TEILE.gruppe(W.teile.filter(t => steht.has(t.id)).flatMap(t => t.p), B.o);
      g.visible = false;
      WB.scene.add(g);
      da.push(g);
      return g;
    });
  await TEILE.warten();
  WB.sonne(0, 0, 6);
  WB.tafel(
    N.map((n, i) => ({
      vor: () => G.forEach((g, j) => (g.visible = j === i)),
      von,
      nach,
      fov,
      text: n + 1 + ' ' + W.schritte[n].titel,
    })),
    spalten
  );
  return W.schritte.map(s => s.titel);
}
window.GEL = { zeig, schritt, bogen, weg, GBGEL, GBBAU };
window.FERTIG = true;
