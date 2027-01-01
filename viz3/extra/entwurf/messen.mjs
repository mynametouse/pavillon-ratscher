// ===================== is a design any good? What the eye asks of a plan, in numbers (used by testfeld.mjs and by test/unit/entwurf_gross.test.mjs) =====================
//   messe(D, site, { I, arten, passt })  → one row of the table      I: ENTWMOTOR.idee(D, site) (walls, steps, costs), arten: id → the plant's entry, passt: PASST
//   urteile(M, D, site)                  → [{ k, schwer, text }]     what a good garden planner would strike out. schwer: no design may leave the house with it
//   muster(D)                            → one letter for every cell of the plot: what one sees there from above. anders(a, b): the share of them that differs between two plans of one plot
//   rundum(D, site, I)                   → { zu, offen }             how much of the border ends somewhere: at a hedge, a fence, a wall, a house (0 … 1), and the longest piece that does not (m)
//   aufWegen(D)                          → { hecke, beet }           metres of the new ways a hedge hangs over, metres of the outline of a bed that lie on one
//   engstelle(D, site, I)                → { b, p } or null          how wide the way past the house is where it is narrowest, between house, fence, hedge and what stands there
// Falko, 28.12.2026: „in großen gärten ist die ausstattung … sehr dünn“ (17:09), „alle möglichen kleineren bis größeren grundstück auch mit … höhenunterschienden“ (18:08),
// „achte und prüfe auf höchste qualität und sinnhaftigkeit auf allen ebenen“ (18:26)
import { ENTRELIEF } from '../../src/entwurf/entwurf_relief.js';
import { ENTECKEN } from '../../src/entwurf/entwurf_ecken.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  segD = (p, a, b) => {
    const [x, y] = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
    return Math.hypot(a[0] + t * x - p[0], a[1] + t * y - p[1]);
  },
  r1 = v => Math.round(v * 10) / 10,
  ZIEL = /^(terrasse|platz|kueche|spiel|hof|wasser)$/;

// what lies there: paving, gravel, wood, water, grass, meadow, vegetables, planting, hedge, a thing one sits on or uses, and whether a crown is above it
export function muster(D) {
  const R = D.L.R,
    Z = new Array(R.n).fill('.'),
    setz = (m, c) => m.forEach((v, k) => v && Z[k] !== '.' && (Z[k] = c)),
    rund = (x, y, r) => R.maske(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6)])); // prettier-ignore
  for (let k = 0; k < R.n; k++) if (D.L.innen[k] && !D.L.bau[k]) {
    const f = D.art[k] ? D.flaechen[D.art[k] - 1] : null,
      belag = f && /^(weg|terrasse|platz|hof|stell|spiel)$/.test(f.art) ? ({ kies: 'k', splitt: 'k', holz: 'z', mulch: 'm', gras: 'r' })[f.belag] || 'p' : null; // prettier-ignore
    Z[k] = belag || { bestand: 'p', wasser: 'w', rasen: 'r', wiese: 'b', obst: 'b', kueche: 'g', kies: 'k' }[f && f.art] || 's'; // prettier-ignore
  } // prettier-ignore
  for (const a of D.hecken) setz(R.linie(a.L, a.b || 0.5), 'h');
  for (const b of D.bauten || []) if (b.P) setz(R.maske(b.P), 'd');
  for (const q of [...((D.klein || {}).sachen || []), ...((D.ausbau || {}).sachen || []), ...(D.moebel || [])]) if (Number.isFinite(q.x)) setz(rund(q.x, q.y, Math.max(0.35, Math.min(q.w || 0.7, q.d || 0.7) / 2)), 'd'); // prettier-ignore
  for (const b of D.baeume) rund(b.x, b.y, Math.min(b.r || 1.5, 1.8)).forEach((v, k) => v && Z[k] !== '.' && (Z[k] = Z[k].toUpperCase())); // prettier-ignore
  return Z.join('');
}
export function anders(a, b) {
  let [n, x] = [0, 0];
  for (let k = 0; k < a.length; k++) if (a[k] !== '.') n++, (x += a[k] === b[k] ? 0 : a[k].toLowerCase() === b[k].toLowerCase() ? 0.5 : 1); // prettier-ignore
  return x / n;
}

