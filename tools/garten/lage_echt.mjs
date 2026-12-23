// The garden of today at its real place (?lage=echt, what everybody sees since 22.12.2026), as the generator of the garden ideas reads it, in the drawing's
// coordinates – put together from the app's own modules (core/gartenrahmen.js, garden/site_lage.js, garden/stream_geo.js, the paths of garden/env.js) and the
// fixture of the drawing (what stands by a house goes along with it). No measured data of its own. gg/gg_ideen.js lies0() reads the same in the browser.
//   node tools/garten/lage_echt.mjs --aus DATEI  takes over what the page itself read (the browser test natur_gaerten writes out/natur_gaerten/lage_im_browser.json)
//                                                → viz3/test/unit/fixtures/garten_site_echt.json, with every small thing where it really stands
//   node tools/garten/lage_echt.mjs --pruefe     says whether houses, doors, border, brook and trees of the fixture are still where the modules have them (else exit code 1)
//   node tools/garten/lage_echt.mjs              writes it without a browser: the small things only where the nearest house takes them
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const V = new URL('../../viz3/', import.meta.url),
  lies = p => fs.readFileSync(new URL(p, V), 'utf8'),
  ZIEL = fileURLToPath(new URL('test/unit/fixtures/garten_site_echt.json', V));
globalThis.location = { search: '?lage=echt' };
globalThis.window = globalThis.window || {};
(0, eval)(lies('site.js'));
const { LAGE } = await import(new URL('src/core/gartenrahmen.js', V)),
  { SITELAGE } = await import(new URL('src/garden/site_lage.js', V)),
  { STREAM } = await import(new URL('src/garden/stream_geo.js', V)),
  ALT = JSON.parse(lies('test/unit/fixtures/garten_site0.json')),
  SI = window.SITE;
const r2 = v => Math.round(v * 100) / 100,
  R = p => p.map(r2),
  Z = p => LAGE.zurueck(p[0], p[1]),
  achse = LAGE.az(0);
// how each building of the drawing comes to its real place
const T = {
  garage: p => p,
  werkstatt: p => [p[0] + SITELAGE.werkstatt[0], p[1] + SITELAGE.werkstatt[1]],
};
for (const k of ['bungalow', 'greenhouse', 'holzhaus', 'washhouse', 'carport']) {
  const a = SITELAGE.alt.bld[k],
    b = SITELAGE.bld[k],
    c = Z(b.c),
    d = ((b.az - achse - a.az) * Math.PI) / 180;
  T[k] = p => {
    const x = p[0] - a.c[0],
      y = p[1] - a.c[1];
    return [c[0] + x * Math.cos(d) + y * Math.sin(d), c[1] - x * Math.sin(d) + y * Math.cos(d)];
  };
}
const segD = (p, a, b) => {
    const e = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1)));
    return Math.hypot(p[0] - a[0] - t * e[0], p[1] - a[1] - t * e[1]);
  },
  randD = (p, P) => Math.min(...P.map((a, i) => segD(p, a, P[(i + 1) % P.length]))),
  drin = (p, P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (
        P[i][1] > p[1] !== P[j][1] > p[1] &&
        p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
      )
        c = !c;
    return c;
  };
const bd = SI.garden.map(R),
  xs = bd.map(p => p[0]),
  ys = bd.map(p => p[1]),
  nah = (p, m) =>
    p[0] > Math.min(...xs) - m &&
    p[0] < Math.max(...xs) + m &&
    p[1] > Math.min(...ys) - m &&
    p[1] < Math.max(...ys) + m;
// the building a thing or a young tree stands by goes along
const beiHaus = (p, bis) => {
  let m = null;
  for (const b of ALT.buildings) {
    const d = b.key === 'garage' ? 1e9 : drin(p, b.foot) ? 0 : randD(p, b.foot);
    if (!m || d < m.d) m = { d, k: b.key };
  }
  return m.d < bis ? m.k : null;
};
const things = [];
for (const t of ALT.things) {
  const c = [(t[0] + t[1]) / 2, (t[2] + t[3]) / 2],
    k = beiHaus(c, 4);
  if (!k) continue;
  const q = T[k](c),
    hx = (t[1] - t[0]) / 2,
    hy = (t[3] - t[2]) / 2;
  if (drin(q, bd)) things.push([r2(q[0] - hx), r2(q[0] + hx), r2(q[1] - hy), r2(q[1] + hy), t[4]]);
}
const quelle = lies('src/garden/env.js').match(/const PATHS_ECHT = \(\) => (\[[\s\S]*?\n\]);/)[1],
  paths = new Function('STREAM', 'echt', 'return ' + quelle)(STREAM, p => p).map((L, i) =>
    L.map((p, j) => R(i === 0 && j === 0 ? Z(p) : p))
  ),
  B = STREAM.BR,
  U = STREAM.U,
  N = STREAM.N,
  line = [],
  lane = [],
  terr = Z(STREAM.wpt(STREAM.TERR.t, STREAM.TERR.o));
