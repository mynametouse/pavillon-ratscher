// ===================== echt-bauen assistent: the pictures of the assistant (GBASSIBILD, pure) =====================
// Small drawings as SVG text, for somebody who does not read plans:
//   GBASSIBILD.bau(p, w)      a proposal of GBASSI at its wall, drawn from its real parts and the house as measured: under the gable from
//                             the front (roof below roof), leaning, on the roof or before the house from the side (how the two roofs meet),
//                             on its own in the garden from the front – with a person of 1.75 m for the size
//   GBASSIBILD.wand(w)        a wall as one sees it from the garden: its outline under the roof, doors and windows
//   GBASSIBILD.ic(id, px)     the signs of the answers (line drawings, currentColor)
//   GBASSIBILD.mass(id, o)    how a measure is taken: one clear sketch each (o.wert: the number written at the arrow; o.gross: for print)
// Colours of the drawings are fixed (paper, wood, glass), lines and letters of the measuring sketches follow the page (currentColor,
// --larch), so that they read in light and dark and on white paper.
import { GBPASSREIN as PR } from './gb_passung_rein.js';
export const GBASSIBILD = (() => {
  const { MASS } = PR,
    S = 40, // units per metre
    n1 = v => (Math.round(v * S * 10) / 10).toString();
  // ---------------------------------------------------------------- buildings ----------------------------------------------------------------
  // material → [layer from back to front, fill, opacity]
  const STOFF = [
    [/^(erde|kies|fl_kies|beton|platte|ofenstein|asche)$/, 0, '#bdb7a8', 1],
    [/^(blatt|pflanze|stiel)/, 1, '#6f9457', 1],
    [/^(ton|kiste|stoff|teppich|tasse|lampe|reifen|liner)$/, 1, '#b98a63', 1],
    [/^(moebel|stamm|scheit|scheitend|schal|ofen|orange|zitrone)/, 1, '#a88762', 1],
    [/^(fass|boden)/, 2, '#c9a271', 1],
    [/^(glas|wgsteg|wasser)/, 3, '#9ecbd6', 0.42],
    [/^(holz|trim)/, 4, '#8d6a45', 1],
    [/^dach_glas/, 5, '#9ecbd6', 0.55],
    [/^dach_gruen/, 5, '#7f9a55', 1],
    [/^dach_/, 5, '#6d6358', 1],
    [/^(zink|stahl|tonne)/, 6, '#7c878b', 1],
  ];
  const stoff = m => STOFF.find(e => e[0].test(m)) || [null, 2, '#b99d78', 1];
  // a part seen from the front (vorn: x against z, mirrored – one looks at the house) or from the side (y against z) → its outline
  function umriss(p, vorn, X) {
    const R = (a, b, z0, z1) => [
        [X(a), z0],
        [X(b), z0],
        [X(b), z1],
        [X(a), z1],
      ],
      ax = vorn ? 'y' : 'x';
    if (p.t === 'box') return vorn ? R(p.a[0], p.a[1], p.a[4], p.a[5]) : R(p.a[2], p.a[3], p.a[4], p.a[5]);
    if (p.t === 'prism') {
      if (p.ax === ax) return p.poly.map(([b, z]) => [X(b), z]);
      const z = p.poly.map(q => q[1]);
      return R(p.a0, p.a1, Math.min(...z), Math.max(...z));
    }
    if (p.t === 'pipe') {
      const [cx, cy, cz] = p.c,
        c = vorn ? cx : cy,
        l = p.len / 2;
      if (p.ax === 'z') return R(c - p.r, c + p.r, cz - l, cz + l);
      if (p.ax === ax) return R(c - p.r, c + p.r, cz - p.r, cz + (p.half ? 0 : p.r));
      return R(c - l, c + l, cz - p.r, cz + (p.half ? 0 : p.r));
    }
    if (p.t === 'ball') {
      const c = vorn ? p.c[0] : p.c[1],
        rz = p.r * (p.sz || 1);
      return Array.from({ length: 8 }, (_, i) => [
        X(c + Math.cos((i * Math.PI) / 4) * p.r),
        p.c[2] + Math.sin((i * Math.PI) / 4) * rz,
      ]);
    }
    if (p.t === 'stab') {
      const i = vorn ? 0 : 1,
        a = [p.von[i], p.von[2]],
        b = [p.bis[i], p.bis[2]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        h = Math.max(...p.q) / 2,
        n = [(-(b[1] - a[1]) / l) * h, ((b[0] - a[0]) / l) * h];
      return [
        [X(a[0] + n[0]), a[1] + n[1]],
        [X(b[0] + n[0]), b[1] + n[1]],
        [X(b[0] - n[0]), b[1] - n[1]],
        [X(a[0] - n[0]), a[1] - n[1]],
      ];
    }
    return null;
  }
  const pfad = P => 'M' + P.map(q => n1(q[0]) + ' ' + n1(-q[1])).join('L') + 'Z';
  // the parts as a few paths, one per material, from back to front
  function teile(parts, vorn, X) {
    const L = new Map();
    for (const p of parts) {
      const P = umriss(p, vorn, X);
      if (!P || P.some(q => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) continue;
      const z = P.map(q => q[1]);
      if (Math.max(...z) < 0.005) continue;
      const [, lage, farbe, deck] = stoff(p.m),
        k = lage + farbe;
      if (!L.has(k)) L.set(k, { lage, farbe, deck, d: [] });
      L.get(k).d.push(pfad(P.map(q => [q[0], Math.max(0, q[1])])));
    }
    return [...L.values()]
      .sort((a, b) => a.lage - b.lage)
      .map(
        e =>
          `<path d="${e.d.join('')}" fill="${e.farbe}"${e.deck < 1 ? ` fill-opacity="${e.deck}"` : ''} stroke="#4a3f33" stroke-opacity=".45" stroke-width=".7"/>`
      )
      .join('');
  }
  // the house from the side: its wall, its roof over the wall and before it (from the measured grid, over the middle of the new building)
  function hausSeite(W, s) {
    const R = W.R,
      q = 0.05,
      O = [],
      U = [];
    let wand = 0;
    for (let t = -0.55; t < 3.4; t += q) {
      const u = PR.unten(R, s - 0.2, s + 0.2, t, t + q),
        o = PR.oben(R, s - 0.2, s + 0.2, t, t + q);
      if (t <= 0.02 && o) wand = Math.max(wand, o);
      if (u >= MASS.LEER) {
        if (t > 0.05) break;
        continue;
      }
      // (inside the wall's line everything is house: only the roof's skin counts)
      O.push([t + q / 2, o]);
      U.push([t + q / 2, t < 0.02 ? Math.max(0, o - 0.14) : Math.max(u, o - 0.5)]);
    }
    const h = O.length ? Math.max(1.6, O[0][1] - 0.1) : wand || 2.2,
      wz = U.filter(e => e[0] <= 0.06).pop();
    return (
      `<path d="${pfad([
        [-0.6, 0],
        [0, 0],
        [0, wz ? wz[1] : h],
        [-0.6, h],
      ])}" fill="#dcd8cb" stroke="#6d675a" stroke-width=".9"/>` +
      (O.length > 2
        ? `<path d="${pfad([...O, ...U.reverse()])}" fill="#8b8375" stroke="#5a5348" stroke-width=".9"/>`
        : '')
    );
  }
  // the roof's edge over a wall as one sees it from the garden: [s, underside, top] every 10 cm, single things that hang from it smoothed
  function kante(R, aus) {
    const L = [];
    for (let s = -aus; s < R.L + aus - 1e-6; s += 0.1) {
      const u = PR.unten(R, s, s + 0.1, MASS.NAH, 1),
        o = PR.oben(R, s, s + 0.1, 0, 1);
      if (u < MASS.LEER && o) L.push([s + 0.05, Math.max(u, o - 0.45), o]);
    }
    const med = (i, k) => {
      const A = L.slice(Math.max(0, i - 3), i + 4)
        .map(q => q[k])
        .sort((a, b) => a - b);
      return A[A.length >> 1];
    };
    return L.map((q, i) => [q[0], med(i, 1), med(i, 2)]);
  }
  const dach = (K, X) =>
    K.length > 2
      ? `<path d="${pfad([...K.map(q => [X(q[0]), q[2]]), ...K.map(q => [X(q[0]), q[1]]).reverse()])}" fill="#8b8375" stroke="#5a5348" stroke-width=".9"/>`
      : '';
  // the house from the front: its wall up to the verge or the eaves, the roof's edge, doors and windows; x is measured from s0
  function hausVorn(W, s0, X, o = {}) {
    const R = W.R,
      K = kante(R, 0.6),
      Xs = v => X(v - s0),
      hoch = s => {
        const q = K.reduce((a, b) => (!a || Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a), null);
        return K.length > 2 && q && Math.abs(q[0] - s) < 0.4
          ? q[1]
          : PR.oben(R, Math.max(0, s - 0.05), Math.min(R.L, s + 0.05), -0.12, 0.05) || 2;
      },
      w = Array.from({ length: 25 }, (_, i) => (R.L * i) / 24).map(s => [Xs(s), hoch(s)]);
    let h = `<path d="${pfad([[Xs(0), 0], ...w, [Xs(R.L), 0]])}" fill="${o.wand || '#dcd8cb'}" stroke="#6d675a" stroke-width=".9"/>`;
    for (const f of W.oeff || [])
      h += `<path d="${pfad([
        [Xs(f.a), Math.max(0, f.s)],
        [Xs(f.b), Math.max(0, f.s)],
        [Xs(f.b), f.h],
        [Xs(f.a), f.h],
      ])}" fill="${f.tuer ? '#8d6a45' : '#9ecbd6'}" fill-opacity="${f.tuer ? 0.75 : 0.8}" stroke="#4a3f33" stroke-opacity=".6" stroke-width=".8"/>`;
    return h + dach(K, Xs);
  }
  // a person of 1.75 m
  const mensch = (x, z = 0) => {
    const X = v => n1(x + v),
      Z = v => n1(-(z + v));
    return `<g fill="#3a3a36" fill-opacity=".78"><circle cx="${X(0)}" cy="${Z(1.62)}" r="${n1(0.12)}"/><path d="M${X(-0.17)} ${Z(0.86)}V${Z(1.3)}a${n1(0.17)} ${n1(0.17)} 0 0 1 ${n1(0.34)} 0V${Z(0.86)}h${n1(-0.07)}V${Z(0)}h${n1(-0.09)}V${Z(0.76)}h${n1(-0.02)}V${Z(0)}h${n1(-0.09)}V${Z(0.86)}Z"/></g>`;
  };
  const rahmen = (x0, x1, z1, inhalt, label, z0 = -0.18) =>
    `<svg class="gg-assi-bild" xmlns="http://www.w3.org/2000/svg" viewBox="${n1(x0)} ${n1(-z1)} ${n1(x1 - x0)} ${n1(z1 - z0)}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}"><rect x="${n1(x0 - 20)}" y="${n1(0)}" width="${n1(x1 - x0 + 40)}" height="${n1(2)}" fill="#a9b48d"/>${inhalt}</svg>`;
  const text = t => String(t).replace(/[<>&"]/g, '');
  // how far a building reaches to both sides in the drawing
  const weite = (parts, vorn, X) => {
    let a = 9,
      b = -9;
    for (const p of parts)
      for (const q of umriss(p, vorn, X) || []) {
        a = Math.min(a, q[0]);
        b = Math.max(b, q[0]);
      }
    return [a, b];
  };
  function bau(p, w) {
    const B = p.B,
      W = w && w.W,
      f = B.foot,
      zMax = Math.max(
        2.1,
        ...B.parts.map(q => (q.t === 'box' ? q.a[5] : q.t === 'prism' ? Math.max(...q.poly.map(e => e[1])) : 0))
      );
    if (p.form === 'giebel' && W && W.R) {
      const X = v => -v,
        s0 = p.F.s,
        [a, b] = weite(B.parts, true, X);
      return rahmen(
        Math.min(a - 0.8, Math.max(a - 1.5, s0 - W.R.L - 0.5)),
        Math.max(b + 0.4, Math.min(b + 1.1, s0 + 0.5)),
        Math.max(zMax, PR.first(W.R) ? PR.first(W.R).z + 0.35 : zMax) + 0.15,
        hausVorn(W, s0, X) + teile(B.parts, true, X) + mensch(a - 0.38),
        text(p.name) + ' von vorn'
      );
    }
    if (p.form !== 'garten' && W && W.R) {
      const vor = (p.F.fuge || 0) + B.o.d / 2,
        X = v => v + vor,
        drin = !B.facts.geschlossen || B.facts.glas,
        [, b] = weite(B.parts, false, X);
      return rahmen(
        -0.6,
        b + (drin ? 0.25 : 0.85),
        Math.max(zMax, PR.oben(W.R, p.F.s - 0.2, p.F.s + 0.2, -0.5, 1.2) || 0) + 0.2,
        hausSeite(W, p.F.s) +
          teile(B.parts, false, X) +
          mensch(
            drin ? X(B.o.d * 0.08) : b + 0.42,
            drin && B.facts.geschlossen ? 0.2 : drin && p.typ === 'anbau-veranda' ? 0.16 : 0
          ),
        text(p.name) + ' von der Seite'
      );
    }
    // on its own in the garden: from the front, with a porch from the side (one sees it there)
    const vorn = !(f.ver > 0),
      X = vorn ? v => -v : v => v,
      [a, b] = weite(B.parts, vorn, X),
      links = vorn;
    return rahmen(
      a - (links ? 0.85 : 0.3),
      b + (links ? 0.3 : 0.85),
      zMax + 0.2,
      teile(B.parts, vorn, X) + mensch(links ? a - 0.4 : b + 0.42),
      text(p.name) + (vorn ? ' von vorn' : ' von der Seite')
    );
  }
  function wand(w) {
    const X = v => -v;
    if (!w.W || !w.W.R) return '';
    const R = w.W.R,
      z = Math.max(2.4, w.first || 0, PR.oben(R, 0.1, R.L - 0.1, -0.3, 1)) + 0.15;
    if (w.wand === 'pfosten') {
      // an open side: posts under a roof
      let h = '';
      for (let i = 0, n = Math.max(1, Math.round(R.L / 2.4)); i <= n; i++) {
        const s = 0.06 + ((R.L - 0.12) * i) / n;
        h += `<path d="${pfad([
          [X(s - 0.06), 0],
          [X(s + 0.06), 0],
          [X(s + 0.06), 2.1],
          [X(s - 0.06), 2.1],
        ])}" fill="#8d6a45"/>`;
      }
      return rahmen(
        -R.L - 0.4,
        0.4,
        z,
        `<path d="${pfad([
          [X(0), 0],
          [X(R.L), 0],
          [X(R.L), 2.1],
          [X(0), 2.1],
        ])}" fill="#cfcabb" fill-opacity=".5"/>` +
          h +
          dach(kante(R, 0.4), X),
        text(w.name)
      );
    }
    return rahmen(
      -R.L - 0.4,
      0.4,
      z,
      hausVorn(w.W, 0, X, { wand: w.wand === 'glas' ? '#bcd9df' : w.wand === 'blech' ? '#c9cdcb' : '' }),
      text(w.name)
    );
  }
  // ---------------------------------------------------------------- the signs of the answers ----------------------------------------------------------------
  const IC = {
    sitzen: '<path d="M4 12.5h16M5.5 12.5V7h13v5.5M5.5 12.5V19M18.5 12.5V19M9.8 7v5.5M14.2 7v5.5"/>',
    pflanzen:
      '<path d="M7.5 14.5h9l-1.2 5.5H8.7zM12 14.5V8"/><path d="M12 11.5c-3.2 0-5.3-1.7-5.3-4.8 3.2 0 5.3 1.7 5.3 4.8zM12 8.800c0-2.900 1.800-4.500 4.900-4.700 0 3-1.800 4.700-4.900 4.700z"/>',
    regen: '<path d="M3 13.500 12 8.500l9 5M6 12.200V20M18 12.200V20M7 3.500l-.7 2M12 2.800l-.7 2M17 3.500l-.7 2"/>',
    lager: '<path d="M13.500 3.800l6.700 6.700-3 3-6.700-6.700zM12.300 8.700 4 17l3 3 8.300-8.300"/>',
    schlafen:
      '<path d="M3 5.500V19M3 15.500h18V19M21 15.500V13a3 3 0 0 0-3-3h-7.500v5.500"/><circle cx="6.800" cy="12.300" r="1.700"/>',
    schwitzen:
      '<path d="M5 13.500h14V20H5zM8.500 16.800h7M8 11c-1.600-2 1.600-3.400 0-6M12 11c-1.600-2 1.600-3.400 0-6M16 11c-1.600-2 1.600-3.400 0-6"/>',
    treff:
      '<path d="M3.500 14h17M6.500 14v5.500M17.500 14v5.500M4.300 14c0-2.200 5-2.200 5 0M9.500 14c0-2.200 5-2.200 5 0M14.700 14c0-2.200 5-2.200 5 0"/><circle cx="6.800" cy="8.500" r="1.900"/><circle cx="12" cy="8.500" r="1.900"/><circle cx="17.200" cy="8.500" r="1.900"/>',
    holz: '<path d="M3 6.500h18v4.500H3zM3 13.500h18V18H3zM7 8.800h4M14 15.800h4"/>',
    fenster: '<path d="M5 3.500h14v17H5zM12 3.500v17M5 11h14"/>',
    steg: '<path d="M3 8h18M3 16h18M3 8v8M7.500 8v8M12 8v8M16.500 8v8M21 8v8"/>',
    glas: '<path d="M5 3.500h14v17H5zM8.500 9l3.500-2.500M8.500 14l7-5.500M12 17l4-3"/>',
    stein: '<path d="M3 5.500h7.500v5H3zM13 5.500h8v5h-8zM3 13h4.500v5.500H3zM10 13h11v5.500H10z"/>',
    ziegel:
      '<path d="M3 6v2.500a3 3 0 0 0 6 0V6M9 8.500a3 3 0 0 0 6 0V6M15 8.500a3 3 0 0 0 6 0V6M3 6h18M6 13v2.500a3 3 0 0 0 6 0V13M12 15.500a3 3 0 0 0 6 0V13"/>',
    klein: '<path d="M8.500 19v-5L12 11l3.500 3v5z"/>',
    mittel: '<path d="M6.500 19v-7L12 7.500l5.500 4.500v7zM10.500 19v-4h3v4"/>',
    gross: '<path d="M3 19v-8.500L12 4l9 6.500V19zM10 19v-5h4v5M6 13h1.500M16.500 13H18"/>',
    'mittel-klein':
      '<path d="M4 5.500h16V20H4zM4 9.500h16M8.500 3.500v3.500M15.500 3.500v3.500"/><path d="M7 12.500h3v3H7z" fill="currentColor"/>',
    'mittel-mittel':
      '<path d="M4 5.500h16V20H4zM4 9.500h16M8.500 3.500v3.500M15.500 3.500v3.500"/><path d="M7 12.500h3v3H7zM11 12.500h3v3h-3z" fill="currentColor"/>',
    'mittel-gross':
      '<path d="M4 5.500h16V20H4zM4 9.500h16M8.500 3.500v3.500M15.500 3.500v3.500"/><path d="M6.500 11.500h11v6.500h-11z" fill="currentColor"/>',
    sonne:
      '<circle cx="12" cy="12" r="4"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600 18 18M18 6l-1.400 1.400M7.400 16.600 6 18"/>',
    tiefe: '<path d="M4 5v14M20 5v14M7 12h10M9.500 9.500 7 12l2.500 2.500M14.500 9.500 17 12l-2.500 2.500"/>',
    hoehe: '<path d="M5 4h14M5 20h14M12 7v10M9.500 9.500 12 7l2.500 2.500M9.500 14.500 12 17l2.500-2.500"/>',
    egal: '<path d="M12 3.500l1.900 4.900 4.900 1.900-4.900 1.900L12 17.100l-1.900-4.900-4.900-1.900 4.900-1.900zM18.500 15.500l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9z"/>',
    assistent:
      '<path d="M3.500 11 12 4l8.500 7M6 9.500V20h7M10 20v-5.500h3"/><path d="M18 13.200c-1.700 0-3 1.100-3 2.600M18 13.200c1.700 0 2.900 1 2.900 2.300 0 1.700-2.500 1.900-2.500 3.700M18.400 21.300v.1"/>',
    haken: '<path d="M4.500 12.500 10 18 19.500 7"/>',
    druck: '<path d="M7 9V4h10v5M7 16H4V9h16v7h-3M7 13.500h10V20H7z"/>',
    zoll: '<path d="M3 15.500 15.500 3 21 8.500 8.500 21zM6.500 12l2 2M9.500 9l3 3M12.500 6l2 2"/>',
  };
  const ic = (id, px = 28) =>
    `<svg class="gg-assi-ic" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[id] || ''}</svg>`;
  // ---------------- where to look from ----------------
  // In front of the wall (n: the way it faces), a little from the side, so near that the thing fills the free part of the picture, and
  // from where nothing stands before it: of some directions the one that sees most of it.
  //   D { x, y, z (the ground there), w (along the wall), d, h, n }
  //   F { fov (degrees, up and down), breit (the free width : the height of the picture), seit (how far right of the picture's middle
  //       the middle of the free part is, in heights of the picture), boden(x, y), zu(a, b): something stands between the two points,
  //       fest: { az, el } this side only }
  //   → { x, y (what to look at), r, az, el, frei (0…1: how much of it is seen) }
  function sicht(D, F) {
    const RAD = Math.PI / 180,
      t = 2 * Math.tan((F.fov * RAD) / 2),
      front = Math.atan2(D.n[0], D.n[1]) / RAD,
      pkt = (s, u, v) => [
        D.x - D.n[1] * s * D.w + D.n[0] * u * D.d,
        D.y + D.n[0] * s * D.w + D.n[1] * u * D.d,
        D.z + v * D.h,
      ],
      PKT = [pkt(0, 0.45, 0.4), pkt(0, 0, 0.95)];
    for (const s of [-0.45, 0.45]) PKT.push(pkt(s, 0.45, 0.12), pkt(s, 0.45, 0.6), pkt(s, -0.3, 0.95));
    let best = null;
    for (const el of F.fest ? [F.fest.el] : [15, 22, 30, 39, 48])
      for (const a of F.fest ? [F.fest.az - front] : [16, -16, 4, -4, 28, -28, 42, -42]) {
        const e = el * RAD,
          b = a * RAD,
          breite = D.w * Math.cos(b) + D.d * Math.abs(Math.sin(b)),
          hoch = D.h * Math.cos(e) + D.d * Math.sin(e),
          r = D.d / 2 + Math.max(4.5, breite / (0.9 * t * F.breit), hoch / (0.56 * t)),
          az = (((front + a) % 360) + 360) % 360,
          [s, c] = [Math.sin(az * RAD), Math.cos(az * RAD)],
          x = D.x + c * F.seit * t * r,
          y = D.y - s * F.seit * t * r,
          kam = [x + s * Math.cos(e) * r, y + c * Math.cos(e) * r, F.boden(x, y) + 1 + Math.sin(e) * r];
        if (kam[2] < F.boden(kam[0], kam[1]) + 0.6) continue;
        const frei = PKT.filter(p => !F.zu(kam, p)).length / PKT.length,
          wert = frei - Math.abs(a) * 0.0025 - (el - 15) * 0.004;
        if (!best || wert > best.wert + 1e-9) best = { x, y, r, az, el, frei, wert };
      }
    return best;
  }
  return { sicht, bau, wand, ic, teile, mensch, S };
})();
if (typeof window !== 'undefined') window.GBASSIBILD = GBASSIBILD;
