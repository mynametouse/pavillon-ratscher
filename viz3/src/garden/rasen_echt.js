// ===================== garten-echt: the garden's lawn seen from above is no longer one flat colour (RASENECHT) =====================
// Falko, 15.12.2026: „Sieht nicht echt genug aus“ – in every plan and Vogelblick picture the lawn was one colour: from about 25 m on
// the ground shows its painted overview (garden/env.js gpaint, the near detail fades), and inside the garden that was a single fill.
// A real lawn seen from above is patchy: drier and lusher places of a few metres, darker and fuller green in the shade of trees and
// along the brook, worn lighter and yellower where people walk – from the gate past the pavilion to the workshop, and in front of
// every door. This module plans that picture (pure: plan()) and paints it once into the overview while the page loads (male());
// garden/env.js calls both (marked lines). Nothing per frame, no new texture, no new shader program. ?noecht leaves it out.
export const RASENECHT = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // colours (sRGB 0–255) laid over the lawn's fill (#829a58)
  const FARBE = {
    hell: [184, 184, 102], // a drier place
    dunkel: [80, 118, 54], // a lusher place
    baum: [68, 104, 46], // the shade of a crown: darker, a fuller green
    bach: [74, 118, 48], // along the brook
    pfad: [200, 186, 108], // trodden
    tuer: [192, 178, 104], // in front of a door
  };
  const inPoly = (x, y, P) => {
    let inside = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  };
  // its own random numbers (the page's shared sequence must not move: what is drawn from it at load would change)
  const zufall = seed => {
    let s = seed >>> 0 || 1;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  };
  // a smooth 1-D wobble along a track (0 … 1)
  const welle = (t, k) => 0.5 + 0.25 * Math.sin(t * 1.7 + k) + 0.25 * Math.sin(t * 0.61 + 2.3 * k);
  // points every `schritt` metres along a polyline [[x, y] …]
  function entlang(L, schritt) {
    const out = [];
    for (let i = 0; i + 1 < L.length; i++) {
      const [x0, y0] = L[i],
        [x1, y1] = L[i + 1],
        d = Math.hypot(x1 - x0, y1 - y0),
        n = Math.max(1, Math.ceil(d / schritt));
      for (let k = 0; k < n; k++)
        out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, Math.atan2(y1 - y0, x1 - x0)]);
    }
    const e = L[L.length - 1];
    if (L.length > 1) out.push([e[0], e[1], out.length ? out[out.length - 1][2] : 0]);
    return out;
  }
  // o: { garten: [[x, y] …] the boundary, baeume: [[x, y, crown radius, height] …], pfade: [[[x, y] …] …] trodden tracks, tueren:
  // [[x, y] …] in front of doors, bach: true – a band along the brook (painted by the caller's band(o0, o1)), seed }
  // → ops: { art: 'fleck', x, y, rx, ry, rot, rgb, a } (a soft elliptic patch: a at its middle, nothing at its rim) and
  //        { art: 'band', o0, o1, rgb, a } (a band beside the brook's axis, from offset o0 to o1 metres)
  function plan(o) {
    const G = o.garten || [],
      ops = [],
      R = zufall(o.seed || 20261216);
    if (G.length < 3) return ops;
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const [x, y] of G) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    // 1) drier and lusher places of 2–6 m, one about every 9 m² of lawn
    const flaeche = (x1 - x0) * (y1 - y0),
      n = Math.round(flaeche / 9);
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0),
        y = y0 + R() * (y1 - y0),
        r = 1 + R() * 2,
        hell = R() < 0.5,
        a = 0.26 + R() * 0.24,
        q = 0.55 + R() * 0.45,
        rot = R() * Math.PI;
      if (!inPoly(x, y, G)) continue;
      ops.push({ art: 'fleck', x, y, rx: r, ry: r * q, rot, rgb: FARBE[hell ? 'hell' : 'dunkel'], a });
    }
    // 2) along the brook: a darker, fuller strip, densest at the bank, gone three metres out
    if (o.bach)
      for (let k = 0; k < 5; k++)
        ops.push({ art: 'band', o0: k * 0.6, o1: 0.6 + k * 0.6, rgb: FARBE.bach, a: 0.4 - k * 0.07 });
    // 3) under the crowns: the larger and the lower, the darker; reaching a little beyond the crown
    for (const t of o.baeume || []) {
      const r = t[2] > 0 ? t[2] : 2,
        h = t[3] > 0 ? t[3] : 6;
      ops.push({
        art: 'fleck',
        x: t[0],
        y: t[1],
        rx: r * 1.1,
        ry: r * 1.1,
        rot: 0,
        rgb: FARBE.baum,
        a: clamp(0.3 + 0.04 * r + (h < 6 ? 0.06 : 0), 0.3, 0.55),
      });
    }
    // 4) trodden tracks: patches along the way, broken (the strength wobbles), a little to and fro across it
    for (const L of o.pfade || []) {
      let s = 0;
      for (const [x, y, w] of entlang(L, 0.45)) {
        s += 0.45;
        const k = welle(s, L.length),
          d = (R() - 0.5) * 0.25;
        ops.push({
          art: 'fleck',
          x: x - Math.sin(w) * d,
          y: y + Math.cos(w) * d,
          rx: 0.75 + 0.2 * k,
          ry: 0.5 + 0.12 * k,
          rot: w,
          rgb: FARBE.pfad,
          a: 0.06 + 0.52 * k * k,
        });
      }
    }
    // 5) in front of doors: a worn place
    for (const [x, y] of o.tueren || [])
      ops.push({ art: 'fleck', x, y, rx: 1.35, ry: 1.1, rot: R() * Math.PI, rgb: FARBE.tuer, a: 0.5 });
    return ops;
  }
  // paints the ops onto a 2D context g (the overview canvas, px pixels for its size): toPx(x, y) → canvas pixel, m: pixels per metre,
  // garten: the boundary (everything is clipped to it), band(o0, o1): fills the band beside the brook's axis (garden/stream_geo.js).
  // → the number of patches painted
  function male(g, toPx, m, ops, garten, band) {
    if (!g || !ops || !ops.length) return 0;
    g.save();
    if (garten && garten.length > 2) {
      g.beginPath();
      garten.forEach((q, i) => {
        const p = toPx(q[0], q[1]);
        if (i) g.lineTo(p[0], p[1]);
        else g.moveTo(p[0], p[1]);
      });
      g.closePath();
      g.clip();
    }
    let n = 0;
    for (const op of ops) {
      const [r, gg, b] = op.rgb;
      if (op.art === 'band') {
        if (!band) continue;
        g.fillStyle = `rgba(${r},${gg},${b},${op.a})`;
        band(-op.o1, -op.o0);
        band(op.o0, op.o1);
        n++;
        continue;
      }
      const p = toPx(op.x, op.y),
        R = op.rx * m;
      if (R < 0.5) continue;
      g.save();
      g.translate(p[0], p[1]);
      // the canvas' y runs south: a turn counted from east towards north is the other way round there
      g.rotate(-op.rot);
      g.scale(1, op.ry / op.rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, `rgba(${r},${gg},${b},${op.a})`);
      gr.addColorStop(0.55, `rgba(${r},${gg},${b},${op.a * 0.6})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      g.fillStyle = gr;
      g.fillRect(-R, -R, 2 * R, 2 * R);
      g.restore();
      n++;
    }
    g.restore();
    return n;
  }
  return { plan, male, FARBE, inPoly, entlang };
})();