for (let t = STREAM.tLim[0]; t <= STREAM.tLim[1]; t += 1) {
  const p = R(Z(STREAM.wpt(t, STREAM.cOff(t))));
  if (nah(p, 25)) line.push(p);
}
for (let t = -20; t <= 60; t += 10) {
  const p = R(Z(STREAM.pathPt(t)));
  if (nah(p, 40)) lane.push(p);
}
const S = {
  v: 1,
  phase: 0,
  nord: Math.round((LAGE.nord - achse) * 1e3) / 1e3, // how the drawing lies to the sun (GPSUN.nord while the ideas are worked out)
  boundary: bd,
  buildings: ALT.buildings.map(b => ({ ...b, foot: b.foot.map(p => R(T[b.key](p))) })),
  reserve: ALT.reserve,
  paths,
  pathW: ALT.pathW,
  bridge: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => R(Z([B.c[0] + U[0] * B.w * i + N[0] * B.l * j, B.c[1] + U[1] * B.w * i + N[1] * B.l * j]))),
  bach: { line, w: 2 * STREAM.WT, ditch: STREAM.WT, wet: 6 },
  trees: SI.trees
    .filter(t => drin(t, bd) || randD(t, bd) < 8)
    .map(t => [t[0], t[1], t[2], t[3], t[4] || null, t[5] == null ? null : t[5]]),
  young: ALT.young.map(t => {
    const q = t[1] < 0 ? T.holzhaus(t) : t; // (those by the wooden hut)
    return [r2(q[0]), r2(q[1]), t[2]];
  }),
  things,
  doors: ALT.doors.map(d => {
    const f = T[d.key.startsWith('bungalow') ? 'bungalow' : d.key],
      a = R(f([d.x, d.y])),
      b = R(f([d.ax, d.ay]));
    return { ...d, x: a[0], y: a[1], ax: b[0], ay: b[1] };
  }),
  gate: R(Z(STREAM.bridgeGardenEnd)),
  lane,
  neigh: (SI.neigh || []).map(L => L.map(p => R(Z(p)))),
  fences: SITELAGE.zaun ? [SITELAGE.zaun.map(p => R(Z(p)))] : [],
  orte: [
    { k: 'bachplatz', name: 'Sitzplatz am Bach', x: r2(terr[0]), y: r2(terr[1]), r: 1.8 },
    { k: 'feuer', name: 'alte Feuerstelle', x: -4.1, y: 10.4, r: 0.9 },
  ],
};
// what the page itself reads knows more: every small thing where it stands (viz3/test/natur_gaerten.py writes it down: out/natur_gaerten/lage_im_browser.json)
const rund = o =>
    Array.isArray(o)
      ? o.map(rund)
      : o && typeof o === 'object'
        ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rund(v)]))
        : typeof o === 'number'
          ? r2(o)
          : o,
  aus = process.argv.indexOf('--aus');
if (process.argv.includes('--pruefe')) {
  const da = JSON.parse(fs.readFileSync(ZIEL, 'utf8')),
    weg = [],
    gleich = (was, a, b) => {
      const A = [a].flat(9).filter(v => typeof v === 'number'),
        C = [b].flat(9).filter(v => typeof v === 'number');
      if (A.length !== C.length || A.some((v, i) => Math.abs(v - C[i]) > 0.06)) weg.push(was);
    };
  gleich('Himmelsrichtung', da.nord, S.nord);
  gleich('Grenze', da.boundary, S.boundary);
  gleich('Tor', da.gate, S.gate);
  gleich('Bach', da.bach.line, S.bach.line);
  gleich(
    'Bäume',
    da.trees.map(t => t.slice(0, 3)),
    S.trees.map(t => t.slice(0, 3))
  );
  for (const b of S.buildings) {
    const m = P => [0, 1].map(k => P.reduce((q, p) => q + p[k], 0) / P.length),
      c = m(b.foot);
    if (!da.buildings.some(e => e.key === b.key && Math.hypot(m(e.foot)[0] - c[0], m(e.foot)[1] - c[1]) < 0.06))
      weg.push(b.name);
  }
  for (const d of S.doors) {
    const e = da.doors.find(q => q.key === d.key);
    if (!e || Math.hypot(e.ax - d.ax, e.ay - d.ay) > 0.06) weg.push('Tür ' + d.key);
  }
  console.log(
    weg.length
      ? 'die echte Lage hat sich geändert (' + weg.join(', ') + '): natur_gaerten laufen lassen, dann --aus'
      : 'unverändert'
  );
  process.exit(weg.length ? 1 : 0);
}
const neu =
  JSON.stringify(aus > 0 ? { ...rund(JSON.parse(fs.readFileSync(process.argv[aus + 1], 'utf8'))), nord: S.nord } : S) +
  '\n';
fs.writeFileSync(ZIEL, neu);
console.log(ZIEL, JSON.parse(neu).things.length + ' Dinge');
