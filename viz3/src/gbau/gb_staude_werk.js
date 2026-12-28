// ===================== natur-stauden 7: one order for a kind of plant (GBSTAUDEWERK, pure) =====================
// What the garden needs of a kind on a day: its three variants near (two finenesses), its three pictures for the distance, and those cells of the big
// picture its models use that were not handed out yet. Runs in the worker lazy/stauden.js – nothing of it holds up a frame –, or, where there is no
// worker, piece by piece on the page.
//   GBSTAUDEWERK.mach({ nr, art, tag, w, h, ob, nah })   → { nr, art, tag, leer } | { …, zellen, modelle, karten }
//   GBSTAUDEWERK.mach({ nur: [cells] })                  → { zellen } only pictures
//   GBSTAUDEWERK.last(r)                                 the buffers of an answer (to hand over instead of copying)
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { GBSTAUDEBAU as SB } from './gb_staude_bau.js';
import { GBSTAUDEKARTE as SK } from './gb_staude_karte.js';
export const GBSTAUDEWERK = (() => {
  const { ATLAS } = K,
    RAND = 8;
  // a cell with its clear rim, cut out of the big picture: colour, and normals in half the size
  function stueck(name) {
    const c = ATLAS.zelle(name),
      x = c.x - RAND,
      y = c.y - RAND,
      w = c.w + 2 * RAND,
      h = c.h + 2 * RAND,
      N = ATLAS.n,
      px = new Uint8Array(w * h * 4),
      nx = new Uint8Array((w >> 1) * (h >> 1) * 4);
    for (let j = 0; j < h; j++) px.set(ATLAS.px.subarray(((y + j) * N + x) * 4, ((y + j) * N + x + w) * 4), j * w * 4);
    for (let j = 0; j < h >> 1; j++) {
      const o = (((y >> 1) + j) * (N >> 1) + (x >> 1)) * 4;
      nx.set(ATLAS.nx.subarray(o, o + (w >> 1) * 4), j * (w >> 1) * 4);
    }
    return { name, x, y, w, h, px, nx };
  }
  const GAB = new Set();
  function mach(o) {
    // only pictures: the cells a cut stalk needs (GBSTAUDE.stiel)
    if (o.nur) {
      const zellen = o.nur.filter(z => !GAB.has(z));
      for (const z of zellen) {
        ATLAS.male(z);
        GAB.add(z);
      }
      return { nr: o.nr, zellen: zellen.map(stueck) };
    }
    const A = SB.ARTEN[SB.kennt(o.art)],
      r = { nr: o.nr, art: o.art, tag: o.tag, leer: true };
    if (!A) return r;
    r.modelle = [];
    r.zellen = [];
    const namen = new Set(),
      M = [];
    for (let v = 0; v < 3; v++)
      for (const fein of [1, 0.45]) {
        const m = SB.modell(o.art, v, o, fein);
        if (!m) continue;
        if (fein === 1) M[v] = m;
        m.zellen.forEach(z => namen.add(z));
        r.modelle.push(Object.assign({ v, fein }, m));
      }
    if (!r.modelle.length) return r;
    r.leer = false;
    for (const z of namen) {
      ATLAS.male(z);
      if (GAB.has(z)) continue;
      GAB.add(z);
      r.zellen.push(stueck(z));
    }
    if (o.w) {
      // every variant from the side and from above
      const [mx, my] = A.rahmen;
      r.karten = [];
      for (let v = 0; v < 3; v++)
        for (const q of [
          { w: o.w, h: o.h },
          { w: o.ob, h: o.ob, oben: true },
        ]) {
          if (q.oben && !o.bunt && v !== 1) continue; // one look from above for all, unless their flowers differ in colour
          const m = M[v] || M.find(Boolean);
          r.karten.push(
            Object.assign({ v, oben: !!q.oben, w: q.w, h: q.h }, SK.bild(m, Object.assign({ mx, my, halm: o.halm }, q)))
          );
        }
    }
    return r;
  }
  function last(r) {
    const L = [];
    for (const z of r.zellen || []) L.push(z.px.buffer, z.nx.buffer);
    for (const m of r.modelle || []) for (const k of ['pos', 'nor', 'uv', 'far', 'zus', 'idx']) L.push(m[k].buffer);
    for (const k of r.karten || []) L.push(k.px.buffer, k.nx.buffer);
    return [...new Set(L)];
  }
  return { mach, last, vergiss: () => GAB.clear() };
})();