const punkte = (P, zu, n = 0.25) =>
    GBFORM.kurve(
      P.map(p => [p[0], p[1], 1]),
      zu,
      n
    ), // (every corner stays one)
  strich = (p, Q) => Q.slice(1).reduce((m, c, i) => Math.min(m, segD(p, Q[i], c)), Q.length > 1 ? 99 : weit(p, Q[0])),
  waende = (site, I) => [
    ...I.items.filter(i => i.o && i.o.f && /^(zaun|mauer|hecke)-frei$/.test(i.typ)).map(i => ({ L: punkte(GBFORM.welt(i, i.o.f.p), false), b: 0.1, h: i.o.h, was: i.o.zaun || i.o.hecke || i.typ })), // prettier-ignore
    ...(site.linien || []).filter(l => l.L && l.L.length > 1).map(l => ({ L: l.L.map(p => [p[0], p[1]]), b: l.b || 0.1, was: 'heute' })), // prettier-ignore
  ];
export function rundum(D, site, I) {
  const { L } = D,
    R = L.R,
    W = [...D.hecken.map(h => ({ L: h.L.map(p => [p[0], p[1]]), b: h.b })), ...waende(site, I)],
    H = [...(site.neigh || []).map(b => b.foot || b), ...site.buildings.map(b => b.foot)].filter(P => P.length > 2),
    S = [...((D.klein || {}).sachen || []), ...(D.bauten || [])].filter(q => q.P).map(q => q.P),
    ein = [...(site.wege || []).filter(w => w.L).flatMap(w => w.L), ...(L.gate ? [L.gate] : [])];
  let [m, z, lauf, offen] = [0, 0, 0, 0];
  for (const p of punkte(site.boundary, true)) {
    const q = R.lok(p[0], p[1]),
      k = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([a, b]) => R.zelle(q[0] + a, q[1] + b)).find(k => k >= 0 && L.innen[k]); // prettier-ignore
    // (the front garden ends in its own manner, and where one goes in nothing stands)
    if (k === undefined || (L.vorn && L.gebiet[k] === L.vorn) || ein.some(g => weit(g, p) < 1.6)) {
      lauf = 0;
      continue;
    }
    m++;
    const zu = W.some(w => strich(p, w.L) < w.b / 2 + 1.35) || [...H, ...S].some(P => GBFORM.abstand(P, p[0], p[1]) > -0.6); // prettier-ignore
    z += zu ? 1 : 0;
    lauf = zu ? 0 : lauf + 0.25;
    offen = Math.max(offen, lauf);
  }
  return { zu: m ? z / m : 1, offen };
}
export function aufWegen(D) {
  const W = D.flaechen.filter(f => f.art === 'weg' && f.linie && f.b && !f.bestand && f.wart !== 'tritt');
  let [hecke, beet] = [0, 0];
  for (const f of W) {
    const L = GBFORM.kurve(f.linie.map(q => q.slice()), false, 0.25); // prettier-ignore
    // (the last foot of a way counts for nothing: it ends bluntly, before the hedge)
    for (const p of L) if (weit(p, L[0]) > 0.35 && weit(p, L[L.length - 1]) > 0.35 && D.hecken.some(h => zumBand(p, h.L, h.b / 2) < f.b / 2 - 0.15)) hecke += 0.25; // prettier-ignore
  }
  for (const b of D.beete.filter(b => b.P && !b.flaeche))
    for (const p of punkte(b.P, true, 0.2)) if (W.some(f => tiefIn(f, p) > 0.1)) beet += 0.2;
  return { hecke, beet };
}
// metres from a place to a band along a line, h to both sides of it and cut off square at its ends
function zumBand(p, L, h) {
  let best = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]],
      l = weit(a, b) || 1,
      e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      s = (p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1],
      q = Math.abs((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0]);
    best = Math.min(best, Math.hypot(Math.max(0, -s, s - l), Math.max(0, q - h)));
  }
  return best;
}
// how far a place lies inside a way, whose ends are blunt
function tiefIn(f, p) {
  const Q = f.dicht || f.linie,
    am = (a, b) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (weit(a, b) || 1);
  if (am(Q[0], Q[1]) < 0.1 && weit(p, Q[0]) < f.b) return 0;
  if (am(Q[Q.length - 1], Q[Q.length - 2]) < 0.1 && weit(p, Q[Q.length - 1]) < f.b) return 0;
  return f.b / 2 - strich(p, Q);
}
export function engstelle(D, site, I) {
  const H = site.buildings.map(b => b.foot),
    W = [...D.hecken.map(h => ({ L: h.L, b: h.b })), ...waende(site, I)],
    // (one walks through an arch of roses, and over what is lower than a step)
    S = I.items.filter(i => i.o && !i.o.f && i.o.w > 0.35 && !(i.o.h < 0.1) && !/bogen|leuchte|lampe|laterne|trittstein/.test(i.typ + (i.o.moebel ? i.o.moebel[0].d : ''))) // prettier-ignore
      .map(i => { const [w, d] = [i.o.w / 2, (i.o.d || i.o.w) / 2]; return GBFORM.welt(i, [[-w, -d], [w, -d], [w, d], [-w, d]]); }), // prettier-ignore
    B = D.beete.filter(b => b.P && b.art !== 'gehoelz').map(b => b.P),
    // (the leaves of a bed give way, its edge does not: a hand's breadth of it counts as free)
    luft = (x, y) => Math.min(GBFORM.abstand(site.boundary, x, y), ...[...H, ...S].map(P => -GBFORM.abstand(P, x, y)), ...B.map(P => 0.2 - GBFORM.abstand(P, x, y)), ...W.map(w => strich([x, y], w.L) - w.b / 2)); // prettier-ignore
  let eng = null;
  for (const f of D.flaechen.filter(f => f.art === 'weg' && f.linie && /ums Haus|am Haus/.test(f.name))) {
    const Q = GBFORM.kurve(f.linie.map(q => q.slice()), false, 0.25), // prettier-ignore
      l = Q.length;
    for (let i = 3; i < l - 3; i++) {
      // (at its widest across the way: one does not walk in its middle where there is more room beside it)
      const [a, b] = [Q[i - 1], Q[i + 1]],
        n = [-(b[1] - a[1]) / (weit(a, b) || 1), (b[0] - a[0]) / (weit(a, b) || 1)],
        d = 2 * Math.max(...[-0.45, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.45].map(t => luft(Q[i][0] + n[0] * t, Q[i][1] + n[1] * t))); // prettier-ignore
      if (!eng || d < eng.b) eng = { b: d, p: Q[i].slice(0, 2).map(r1) };
    }
  }
  return eng;
}

