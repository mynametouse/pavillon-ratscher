// ===================== natur-budget 2: what the money buys, built (GBBBAU, pure) =====================
// The options of gb_budget_daten.js as parts and list rows of a building. gb_bau.js builds the house as ever and calls GBBBAU.dazu(K, T0, o, B) once:
// what is added here sits on what stands there (a base under the sills, flashings over the casings, shutters on the wall, a lantern beside the
// door), what is replaced (zinc by copper, pine boards by oak) is exchanged in the finished parts and rows. Every part has a name and a phase, so the
// phases (gb_aufbau.js), the building plan (gb_werk.js) and the list know it. Frame and units as in gb_bau.js: metres, x along the front, y the depth
// with the door at +d/2, z up. Depths of a wall: 0 is its outer face, inwards positive.
import { GBBDAT } from './gb_budget_daten.js';
export const GBBBAU = (() => {
  const F = 0.07, // as gb_bau.js: frame timber, cladding, wall
    CL = 0.02,
    T = F + CL;
  const r2 = v => Math.round(v * 100) / 100;
  // the same building looks the same every time: numbers from a place, not from chance
  const zuf = (i, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453;
    return s - Math.floor(s);
  };
  // a box of a wall Wl (gb_bau.js WALLS): along it a0…a1, depths p…q, heights z0…z1
  const anWand = K => (m, Wl, a0, a1, p, q, z0, z1, g, x) => {
    const t0 = Wl.t - Wl.out * q,
      t1 = Wl.t - Wl.out * p,
      lo = Math.min(t0, t1),
      hi = Math.max(t0, t1);
    if (Wl.run === 'x') K.box(m, a0, a1, lo, hi, z0, z1, g || null, x);
    else K.box(m, lo, hi, a0, a1, z0, z1, g || null, x);
  };
  // the parts of a rectangle beside its openings [{ a0, a1, s, h }]
  function felder(a0, a1, z0, z1, L) {
    const out = [],
      O = L.map(o => [Math.max(a0, o.a0), Math.min(a1, o.a1), o.s, o.h])
        .filter(o => o[1] > o[0])
        .sort((p, q) => p[0] - q[0]);
    let a = a0;
    for (const [p, q, s, h] of O) {
      if (p > a + 1e-4) out.push([a, p, z0, z1]);
      if (s > z0 + 1e-3) out.push([p, q, z0, Math.min(s, z1)]);
      if (h < z1 - 1e-3) out.push([p, q, Math.max(h, z0), z1]);
      a = Math.max(a, q);
    }
    if (a1 > a + 1e-4) out.push([a, a1, z0, z1]);
    return out;
  }
  const zeilen = (K, bez, neu) => {
    for (const e of K.L) if (e.bez === bez) e.bez = neu;
  };
  // ---------------------------------------------------------------- the base of field stones ----------------------------------------------------------------
  // Two courses of stones as they come, no two alike, 1 cm behind the cladding's face: the boards drip off before them. Behind the joints dark mortar.
  function sockel(K, o, B) {
    const hw = o.w / 2,
      hd = o.d / 2,
      y1 = hd + (B.ver || 0),
      z1 = GBBDAT.STEIN,
      z0 = -0.06,
      tief = 0.17,
      ein = 0.012;
    K.phase(1);
    const seiten = [
      ['v', 'y', -hw + ein, hw - ein, y1 - ein, -1],
      ['h', 'y', -hw + ein, hw - ein, -hd + ein, 1],
      ['l', 'x', -hd + ein + tief, y1 - ein - tief, -hw + ein, 1],
      ['r', 'x', -hd + ein + tief, y1 - ein - tief, hw - ein, -1],
    ];
    let n = 0,
      flaeche = 0;
    seiten.forEach(([k, ax, a0, a1, t, rein], si) => {
      K.teil('Sockelfuge', k);
      const f0 = Math.min(t + rein * 0.03, t + rein * tief),
        f1 = Math.max(t + rein * 0.03, t + rein * tief);
      // (the ends of the front and the back stay stone: the mortar stops before the corner stones)
      const e0 = ax === 'y' ? 0.12 : 0;
      if (ax === 'y') K.box('gel_fuge', a0 + e0, a1 - e0, f0, f1, z0, z1 - 0.006, 'x');
      else K.box('gel_fuge', f0, f1, a0, a1, z0, z1 - 0.006, 'y');
      flaeche += (a1 - a0) * (z1 - z0);
      const mitte = 0.115 + 0.03 * zuf(si, 3); // the bed joint between the two courses
      for (let lage = 0; lage < 2; lage++) {
        let a = a0,
          i = 0;
        while (a < a1 - 0.02) {
          let l = 0.24 + 0.26 * zuf(si * 40 + i, lage);
          if (a1 - a - l < 0.16) l = a1 - a;
          const e = a + l,
            s = si * 100 + lage * 50 + i,
            j = q => (zuf(s, q) - 0.5) * 0.022,
            g = 0.0105, // half a joint
            zb = lage ? mitte + g : z0,
            zt = lage ? z1 : mitte - g,
            rund = 0.022 + 0.026 * zuf(s, 9),
            // a stone's face: corners knocked off, edges not quite straight
            P = [
              [a + g, zb + rund],
              [a + g + rund, zb + (lage ? j(1) : 0)],
              [e - g - rund, zb + (lage ? j(2) : 0)],
              [e - g, zb + rund],
              [e - g + j(3) * 0.4, zt - rund],
              [e - g - rund, zt + (lage ? 0 : j(4))],
              [a + g + rund, zt + (lage ? 0 : j(5))],
              [a + g + j(6) * 0.4, zt - rund],
            ],
            vor = 0.016 * zuf(s, 7), // each stands out a little more or less
            p = t + rein * (0.016 - vor),
            // a corner stone goes round the corner: as deep as the base is thick
            q = t + rein * (ax === 'y' && (a <= a0 + 0.02 || e >= a1 - 0.02) ? tief : 0.09);
          K.teil('Sockelstein', k + lage + Math.floor(i / 3)); // (three stones a handful for the building plan)
          K.prism(
            ['gel_stein1', 'gel_stein2', 'gel_stein3'][Math.floor(zuf(s, 8) * 3)],
            ax,
            Math.min(p, q),
            Math.max(p, q),
            P,
            { g: 'h' }
          );
          n++;
          a = e;
          i++;
        }
      }
    });
    K.fl('Fundament', 'Natursteinsockel (Feldsteine in Trasszementmörtel)', r2(flaeche));
    // the step before the door is a block of the same stone
    let stufen = 0;
    for (const p of K.P)
      if (p.bt === 'Trittstufe' && p.m === 'boden') {
        p.m = 'gel_stein1';
        stufen++;
      }
    if (stufen) {
      for (let i = K.L.length - 1; i >= 0; i--) if (K.L[i].bez === 'Trittstufe') K.L.splice(i, 1);
      K.fl('Fundament', 'Blockstufe aus Naturstein vor der Tür', stufen, 'Stück');
    }
    return n;
  }
  // ---------------------------------------------------------------- strips of concrete ----------------------------------------------------------------
  // Instead of single blocks: 30 cm wide under the outer walls (and the porch's front), one under every inner row of supports; drawn is what stands out
  // of the ground – under a base of stone nothing does but the inner ones
  function streifen(K, o, zs, fx, ver) {
    const hw = o.w / 2,
      hd = o.d / 2,
      y1 = hd + ver,
      b = 0.3,
      oben = o.qSockel ? 0.012 : zs;
    let l = 0;
    const st = (k, x0, x1, y0, y1, z) => {
      K.teil('Fundament', k);
      K.box('beton', x0, x1, y0, y1, -0.05, z, x1 - x0 > y1 - y0 ? 'x' : 'y');
      l += Math.max(x1 - x0, y1 - y0);
    };
    st('h', -hw, hw, -hd, -hd + b, oben);
    st('v', -hw, hw, y1 - b, y1, oben);
    st('l', -hw, -hw + b, -hd + b, y1 - b, oben);
    st('r', hw - b, hw, -hd + b, y1 - b, oben);
    for (const [i, x] of fx.slice(1, -1).entries()) st('m' + i, x - b / 2, x + b / 2, -hd + b, y1 - b, zs);
    K.fl('Fundament', 'Streifenfundament (Beton, 80 cm tief)', r2(l), 'm');
  }
  // ---------------------------------------------------------------- anchors ----------------------------------------------------------------
  // A house on loose slabs or single blocks is held by four straps of steel, from its outer joists down to screws in the ground. Named and priced like
  // those of „Schnee und Sturm“ (gbau/gb_last_bau.js), whose sums count them; where that has set its own at the corners, these are not needed
  function anker(K, o) {
    if (o.stark && o.stark.a) return;
    const x = o.w / 2 - CL,
      y = Math.max(0.2, o.d / 2 - 0.54);
    K.phase(2);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const k = (sx > 0 ? 'r' : 'l') + (sy > 0 ? 'v' : 'h');
        K.teil('Ankerband', k);
        K.box(
          'stahl',
          Math.min(sx * x, sx * (x + 0.005)),
          Math.max(sx * x, sx * (x + 0.005)),
          sy * y - 0.02,
          sy * y + 0.02,
          -0.05,
          0.215,
          'z'
        );
        K.teil('Windanker', k);
        K.pipe('stahl', 'z', [sx * (x + 0.022), sy * y, 0.005], 0.05, 0.015, { cap: true });
      }
    K.fl('Fundament', 'Windanker (Erdschraube 80 cm, Stahlband)', 4, 'Stück');
  }
  // ---------------------------------------------------------------- windows and doors ----------------------------------------------------------------
  const fenster = B =>
    ['v', 'h', 'l', 'r'].flatMap(k =>
      (B.OPS[k] || []).filter(op => op !== B.door && !op.lw).map(op => ({ k, Wl: B.WALLS[k], op }))
    );
  const tueren = B =>
    ['v', 'h', 'l', 'r'].flatMap(k =>
      (B.OPS[k] || []).filter(op => op.lw && !op.durch).map(op => ({ k, Wl: B.WALLS[k], op }))
    );
  // a strip of zinc (or copper) over every casing and on every sill: it takes the rain away from the wood's end grain
  function bleche(K, o, B) {
    const w = anWand(K),
      m = o.qRinne === 'kupfer' ? 'kupfer' : 'zink';
    const sims = o.qSprossen ? 0.034 : 0; // (over the moulding of gesims)
    let l = 0;
    K.phase(6);
    const strich = (k, Wl, op, z, tief) => {
      K.teil('Abdeckblech', k + Math.round((op.a0 + op.a1) * 50) + (z > op.s + 0.2 ? 'o' : 'u'));
      const a0 = op.a0 - 0.1,
        a1 = op.a1 + 0.1;
      w(m, Wl, a0, a1, -tief, 0.002, z, z + 0.004, null, { cast: false });
      w(m, Wl, a0, a1, -tief - 0.003, -tief, z - 0.018, z + 0.004, null, { cast: false });
      l += a1 - a0;
    };
    for (const { k, Wl, op } of fenster(B)) {
      strich(k, Wl, op, op.h + 0.071 + sims, 0.045 + sims / 2);
      if (op.s > B.zf + 0.3) strich(k, Wl, op, op.s + 0.001, 0.058);
    }
    for (const { k, Wl, op } of tueren(B)) if (!op.offen) strich(k, Wl, op, op.h + 0.071 + sims, 0.045 + sims / 2);
    if (l > 0)
      K.fl(
        'Türen und Fenster',
        `Abdeckblech (${m === 'kupfer' ? 'Kupfer' : 'Zink'}) über Fenstern und Tür`,
        r2(l),
        'm'
      );
  }
  // glazing bars: a cross in a small window, panes of about 40 cm in a tall one
  function sprossen(K, o, B) {
    const w = anWand(K);
    let n = 0;
    K.phase(6);
    for (const { k, Wl, op } of fenster(B)) {
      const b = op.a1 - op.a0,
        h = op.h - op.s;
      if (h < 0.6) continue;
      n++;
      K.teil('Sprosse', k + Math.round((op.a0 + op.a1) * 50));
      const zahl = Math.max(1, Math.round(h / 0.45) - 1);
      for (let i = 1; i <= zahl; i++) {
        const z = op.s + 0.05 + ((h - 0.1) * i) / (zahl + 1);
        w('trim', Wl, op.a0 + 0.05, op.a1 - 0.05, CL + 0.012, T - 0.02, z - 0.012, z + 0.012, null, { cast: false });
      }
      // (a window of two sashes has its upright in the middle already – gb_bau.js)
      if (op.n == null && !(b > 0.7 && !op.fix)) {
        const a = (op.a0 + op.a1) / 2;
        w('trim', Wl, a - 0.012, a + 0.012, CL + 0.012, T - 0.02, op.s + 0.05, op.h - 0.05, null, { cast: false });
      }
    }
    if (n) K.fl('Türen und Fenster', 'Sprossen für ein Fenster', n, 'Stück');
  }
  // over the casing of every window and door two boards, the upper one wider: the line of shade that makes a face of a hole
  function gesims(K, B) {
    const w = anWand(K);
    let l = 0;
    K.phase(6);
    for (const { k, Wl, op } of [...fenster(B), ...tueren(B).filter(t => !t.op.offen)]) {
      const a0 = op.a0 - 0.085,
        a1 = op.a1 + 0.085;
      K.teil('Gesims', k + Math.round((op.a0 + op.a1) * 50));
      w('trim', Wl, a0, a1, -0.036, 0, op.h + 0.07, op.h + 0.088, null, { cast: false });
      w('trim', Wl, a0 - 0.012, a1 + 0.012, -0.056, 0, op.h + 0.088, op.h + 0.104, null, { cast: false });
      l += a1 - a0;
    }
    if (l) K.fl('Türen und Fenster', 'Gesims über Fenstern und Türen', r2(l), 'm');
  }
  // how much wall is free beside an opening, up to the next casing or the corner board
  function platz(B, k, op, s) {
    const Wl = B.WALLS[k],
      rand = s < 0 ? Wl.a0 + 0.1 : Wl.a1 - 0.1;
    let g = rand;
    for (const q of B.OPS[k]) {
      if (q === op) continue;
      if (s < 0 && q.a1 <= op.a0 + 1e-6) g = Math.max(g, q.a1 + 0.09);
      if (s > 0 && q.a0 >= op.a1 - 1e-6) g = Math.min(g, q.a0 - 0.09);
    }
    return s < 0 ? op.a0 - 0.08 - g : g - op.a1 - 0.08;
  }
  // shutters, folded open against the wall: three boards, two battens with a brace; under the window a box of geraniums
  function laeden(K, o, B) {
    const w = anWand(K);
    let paare = 0,
      kaesten = 0;
    K.phase(6);
    for (const { k, Wl, op } of fenster(B)) {
      const b = op.a1 - op.a0,
        h = op.h - op.s;
      if (op.s < B.zf + 0.4 || h < 0.6 || op.n > 2) continue;
      const lb = Math.min(b / 2, 0.5),
        z0 = op.s - 0.015,
        z1 = op.h + 0.05,
        da = [-1, 1].filter(s => platz(B, k, op, s) >= lb * 0.72);
      for (const s of da) {
        const br = Math.min(lb, platz(B, k, op, s)),
          a = s < 0 ? op.a0 - 0.08 - br : op.a1 + 0.08,
          id = k + Math.round((op.a0 + op.a1) * 50) + (s < 0 ? 'l' : 'r'),
          nb = br > 0.36 ? 4 : 3;
        K.teil('Klappladen', id);
        for (let i = 0; i < nb; i++)
          w('laden', Wl, a + (br * i) / nb + 0.002, a + (br * (i + 1)) / nb - 0.002, -0.042, -0.018, z0, z1, 'z');
        for (const z of [z0 + h * 0.16, z1 - h * 0.16])
          w('laden', Wl, a + 0.02, a + br - 0.02, -0.058, -0.042, z - 0.035, z + 0.035, null);
        // hinges of iron at the window's side and the hook that holds the leaf open
        for (const z of [z0 + h * 0.16, z1 - h * 0.16]) {
          const e = s < 0 ? a + br : a;
          w(
            'ofen',
            Wl,
            Math.min(e, e - s * -0.14),
            Math.max(e, e - s * -0.14),
            -0.063,
            -0.058,
            z - 0.012,
            z + 0.012,
            null,
            { cast: false }
          );
        }
      }
      paare += da.length / 2;
      // the box of flowers on two brackets below the sill
      K.teil('Blumenkasten', k + Math.round((op.a0 + op.a1) * 50));
      const a0 = op.a0 - 0.02,
        a1 = op.a1 + 0.02,
        zk = op.s - 0.05;
      w('laden', Wl, a0, a1, -0.21, -0.045, zk - 0.16, zk, null);
      w('erde', Wl, a0 + 0.015, a1 - 0.015, -0.195, -0.06, zk, zk + 0.004, null, { cast: false });
      kaesten++;
      // what grows in it, as pictures of the real plants (gbau/gb_karten.js): geraniums from the end of May to the first frost, some of them
      // leaning over the edge; pansies in spring; fir twigs in winter – each shows only in its own weeks
      const n = Math.max(3, Math.round((a1 - a0) / 0.17)),
        aus = Wl.run === 'x' ? [0, Wl.out, 0] : [Wl.out, 0, 0];
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / n + 0.02 * (zuf(i, 1) - 0.5),
          vor = i % 2 ? 0.16 : 0.11, // two rows, one behind the other
          neigt = i % 2 ? 0.75 : 0.12,
          auf = [aus[0] * neigt, aus[1] * neigt, 1 - neigt * 0.35],
          y = Wl.t + Wl.out * vor,
          ort = Wl.run === 'x' ? [a, y, zk] : [y, a, zk],
          s = Math.round((op.a0 + op.a1) * 50 + Wl.t * 170) + i * 7;
        K.pflanze('geranie', ort, 0.72, s, { auf });
        K.pflanze('stiefmuetterchen', ort, 1, s + 1);
        K.pflanze('tannengruen', ort, 1.1, s + 2, { auf });
      }
    }
    if (paare) K.fl('Türen und Fenster', 'Klappläden aus Lärche mit Kloben (Paar)', paare, 'Stück');
    if (kaesten) K.fl('Türen und Fenster', 'Blumenkasten aus Lärche, bepflanzt', kaesten, 'Stück');
  }
  // ---------------------------------------------------------------- the lantern ----------------------------------------------------------------
  // beside the door, on the side of its handle, at eye level: wall plate, arm, a glass body with a small roof (its glass glows, no light of its own)
  function laterne(K, o, B) {
    const D = B.door,
      Wl = B.WALLS.v,
      w = anWand(K);
    if (!D || !Wl) return;
    const s = platz(B, 'v', D, 1) >= 0.12 ? 1 : platz(B, 'v', D, -1) >= 0.12 ? -1 : 0;
    if (!s) return;
    const frei = Math.min(0.3, platz(B, 'v', D, s)),
      a = s > 0 ? D.a1 + 0.08 + frei / 2 : D.a0 - 0.08 - frei / 2,
      z = Math.min(B.zf + 1.72, D.h - 0.12);
    K.phase(6);
    K.teil('Laterne');
    const e = (a0, a1, p, q, z0, z1) => w('ofen', Wl, a + a0, a + a1, p, q, z + z0, z + z1, null, { cast: false });
    e(-0.03, 0.03, -0.03, 0, 0.04, 0.24); // the plate on the wall
    e(-0.008, 0.008, -0.13, -0.03, 0.2, 0.216); // the arm
    e(-0.008, 0.008, -0.13, -0.114, 0.155, 0.2);
    // the little roof in three steps, the floor, the four bars
    e(-0.075, 0.075, -0.197, -0.047, 0.1, 0.115);
    e(-0.055, 0.055, -0.177, -0.067, 0.115, 0.135);
    e(-0.03, 0.03, -0.152, -0.092, 0.135, 0.158);
    e(-0.058, 0.058, -0.18, -0.064, -0.09, -0.078);
    for (const x of [-0.055, 0.045]) for (const y of [-0.177, -0.077]) e(x, x + 0.01, y, y + 0.01, -0.078, 0.1);
    w('lampe', Wl, a - 0.043, a + 0.043, -0.165, -0.079, z - 0.075, z + 0.095, null, { cast: false });
    K.fl('Ausstattung', 'Laterne neben der Tür', 1, 'Stück');
    // in the evening it lights the wall, the door and the step – worked out by gb_haus_schein.js (natur-haeuser) where that is there; its light is
    // outside, the room (lichtRaum) stays as dark as it is
    B.licht = [{ c: [a, Wl.t + Wl.out * 0.122, z + 0.02], k: 0.28, r: 2.6 }];
    B.lichtRaum = { box: [-o.w / 2 + CL, o.w / 2 - CL, -o.d / 2 + CL, o.d / 2 - CL, 0, 9] };
  }
  // ---------------------------------------------------------------- the bench ----------------------------------------------------------------
  // What a small house needs to be liked costs nothing: a bench of a leftover plank on two pieces of a trunk, beside the door where its leaf does
  // not swing, on the ground or on the porch
  function bank(K, o, B) {
    const D = B.door;
    if (!D) return;
    const hw = o.w / 2,
      hd = o.d / 2,
      weg = D.dbl ? 0.42 : 0.16, // from the casing
      a0 = D.a1 + weg,
      l = Math.min(1.3, hw - 0.06 - a0);
    if (l < 0.62) return;
    const z = B.ver > 0 ? B.zf : 0,
      y0 = hd + 0.07,
      y1 = y0 + 0.31,
      h = 0.44,
      x1 = a0 + l;
    K.phase(8);
    K.teil('Bank');
    for (const [i, x] of [a0 + 0.17, x1 - 0.17].entries()) {
      K.pipe('stamm', 'z', [x, (y0 + y1) / 2, z + (h - 0.045) / 2], h - 0.045, 0.115 + 0.012 * i, {
        r2: 0.125 + 0.01 * i,
      });
      K.col(x - 0.12, x + 0.12, y0, y1, z, z + h);
    }
    // the plank keeps the line of the trunk: not quite straight at its front edge
    const v = [0, 0.018, 0.006, 0.022, 0.004],
      n = v.length - 1;
    for (let i = 0; i < n; i++)
      K.box(
        'moebel',
        a0 + (l * i) / n,
        a0 + (l * (i + 1)) / n,
        y0,
        y1 + (v[i] + v[i + 1]) / 2,
        z + h - 0.045,
        z + h,
        'x'
      );
    K.fl('Ausstattung', 'Bank aus Resten, auf zwei Stammstücken', 1, 'Stück');
  }
  // ---------------------------------------------------------------- inside: insulation, lining, floor ----------------------------------------------------------------
  function daemmung(K, o, B) {
    const w = anWand(K),
      hw = o.w / 2,
      hd = o.d / 2,
      tan = Math.tan((o.neig * Math.PI) / 180);
    let m2 = 0;
    for (const k of ['v', 'h', 'l', 'r']) {
      const Wl = B.WALLS[k],
        zt = B.zf + Wl.top,
        a0 = Wl.run === 'x' ? -hw + T : -hd + T,
        a1 = -a0,
        L = (B.OPS[k] || []).map(op => ({ a0: op.a0 - 0.002, a1: op.a1 + 0.002, s: op.lw ? B.zf : op.s, h: op.h }));
      for (const [p, q, z0, z1] of felder(a0, a1, B.zf + 0.002, zt - 0.002, L)) {
        // between the posts (their faces stay 4 mm before it), then the boards over it
        K.phase(6);
        K.teil('Dämmung', k);
        w('daemmung', Wl, p, q, CL + 0.006, T - 0.004, z0, z1, null, { cast: false });
        K.teil('Innenverkleidung', k);
        w('schal', Wl, p, q, T, T + 0.012, z0, z1, 'z', { cast: false });
        m2 += (q - p) * (z1 - z0);
      }
    }
    // the ceiling: boards under the rafters
    const R = B.R;
    if (R && R.kind) {
      const zu = b =>
          R.kind === 'sattel' ? R.zE + (R.half - Math.abs(b)) * tan : R.zE + (R.dir < 0 ? hd - b : b + hd) * tan,
        i0 = R.ax === 'y' ? -hd + T : -hw + T,
        i1 = -i0,
        b1 = (R.ax === 'y' ? hw : hd) - T;
      for (const [p, q] of R.kind === 'sattel'
        ? [
            [-b1, 0],
            [0, b1],
          ]
        : [[-b1, b1]]) {
        K.phase(6);
        K.teil('Innendecke', p < 0 ? 'l' : 'r');
        K.prism(
          'schal',
          R.ax,
          i0,
          i1,
          [
            [p, zu(p) - 0.014],
            [q, zu(q) - 0.014],
            [q, zu(q) - 0.002],
            [p, zu(p) - 0.002],
          ],
          { cast: false }
        );
        m2 += ((q - p) / Math.cos(Math.atan(tan))) * (i1 - i0);
      }
      // the gables above the walls: insulated and lined in the same plane, over the king post
      const l = 0.012, // the boards
        d = 0.018, // the strips over every joint
        decke = b => zu(b) - 0.014,
        zw = k => B.zf + B.WALLS[k].top - 0.002,
        seiten = R.ax === 'y' ? ['h', 'v'] : ['l', 'r'], // the walls across the roof's axis, and those along it
        laengs = R.ax === 'y' ? ['l', 'r'] : ['h', 'v'],
        B0 = R.kind === 'sattel' ? [-b1, 0, b1] : [-b1, b1];
      for (const [n, k] of seiten.entries()) {
        const z0 = zw(k),
          oben = B0.map(b => [b, Math.max(z0, decke(b))]),
          hoch = Math.max(...oben.map(p => p[1])) - z0,
          a = n ? i1 - l : i0;
        K.phase(6);
        K.teil('Innenverkleidung', k);
        if (hoch > 0.05) {
          // (a side that begins at the wall's top has no edge of its own)
          const unten = [
            [-b1, z0],
            [b1, z0],
          ].filter(p => !oben.some(q => q[0] === p[0] && q[1] - z0 < 1e-3));
          K.prism('schal', R.ax, a, a + l, [...unten, ...oben.slice().reverse()], { cast: false });
          m2 += b1 * hoch; // (a triangle, over a ridge or up to the high side)
        }
        // a strip where they meet the ceiling
        for (let i = 1; i < oben.length; i++) {
          const [p, q] = [oben[i - 1], oben[i]],
            t = n ? i1 - l - d : i0 + l;
          K.prism('holz', R.ax, t, t + d, [[p[0], p[1] - 0.045], [q[0], q[1] - 0.045], q, p], { cast: false });
        }
      }
      // … and along the eaves, over the gap between the wall's boards and the ceiling
      for (const [n, k] of laengs.entries()) {
        const b = n ? b1 - l - d : -b1 + l,
          z1 = Math.min(decke(b), decke(b + d)),
          z0 = Math.min(zw(k), z1) - 0.035;
        K.teil('Innenverkleidung', k);
        if (R.ax === 'y') K.box('holz', b, b + d, i0 + l, i1 - l, z0, z1, 'y', { cast: false });
        else K.box('holz', i0 + l, i1 - l, b, b + d, z0, z1, 'x', { cast: false });
      }
    }
    // a skirting board round the floor, open at the doors
    for (const k of ['v', 'h', 'l', 'r']) {
      const Wl = B.WALLS[k],
        a1 = (Wl.run === 'x' ? hw : hd) - T - 0.012,
        L = (B.OPS[k] || [])
          .filter(op => op.lw || op.s <= B.zf + 0.06)
          .map(op => ({ a0: op.a0 - 0.05, a1: op.a1 + 0.05, s: B.zf, h: op.h }));
      K.phase(6);
      K.teil('Innenverkleidung', k);
      for (const [p, q] of felder(-a1, a1, B.zf + 0.002, B.zf + 0.062, L))
        w('holz', Wl, p, q, T + 0.012, T + 0.026, B.zf + 0.002, B.zf + 0.062, Wl.run, { cast: false });
    }
    K.fl('Wände', 'Dämmung aus Holzfaser, 6 cm', r2(m2));
    K.fl('Wände', 'Innenverkleidung (Profilbretter 12 mm)', r2(m2));
  }
  // ---------------------------------------------------------------- the roof ----------------------------------------------------------------
  // tongues cut into a second board along the verge, and a post on the gable's tip
  function zier(K, o, B) {
    const R = B.R;
    if (!R || R.kind !== 'sattel') return;
    const tan = Math.tan((R.neig * Math.PI) / 180),
      cos = Math.cos((R.neig * Math.PI) / 180),
      be = R.half + R.ov,
      zu = b => R.zE + (R.half - b) * tan,
      n = Math.max(6, Math.round(be / 0.115)),
      st = be / n;
    K.phase(5);
    for (const [a, out] of [
      [R.a1 + 0.022, 1],
      [R.a0 - 0.022, -1],
    ]) {
      const p = Math.min(a, a + out * 0.014),
        q = Math.max(a, a + out * 0.014);
      for (const s of [-1, 1]) {
        K.teil('Zierbrett', (out > 0 ? 'v' : 'h') + (s > 0 ? 'r' : 'l'));
        for (let i = 0; i < n; i++) {
          const b0 = i * st,
            b1 = b0 + st,
            t = [0.02, 0.05, 0.062, 0.05, 0.02], // a round tongue
            P = [
              [b0, zu(b0) + 0.035],
              [b1, zu(b1) + 0.035],
            ];
          for (let j = 4; j >= 0; j--) {
            const b = b0 + st * (0.04 + 0.23 * j);
            P.push([b, zu(b) - t[j]]);
          }
          K.prism(
            'trim',
            R.ax,
            p,
            q,
            P.map(([b, z]) => [s * b, z]),
            { cast: false }
          );
        }
      }
      // the post: square, tapering to a point, held by the two boards
      const z = R.zE + R.half * tan,
        m =
          R.ax === 'y'
            ? (x0, x1, y0, y1, z0, z1) => K.box('trim', x0, x1, Math.min(y0, y1), Math.max(y0, y1), z0, z1, 'z')
            : (x0, x1, y0, y1, z0, z1) => K.box('trim', Math.min(y0, y1), Math.max(y0, y1), x0, x1, z0, z1, 'z');
      K.teil('Giebelspieß', out > 0 ? 'v' : 'h');
      const v0 = a + out * 0.0,
        v1 = a + out * 0.05;
      m(-0.03, 0.03, v0, v1, z - 0.22, z + 0.34);
      m(-0.045, 0.045, v0 - out * 0.01, v1 + out * 0.012, z + 0.2, z + 0.225);
      K.prism('trim', R.ax, Math.min(v0, v1), Math.max(v0, v1), [
        [-0.03, z + 0.34],
        [0.03, z + 0.34],
        [0, z + 0.45],
      ]);
      K.prism('trim', R.ax, Math.min(v0, v1), Math.max(v0, v1), [
        [-0.03, z - 0.22],
        [0, z - 0.3],
        [0.03, z - 0.22],
      ]);
    }
    K.fl('Dach', 'Geschnitztes Ortgangbrett', r2((4 * be) / cos), 'm');
    K.fl('Dach', 'Giebelspieß aus Lärche', 2, 'Stück');
  }
  // the sides of a roof as gb_bau.js drew them: the covering's prism, its lower and its upper edge
  const DECKEN = K => K.P.filter(p => p.bt === 'Deckung' && p.t === 'prism');
  // roofing felt is held down by battens nailed on it from the eaves to the ridge – what one sees first of a simple roof. Not on a flat one: there
  // they would hold the water back
  function pappleisten(K, o) {
    if (o.deck !== 'pappe' || o.neig < 7) return;
    K.phase(5);
    for (const [i, p] of DECKEN(K).entries()) {
      const [, , o1, o0] = p.poly, // its upper face
        q = (a, b, k, h) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + h],
        l = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]),
        n = Math.max(2, Math.round((p.a1 - p.a0 - 0.5) / 0.85)),
        // (short of the ridge, where the last strip of felt lies over it, and of the eaves' edge)
        ab = o0[1] > o1[1] ? [0.17 / l, 1 - 0.05 / l] : [0.05 / l, 1 - 0.05 / l];
      for (let j = 0; j <= n; j++) {
        const a = p.a0 + 0.2 + ((p.a1 - p.a0 - 0.4) * j) / n + 0.05 * (zuf(i * 9 + j, 90) - 0.5),
          b = 0.02 + 0.004 * zuf(i * 9 + j, 91);
        K.teil('Pappleiste', i + '-' + j);
        K.prism('trim', p.ax, a - b, a + b, [
          q(o0, o1, ab[0], 0),
          q(o0, o1, ab[1], 0),
          q(o0, o1, ab[1], 0.026),
          q(o0, o1, ab[0], 0.026),
        ]);
      }
      K.holz('Dach', 'Leiste auf der Dachpappe', [4.8, 2.4], l * (ab[1] - ab[0]), n + 1);
    }
  }
  // plain tiles: the same slope, the row of the list and the ridge by their own names
  function ziegel(K) {
    zeilen(K, 'Dachziegel', 'Biberschwanzziegel, doppelt gedeckt');
    zeilen(K, 'Firstabdeckung', 'Firstziegel in Mörtel');
  }
  // a green roof ends in a strip of pebbles, so that rain runs off and no root creeps under the edge
  const RAND = 0.16;
  function kiesrand(K, o) {
    if (o.deck !== 'gruen') return;
    K.phase(5);
    for (const [i, p] of DECKEN(K).entries()) {
      const [, , o1, o0] = p.poly, // its upper face
        l = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]),
        P = (k, h) => [o0[0] + (o1[0] - o0[0]) * k, o0[1] + (o1[1] - o0[1]) * k + h],
        st = (a0, a1, k0, k1, g) => {
          K.teil('Kiesstreifen', i + g);
          K.prism('kies', p.ax, a0, a1, [P(k0, -0.03), P(k1, -0.03), P(k1, -0.008), P(k0, -0.008)]);
        },
        e = 0.012,
        r = RAND / l;
      st(p.a0 + e, p.a1 - e, e / l, r, 'u');
      st(p.a0 + e, p.a1 - e, 1 - r, 1 - e / l, 'o');
      st(p.a0 + e, p.a0 + RAND, r, 1 - r, 'l');
      st(p.a1 - RAND, p.a1 - e, r, 1 - r, 'r');
      K.fl('Dach', 'Kiesstreifen am Rand des Gründachs', r2(2 * (l + p.a1 - p.a0) * RAND));
    }
  }
  // ---------------------------------------------------------------- how it is drawn ----------------------------------------------------------------
  // every board, every tile: only the surface of a part changes (gb_budget_fein.js), not the part
  const WAND = ['v', 'h', 'l', 'r'];
  function fein(K, T0, o, B) {
    const tan = Math.tan((o.neig * Math.PI) / 180);
    if (T0.kind === 'haus' && B.WALLS && o.wand !== 'glas') {
      const foto = GBBDAT.FOTO[GBBDAT.foto(o)],
        fuss = (o.qSockel ? GBBDAT.STEIN : 0.12) + 0.02,
        art = o.wand === 'block' ? 'block' : o.wand === 'stulp' ? 'stulp' : 'brett',
        glatt = o.qHolz !== 'fichte';
      for (const p of K.P) {
        const leiste = p.bt === 'Deckleiste' || p.bt === 'Giebelleiste',
          Wl = leiste || p.bt === 'Schalung' || p.bt === 'Giebelschalung' ? B.WALLS[p.bg] : null;
        if (!Wl || (p.m !== 'fassV' && p.m !== 'fassH')) continue;
        p.fein = {
          art: leiste ? 'leiste' : art,
          run: Wl.run,
          out: Wl.out,
          t: Wl.t,
          w: WAND.indexOf(p.bg),
          fuss,
          foto,
          glatt,
        };
        if (art === 'block') p.fein.h = 0.128;
      }
    }
    const biber = o.qDeck === 'biber',
      dach = {
        pappe: 'pappe',
        schindel: 'schindel',
        well: 'welle',
        blech: 'falz',
        gruen: 'sedum',
        ziegel: biber ? 'biber' : null,
      }[o.deck],
      first = { pappe: 'firstpappe', schindel: 'firstschindel', ziegel: biber ? 'first' : null }[o.deck];
    if (dach) for (const p of DECKEN(K)) p.fein = { art: dach, rand: dach === 'sedum' ? RAND : 0 };
    if (first) for (const p of K.P) if (p.bt === 'Firstabdeckung' && p.t === 'box') p.fein = { art: first, tan };
    for (const p of K.P) if (p.bt === 'Pappleiste') p.fein = { art: 'latte' };
    // the raw boards of the simplest house round doors, windows, corners and the roof
    if (o.qHolz === 'fichte' && !GBBDAT.ROH.has(o.farbe))
      for (const p of K.P)
        if (p.m === 'trim' && !p.fein && (p.t === 'box' || (p.t === 'prism' && p.poly.length === 4)))
          p.fein = { art: 'bohle' };
  }
  // the weathercock on the ridge: sheet copper cut out by hand, on a rod with two balls; under it the arrow
  const HAHN = [
    [-0.02, 0],
    [0.03, 0],
    [0.075, 0.035],
    [0.095, 0.085],
    [0.09, 0.125],
    [0.105, 0.15],
    [0.137, 0.156],
    [0.108, 0.172],
    [0.112, 0.19],
    [0.1, 0.217],
    [0.09, 0.196],
    [0.078, 0.221],
    [0.069, 0.193],
    [0.055, 0.208],
    [0.05, 0.172],
    [0.035, 0.125],
    [-0.01, 0.095],
    [-0.055, 0.11],
    [-0.08, 0.16],
    [-0.1, 0.207],
    [-0.137, 0.207],
    [-0.118, 0.17],
    [-0.163, 0.166],
    [-0.135, 0.13],
    [-0.175, 0.112],
    [-0.13, 0.085],
    [-0.152, 0.055],
    [-0.1, 0.045],
    [-0.06, 0.02],
  ];
  function hahn(K, o, B) {
    const RD = B.R;
    if (!RD || RD.kind !== 'sattel') return;
    const tan = Math.tan((RD.neig * Math.PI) / 180),
      z = RD.zE + RD.half * tan + 0.16,
      a = RD.a0 + (RD.a1 - RD.a0) * 0.42, // where the eye looks for it: behind the front, before the middle of the ridge
      quer = RD.ax === 'y' ? 'x' : 'y', // it looks along the ridge
      ort = zz => (RD.ax === 'y' ? [0, a, zz] : [a, 0, zz]),
      blech = (P, f = 1, dz = 0) =>
        K.prism(
          'kupfer',
          quer,
          -0.003,
          0.003,
          P.map(([b, h]) => [a - b * f, z + dz + h * f]),
          { cast: true }
        );
    K.phase(5);
    K.teil('Wetterhahn');
    K.pipe('kupfer', 'z', ort(z + 0.19), 0.62, 0.0085, { cap: true });
    K.ball('kupfer', ort(z + 0.06), 0.03, 1, 2);
    K.ball('kupfer', ort(z + 0.3), 0.021, 1, 2);
    // the arrow: its bar, its head, its fin
    blech([
      [-0.24, 0.2],
      [0.24, 0.2],
      [0.24, 0.212],
      [-0.24, 0.212],
    ]);
    blech([
      [0.22, 0.165],
      [0.31, 0.206],
      [0.22, 0.247],
    ]);
    blech([
      [-0.31, 0.156],
      [-0.2, 0.2],
      [-0.2, 0.212],
      [-0.31, 0.256],
      [-0.275, 0.206],
    ]);
    blech(HAHN, 1.32, 0.42);
    K.fl('Dach', 'Wetterhahn aus Kupfer', 1, 'Stück');
  }
  // round a base of stone runs a strip of pebbles: the rain from the roof seeps away there, no lawn grows up the wall
  const TRAUF = 0.3;
  function traufstreifen(K, o, B) {
    const hw = o.w / 2,
      hd = o.d / 2,
      y1 = hd + (B.ver || 0),
      z0 = -0.12,
      z1 = 0.018,
      st = (k, x0, x1, y0, yb) => {
        K.teil('Traufstreifen', k);
        K.box('kies', x0, x1, y0, yb, z0, z1, 'x', { cast: false });
      };
    K.phase(7);
    st('h', -hw - TRAUF, hw + TRAUF, -hd - TRAUF, -hd);
    st('v', -hw - TRAUF, hw + TRAUF, y1, y1 + TRAUF + 0.004); // (a hair wider than the stone step on it)
    st('l', -hw - TRAUF, -hw, -hd, y1);
    st('r', hw, hw + TRAUF, -hd, y1);
    K.fl('Fundament', 'Traufstreifen aus Kies, 30 cm breit', r2(2 * (o.w + y1 + hd) + 4 * TRAUF), 'm');
    // no blade of grass in it
    B.bareL = [[-hw - TRAUF, hw + TRAUF, -hd - TRAUF, y1 + TRAUF]];
  }
  // copper instead of zinc, an oak barrel with iron hoops instead of the plastic butt
  function kupfer(K) {
    for (const p of K.P) if (p.bt === 'Dachrinne' || p.bt === 'Fallrohr') p.m = 'kupfer';
    // (v25-sinn: one on each side)
    for (const seite of ['', '2']) {
      const T2 = K.P.filter(p => p.bt === 'Regentonne' && p.t === 'pipe' && (p.bg || '') === seite);
      if (T2.length < 2) continue;
      const [x, y] = T2[0].c;
      Object.assign(T2[0], { m: 'eiche', c: [x, y, 0.245], len: 0.45, r: 0.31, r2: 0.25, cap: true, seg: 18 });
      Object.assign(T2[1], { m: 'eiche', c: [x, y, 0.695], len: 0.45, r: 0.25, r2: 0.31, cap: true, seg: 18 });
      K.phase(7);
      K.teil('Regentonne', seite);
      for (const [z, r] of [
        [0.07, 0.262],
        [0.33, 0.302],
        [0.61, 0.302],
        [0.87, 0.262],
      ])
        K.pipe('ofen', 'z', [x, y, z], 0.035, r, { seg: 18 });
    }
    zeilen(K, 'Dachrinne (halbrund, Zink)', 'Dachrinne (halbrund, Kupfer)');
    zeilen(K, 'Fallrohr', 'Fallrohr (Kupfer)');
    zeilen(K, 'Regentonne 200 l', 'Regenfass aus Eiche, 225 l');
  }
  // ---------------------------------------------------------------- the porch ----------------------------------------------------------------
  // stronger posts, knee braces with a gentle curve from every post to the plate, oak pegs where they meet
  function veranda(K, o, B) {
    const stark = o.qBalken === 'stark';
    if (stark) {
      for (const p of K.P)
        if (p.bt === 'Verandapfosten' && p.t === 'box')
          p.a = [p.a[0] - 0.015, p.a[1] + 0.015, p.a[2] - 0.03, p.a[3], p.a[4], p.a[5]];
      for (const e of K.L) if (e.kat === 'Veranda' && e.bez === 'Pfosten' && e.q) e.q = [12, 12];
    }
    if (o.qVerb !== 'zapfen') return;
    const PF = K.P.filter(p => p.bt === 'Verandapfosten' && p.t === 'box');
    if (!PF.length) return;
    let nb = 0,
      nn = 0;
    K.phase(3);
    for (const p of PF) {
      const [x0, x1, y0, y1, , zt] = p.a,
        ym = (y0 + y1) / 2;
      for (const s of [-1, 1]) {
        const xa = s > 0 ? x1 : x0,
          l = 0.5;
        if (xa + s * l > o.w / 2 + 0.01 || xa + s * l < -o.w / 2 - 0.01) continue;
        K.teil('Verandakopfband', (s > 0 ? 'r' : 'l') + Math.round(xa * 100));
        // a brace 7 cm strong, its lower edge drawn in a shallow curve
        const P = [
          [xa, zt - l],
          [xa, zt - l + 0.1],
          [xa + s * (l - 0.1), zt],
          [xa + s * l, zt],
          [xa + s * l * 0.6, zt - l * 0.3],
          [xa + s * l * 0.27, zt - l * 0.63],
        ];
        K.prism('holz', 'y', ym - 0.035, ym + 0.035, P);
        nb++;
        K.teil('Holznagel', (s > 0 ? 'r' : 'l') + Math.round(xa * 100));
        for (const [x, z] of [
          [xa + s * 0.035, zt - l + 0.075],
          [xa + s * (l - 0.075), zt - 0.035],
        ]) {
          K.pipe('eiche', 'y', [x, y1 - 0.02, z], 0.05, 0.011, { cap: true });
          nn++;
        }
      }
    }
    if (nb) K.holz('Veranda', 'Kopfband', [7, 12], 0.72, nb);
    if (nn) K.fl('Veranda', 'Holznägel aus Eiche, 20 mm', nn * 2, 'Stück');
  }
  // ---------------------------------------------------------------- the whole ----------------------------------------------------------------
  function dazu(K, T0, o, B) {
    if (!B || !GBBDAT.hat(o)) return;
    // the list says which boards to buy
    if (T0.kind === 'haus' && o.wand !== 'glas')
      for (const e of K.L)
        if (!e.q && e.kat === 'Wände' && GBBDAT.SCHALUNG.some(s => e.bez.startsWith(s)))
          e.bez += ', ' + GBBDAT.HOLZ[o.qHolz || ''];
    if (T0.kind === 'haus' && B.WALLS) {
      if (o.qSockel) {
        sockel(K, o, B);
        traufstreifen(K, o, B);
      }
      if (o.qAnker) anker(K, o);
      if (o.qBoden === 'eiche') {
        for (const p of K.P) if ((p.bt === 'Diele' || p.bt === 'Türschwelle') && p.m === 'boden') p.m = 'eiche';
        zeilen(K, 'Dielen 27 mm', 'Dielen Eiche 27 mm');
      }
      if (o.qDaemm) daemmung(K, o, B);
      if (o.qBlech) bleche(K, o, B);
      if (o.qSprossen) {
        sprossen(K, o, B);
        gesims(K, B);
      }
      if (o.qLaden) laeden(K, o, B);
      if (o.qLicht) laterne(K, o, B);
      if (o.qBank) bank(K, o, B);
      if (o.qEisen) {
        const n = B.doors.length;
        K.phase(6);
        if (n) K.fl('Türen und Fenster', 'Bänder, Riegel und Griff vom Schmied', n, 'Stück');
      }
      if (B.ver > 0) veranda(K, o, B);
    }
    if (o.qDeck === 'biber') ziegel(K);
    pappleisten(K, o);
    kiesrand(K, o);
    if (o.qZier) zier(K, o, B);
    if (o.qHahn) hahn(K, o, B);
    if (o.qRinne === 'kupfer') kupfer(K);
    fein(K, T0, o, B);
    K.phase(0);
  }
  return { dazu, streifen };
})();
