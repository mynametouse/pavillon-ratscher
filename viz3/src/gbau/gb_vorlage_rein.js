// ===================== E2.5 eigene Vorlagen 1: the saved "fertige Ecke" as pure data (GBVORLAGEREIN, no three) =====================
// A corner the user saves is a group of parts (GBAU.state items { typ, x, y, az, o }, without id) kept in the shape of the
// catalogue's VORLAGEN (gbau/gb_katalog.js): { name, text, az, items: [[ typ, gx, gy, daz, o ]] } with the first part as the
// anchor – its position and heading the group's (x, y, az); the front edge (local +y) points towards az − 90°, as for the
// catalogue's groups. Back: the parts at any (x, y) – the same turn as GB3D.rotOf / toSite (gb_3d.js L1291–1295) as plain
// 2D maths, on the 10 cm grid, like GBAU.vorItems (gb_modus.js) without GB3D. Plus the cleaning (name 1–40, text ≤ 120,
// az 0–359 in 1° steps, 1–40 parts, only types of GBKAT.typ, within 30 m of the anchor) and the list of up to eight own
// corners, ids 'e1'…'e8'. File draft: { art: 'pavillon-ratscher-ecke', v: 1, ts, ecke } (the pattern of gg_datei.js).
import { GBKAT } from './gb_katalog.js';
export const GBVORLAGEREIN = (() => {
  const MAX = 8,
    N_TEILE = 40,
    REICH = 30,
    SLOTS = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8'],
    n360 = a => ((a % 360) + 360) % 360,
    az1 = a => n360(Math.round(a)), // a heading in 1° steps, 0–359 (GBLAGE.azRund(a, 1) in the drawing)
    r1 = v => Math.round(v * 10) / 10 || 0, // the 10 cm grid (GBAU.add, GBLAGE.rund); -0 as 0
    rad = a => (a * Math.PI) / 180;
  // the turn as GB3D.rotOf / toSite (gb_3d.js L1291–1295): local +x points towards az, local +y (the front) towards az − 90°
  const zuOrt = (x, y, az, gx, gy) => {
    const c = Math.sin(rad(az)),
      s = Math.cos(rad(az));
    return [x + gx * c - gy * s, y + gx * s + gy * c];
  };
  const ausOrt = (x, y, az, px, py) => {
    const c = Math.sin(rad(az)),
      s = Math.cos(rad(az)),
      dx = px - x,
      dy = py - y;
    return [dx * c + dy * s, -dx * s + dy * c];
  };
  // the parts of the structure at (x, y) with the front towards az − 90° – GBAU.vorItems without GB3D; the parts have no id
  const teile = (V, x, y, az) =>
    (V.items || []).map(([typ, gx, gy, daz, o]) => {
      const [px, py] = zuOrt(x, y, az, gx, gy);
      return { typ, x: r1(px), y: r1(py), az: n360(az + (daz || 0)), o: Object.assign({}, o || {}) };
    });
  // the cleaning of a corner: what does not fit is cut, what is not a type of the catalogue is left out
  function reinige(V, name, text) {
    if (!V) return null;
    const items = (V.items || [])
      .filter(
        e =>
          Array.isArray(e) &&
          typeof e[0] === 'string' &&
          GBKAT.typ(e[0]) &&
          [e[1], e[2], e[3]].every(Number.isFinite) &&
          Math.abs(e[1]) <= REICH &&
          Math.abs(e[2]) <= REICH
      )
      .slice(0, N_TEILE)
      .map(e => [e[0], r1(e[1]), r1(e[2]), az1(e[3] || 0), Object.assign({}, e[4] || {})]);
    if (!items.length) return null;
    return {
      name:
        String(V.name || name || 'Ecke')
          .trim()
          .slice(0, 40) || 'Ecke',
      text: String(V.text || text || '')
        .trim()
        .slice(0, 120),
      az: az1(V.az !== undefined && V.az !== null && Number.isFinite(V.az) ? V.az : 0),
      items,
    };
  }
  // the parts → the structure: the first part is the anchor (its position and heading), the other parts in local coordinates
  function vorlage(P, name, text) {
    const T = (P || []).filter(t => t && typeof t.typ === 'string' && [t.x, t.y, t.az].every(Number.isFinite));
    if (!T.length) return null;
    const ax = r1(T[0].x),
      ay = r1(T[0].y),
      az = az1(T[0].az),
      items = T.map(t => {
        const [gx, gy] = ausOrt(ax, ay, az, t.x, t.y);
        return [t.typ, r1(gx), r1(gy), az1(t.az - az), Object.assign({}, t.o || {})];
      });
    return reinige({ name, text, az, items });
  }
  // the list of the own corners: up to eight, ids 'e1'…'e8' – a new corner takes the first free slot
  const platz = L => SLOTS.find(k => !(L || {})[k]) || null;
  function anlegen(L, ecke) {
    const V = reinige(ecke),
      k = platz(L);
    if (!V || !k) return null;
    return Object.assign({}, L, { [k]: Object.assign({ id: k }, V) });
  }
  function ersetzen(L, id, ecke) {
    if (!SLOTS.includes(id) || !(L || {})[id]) return null;
    const V = reinige(ecke);
    if (!V) return null;
    return Object.assign({}, L, { [id]: Object.assign({ id }, V) });
  }
  function loeschen(L, id) {
    const M = L || {};
    if (!SLOTS.includes(id) || !M[id]) return M;
    const N = Object.assign({}, M);
    delete N[id];
    return N;
  }
  // the file's object for one corner (the later file draft) and back
  function paket(ecke, ts) {
    const V = reinige(ecke);
    if (!V) return null;
    return { art: 'pavillon-ratscher-ecke', v: 1, ts: ts === undefined ? Date.now() : ts, ecke: V };
  }
  function lies(text) {
    try {
      const p = JSON.parse(text);
      if (!p || p.art !== 'pavillon-ratscher-ecke' || p.v !== 1) return { ok: false, grund: 'falsche Art' };
      const V = reinige(p.ecke);
      return V ? { ok: true, ecke: V } : { ok: false, grund: 'keine gültige Ecke' };
    } catch (e) {
      return { ok: false, grund: 'kein JSON' };
    }
  }
  return {
    MAX,
    N_TEILE,
    REICH,
    SLOTS,
    platz,
    anlegen,
    ersetzen,
    loeschen,
    teile,
    vorlage,
    reinige,
    zuOrt,
    ausOrt,
    paket,
    lies,
  };
})();