export function messe(D, site, { I, arten, passt } = {}) {
  const { L } = D,
    R = L.R,
    q2 = R.q * R.q,
    h = ENTRELIEF.hoehe(site),
    hang = !!site.boden,
    maske = f => {
      const m = new Uint8Array(R.n);
      for (let k = 0; k < R.n; k++) m[k] = f(k) ? 1 : 0;
      return m;
    },
    feld = (F, x, y) => {
      const k = R.zelle(...R.lok(x, y));
      return k < 0 ? 0 : F[k];
    },
    garten = maske(k => L.innen[k] && !L.bau[k]),
    zahl = m => m.reduce((s, v) => s + v, 0) * q2,
    m2 = zahl(garten);
  // ---- what grows, what is there to do, and where there is neither
  const gruen = new Uint8Array(R.n),
    etwas = new Uint8Array(R.n),
    male = (P, ...Z) => {
      const m = R.maske(P);
      for (let k = 0; k < R.n; k++) if (m[k]) for (const z of Z) z[k] = 1;
    },
    rund = (x, y, r, ...Z) => male(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6)]), ...Z); // prettier-ignore
  for (const b of D.beete) if (b.P) male(b.P, gruen, etwas);
  for (const b of D.straeucher) rund(b.x, b.y, Math.max(0.5, b.r || 1), gruen, etwas);
  for (const b of D.baeume) {
    rund(b.x, b.y, b.r, gruen);
    rund(b.x, b.y, Math.max(0.6, b.r * 0.5), etwas);
  }
  for (const t of site.trees) rund(t[0], t[1], t[2], gruen, etwas);
  for (const a of D.hecken) for (let i = 1; i < a.L.length; i++) {
    const Z = R.linie([a.L[i - 1], a.L[i]], a.b || 0.8);
    for (let k = 0; k < R.n; k++) if (Z[k]) gruen[k] = etwas[k] = 1;
  } // prettier-ignore
  const ziele = [];
  for (const f of D.flaechen) {
    const Z = maske(k => D.art[k] === f.nr);
    if (f.art === 'hain' || f.art === 'kueche' || (f.art === 'beet' && f.ecke))
      for (let k = 0; k < R.n; k++) gruen[k] |= Z[k];
    if (!f.basis && !/^(rasen|wiese|obst|hain|vorgarten)$/.test(f.art)) for (let k = 0; k < R.n; k++) etwas[k] |= Z[k];
    if ((ZIEL.test(f.art) || f.ecke) && !f.frei && f.id !== 'stell') ziele.push(f);
  }
  for (const b of D.bauten || []) if (b.P) male(b.P, etwas);
  for (const s of (D.ausbau && D.ausbau.sachen) || []) rund(s.x, s.y, 1, etwas);
  // (the walls of the house and the border itself are something to stand at)
  for (let k = 0; k < R.n; k++) if (L.bau[k] || !L.innen[k]) etwas[k] = 1;
  const fern = R.weite(etwas),
    leer = maske(k => garten[k] && fern[k] > 9);
  let loch = 0;
  for (let k = 0; k < R.n; k++) if (garten[k]) loch = Math.max(loch, fern[k]);
  const teil = art => D.flaechen.filter(f => f.art === art).reduce((s, f) => s + (f.m2 || 0), 0);
  // ---- on foot from the doors and the gate: over ways, places and short grass (a gap of a hand between two outlines is none). Which places does one not reach?
  const FUSS = /^(weg|terrasse|platz|rasen|spiel|hof|stell|bestand)$/,
    fuss = R.weite(maske(k => L.innen[k] && !L.bau[k] && D.art[k] && FUSS.test(D.flaechen[D.art[k] - 1].art))),
    da = new Uint8Array(R.n),
    offen = [];
  const los = (m, r) => {
    for (let k = 0; k < R.n; k++) if (!da[k] && fuss[k] < 0.45 && weit(R.ort(k), m) < r) offen.push(k) && (da[k] = 1);
  };
  los([(D.tb.u0 + D.tb.u1) / 2, (D.tb.v0 + D.tb.v1) / 2], 2.5);
  if (L.gate) los(R.lok(...L.gate), 2.2);
  while (offen.length) {
    const k = offen.pop();
    for (const l of [k - 1, k + 1, k - R.nu, k + R.nu])
      if (l >= 0 && l < R.n && !da[l] && fuss[l] < 0.45 && !L.bau[l]) offen.push(l) && (da[l] = 1);
  }
  const dahin = R.weite(da),
    allein = ziele.filter(f => {
      if (f.bestand || f.art === 'wasser') return false;
      for (let k = 0; k < R.n; k++) if (D.art[k] === f.nr && dahin[k] < 0.8) return false;
      return true;
    });
  // ---- how far it is from anywhere to the next place with a task: a place, a bed one tends, a way (an orchard, a wood, a meadow or a pasture is open on purpose, and named)
  const amOrt = R.weite(
      maske(
        k =>
          !L.innen[k] ||
          L.bau[k] ||
          (D.art[k] && /^(terrasse|platz|kueche|spiel|hof|wasser|weg|bestand)$/.test(D.flaechen[D.art[k] - 1].art))
      )
    ),
    zoneVon = D.bereiche ? D.bereiche.nr : null,
    offenGewollt = k =>
      zoneVon && zoneVon[k] && /^(obst|wald|weide|feld|wild|wiese)$/.test((D.bereiche.zonen[zoneVon[k] - 1] || {}).art);
  let [ortlos, weiteste] = [0, 0];
  for (let k = 0; k < R.n; k++) if (garten[k]) {
    if (amOrt[k] > (offenGewollt(k) ? 45 : 25)) ortlos += q2;
    weiteste = Math.max(weiteste, amOrt[k]);
  } // prettier-ignore
  // ---- the door to the garden: the terrace lies where one arrives, one step high at most (or somebody has built steps there), and the first way begins at it
  const TD = L.haus && (site.doors || []).filter(d => d.key === L.haus.key && Number.isFinite(d.ax)).sort((a, b) => weit([a.x, a.y], [L.tuer.x, L.tuer.y]) - weit([b.x, b.y], [L.tuer.x, L.tuer.y]))[0], // prettier-ignore
    ter = D.terrasse,
    vorDerTuer = TD && weit([TD.x, TD.y], [L.tuer.x, L.tuer.y]) < 3 && ter && ter.P ? Math.max(0, -GBFORM.abstand(ter.P, TD.ax, TD.ay)) : 0,
    schwelle = TD && Number.isFinite(TD.z) && !TD.stufen && hang ? TD.z - h(TD.ax, TD.ay) : 0,
    anTerrasse = R.weite(maske(k => D.art[k] === ter.nr)),
    beginnt = D.flaechen.some(f => /^(weg|rasen|platz|wiese)$/.test(f.art) && !f.vorn && f !== ter && (() => {
      for (let k = 0; k < R.n; k++) if (D.art[k] === f.nr && anTerrasse[k] < 0.6) return true;
      return false;
    })()), // prettier-ignore
    // (before a front door: from the gate over paving a metre wide right up to it, and room for the bins)
    vorplatz = D.nurVorn ? ter : D.flaechen.find(f => f.id === 'vorplatz'),
    zurTuer = !vorplatz || (() => {
      const fest = R.weite(maske(k => !(L.innen[k] && D.art[k] && /^(weg|terrasse|platz|stell|bestand)$/.test(D.flaechen[D.art[k] - 1].art)))),
        g = R.lok(...L.gate), S = [], war = new Uint8Array(R.n);
      for (let k = 0; k < R.n; k++) if (fest[k] >= 0.35 && weit(R.ort(k), g) < 1.3) S.push(k) && (war[k] = 1);
      while (S.length) {
        const k = S.pop();
        if (D.art[k] === vorplatz.nr) return true;
        for (const l of [k - 1, k + 1, k - R.nu, k + R.nu]) if (l >= 0 && l < R.n && !war[l] && fest[l] >= 0.35) S.push(l) && (war[l] = 1);
      }
      return false;
    })(); // prettier-ignore
  // ---- crowns: how far the widest hangs over the border when it is grown
  const ueber = D.baeume
    .map(b => ({
      m: (b.r || 0) - GBFORM.abstand(site.boundary, b.x, b.y),
      wer: `${b.name}, ${b.wozu || 'gepflanzt'}${b.zone ? ` in ${(D.bereiche.zonen[b.zone - 1] || {}).art}` : ''}`,
    }))
    .sort((a, b) => b.m - a.m)[0] || { m: 0 };

  // ---- ways: how steep, and are there steps where it is
  const stufen = ((I && I.items) || []).filter(i => i.typ === 'boden-stufen'),
    eben = ((I && I.items) || []).filter(i => i.typ === 'boden-eben');
  // (the steps of a way are one thing, as long as the way: its line, not its middle, says where they help)
  const treppen = stufen.map(t => GBFORM.welt(t, GBFORM.kurve(t.o.f.p, false, 0.4)));
  let [steil, steilM, wegM] = [0, 0, 0];
  for (const f of D.flaechen) {
    if (f.art !== 'weg' || !f.linie) continue;
    const Q = GBFORM.kurve(f.linie, false, 0.5);
    wegM += GBFORM.laenge(Q);
    if (!hang) continue;
    for (let i = 6; i < Q.length; i++) {
      const l = GBFORM.laenge(Q.slice(i - 6, i + 1));
      if (l < 1.5) continue;
      const s = Math.abs(h(...Q[i]) - h(...Q[i - 6])) / l,
        m = Q[i - 3];
      if (s > 0.13 && (treppen.some(T => T.some(p => weit(p, m) < 1.2)) || eben.some(t => weit([t.x, t.y], m) < 5)))
        continue; // (steps, or dug level)
      steil = Math.max(steil, s);
      if (s > 0.13) steilM += 0.5;
    }
  }
  // … and can one walk them: the highest riser and the shortest tread of all flights (long treads fall a little themselves, the rest of the climb is the riser)
  const laeufe = stufen
      .flatMap(i => {
        const e = i.o.erd || {};
        return [
          ...(e.laeufe || []).map(([a, b, n, z, u, f]) => ({
            n,
            hoch: (z - u - Math.abs(f || 0) * Math.abs(b - a)) / n,
            tief: Math.abs(b - a) / n,
          })),
          ...(e.frei || []).map(q => ({ n: q[3], hoch: (q[5] - q[6]) / q[3], tief: q[4] })),
        ].map(l => ({ ...l, wo: [r1(i.x), r1(i.y)] }));
      })
      .filter(l => l.n > 0 && l.hoch > 0.05),
    hohe = laeufe.reduce((g, l) => (!g || l.hoch > g.hoch ? l : g), null),
    kurze = laeufe.filter(l => l.n > 1).reduce((g, l) => (!g || l.tief < g.tief ? l : g), null);
  // ---- earth and walls
  const E = [...eben, ...stufen].map(i => i.o.erd).filter(Boolean),
    // (behind a stair that stands before it nobody sees a wall)
    aufWeg = p =>
      D.flaechen.some(
        f => f.art === 'weg' && f.linie && f.linie.some((q, j) => j && segD(p, f.linie[j - 1], q) < f.b / 2 + 0.25)
      ),
    mauern = [...eben, ...stufen].flatMap(i =>
      ((i.o.erd || {}).mauer || []).map(m => {
        const frei = GBFORM.welt(i, m.p.map(p => [p[0], p[1]])).map((p, j) => (m.p[j][3] - m.p[j][2] > 1.5 && aufWeg(p) ? 0 : m.p[j][3] - m.p[j][2])); // prettier-ignore
        return { ...m, hoch: Math.max(0, ...frei) };
      })
    ),
    wasser = D.flaechen.filter(f => f.art === 'wasser' && f.P && !f.bestand),
    hub = P => {
      const Z = GBFORM.kurve(P, true, 0.5).map(p => h(p[0], p[1]));
      return Z.length ? Math.max(...Z) - Math.min(...Z) : 0;
    };
  // ---- plants on this soil and in this light
  let [falsch, knapp, pflanzen] = [0, 0, 0];
  const schlecht = new Map();
  if (arten && passt)
    for (const p of [...D.baeume, ...D.straeucher]) {
      const a = p.id && arten(p.id);
      if (!a) continue;
      pflanzen++;
      const u = passt.pflanze(a, { boden: (site.ort || {}).boden, licht: feld(L.sonne, p.x, p.y) * 0.8 });
      if (u && u.passt === 'nein') {
        falsch++;
        schlecht.set(p.id, u.warum);
      } else if (u && u.passt === 'knapp') knapp++;
    }
  // ---- grass one has to mow on a slope
  let rasenSteil = 0;
  if (L.relief) for (const f of D.flaechen) if (f.art === 'rasen' && !f.eben && f.name !== 'Auslauf') for (let k = 0; k < R.n; k++) if (D.art[k] === f.nr && L.relief.steil[k] > 0.3) rasenSteil += q2; // prettier-ignore
  const z = D.guete.zahlen;
  return {
    punkte: D.guete.punkte, m2: Math.round(m2),
    gruen: r1((100 * zahl(gruen)) / m2), leer: r1((100 * zahl(leer)) / m2), loch: r1(loch),
    allein: allein.map(f => f.name), ortlos: r1((100 * ortlos) / m2), weiteste: r1(weiteste), vorDerTuer: r1(vorDerTuer), schwelle: r1(schwelle), beginnt: beginnt || !!D.nurVorn || (!!D.gezeichnet && L.typ.garten < 45), zurTuer, ohneTonnen: !!vorplatz && !D.flaechen.some(f => f.art === 'stell'), ueber: r1(Math.max(0, ueber.m)), ueberWer: ueber.wer,
    ziele: ziele.length, dichte: r1((1000 * ziele.length) / m2), teile: D.bereiche ? D.bereiche.zonen.length : 0, rasen: r1((100 * teil('rasen')) / m2),
    wegM: Math.round(wegM), steil: Math.round(100 * steil), steilM: Math.round(steilM), stufen: stufen.reduce((s, i) => s + ((i.o.erd && i.o.erd.laeufe) || []).reduce((a, l) => a + l[2], 0), 0),
    stiege: hohe && { hoch: Math.round(100 * hohe.hoch), wo: hohe.wo, tief: kurze ? Math.round(100 * kurze.tief) : 99, wo2: kurze && kurze.wo },
    mauer: r1(Math.max(0, ...mauern.map(m => m.hoch))), mauerM: Math.round(mauern.reduce((s, m) => s + m.lang, 0)), erde: Math.round(E.reduce((s, e) => s + (e.ab || 0) + (e.auf || 0), 0)),
    wasser: Math.round(wasser.reduce((s, f) => s + (f.m2 || 0), 0)), wasserHub: r1(Math.max(0, ...wasser.map(f => hub(f.P)))), rasenSteil: Math.round(rasenSteil),
    pflanzen, falsch, knapp, schlecht: [...schlecht].map(([id, w]) => `${id}: ${w}`),
    stunden: z.stundenWoche, minM2: r1((z.stundenJahr * 60) / m2),
  }; // prettier-ignore
}

