// natur-sinn: a whole planned garden walked through without a browser – can one get everywhere, does every way lead somewhere and stay out of walls and water,
// is the door free, does anything stand in anything else, is the fire far enough from what burns, does the bench look at a wall? Built on the program's own
// data (GBBAU.build, GBFORM, GBREGELN, GGDATEN); it looks for what the planner's advisers do not say. Finding: { k, lv, text, wo: [x, y], mass }
const de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
  { hypot, sin, cos, PI, max, min, abs, floor, ceil } = Math;
export const drehe = (x, y, az, lx, ly) => {
  const a = (az * PI) / 180,
    c = sin(a),
    s = cos(a);
  return [x + lx * c - ly * s, y + lx * s + ly * c];
};
const rechteck = (x, y, az, x0, x1, y0, y1) =>
  [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ].map(([a, b]) => drehe(x, y, az, a, b));
const segD = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l = ux * ux + uy * uy,
    t = l ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
  return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
};
const inP = (p, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (
      P[i][1] > p[1] !== P[j][1] > p[1] &&
      p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
    )
      c = !c;
  return c;
};
const linD = (p, L) => {
  let d = 1e9;
  for (let i = 1; i < L.length; i++) d = min(d, segD(p, L[i - 1], L[i]));
  return d;
};
// from a place to an outline: 0 inside
const polD = (p, P) => (inP(p, P) ? 0 : min(linD(p, P), segD(p, P[P.length - 1], P[0])));
// how deep two convex outlines lie in each other (0: apart)
const tief = (A, B) => {
  let t = 1e9;
  for (const P of [A, B])
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-9) continue;
      const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l],
        f = Q => {
          let u = 1e9,
            v = -1e9;
          for (const q of Q) {
            const w = q[0] * n[0] + q[1] * n[1];
            u = min(u, w);
            v = max(v, w);
          }
          return [u, v];
        },
        [a0, a1] = f(A),
        [b0, b1] = f(B),
        o = min(a1 - b0, b1 - a0);
      if (o <= 0) return 0;
      t = min(t, o);
    }
  return t;
};
const mitteP = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
const FLACH = /^(weg|platz|rasen|wiese|beet|huegel)-|^(weg|beet|teppich|sitzplatz)$/, // one walks on it, things stand on it
  WASSER = /^(teich|bachlauf|quell)/,
  HECKE = /^(hecke|zaun|mauer|totholz|weidenzaun|benjes)/,
  FEUER =
    /lagerfeuer|feuerschale|feuerkorb|kesselfeuer|steingrill|dreibein|schwedenfeuer|pizzaofen|^grill$|^feuerstelle$|^backofen$/,
  STOFF = /haengematte|haengesessel|haengetuch|sonnensegel|tipi|strohsofa|sonnenliege|liegestuhl/;