// ---------------- what a planner would strike out ----------------
export function urteile(M, D, site) {
  const { L, W } = D,
    R = L.R,
    aus = [],
    sag = (k, schwer, text) => aus.push({ k, schwer, text }),
    f1 = v => v.toFixed(1).replace('.', ','),
    Z = D.ausbau ? D.ausbau.zonen : [],
    te = [(D.tb.u0 + D.tb.u1) / 2, (D.tb.v0 + D.tb.v1) / 2],
    lok = p => R.lok(p[0], p[1]),
    feld = (F, m) => {
      const k = R.zelle(m[0], m[1]);
      return k < 0 ? 0 : F[k];
    },
    hausAb = p => Math.min(99, ...site.buildings.map(b => -GBFORM.abstand(b.foot, p[0], p[1])));
  // the law of the drawing
  for (const f of [...D.flaechen, ...D.beete]) {
    if (!f.P || f.bestand) continue;
    const P = f.P.some(p => !p[2]) ? GBFORM.kurve(f.P, true, 0.5) : f.P,
      raus = Math.min(...P.map(p => GBFORM.abstand(site.boundary, p[0], p[1])));
    if (raus < -0.5) sag('grenze', true, `${f.name} ragt ${f1(-raus)} m über die Grenze`);
    if (P.some(p => site.buildings.some(b => GBFORM.abstand(b.foot, p[0], p[1]) > 0.6)))
      sag('haus', true, `${f.name} liegt im Haus`);
  }
  for (const b of D.baeume) if (GBFORM.abstand(site.boundary, b.x, b.y) < 0.8 || hausAb([b.x, b.y]) < 1.6) sag('baum', true, `${b.name} steht am Haus oder auf der Grenze`); // prettier-ignore
  for (const m of D.guete.maengel) sag('mangel', /kein Weg/.test(m), m);
  // the whole ground is used
  if (M.leer > (M.m2 > 1500 ? 9 : 5))
    sag('leer', M.leer > 25, `${M.leer} % der Fläche liegen weiter als 9 m von allem entfernt`);
  if (M.loch > 19) sag('loch', M.loch > 26, `eine Leere von ${Math.round(2 * M.loch)} m Durchmesser`);
  if (M.m2 > 500 && M.dichte < Math.max(0.55, 2.6 - 0.35 * Math.log2(M.m2 / 500))) sag('ziele', false, `nur ${M.ziele} Ziele auf ${M.m2} m²`); // prettier-ignore
  if (M.ortlos > 1)
    sag('ortlos', M.ortlos > 8, `${M.ortlos} % der Fläche liegen weiter als 25 m vom nächsten Ort mit einer Aufgabe`);
  // one gets there: from the door, over ways and short grass
  if (M.allein.length) sag('allein', true, `kein Fußweg: ${M.allein.slice(0, 3).join(', ')}`);
  if (M.vorDerTuer > 0.6) sag('tuer', true, `die Terrasse beginnt ${f1(M.vorDerTuer)} m neben der Tür`);
  if (M.schwelle > 0.2)
    sag('tuer', true, `die Schwelle liegt ${Math.round(100 * M.schwelle)} cm über der Terrasse, ohne Stufen`);
  if (!M.beginnt) sag('tuer', true, 'von der Terrasse führt nichts in den Garten');
  if (!M.zurTuer) sag('haustuer', true, 'vom Tor führt kein fester Weg bis vor die Haustür');
  if (M.ohneTonnen) sag('tonnen', false, 'vor dem Haus haben die Tonnen keinen Platz');
  if (M.ueber > 1.5) sag('krone', M.ueber > 3.2, `eine Krone wächst ${f1(M.ueber)} m über die Grenze (${M.ueberWer})`);
  if (M.gruen < 16) sag('gruen', M.gruen < 9, `nur ${M.gruen} % bepflanzt`);
  if (M.m2 > 700 && M.rasen > 45) sag('rasen', false, `${M.rasen} % Rasen`);
  // earth
  if (M.steilM > 4) sag('wegsteil', M.steilM > 25, `${M.steilM} m Weg steiler als 13 % ohne Stufen, bis ${M.steil} %`);
  if (M.stiege && M.stiege.hoch > 19)
    sag('stiege', M.stiege.hoch > 21, `eine Stufe ist ${M.stiege.hoch} cm hoch bei ${M.stiege.wo}`);
  if (M.stiege && M.stiege.tief < 25) sag('stiege', M.stiege.tief < 21, `eine Treppe hat Stufen von nur ${M.stiege.tief} cm Tiefe bei ${M.stiege.wo2}`); // prettier-ignore
  if (M.mauer > 1.5) sag('mauer', M.mauer > 2.2, `eine Mauer ist ${f1(M.mauer)} m hoch`);
  if (M.erde > 0.09 * M.m2 + 30) sag('erde', false, `${M.erde} m³ Erde bewegt`);
  if (M.wasserHub > 1.3) sag('wasser', M.wasserHub > 1.9, `unter dem Teich fällt das Land um ${f1(M.wasserHub)} m`);
  if (M.rasenSteil > 25) sag('rasensteil', M.rasenSteil > 90, `${M.rasenSteil} m² Rasen steiler als 30 %`);
  // plants
  if (M.falsch) sag('pflanze', true, `${M.falsch} Gehölze passen nicht: ${M.schlecht.slice(0, 2).join('; ')}`);
  if (M.pflanzen && M.knapp > 0.6 * M.pflanzen)
    sag('pflanzeknapp', false, `${M.knapp} von ${M.pflanzen} Gehölzen passen nur knapp`);
  // work: whoever wants little of it gets little
  const soll = [1.4, 4, 12][Math.max(0, Math.min(2, (W.pflege || 2) - 1))] + M.m2 / 700;
  if (M.stunden > 1.5 * soll) sag('arbeit', false, `${M.stunden} Stunden in der Woche`);
  // each thing where it makes sense
  const rs = Object.values(D.raum).filter(Boolean),
    kueche = [
      ...rs.filter(f => f.art === 'kueche'),
      ...Z.flatMap(z => (z.art === 'nutz' ? z.raeume.filter(f => f.art === 'kueche') : [])),
    ];
  for (const f of new Set(kueche)) {
    const s = feld(L.sonne, f.m);
    if (s < 4.5) sag('schatten', s < 3, `${f.name} hat nur ${f1(s)} Stunden Sonne`);
    if (L.haus && weit(f.m, te) > 62)
      sag('kuechefern', false, `${f.name} liegt ${Math.round(weit(f.m, te))} m vom Haus`);
  }
  for (const f of D.flaechen) {
    const E = f.ecke && ENTECKEN.finde(f.ecke);
    if (!(E && E.feuer) && f.id !== 'feuer') continue;
    const p = f.ort || R.welt(...f.m);
    if (hausAb(p) < 4.5) sag('feuer', hausAb(p) < 3, `${f.name} brennt ${f1(hausAb(p))} m neben einem Haus`);
    if (GBFORM.abstand(site.boundary, ...p) < 2.4) sag('feuer', false, `${f.name} brennt ${f1(GBFORM.abstand(site.boundary, ...p))} m neben der Grenze`); // prettier-ignore
  }
  for (const f of D.flaechen.filter(x => x.art === 'wasser' && !x.bestand && x.m)) {
    if (W.kinder) sag('wasserkind', true, 'Wasser im Garten mit kleinen Kindern');
    if (f.zone && f.m2 < 26) sag('pfuetze', false, `der Teich im Teichgarten hat nur ${Math.round(f.m2)} m²`);
  }
  // one water in a house garden: a second pond beside the first is a puddle
  const nass = D.flaechen.filter(
    f => !f.zone && !f.bestand && (f.art === 'wasser' || (f.ecke && (ENTECKEN.finde(f.ecke) || {}).wasser))
  );
  if (nass.length > 1 && M.m2 < 4000)
    sag('zweiteich', false, `${nass.length} Teiche im Hausgarten: ${nass.map(f => f.name).join(', ')}`);
  // … and each part has what it is there for
  const hat = (z, n, was, wort) => n < was && sag('teil', n === 0, `${z.name}: nur ${n} ${wort}`);
  for (const z of Z) {
    const beete = D.beete.filter(b => b.zone === z.nr),
      baeume = D.baeume.filter(b => b.zone === z.nr);
    if (z.art === 'nutz' && z.m2 > 90) hat(z, beete.length, 4, 'Beete');
    if (z.art === 'feld') hat(z, beete.length, 2, 'Reihen');
    if (z.art === 'stauden') hat(z, beete.length, 3, 'Beete');
    // (the island of apples and the grove of the hammock bring two trees of their own)
    const eigene = z.raeume.some(f => /^(insel-apfel|haengematte|insel-nuss)$/.test(f.ecke)) ? 2 : 0;
    if (z.art === 'obst') hat(z, baeume.length + eigene, Math.min(4, Math.round(z.m2 / 160)), 'Bäume');
    if (z.art === 'wald') hat(z, baeume.length + eigene, Math.min(7, Math.round(z.m2 / 90)), 'Bäume');
    if (z.art === 'teich' && !z.wasser && !z.quelle) sag('teil', true, `${z.name} ohne Wasser`);
    if (['fest', 'spiel', 'ruhe', 'gast', 'werk', 'wiese', 'obst'].includes(z.art) && z.m2 > 200) hat(z, z.raeume.filter(f => f.art !== 'weg').length, 1, 'Plätze'); // prettier-ignore
    if (z.art === 'spiel' && L.haus && weit(z.mitte, te) > 55)
      sag('spielfern', false, `${z.name} liegt ${Math.round(weit(z.mitte, te))} m vom Haus`);
    // (the cock wakes the neighbours: ten metres to their houses)
    if (z.art === 'tiere' && z.stall) for (const b of site.neigh || []) if (-GBFORM.abstand(b.foot || b, ...R.welt(...z.stall)) < 10) sag('hahn', false, `der Hühnerstall steht ${Math.round(-GBFORM.abstand(b.foot || b, ...R.welt(...z.stall)))} m vor dem Nachbarhaus`); // prettier-ignore
    if (z.art === 'werk' && L.gate && z.garten && weit(z.garten.m, lok(L.gate)) > 60) sag('hoffern', false, `${z.name} liegt ${Math.round(weit(z.garten.m, lok(L.gate)))} m vom Tor`); // prettier-ignore
  }
  // two parts of one name confuse everybody
  const N = Z.map(z => z.name);
  if (new Set(N).size < N.length) sag('name', false, 'zwei Bereiche heißen gleich');
  return aus;
}