// ---------------------------------------------------------------- the garden as outlines ----------------------------------------------------------------
// M: { GBBAU, GBFORM, GBKAT, GGDATEN, GBREGELN }
export function lage(G, site, M) {
  const { GBBAU, GBFORM, GBKAT, GGDATEN } = M,
    L = { bau: [], ding: [], weg: [], platz: [], wasser: [], beet: [], tuer: [], hecke: [] };
  G.items.forEach((it, i) => {
    const o = it.o || {},
      r = (x0, x1, y0, y1) => rechteck(it.x, it.y, it.az, x0, x1, y0, y1),
      // (a free form is its outline: nothing to build for that)
      frei = o.f && /-frei$/.test(it.typ);
    if (it.typ === 'ding') {
      for (const m of o.moebel || []) {
        const d = GGDATEN.byId.get(m.d);
        if (!d) continue;
        const [x, y] = drehe(it.x, it.y, it.az, m.x || 0, m.y || 0),
          az = it.az + (m.az ?? 90) - 90;
        L.ding.push({
          d,
          i,
          x,
          y,
          az,
          z: m.z || 0,
          st: it.st,
          P: rechteck(x, y, az, -d.mass[0] / 2, d.mass[0] / 2, -d.mass[2] / 2, d.mass[2] / 2),
        });
      }
      return;
    }
    const B = frei ? { facts: { name: (GBKAT.typ(it.typ) || {}).name }, doors: [] } : GBBAU.build(it.typ, o),
      P = frei ? GBFORM.welt(it, GBFORM.umriss(o.f, { q: 0.3 })).map(p => [p[0], p[1]]) : M.GBREGELN.grundriss(it, B),
      e = { it, i, B, P, typ: it.typ, name: B.facts.name || it.typ, st: it.st };
    if (/^weg/.test(it.typ) && o.belag === 'gras') return; // (short grass, one walks and stands on it)
    if (/^weg/.test(it.typ)) {
      const f = o.f || {
        p: [
          [-(o.w || 4) / 2, 0],
          [(o.w || 4) / 2, 0],
        ],
        b: o.b || o.d || 1,
      };
      L.weg.push({
        ...e,
        L: GBFORM.kurve(f.p, false, 0.3).map(p => drehe(it.x, it.y, it.az, p[0], p[1])),
        b: f.b || 1,
      });
    } else if (WASSER.test(it.typ)) L.wasser.push(e);
    else if (/^(platz|rasen|huegel)-|^sitzplatz$/.test(it.typ)) L.platz.push(e);
    else if (/^(beet|wiese)-|^beet$|hochbeet|fruehbeet/.test(it.typ)) L.beet.push(e);
    else if (HECKE.test(it.typ)) L.hecke.push(e);
    else {
      e.cols = (B.cols || [])
        .filter(c => typeof c[5] !== 'object' && c[4] < 1.7 && c[5] > 0.3)
        .map(c => ({ P: r(c[0], c[1], c[2], c[3]), z0: c[4], z1: c[5] }));
      L.bau.push(e);
    }
    for (const d of B.doors || []) {
      const m = d.x + (d.dir * d.w) / 2;
      L.tuer.push({
        name: e.name,
        i,
        key: d.key,
        tor: d.tor,
        vor: drehe(it.x, it.y, it.az, m, d.y + 0.75),
        P: r(m - 0.42, m + 0.42, d.y + 0.12, d.y + 1.05),
        an: drehe(it.x, it.y, it.az, m, d.y),
      });
    }
  });
  return L;
}
// ---------------------------------------------------------------- the findings ----------------------------------------------------------------
export function pruefeGarten(G, site, M) {
  const L = lage(G, site, M),
    F = [],
    r1 = p => p.map(v => Math.round(v * 10) / 10),
    add = (k, lv, text, wo, mass = 0) => F.push({ k, lv, text, wo: r1(wo), mass }),
    n = q => q.name || (q.d && q.d.name),
    steht = q => q.z < 0.06 && !q.d.wand && !q.d.decke && !q.d.rasen && q.d.mass[1] > 0.12,
    haus = (site && site.buildings) || [],
    stamm = ((site && site.trees) || []).filter(t => t[2] > 0.6),
    feuer = [
      ...L.ding
        .filter(q => FEUER.test(q.d.id))
        .map(q => ({ name: q.d.name, x: q.x, y: q.y, i: q.i, gross: !/dreibein/.test(q.d.id) })),
      ...L.bau
        .filter(e => FEUER.test(e.typ))
        .map(e => ({ name: e.name, x: e.it.x, y: e.it.y, i: e.i, gross: e.typ !== 'grill' })),
    ];
  // ---- things in things ----
  const S = L.ding.filter(steht);
  for (let a = 0; a < S.length; a++) {
    for (let b = a + 1; b < S.length; b++) {
      const t = tief(S[a].P, S[b].P);
      // (chairs are pushed under a table: only their middles must stay apart)
      const tisch = /tisch|tafel/.test(S[a].d.id + S[b].d.id),
        weit = hypot(S[a].x - S[b].x, S[a].y - S[b].y),
        zus = S[a].i === S[b].i;
      if (t > (tisch ? 0.3 : zus ? 0.12 : 0.06) || (weit < 0.12 && !zus))
        add(
          'ineinander',
          t > 0.18 && !tisch ? 1 : 2,
          `${n(S[a])} und ${n(S[b])} stecken ${de(t * 100, 0)} cm ineinander`,
          [S[a].x, S[a].y],
          t
        );
    }
    for (const e of L.bau)
      for (const c of e.cols || []) {
        if (c.z0 > S[a].d.mass[1] - 0.05) continue;
        const t = tief(S[a].P, c.P);
        if (t > 0.06) {
          add('ineinander', t > 0.15 ? 1 : 2, `${n(S[a])} steckt ${de(t * 100, 0)} cm in ${n(e)}`, [S[a].x, S[a].y], t);
          break;
        }
      }
    for (const h of haus)
      if (polD([S[a].x, S[a].y], h.foot) < 0.02)
        add('ineinander', 1, `${n(S[a])} steht in ${h.name}`, [S[a].x, S[a].y], 1);
    for (const t of stamm)
      // (a bench round a tree has the trunk in its middle, 60 cm are free there)
      if (
        polD([t[0], t[1]], S[a].P) < 0.12 &&
        !(S[a].d.id === 'baumbank' && hypot(t[0] - S[a].x, t[1] - S[a].y) < 0.15)
      )
        add('ineinander', 1, `${n(S[a])} steht im Stamm (${t[4] || 'Baum'})`, [S[a].x, S[a].y], 1);
    for (const w of L.wasser)
      if (inP([S[a].x, S[a].y], w.P) && !/schwimm|seerose|steg|tritt/.test(S[a].d.id))
        add('wasser', 1, `${n(S[a])} steht im Wasser (${n(w)})`, [S[a].x, S[a].y], 1);
    for (const h of L.hecke)
      if (polD([S[a].x, S[a].y], h.P) < 0.02) add('ineinander', 1, `${n(S[a])} steht in ${n(h)}`, [S[a].x, S[a].y], 1);
    for (const h of L.beet)
      if (
        /^beet/.test(h.typ) &&
        polD([S[a].x, S[a].y], h.P) < 0.001 &&
        min(...h.P.map((p, i) => segD([S[a].x, S[a].y], p, h.P[(i + 1) % h.P.length]))) > 0.35 &&
        !/laterne|licht|leucht|vogel|insekt|figur|kugel|stele|topf|tipi/.test(S[a].d.id)
      )
        add('ineinander', 2, `${n(S[a])} steht mitten in ${n(h)}`, [S[a].x, S[a].y], 0.35);
  }
  // ---- ways ----
  const ziele = [
    ...L.platz.map(e => e.P),
    ...L.bau.map(e => e.P),
    ...haus.map(h => h.foot),
    ...L.wasser.map(e => e.P),
    ...L.beet.filter(e => /hochbeet|fruehbeet/.test(e.typ)).map(e => e.P),
    ...L.hecke.map(e => e.P), // (an opening in a hedge is where a way may end)
    ...((site && site.klein) || [])
      .filter(k => /terrasse|tisch|bank|feuerstelle|pflanztisch|trittsteine/.test(k.key))
      .map(k => k.P),
  ];
  for (const w of L.weg) {
    const enden = [];
    for (const p of [w.L[0], w.L[w.L.length - 1]]) {
      let d = min(...ziele.map(P => polD(p, P)), 1e9);
      for (const v of L.weg) if (v !== w) d = min(d, linD(p, v.L) - v.b / 2);
      for (const v of (site && site.paths) || []) d = min(d, linD(p, v) - 0.3);
      for (const q of L.ding) if (steht(q)) d = min(d, polD(p, q.P));
      for (const q of (site && site.doors) || []) d = min(d, hypot(p[0] - q.x, p[1] - q.y));
      if (site && site.gate) d = min(d, hypot(p[0] - site.gate[0], p[1] - site.gate[1]) - 1);
      for (const q of G.pflanzen || []) d = min(d, hypot(p[0] - q.x, p[1] - q.y) - 0.6);
      if (d > 1.2) enden.push([d, p]);
    }
    // (a corner on its own: its way comes from the garden, one end lies open)
    if (!site) enden.length = 0;
    for (const [d, p] of enden)
      add('weg-ende', d > 2 ? 1 : 2, `Der Weg endet im Nichts, bis zum nächsten Ziel fehlen ${de(d)} m`, p, d);
    // through walls, water, trunks, things
    const S2 = [];
    for (let i = 0; i < w.L.length; i++) {
      const p = w.L[i],
        rand = i > 2 && i < w.L.length - 3;
      for (const h of haus) if (inP(p, h.foot) && rand) S2.push(['weg-wand', 1, `Ein Weg läuft durch ${h.name}`, p]);
      for (const e of L.bau)
        for (const c of e.cols || [])
          if (rand && polD(p, c.P) < 0.05 && c.z0 < 0.4) S2.push(['weg-wand', 1, `Ein Weg läuft durch ${n(e)}`, p]);
      for (const e of L.wasser)
        if (inP(p, e.P) && rand) S2.push(['weg-wasser', 1, `Ein Weg läuft durch ${n(e)}, ohne Steg`, p]);
      for (const e of L.hecke) if (inP(p, e.P) && rand) S2.push(['weg-wand', 1, `Ein Weg läuft durch ${n(e)}`, p]);
      for (const t of stamm)
        if (hypot(p[0] - t[0], p[1] - t[1]) < w.b / 2 - 0.05)
          S2.push([
            'weg-baum',
            hypot(p[0] - t[0], p[1] - t[1]) < 0.25 ? 1 : 2,
            `Ein Stamm (${t[4] || 'Baum'}) steht im Weg`,
            [t[0], t[1]],
          ]);
      for (const q of L.ding) {
        if (!steht(q)) continue;
        const d = polD(p, q.P);
        // (what is left to walk on: from the way's far edge to the thing)
        if (d + w.b / 2 < 0.5)
          S2.push([
            'im-weg',
            d + w.b / 2 < 0.35 ? 1 : 2,
            `${n(q)} steht im Weg, es bleiben ${de((d + w.b / 2) * 100, 0)} cm`,
            [q.x, q.y],
          ]);
      }
      for (const q of G.pflanzen || [])
        if (hypot(p[0] - q.x, p[1] - q.y) < min(0.35, w.b / 2 - 0.05))
          S2.push(['im-weg', 2, `Eine Pflanze (${q.id}) steht im Weg`, [q.x, q.y]]);
    }
    const da = new Set();
    for (const s of S2)
      if (!da.has(s[2].replace(/\d+ cm/, ''))) {
        da.add(s[2].replace(/\d+ cm/, ''));
        add(...s);
      }
  }
  // ---- doors: free before them, and a way there ----
  for (const t of L.tuer) {
    if (t.key && /innen|schrank|klappe/.test(t.key)) continue;
    for (const q of S)
      if (tief(q.P, t.P) > 0.05) add('tuer', 1, `${n(q)} steht vor der Tür von ${t.name}`, [q.x, q.y], 1);
    for (const e of L.bau)
      if (e.i !== t.i)
        for (const c of e.cols || [])
          if (tief(c.P, t.P) > 0.05) {
            add('tuer', 1, `${n(e)} steht vor der Tür von ${t.name}`, t.vor, 1);
            break;
          }
    for (const e of [...L.hecke, ...L.wasser])
      if (inP(t.vor, e.P)) add('tuer', 1, `${n(e)} liegt vor der Tür von ${t.name}`, t.vor, 1);
    for (const h of haus)
      if (inP(t.vor, h.foot)) add('tuer', 1, `Die Tür von ${t.name} geht gegen ${h.name} auf`, t.vor, 1);
    let d = min(...L.platz.map(e => polD(t.vor, e.P)), 1e9);
    for (const v of L.weg) d = min(d, linD(t.vor, v.L) - v.b / 2);
    for (const v of (site && site.paths) || []) d = min(d, linD(t.vor, v) - 0.3);
    if (site && d > 1.6)
      add('tuer-weg', d > 4 ? 2 : 3, `Zur Tür von ${t.name} führt kein Weg, ${de(d)} m Gras dazwischen`, t.vor, d);
  }
  for (const t of (site && site.doors) || []) {
    for (const q of S)
      if (polD([t.ax, t.ay], q.P) < 0.45)
        add('tuer', 1, `${n(q)} steht vor der Tür von ${t.name} (heute)`, [q.x, q.y], 1);
    for (const e of [...L.bau, ...L.hecke, ...L.wasser])
      if (polD([t.ax, t.ay], e.P) < 0.3)
        add('tuer', 1, `${n(e)} steht vor der Tür von ${t.name} (heute)`, [t.ax, t.ay], 1);
  }
  // ---- fire ----
  for (const f of feuer) {
    const p = [f.x, f.y],
      soll = f.gross ? 3 : 2;
    for (const h of haus) {
      const d = polD(p, h.foot);
      if (d < soll) add('feuer', d < soll * 0.6 ? 1 : 2, `${f.name} brennt ${de(d)} m neben ${h.name}`, p, d);
    }
    for (const e of L.bau)
      if (e.i !== f.i && !/grill|holzlager|feuer|hirnkueche|kuechen/.test(e.typ)) {
        // (a string of lights hangs above, a bench is there to sit at the fire; a roof, a sail, a wall of wood catches sparks)
        const s = /lichterkette/.test(e.typ)
            ? 1.2
            : /bank|schaukel|sitz/.test(e.typ)
              ? 1.2
              : /kino|bogen/.test(e.typ)
                ? 2
                : soll,
          d = polD(p, e.P);
        if (d < s) add('feuer', d < s * 0.6 ? 1 : 2, `${f.name} brennt ${de(d)} m neben ${n(e)}`, p, d);
      }
    for (const e of L.hecke)
      if (/hecke|benjes|totholz|weide/.test(e.typ)) {
        const d = polD(p, e.P);
        if (d < 2) add('feuer', d < 1.2 ? 1 : 2, `${f.name} brennt ${de(d)} m neben ${n(e)}`, p, d);
      }
    for (const t of stamm)
      if (f.gross) {
        const d = hypot(t[0] - f.x, t[1] - f.y);
        if (d < t[2] * 0.75 && t[3] < 14)
          add(
            'feuer',
            d < t[2] * 0.5 ? 1 : 2,
            `${f.name} brennt unter der Krone (${t[4] || 'Baum'}, ${de(d)} m vom Stamm)`,
            p,
            d
          );
      }
    for (const q of G.pflanzen || []) {
      const P = M.DB && M.DB.byId.get(q.id);
      if (P && f.gross && M.GPMODEL.isTree(P)) {
        const R = M.GPMODEL.finalSize ? (M.GPMODEL.sizeAt(P, 15, 0.5) || {}).w / 2 || 1.5 : 1.5,
          d = hypot(q.x - f.x, q.y - f.y);
        if (d < R)
          add('feuer', d < R * 0.6 ? 1 : 2, `${f.name} brennt unter der künftigen Krone (${P.name}, ${de(d)} m)`, p, d);
      }
    }
    for (const q of L.ding) {
      const d = polD(p, q.P);
      if (q.i !== f.i && STOFF.test(q.d.id) && d < 1.5)
        add('feuer', d < 1.2 ? 1 : 2, `${q.d.name} ist ${de(d)} m neben ${f.name}`, [q.x, q.y], d);
      else if (q.i !== f.i && steht(q) && q.d.kat === 'sitzen' && f.gross && d < 0.75)
        add('feuer', d < 0.5 ? 1 : 2, `${q.d.name} steht ${de(d)} m vor ${f.name} – zu heiß zum Sitzen`, [q.x, q.y], d);
    }
  }
  // ---- seats: what one looks at ----
  const wand = [
    ...haus.map(h => ({ P: h.foot, name: h.name, h: h.h })),
    ...L.bau.filter(e => e.B.facts.geschlossen).map(e => ({ P: e.P, name: n(e), h: 2.4 })),
    ...L.hecke.filter(e => (e.it.o.h || 1.2) > 1.3).map(e => ({ P: e.P, name: n(e), h: 2 })),
  ];
  const blick = (name, x, y, az) => {
    for (const w of wand)
      for (let t = 0.6; t < 1.8; t += 0.2)
        if (inP(drehe(x, y, az, 0, t), w.P)) {
          add('blick', t < 1.2 ? 1 : 2, `Von ${name} schaut man aus ${de(t)} m gegen ${w.name}`, [x, y], t);
          return;
        }
  };
  for (const q of L.ding)
    if (q.d.kat === 'sitzen' && !/hocker|kloetz|kissen|decke|pouf/.test(q.d.id)) blick(n(q), q.x, q.y, q.az);
  for (const e of L.bau) if (/bank$/.test(e.typ)) blick(n(e), e.it.x, e.it.y, e.it.az);
  // ---- plants where nothing grows ----
  for (const q of G.pflanzen || []) {
    const p = [q.x, q.y];
    for (const e of [...L.bau, ...L.platz.filter(e => /^platz/.test(e.typ))])
      if (inP(p, e.P) && !/pergola|rosenbogen|laubengang|lichterkette|segel|tipi/.test(e.typ))
        add('pflanze', 1, `${((M.DB && M.DB.byId.get(q.id)) || {}).name || q.id} steht in ${n(e)}`, p, 1);
    for (const h of haus) if (inP(p, h.foot)) add('pflanze', 1, `${q.id} steht in ${h.name}`, p, 1);
    for (const e of L.wasser)
      if (inP(p, e.P) && !/seerose|rohrkolben|schilf|sumpf|froschl|hecht|binse|tannenwedel/.test(q.id))
        add('pflanze', 1, `${q.id} steht in ${n(e)}`, p, 1);
  }
  if (site) F.push(...begehen(G, site, M, L, S));
  if (site && M.GPSUN) F.push(...licht(G, site, M, L));
  return F;
}
// ---------------------------------------------------------------- on foot from the gate ----------------------------------------------------------------
// a raster of 20 cm; a person needs 55 cm between two things; from the gate to every seat, door, fire and way's end
function begehen(G, site, M, L, S) {
  const F = [],
    Q = 0.2,
    halb = 0.27,
    B = site.boundary,
    x0 = min(...B.map(p => p[0])) - 1,
    x1 = max(...B.map(p => p[0])) + 1,
    y0 = min(...B.map(p => p[1])) - 1,
    y1 = max(...B.map(p => p[1])) + 1,
    nx = ceil((x1 - x0) / Q),
    ny = ceil((y1 - y0) / Q),
    zu = new Uint8Array(nx * ny),
    c = (x, y) => floor((x - x0) / Q) + nx * floor((y - y0) / Q),
    sperr = (P, r) => {
      const a = min(...P.map(p => p[0])) - r,
        b = max(...P.map(p => p[0])) + r,
        d = min(...P.map(p => p[1])) - r,
        e = max(...P.map(p => p[1])) + r;
      for (let j = max(0, floor((d - y0) / Q)); j <= min(ny - 1, ceil((e - y0) / Q)); j++)
        for (let i = max(0, floor((a - x0) / Q)); i <= min(nx - 1, ceil((b - x0) / Q)); i++) {
          if (zu[i + nx * j]) continue;
          if (polD([x0 + (i + 0.5) * Q, y0 + (j + 0.5) * Q], P) < r) zu[i + nx * j] = 1;
        }
    };
  for (const h of site.buildings || []) sperr(h.foot, halb);
  for (const e of L.bau) for (const k of e.cols || []) if (k.z0 < 1.5) sperr(k.P, halb);
  for (const e of [...L.hecke, ...L.wasser]) sperr(e.P, halb * 0.6);
  for (const q of S) if (q.d.mass[1] > 0.3) sperr(q.P, halb);
  for (const t of site.trees || [])
    if (t[2] > 0.6)
      sperr(
        [
          [t[0], t[1]],
          [t[0] + 0.01, t[1]],
          [t[0], t[1] + 0.01],
        ],
        halb + 0.12
      );
  // the brook: wet ground, but for the bridge
  const nass = site.bach && Array.isArray(site.bach.wet) ? site.bach.wet : null;
  const bruecke = site.bridge && Array.isArray(site.bridge) ? site.bridge : null;
  const da = new Uint8Array(nx * ny),
    A = [];
  const s = site.gate ? c(site.gate[0], site.gate[1]) : -1;
  if (s < 0) return F;
  da[s] = 1;
  A.push(s);
  for (let i = 0; i < A.length; i++) {
    const k = A[i],
      x = k % nx;
    for (const v of [k - 1, k + 1, k - nx, k + nx]) {
      if (v < 0 || v >= nx * ny || da[v] || zu[v]) continue;
      if (abs((v % nx) - x) > 1) continue;
      da[v] = 1;
      A.push(v);
    }
  }
  void nass;
  void bruecke;
  const kommt = (x, y, r) => {
    for (let j = -r; j <= r; j += Q)
      for (let i = -r; i <= r; i += Q) if (hypot(i, j) <= r && da[c(x + i, y + j)]) return true;
    return false;
  };
  const r1 = p => p.map(v => Math.round(v * 10) / 10);
  for (const q of L.ding)
    if (q.d.kat === 'sitzen' && !q.d.klein && !kommt(q.x, q.y, max(1.1, max(q.d.mass[0], q.d.mass[2]) / 2 + 0.45)))
      F.push({
        k: 'hinkommen',
        lv: 1,
        text: `An ${q.d.name} kommt man vom Tor aus nicht heran`,
        wo: r1([q.x, q.y]),
        mass: 1,
      });
  for (const t of L.tuer)
    if (!kommt(...t.vor, 0.5))
      F.push({
        k: 'hinkommen',
        lv: 1,
        text: `An die Tür von ${t.name} kommt man vom Tor aus nicht heran`,
        wo: r1(t.vor),
        mass: 1,
      });
  for (const t of site.doors || [])
    if (!kommt(t.ax, t.ay, 0.6))
      F.push({
        k: 'hinkommen',
        lv: 1,
        text: `An die Tür von ${t.name} (heute) kommt man vom Tor aus nicht heran`,
        wo: r1([t.ax, t.ay]),
        mass: 1,
      });
  for (const e of L.platz) {
    const [x, y] = mitteP(e.P);
    if (!kommt(x, y, 1.6))
      F.push({ k: 'hinkommen', lv: 1, text: `Auf ${e.name} kommt man vom Tor aus nicht`, wo: r1([x, y]), mass: 1 });
  }
  for (const e of L.bau)
    if (/hochbeet|fruehbeet|kompost|grill|dusche|wassertank|holzlager|bank/.test(e.typ) && !kommt(e.it.x, e.it.y, 1.5))
      F.push({
        k: 'hinkommen',
        lv: 2,
        text: `An ${e.name} kommt man vom Tor aus nicht heran`,
        wo: r1([e.it.x, e.it.y]),
        mass: 1,
      });
  return F;
}
// ---------------------------------------------------------------- light ----------------------------------------------------------------
// hours of sun on a June day at a point, worked out by itself (not with the generator's map): houses throw a full shadow, crowns let a sixth of it through; the
// planned trees as they stand after twelve years. GPSUN gives the sun, site.nord the plan's turn.
export function sonne(G, site, M, L) {
  const S = [],
    n = site.nord || 0;
  for (let h = 4.5; h < 21.5; h += 0.5) {
    const s = M.GPSUN.sun(2026, 6, 15, h);
    if (s.el > 6) S.push([((s.az + n) * PI) / 180, Math.tan((s.el * PI) / 180)]);
  }
  const B = [
      ...(site.buildings || []).map(b => ({ P: b.foot, h: b.h || 3 })),
      ...L.bau.filter(e => e.B.facts.geschlossen).map(e => ({ P: e.P, h: e.B.facts.first || 2.8 })),
    ],
    T = [
      ...(site.trees || []).filter(t => t[2] > 0.6).map(t => ({ x: t[0], y: t[1], R: t[2], h: t[3] })),
      ...(G.pflanzen || []).flatMap(q => {
        const p = M.DB && M.DB.byId.get(q.id);
        if (!p || !M.GPMODEL.isTree(p)) return [];
        const g = M.GPMODEL.sizeAt(p, 12, 0.5);
        return g && g.h > 1.8 ? [{ x: q.x, y: q.y, R: g.w / 2, h: g.h, q }] : [];
      }),
    ];
  return (x, y, selbst) => {
    let std = 0;
    for (const [a, tan] of S) {
      const dx = sin(a),
        dy = cos(a);
      let l = 1;
      for (const b of B) {
        for (let i = 0; i < b.P.length && l; i++) {
          const p = b.P[i],
            q = b.P[(i + 1) % b.P.length],
            ex = q[0] - p[0],
            ey = q[1] - p[1],
            D = dx * ey - dy * ex;
          if (abs(D) < 1e-9) continue;
          const t = ((p[0] - x) * ey - (p[1] - y) * ex) / D,
            u = ((p[0] - x) * dy - (p[1] - y) * dx) / D;
          if (t > 0 && u >= 0 && u <= 1 && t * tan < b.h - 0.3) l = 0;
        }
        if (!l) break;
      }
      for (const t of T) {
        if (!l || (selbst && t.q === selbst)) continue;
        const vx = t.x - x,
          vy = t.y - y,
          v = vx * dx + vy * dy,
          q = abs(vx * dy - vy * dx);
        if (v < -t.R || q >= t.R) continue;
        // the ray's height where it is nearest to the trunk, against the crown there
        const w = Math.sqrt(1 - (q / t.R) ** 2),
          z = max(0, v) * tan + 0.3,
          rand = t.R * w * tan;
        if (z + rand > t.h * (0.62 - 0.38 * w) && z - rand < t.h * (0.62 + 0.38 * w)) l *= 0.17;
      }
      std += l * 0.5;
    }
    return std;
  };
}
// plants and beds in the wrong light
export function licht(G, site, M, L) {
  const F = [],
    s = sonne(G, site, M, L),
    r1 = p => p.map(v => Math.round(v * 10) / 10),
    // a shade planting in full sun scorches, perennials and vegetables in the shade do not flower and do not bear
    SOLL = { schatten: [0, 8], gemuese: [5, 24], rosen: [4.5, 24], praerie: [4.5, 24], kraeuter: [4.5, 24] };
  for (const e of L.beet) {
    const p = e.it.o && e.it.o.pflanzung;
    if (!p) continue;
    const [von, bis] = SOLL[p] || [3.5, 24],
      m = mitteP(e.P),
      Q = [
        m,
        ...e.P.filter((_, i) => i % max(1, floor(e.P.length / 5)) === 0).map(q => [
          (q[0] + m[0]) / 2,
          (q[1] + m[1]) / 2,
        ]),
      ],
      h = Q.reduce((a, q) => a + s(q[0], q[1]), 0) / Q.length;
    if (h < von - 0.5 || h > bis + 0.5)
      F.push({
        k: 'licht',
        lv: h < von - 2 || h > bis + 3 ? 2 : 3,
        text: `Beet „${p}“ hat ${de(h)} Stunden Sonne im Juni, es braucht ${h < von ? 'mindestens ' + de(von) : 'höchstens ' + de(bis)}`,
        wo: r1(m),
        mass: h,
      });
  }
  for (const q of G.pflanzen || []) {
    const p = M.DB && M.DB.byId.get(q.id);
    if (!p || !p.licht) continue;
    const h = s(q.x, q.y, q),
      sonnig = p.licht.includes('sonne'),
      halb = p.licht.includes('halbschatten'),
      dunkel = p.licht.includes('schatten');
    if (sonnig && !halb && h < 4)
      F.push({
        k: 'licht',
        lv: h < 2.5 ? 2 : 3,
        text: `${p.name} braucht Sonne, hier sind es ${de(h)} Stunden im Juni`,
        wo: r1([q.x, q.y]),
        mass: h,
      });
    else if (!sonnig && dunkel && h > 8.5)
      F.push({
        k: 'licht',
        lv: h > 11 ? 2 : 3,
        text: `${p.name} mag Schatten, hier sind es ${de(h)} Stunden Sonne im Juni`,
        wo: r1([q.x, q.y]),
        mass: h,
      });
  }
  return F;
}
