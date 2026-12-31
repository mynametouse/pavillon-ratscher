// ===================== planer: a small greenhouse made of old windows (altglas, pure) =====================
// Five sides, open in front, a roof of glass on rafters, wings of old windows with peeling paint, three shelves and an iron rack full of pots: built on 31 Dec 2026 after a picture
// somebody had brought from Pinterest, its measures and every pot read off that picture (docs/planer/ideen.md, „Das Gewächshaus aus alten Fenstern“). It is geometry of our own:
// nothing of the photograph is in it. Drawn beside the page (grund/lazy/altglas.js); its surfaces lie in planer/blick/stoff/ (id_altglas_bau.js).
//   altglas({ w, h, d, holz, lack, inhalt, saat }) → [{ name, pos, nor, uv, far, idx }], metres, three's axes, on the ground, its front to −z (the front of every thing)
//        w, h, d   how wide, high, deep: the house follows, timber and pots keep their size
//        holz, lack   '8c7b64': the colour of the timber and of the painted wings, or '' as in the picture        inhalt   's' succulents, 'k' herbs, '0' empty shelves
//        name      'holz' | 'lack' | 'ton' | 'kies' | 'eisen' | 'blatt' | 'glas' | 'dachglas'        far: a colour at every point, linear
export const MASS = [2.12, 2.29, 1.85];
class V3 {
  constructor(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  clone() {
    return new V3(this.x, this.y, this.z);
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  add(v) {
    return this.addScaledVector(v, 1);
  }
  sub(v) {
    return this.addScaledVector(v, -1);
  }
  addScaledVector(v, s) {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  multiplyScalar(s) {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }
  negate() {
    return this.multiplyScalar(-1);
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  crossVectors(a, b) {
    const x = a.y * b.z - a.z * b.y,
      y = a.z * b.x - a.x * b.z,
      z = a.x * b.y - a.y * b.x;
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  cross(v) {
    return this.crossVectors(this, v);
  }
  lengthSq() {
    return this.dot(this);
  }
  length() {
    return Math.sqrt(this.lengthSq());
  }
  normalize() {
    return this.multiplyScalar(1 / (this.length() || 1));
  }
  lerp(v, k) {
    this.x += (v.x - this.x) * k;
    this.y += (v.y - this.y) * k;
    this.z += (v.z - this.z) * k;
    return this;
  }
}
class F3 {
  constructor(r, g, b) {
    this.r = r;
    this.g = g;
    this.b = b;
  }
  clone() {
    return new F3(this.r, this.g, this.b);
  }
  multiplyScalar(s) {
    this.r *= s;
    this.g *= s;
    this.b *= s;
    return this;
  }
  lerp(c, k) {
    this.r += (c.r - this.r) * k;
    this.g += (c.g - this.g) * k;
    this.b += (c.b - this.b) * k;
    return this;
  }
}
const V = (x = 0, y = 0, z = 0) => new V3(x, y, z),
  UP = V(0, 1, 0),
  kanal = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  // (a number as one writes it, or a colour that was mixed already)
  lin = h =>
    h instanceof F3
      ? h.clone()
      : new F3(kanal(((h >> 16) & 255) / 255), kanal(((h >> 8) & 255) / 255), kanal((h & 255) / 255));
// the tint that makes a surface look like the colour h: the mean of its picture goes into it
const MITTEL = { holz: 0xa89a86, lack: 0xccd0bf, ton: 0xd2d0cb },
  // where the boards lie in the picture of the wood (of 1,024)
  BRETTER = [
    [6, 121],
    [130, 243],
    [252, 354],
    [362, 466],
    [475, 569],
    [579, 674],
    [685, 790],
    [798, 900],
    [909, 1020],
  ],
  // (in a garden's light the shade in there swallows half of it)
  HELL = { blatt: 1.5, ton: 1.22, kies: 1.1 };

export function altglas({ w = MASS[0], h = MASS[1], d = MASS[2], holz = '', lack = '', inhalt = 's', saat = 11 } = {}) {
  const fx = w / MASS[0],
    fy = h / MASS[1],
    fz = d / MASS[2];
  const rnd = (a = 0, b = 1) => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return a + (b - a) * (saat / 4294967296);
  };
  // ---------------- one mesh per surface ----------------
  const T = {},
    teil = n => T[n] || (T[n] = { pos: [], nor: [], uv: [], col: [], idx: [] });
  const punkt = (t, p, n, u, v, c) => (
    t.pos.push(p.x, p.y, p.z),
    t.nor.push(n.x, n.y, n.z),
    t.uv.push(u, v),
    t.col.push(c.r, c.g, c.b),
    t.pos.length / 3 - 1
  );
  const ton = (c, s) => {
    const a = lin(c),
      m = lin(MITTEL[s] ?? 0xffffff);
    return new F3(Math.min(1.25, a.r / m.r), Math.min(1.25, a.g / m.g), Math.min(1.25, a.b / m.b));
  };
  // another picture's timber and paint: every shade moves with the main one, k of the way
  const zieh = (soll, haupt) => {
    if (!/^[0-9a-f]{6}$/i.test(soll)) return c => c;
    const a = lin(parseInt(soll, 16)),
      b = lin(haupt),
      q = [a.r / b.r, a.g / b.g, a.b / b.b];
    return (c, k = 1) => {
      const l = lin(c);
      return new F3(l.r * q[0] ** k, l.g * q[1] ** k, l.b * q[2] ** k);
    };
  };
  const am = zieh(holz, 0x8c7b64),
    an = zieh(lack, 0x9ba38b);

  // a beam from a to b: bx wide (towards q), by thick, its edges broken; every side lies on one board of the photo
  function balken(a, b, bx, by, q, stoff, farbe, o = {}) {
    const t = teil(stoff),
      y = b.clone().sub(a),
      L = y.length();
    y.normalize();
    const x = q.clone().addScaledVector(y, -q.dot(y)).normalize(),
      z = V().crossVectors(x, y).normalize(),
      f = o.fase ?? Math.min(0.006, bx * 0.12, by * 0.12),
      c0 = ton(farbe, stoff),
      hell = rnd(0.9, 1.08),
      n = Math.max(1, Math.round(L / 0.45)),
      jit = o.schief ?? 0.0014;
    const ecken = [
      [-bx / 2 + f, by / 2],
      [bx / 2 - f, by / 2],
      [bx / 2, by / 2 - f],
      [bx / 2, -by / 2 + f],
      [bx / 2 - f, -by / 2],
      [-bx / 2 + f, -by / 2],
      [-bx / 2, -by / 2 + f],
      [-bx / 2, by / 2 - f],
    ];
    const versatz = Array.from({ length: n + 1 }, () => [rnd(-jit, jit), rnd(-jit, jit), rnd(0.93, 1.05)]);
    const P = (i, k) => {
      const [u, w] = ecken[k % 8],
        s = versatz[i];
      return a
        .clone()
        .addScaledVector(y, (L * i) / n)
        .addScaledVector(x, u + s[0])
        .addScaledVector(z, w + s[1]);
    };
    for (let k = 0; k < 8; k++) {
      const breit = k % 2 === 0,
        w = breit ? (k % 4 === 0 ? bx : by) : f * 1.4,
        p0 = ecken[k],
        p1 = ecken[(k + 1) % 8],
        nn = V()
          .addScaledVector(x, p1[1] - p0[1])
          .addScaledVector(z, -(p1[0] - p0[0]))
          .normalize();
      if (
        nn.dot(
          V()
            .addScaledVector(x, p0[0] + p1[0])
            .addScaledVector(z, p0[1] + p1[1])
        ) < 0
      )
        nn.negate();
      let u0, u1;
      if (stoff === 'holz') {
        const B = BRETTER[(rnd() * 9) | 0],
          frei = (B[1] - B[0]) / 1024,
          ww = Math.min(w * (o.dicht ?? 1), frei);
        u0 = B[0] / 1024 + rnd(0, frei - ww);
        u1 = u0 + ww;
      } else {
        u0 = rnd();
        u1 = u0 + w * (o.dicht ?? 1.6);
      }
      const v0 = rnd(),
        I = [];
      for (let i = 0; i <= n; i++) {
        const s = versatz[i][2] * hell * (breit ? 1 : 0.96),
          c = c0.clone().multiplyScalar(s),
          v = v0 + ((L * i) / n) * (stoff === 'holz' ? 1 : 0.9);
        I.push(punkt(t, P(i, k), nn, u0, v, c), punkt(t, P(i, k + 1), nn, u1, v, c));
      }
      for (let i = 0; i < n; i++) {
        const [p, q2, r, s] = [I[2 * i], I[2 * i + 1], I[2 * i + 2], I[2 * i + 3]];
        flaeche(t, p, q2, r, s, nn);
      }
    }
    // its two ends
    for (const [i, d] of [
      [0, -1],
      [n, 1],
    ]) {
      const nn = y.clone().multiplyScalar(d),
        c = c0.clone().multiplyScalar(0.8),
        I = ecken.map((e, k) => punkt(t, P(i, k), nn, 0.05 + e[0] * 0.6, 0.3 + e[1] * 0.6, c));
      for (let k = 1; k < 7; k++) d > 0 ? dreieck(t, I[0], I[k], I[k + 1], nn) : dreieck(t, I[0], I[k + 1], I[k], nn);
    }
  }
  const pp = (t, i) => V(t.pos[3 * i], t.pos[3 * i + 1], t.pos[3 * i + 2]);
  function dreieck(t, a, b, c, n) {
    const g = pp(t, b)
      .sub(pp(t, a))
      .cross(pp(t, c).sub(pp(t, a)));
    g.dot(n) >= 0 ? t.idx.push(a, b, c) : t.idx.push(a, c, b);
  }
  function flaeche(t, a, b, c, d, n) {
    dreieck(t, a, b, c, n);
    dreieck(t, b, d, c, n);
  }
  function platte(stoff, P, n, farbe, uv = p => [p.x, p.z]) {
    const t = teil(stoff),
      I = P.map(p => punkt(t, p, n, ...uv(p), farbe));
    for (let k = 1; k < I.length - 1; k++) dreieck(t, I[0], I[k], I[k + 1], n);
  }

  // ---------------- the house ----------------
  const FL = V(-0.485 * fx, 0, 0.703 * fz),
    FR = V(0.485 * fx, 0, 0.703 * fz),
    SL = V(-0.99 * fx, 0, 0.046 * fz),
    SR = V(0.99 * fx, 0, 0.046 * fz),
    BK = V(0, 0, -1.036 * fz),
    HV = 2.24 * fy,
    HW = 2.02 * fy,
    hoch = (p, y) => V(p.x, y, p.z),
    mitte = (a, b, k = 0.5) => a.clone().lerp(b, k);
  // timber outside, the beam, timber inside, the paint of the left and the right wing: as in the picture it was built after, or moved towards the colours of another one
  const GRAU = am(0x8c7b64),
    LINTEL = am(0x7b7263),
    INNEN = am(0x83603f, 0.5),
    SALBEI = an(0x9ba38b),
    WEISS = an(0xc3c4b2);
  // a wing of a window: frame, two bars, four panes; from p (its lower left corner seen from outside) along r, b wide, h high
  function fluegel(p, r, b, h, farbe) {
    const aussen = V().crossVectors(UP, r).normalize(),
      at = (x, y, z = 0) => p.clone().addScaledVector(r, x).addScaledVector(UP, y).addScaledVector(aussen, z),
      R = 0.052,
      D = 0.032,
      S = 0.02;
    balken(at(R / 2, 0), at(R / 2, h), R, D, r, 'lack', farbe);
    balken(at(b - R / 2, 0), at(b - R / 2, h), R, D, r, 'lack', farbe);
    balken(at(R, R * 0.6), at(b - R, R * 0.6), R * 1.2, D, UP, 'lack', farbe);
    balken(at(R, h - R / 2), at(b - R, h - R / 2), R, D, UP, 'lack', farbe);
    balken(at(b / 2, R), at(b / 2, h - R), S, 0.022, r, 'lack', farbe, { fase: 0.004 });
    balken(at(R, h / 2), at(b - R, h / 2), S, 0.022, UP, 'lack', farbe, { fase: 0.004 });
    const G = teil('glas'),
      w = lin(0xffffff);
    for (const [x0, x1] of [
      [R, b / 2 - S / 2],
      [b / 2 + S / 2, b - R],
    ])
      for (const [y0, y1] of [
        [R * 1.2, h / 2 - S / 2],
        [h / 2 + S / 2, h - R],
      ]) {
        // (old panes: none of them quite even)
        const k = aussen.clone().addScaledVector(r, rnd(-0.02, 0.02)).addScaledVector(UP, rnd(-0.02, 0.02)).normalize(),
          I = [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ].map(([x, y]) => punkt(G, at(x, y, 0.002), k, x, y, w));
        dreieck(G, I[0], I[1], I[2], k);
        dreieck(G, I[0], I[2], I[3], k);
      }
  }
  const PF = 0.088, // a post
    UNTEN = 0.17;
  function wand(a, b, spalten, farbe, pfosten, o = {}) {
    const r = b.clone().sub(a),
      L = r.length();
    r.normalize();
    const aussen = V().crossVectors(UP, r).normalize(),
      frei = L - PF,
      b1 = (frei - (spalten - 1) * 0.07) / spalten,
      hf = (HW - 0.08 - UNTEN) / 2;
    const at = (x, y, z = 0) => a.clone().addScaledVector(r, x).addScaledVector(UP, y).addScaledVector(aussen, z);
    balken(
      at(PF / 2, UNTEN / 2 + 0.005),
      at(L - PF / 2, UNTEN / 2 + 0.005),
      UNTEN - 0.01,
      0.034,
      UP,
      o.sockel ?? 'lack',
      o.sockelfarbe ?? farbe,
      { dicht: 1 }
    );
    for (let i = 0; i < spalten; i++) {
      const x = PF / 2 + i * (b1 + 0.07);
      if (i) balken(at(x - 0.035, 0), at(x - 0.035, HW - 0.08), 0.066, 0.06, r, 'holz', pfosten);
      for (const y of [UNTEN, UNTEN + hf + 0.004]) fluegel(at(x + 0.003, y), r, b1 - 0.006, hf - 0.006, farbe);
    }
    balken(at(0, HW - 0.04), at(L, HW - 0.04), 0.08, 0.07, UP, 'holz', pfosten);
  }
  // posts
  const pfosten = (p, h, farbe, q = V(1, 0, 0), b = PF) =>
    balken(p.clone(), hoch(p, h), b, b, q, 'holz', farbe, { schief: 0.002 });
  pfosten(FL, HV - 0.12, GRAU);
  pfosten(FR, HV - 0.12, GRAU);
  pfosten(SL, HW, GRAU, FL.clone().sub(SL));
  pfosten(SR, HW, GRAU, SR.clone().sub(FR));
  pfosten(BK, HW, INNEN, V(1, 0, 1), 0.075);
  // a second, warmer post stands inside each front post, as in the picture
  balken(
    FL.clone().add(V(0.062, 0, -0.012)),
    hoch(FL, HV - 0.12).add(V(0.062, 0, -0.012)),
    0.034,
    0.06,
    V(1, 0, 0),
    'holz',
    INNEN
  );
  wand(SL, FL, 1, SALBEI, GRAU, { sockelfarbe: an(0xb9b9a8) });
  wand(FR, SR, 1, WEISS, GRAU, { sockelfarbe: an(0xdcdacb) });
  wand(BK, SL, 2, an(0xc2c3b0), INNEN, { sockel: 'holz', sockelfarbe: am(0x9a7a55, 0.5) });
  wand(SR, BK, 2, an(0xc2c3b0), INNEN, { sockel: 'holz', sockelfarbe: am(0x9a7a55, 0.5) });
  // the beam over the opening, the sill below it
  balken(
    hoch(FL, HV - 0.05).add(V(-0.055, 0, 0.005)),
    hoch(FR, HV - 0.05).add(V(0.055, 0, 0.005)),
    0.142,
    0.1,
    UP,
    'holz',
    LINTEL,
    { schief: 0.003 }
  );
  balken(FL.clone().add(V(0.04, 0.036, 0)), FR.clone().add(V(-0.04, 0.036, 0)), 0.07, 0.095, UP, 'holz', am(0x9d8f7c), {
    schief: 0.003,
  });
  // what carries the roof: along the two sides, from the beam to the walls behind, and a light bar across
  const D1 = V(0, HV - 0.02, 0.69 * fz),
    NL = hoch(mitte(SL, BK), HW + 0.03),
    NR = hoch(mitte(SR, BK), HW + 0.03),
    oFL = hoch(FL, HV - 0.01),
    oFR = hoch(FR, HV - 0.01),
    oSL = hoch(SL, HW + 0.045),
    oSR = hoch(SR, HW + 0.045),
    oBK = hoch(BK, HW + 0.03);
  const ueber = (a, b, k) => b.clone().add(b.clone().sub(a).normalize().multiplyScalar(k));
  balken(oFL.clone(), ueber(oFL, oSL, 0.06), 0.105, 0.07, UP, 'holz', GRAU);
  balken(oFR.clone(), ueber(oFR, oSR, 0.06), 0.105, 0.07, UP, 'holz', am(0xb5a994));
  for (const [a, b] of [
    [D1, NL],
    [oFR, oBK],
    [mitte(oFR, oSR, 0.55), mitte(oSR, oBK, 0.5)],
  ])
    balken(a.clone().add(V(0, -0.035, 0)), b.clone().add(V(0, -0.015, 0)), 0.055, 0.045, UP, 'holz', INNEN);
  balken(
    mitte(oFL, oSL).add(V(0, -0.005, 0)),
    mitte(oFR, oSR).add(V(0, -0.005, 0)),
    0.026,
    0.04,
    UP,
    'lack',
    an(0xd8d2bb)
  );
  // the glass: roof, the wedges over the two side walls
  const wg = lin(0xffffff),
    glas = (n, ...P) => {
      const k = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize();
      if (k.y < 0) k.negate();
      platte(n, P, k, wg);
    };
  const H = 0.034,
    hh = p => p.clone().add(V(0, H, 0)),
    a1 = hh(oFL),
    a2 = hh(oFR),
    s1 = hh(ueber(oFL, oSL, 0.03)),
    s2 = hh(ueber(oFR, oSR, 0.03)),
    dm = hh(D1).add(V(0, 0.005, 0.0)),
    k0 = hh(ueber(V(0, HW, 0), oBK, 0.05)),
    n1 = hh(NL),
    n2 = hh(NR);
  glas('dachglas', a1, dm, n1);
  glas('dachglas', a1, n1, s1);
  glas('dachglas', dm, k0, n1);
  glas('dachglas', dm, a2, n2);
  glas('dachglas', a2, s2, n2);
  glas('dachglas', dm, n2, k0);
  for (const [f, s] of [
    [FL, SL],
    [FR, SR],
  ])
    glas('glas', hoch(f, HW), hoch(f, HV - 0.06), hoch(s, HW + 0.01));

  // ---------------- shelves ----------------
  const nL = V(1.082 * fz, 0, 0.99 * fx).normalize(),
    nR = V(-1.082 * fz, 0, 0.99 * fx).normalize(),
    entlang = (a, b, k, n, d, y) => hoch(mitte(a, b, k), y).addScaledVector(n, d);
  function bord(a, b, n, k0, k1, tief, y, farbe) {
    const q = 2;
    for (let i = 0; i < q; i++) {
      const w = tief / q;
      balken(
        entlang(a, b, k0, n, 0.045 + w * (i + 0.5), y - 0.012),
        entlang(a, b, k1, n, 0.045 + w * (i + 0.5), y - 0.012),
        w - 0.004,
        0.024,
        n,
        'holz',
        farbe
      );
    }
  }
  bord(SL, BK, nL, 0.06, 0.97, 0.2, 1.62 * fy, am(0x7d5d40, 0.5));
  bord(SL, BK, nL, 0.06, 0.97, 0.25, 0.915 * fy, am(0x7f5c43, 0.5));
  bord(SL, BK, nL, 0.06, 0.97, 0.23, 0.495 * fy, am(0x785640, 0.5));
  bord(SR, BK, nR, 0.06, 0.8, 0.2, 0.915 * fy, am(0x7f5c43, 0.5));
  for (const y of [1.6 * fy, 0.89 * fy, 0.47 * fy])
    for (const k of [0.1, 0.52, 0.93]) {
      balken(
        entlang(SL, BK, k, nL, 0.04, y - 0.18),
        entlang(SL, BK, k, nL, 0.04, y - 0.012),
        0.022,
        0.022,
        nL,
        'eisen',
        0x4a3c32
      );
      balken(
        entlang(SL, BK, k, nL, 0.04, y - 0.17),
        entlang(SL, BK, k, nL, 0.2, y - 0.02),
        0.014,
        0.018,
        UP,
        'eisen',
        0x4a3c32
      );
    }
  // the iron rack on the right
  {
    const ro = 0x6d4534,
      x0 = 0.165 * fx,
      x1 = x0 + 0.37,
      z0 = -0.09 * fz,
      z1 = z0 + 0.38;
    for (const x of [x0, x1])
      for (const z of [z0, z1]) balken(V(x, 0.0, z), V(x, 0.86 * fy, z), 0.022, 0.022, V(1, 0, 0), 'eisen', ro);
    for (const y of [0.84 * fy, 0.43 * fy, 0.1 * fy]) {
      for (const z of [z0, z1]) balken(V(x0, y - 0.016, z), V(x1, y - 0.016, z), 0.03, 0.012, UP, 'eisen', ro);
      for (const x of [x0, x1]) balken(V(x, y - 0.016, z0), V(x, y - 0.016, z1), 0.03, 0.012, UP, 'eisen', ro);
      balken(
        V((x0 + x1) / 2, y - 0.007, z0),
        V((x0 + x1) / 2, y - 0.007, z1),
        x1 - x0,
        0.012,
        V(1, 0, 0),
        'holz',
        0x5d5750,
        { dicht: 0.3 }
      );
    }
  }
  // the floor: pea gravel inside, a rim of it and river stones around the posts
  {
    const P = [FL, FR, SR, BK, SL],
      w = lin(0xffffff);
    platte(
      'kies',
      P.map(p => hoch(p, 0.03)),
      UP,
      w,
      p => [p.x / 0.62, p.z / 0.62]
    );
  }

  // place (on which shelf), radius, height, form, clay – what grows in it, how wide and how tall: read off the picture, pot by pot
  const TOEPFE = [
    {
      p: [-0.515, 1.62, -0.281],
      r: 0.039,
      h: 0.109,
      art: 'topf',
      ton: 'terra',
      pflanze: 'stern',
      pb: 0.088,
      ph: 0.079,
    },
    {
      p: [-0.409, 1.62, -0.396],
      r: 0.098,
      h: 0.172,
      art: 'topf',
      ton: 'kalk',
      pflanze: 'echeveria',
      pb: 0.239,
      ph: 0.141,
      farbe: 'rosenholz',
      saeule: [155, 130, 26],
    },
    {
      p: [-0.263, 1.62, -0.555],
      r: 0.075,
      h: 0.141,
      art: 'topf',
      ton: 'kalk',
      pflanze: 'aloe',
      pb: 0.15,
      ph: 0.113,
      saeule: [215, 70, 30],
    },
    {
      p: [-0.134, 1.62, -0.697],
      r: 0.074,
      h: 0.105,
      art: 'kugel',
      ton: 'gruen',
      pflanze: 'gruppe',
      pb: 0.186,
      ph: 0.155,
    },
    {
      p: [0.05, 1.62, -0.898],
      r: 0.133,
      h: 0.125,
      art: 'trog',
      ton: 'stein',
      pflanze: 'kakteen',
      pb: 0.263,
      ph: 0.141,
    },
    {
      p: [-0.467, 0.915, -0.274],
      r: 0.082,
      h: 0.152,
      art: 'topf',
      ton: 'kalk',
      pflanze: 'busch',
      pb: 0.235,
      ph: 0.185,
      farbe: 'creme',
    },
    {
      p: [-0.447, 0.915, -0.437],
      r: 0.083,
      h: 0.148,
      art: 'topf',
      ton: 'terra',
      pflanze: 'gruppe',
      pb: 0.237,
      ph: 0.176,
      farbe: 'oliv',
    },
    {
      p: [-0.322, 0.915, -0.432],
      r: 0.1,
      h: 0.148,
      art: 'kugel',
      ton: 'stein',
      pflanze: 'echeveria',
      pb: 0.192,
      ph: 0.144,
      farbe: 'rosa',
    },
    {
      p: [-0.18, 0.915, -0.587],
      r: 0.056,
      h: 0.119,
      art: 'topf',
      ton: 'terra',
      pflanze: 'stern',
      pb: 0.08,
      ph: 0.061,
      farbe: 'gelb',
    },
    {
      p: [-0.193, 0.915, -0.714],
      r: 0.085,
      h: 0.153,
      art: 'topf',
      ton: 'terra',
      pflanze: 'agave',
      pb: 0.315,
      ph: 0.187,
      farbe: 'hell',
    },
    {
      p: [-0.016, 0.915, -0.767],
      r: 0.085,
      h: 0.155,
      art: 'topf',
      ton: 'kalk',
      pflanze: 'echeveria',
      pb: 0.183,
      ph: 0.131,
      farbe: 'mint',
    },
    {
      p: [-0.013, 0.915, -0.911],
      r: 0.113,
      h: 0.195,
      art: 'topf',
      ton: 'terra',
      pflanze: 'jade',
      pb: 0.461,
      ph: 0.287,
    },
    { p: [0.169, 0.915, -0.969], r: 0.104, h: 0.178, art: 'topf', ton: 'terra', pflanze: 'jade', pb: 0.415, ph: 0.27 },
    { p: [0.293, 0.915, -0.568], r: 0.08, h: 0.164, art: 'topf', ton: 'terra', pflanze: 'jade', pb: 0.314, ph: 0.238 },
    {
      p: [0.483, 0.915, -0.36],
      r: 0.076,
      h: 0.156,
      art: 'topf',
      ton: 'terra',
      pflanze: 'jade',
      pb: 0.218,
      ph: 0.218,
      farbe: 'hell',
    },
    {
      p: [-0.476, 0.495, -0.293],
      r: 0.061,
      h: 0.137,
      art: 'topf',
      ton: 'terra',
      pflanze: 'opuntie',
      pb: 0.083,
      ph: 0.152,
      n: 1,
    },
    {
      p: [-0.349, 0.495, -0.433],
      r: 0.101,
      h: 0.164,
      art: 'becher',
      ton: 'stein',
      pflanze: 'kugelkaktus',
      pb: 0.212,
      ph: 0.186,
    },
    {
      p: [-0.182, 0.495, -0.614],
      r: 0.08,
      h: 0.155,
      art: 'topf',
      ton: 'kalk',
      pflanze: 'haworthia',
      pb: 0.194,
      ph: 0.167,
    },
    {
      p: [-0.035, 0.495, -0.776],
      r: 0.084,
      h: 0.141,
      art: 'topf',
      ton: 'terra',
      pflanze: 'gruppe',
      pb: 0.201,
      ph: 0.149,
      farbe: 'bronze',
    },
    {
      p: [0.088, 0.495, -0.91],
      r: 0.052,
      h: 0.124,
      art: 'becher',
      ton: 'creme',
      pflanze: 'gruppe',
      pb: 0.161,
      ph: 0.124,
      farbe: 'bronze',
    },
    {
      p: [0.151, 0.495, -1.097],
      r: 0.09,
      h: 0.18,
      art: 'topf',
      ton: 'terra',
      pflanze: 'echeveria',
      pb: 0.193,
      ph: 0.133,
      farbe: 'dunkel',
    },
    {
      p: [0.259, 0.84, 0.16],
      r: 0.109,
      h: 0.185,
      art: 'kugel',
      ton: 'stein',
      pflanze: 'echeveria',
      pb: 0.285,
      ph: 0.195,
      farbe: 'rosagruen',
      fein: 1,
    },
    {
      p: [0.412, 0.84, 0.2],
      r: 0.062,
      h: 0.186,
      art: 'topf',
      ton: 'terra',
      pflanze: 'saeulen',
      pb: 0.104,
      ph: 0.123,
      bluete: 1,
    },
    {
      p: [0.399, 0.84, 0.0],
      r: 0.067,
      h: 0.15,
      art: 'topf',
      ton: 'terra',
      pflanze: 'jade',
      pb: 0.175,
      ph: 0.25,
      farbe: 'hell',
    },
    { p: [0.285, 0.43, 0.18], r: 0.085, h: 0.147, art: 'topf', ton: 'kalk', pflanze: 'haworthia', pb: 0.199, ph: 0.18 },
    {
      p: [0.432, 0.43, 0.18],
      r: 0.054,
      h: 0.157,
      art: 'topf',
      ton: 'creme',
      pflanze: 'echeveria',
      pb: 0.125,
      ph: 0.087,
      farbe: 'dunkel',
    },
    {
      p: [0.427, 0.43, 0.02],
      r: 0.059,
      h: 0.134,
      art: 'topf',
      ton: 'terra',
      pflanze: 'opuntie',
      pb: 0.14,
      ph: 0.217,
      n: 4,
    },
    {
      p: [0.282, 0.1, 0.2],
      r: 0.071,
      h: 0.148,
      art: 'kugel',
      ton: 'creme',
      pflanze: 'echeveria',
      pb: 0.138,
      ph: 0.1,
      farbe: 'dunkel',
    },
    {
      p: [0.417, 0.1, 0.2],
      r: 0.074,
      h: 0.138,
      art: 'topf',
      ton: 'terra',
      pflanze: 'opuntie',
      pb: 0.173,
      ph: 0.241,
      n: 6,
    },
    {
      p: [-0.367, 0.03, 0.4],
      r: 0.079,
      h: 0.196,
      art: 'kugel',
      ton: 'stein',
      pflanze: 'aloe',
      pb: 0.153,
      ph: 0.18,
      farbe: 'rot',
    },
    {
      p: [-0.317, 0.03, 0.031],
      r: 0.077,
      h: 0.215,
      art: 'topf',
      ton: 'creme',
      pflanze: 'busch',
      pb: 0.148,
      ph: 0.141,
      farbe: 'gruen',
    },
    {
      p: [-0.195, 0.03, -0.12],
      r: 0.128,
      h: 0.237,
      art: 'topf',
      ton: 'terra',
      pflanze: 'echeveria',
      pb: 0.266,
      ph: 0.175,
      farbe: 'blau',
      fein: 1,
    },
    {
      p: [0.024, 0.03, -0.387],
      r: 0.138,
      h: 0.216,
      art: 'topf',
      ton: 'braun',
      pflanze: 'agave',
      pb: 0.4,
      ph: 0.279,
      fein: 1,
    },
    {
      p: [0.29, 0.03, -0.548],
      r: 0.081,
      h: 0.142,
      art: 'topf',
      ton: 'terra',
      pflanze: 'opuntie',
      pb: 0.173,
      ph: 0.25,
      n: 4,
    },
  ];
  // ---------------- pots ----------------
  const PROFIL = {
    topf: [
      [0.0, 0],
      [0.62, 0],
      [0.7, 0.05],
      [0.9, 0.74],
      [1.0, 0.75],
      [1.03, 0.77],
      [1.04, 0.97],
      [1.0, 1],
      [0.9, 1],
      [0.87, 0.9],
    ],
    kugel: [
      [0.0, 0],
      [0.56, 0],
      [0.8, 0.1],
      [1.0, 0.36],
      [1.03, 0.55],
      [0.94, 0.8],
      [0.86, 0.92],
      [0.87, 1],
      [0.79, 1],
      [0.76, 0.9],
    ],
    becher: [
      [0.0, 0],
      [0.8, 0],
      [0.88, 0.05],
      [0.98, 0.55],
      [1.02, 0.93],
      [1.0, 1],
      [0.9, 1],
      [0.87, 0.88],
    ],
    trog: [
      [0.0, 0],
      [0.7, 0],
      [0.86, 0.1],
      [1.0, 0.5],
      [1.02, 0.9],
      [0.98, 1],
      [0.86, 1],
      [0.82, 0.86],
    ],
  };
  const TON = { terra: 0xa0603f, kalk: 0xab9279, stein: 0x7f7c72, gruen: 0x3c5642, creme: 0xb5a88d, braun: 0x5f3f28 };
  function gefaess({ p, r, h, art, ton: tn }, seg = r > 0.09 ? 16 : 12) {
    const t = teil('ton'),
      Q = PROFIL[art],
      c0 = ton(TON[tn], 'ton'),
      dr = rnd(0, 6.28),
      u0 = rnd(),
      qz = art === 'trog' ? 0.62 : 1,
      I = [],
      ho = rnd(0.93, 1.07);
    let v = 0;
    for (let j = 0; j < Q.length; j++) {
      if (j) v += Math.hypot((Q[j][0] - Q[j - 1][0]) * r, (Q[j][1] - Q[j - 1][1]) * h);
      const a = Q[Math.max(0, j - 1)],
        b = Q[Math.min(Q.length - 1, j + 1)],
        nr = (b[1] - a[1]) * h,
        ny = -(b[0] - a[0]) * r;
      for (let i = 0; i <= seg; i++) {
        const w = dr + (i / seg) * 2 * Math.PI,
          n = V(Math.cos(w) * nr, ny, Math.sin(w) * nr).normalize(),
          s = ho * (0.72 + 0.3 * Math.min(1, Q[j][1] * 1.4)) * (j > Q.length - 3 ? 0.8 : 1);
        I.push(
          punkt(
            t,
            V(p.x + Math.cos(w) * Q[j][0] * r, p.y + Q[j][1] * h, p.z + Math.sin(w) * Q[j][0] * r * qz),
            n,
            u0 + (i / seg) * Math.max(1, Math.round((r * 6.28) / 0.4)) * 0.5,
            v / 0.4,
            c0.clone().multiplyScalar(s)
          )
        );
      }
    }
    for (let j = 1; j < Q.length - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i,
          b = a + 1,
          c = a + seg + 1,
          e = c + 1;
        t.idx.push(I[a], I[c], I[b], I[b], I[c], I[e]);
      }
    // what it is filled with: small stones
    const E = teil('kies'),
      y = p.y + h * 0.9,
      m = punkt(E, V(p.x, y + r * 0.06, p.z), UP, p.x * 1.6, p.z * 1.6, lin(0xcdbfae)),
      K = [];
    for (let i = 0; i <= 12; i++) {
      const w = (i / 12) * 6.2832;
      K.push(
        punkt(
          E,
          V(p.x + Math.cos(w) * r * 0.88, y, p.z + Math.sin(w) * r * 0.88 * qz),
          UP,
          (p.x + Math.cos(w) * r) * 1.6,
          (p.z + Math.sin(w) * r) * 1.6,
          lin(0x9a8b7a)
        )
      );
    }
    for (let i = 0; i < 12; i++) E.idx.push(m, K[i + 1], K[i]);
    return V(p.x, y, p.z);
  }

  // ---------------- what grows in them ----------------
  const FARBEN = {
    // base, middle, tip
    rosenholz: [0x5c5a3c, 0xa8705a, 0xc98a72],
    rosa: [0x8a8a62, 0xd38b98, 0xe7a9b4],
    mint: [0x6f8c62, 0xa9c39a, 0xc9d9b4],
    dunkel: [0x2e4230, 0x4a5f48, 0x7a5a50],
    rosagruen: [0x8fa57e, 0xc9cdb4, 0xe3b3b4],
    blau: [0x3f6350, 0x7fa28c, 0xa9c4ae],
    bronze: [0x4d4a2c, 0x7f7443, 0x9a6f4c],
    oliv: [0x5a5a26, 0xa09a3c, 0xc0a848],
    creme: [0x9a8c50, 0xdccf96, 0xefe3b8],
    gruen: [0x4f7a2c, 0x86ab4a, 0xa9c766],
    hell: [0x3f6a34, 0x74a058, 0x9dc07a],
    stern: [0x3f6a44, 0x77a070, 0xa9c79a],
    gelb: [0x7a8a34, 0xb0b04e, 0xd4c667],
    agave: [0x2c4f3f, 0x4d7d63, 0x7fa287],
    haworthia: [0x223c2c, 0x3f5f43, 0x6e8a5f],
    aloe: [0x44704a, 0x7ea278, 0xa8bf98],
    rot: [0x5b6a3c, 0x9a7a52, 0xc4543e],
    jade: [0x1f4425, 0x38692f, 0x5c8f44],
    opuntie: [0x3e6a34, 0x67944a, 0x86ad5e],
    kaktus: [0x4a6a34, 0x7e9248, 0xa3ad60],
  };
  const misch = (F, k) => (k < 0.5 ? F[0].clone().lerp(F[1], k * 2) : F[1].clone().lerp(F[2], k * 2 - 1));
  // one leaf: from p along d, its upper side towards o; wide profile b(s), bent upwards or down, hollow across
  function blatt(
    p,
    d,
    o,
    L,
    B,
    F,
    {
      profil = s => Math.pow(s, 0.55) * Math.pow(1 - s, 0.42) * 1.95,
      bogen = 0,
      mulde = 0.25,
      nu = 4,
      nv = 2,
      hell = 1,
      dick = 0,
      saum = 0,
      streif = 0,
    } = {}
  ) {
    const t = teil('blatt'),
      y = d.clone().normalize(),
      x = V().crossVectors(o, y).normalize(),
      z = V().crossVectors(y, x).normalize(),
      I = [],
      P = (s, q) => {
        const w = (B / 2) * Math.max(0, profil(s));
        return p
          .clone()
          .addScaledVector(y, L * s)
          .addScaledVector(x, w * q)
          .addScaledVector(z, bogen * L * s * s + mulde * w * q * q);
      };
    for (const seite of dick ? [1, -1] : [1]) {
      const J = [];
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const s = Math.min(0.995, 0.02 + (i / nu) * 0.975),
            q = (j / nv) * 2 - 1,
            e = 0.01,
            a = P(Math.min(0.999, s + e), q).sub(P(Math.max(0.001, s - e), q)),
            b = P(s, Math.min(1, q + 0.05)).sub(P(s, Math.max(-1, q - 0.05)));
          if (b.lengthSq() < 1e-14) b.copy(x);
          const n = b.cross(a).normalize();
          if (n.dot(z) < 0) n.negate();
          const pt = P(s, q);
          if (seite < 0) {
            pt.addScaledVector(z, -dick * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.1)) * (1 - q * q));
            n.negate()
              .addScaledVector(x, q * 0.7)
              .normalize();
          }
          const c = misch(F, Math.min(1, Math.max(0, s * 0.95 + saum * Math.abs(q) * 0.5))).multiplyScalar(
            hell * (0.26 + 0.7 * Math.min(1, s * 1.45)) * (streif && i % 2 ? 1 + streif : 1)
          );
          J.push(punkt(t, pt, n, 0, 0, c));
        }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a = J[i * (nv + 1) + j],
            b = J[i * (nv + 1) + j + 1],
            c = J[(i + 1) * (nv + 1) + j],
            e = J[(i + 1) * (nv + 1) + j + 1],
            n = z.clone().multiplyScalar(seite);
          if (i === nu - 1) {
            dreieck(t, a, b, c, n);
            if (nv > 1) dreieck(t, b, e, c, n);
          } else {
            dreieck(t, a, b, c, n);
            dreieck(t, b, e, c, n);
          }
        }
      I.push(...J);
    }
  }
  const farben = n => (FARBEN[n] || FARBEN.stern).map(lin);
  function rosette(
    p,
    R,
    Hh,
    F,
    { n = 34, breit = 0.62, flach = 0.12, steil = 1.25, dreh = rnd(0, 6), nu = 4, nv = 2, dick = 0, ...m } = {}
  ) {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1),
        w = dreh + i * 2.39996,
        st = flach + (steil - flach) * Math.pow(k, 0.85) + rnd(-0.05, 0.05),
        L = R * (1 - 0.62 * Math.pow(k, 1.3)) * rnd(0.93, 1.05),
        r = V(Math.cos(w), 0, Math.sin(w)),
        d = r.clone().multiplyScalar(Math.cos(st)).addScaledVector(UP, Math.sin(st)),
        o = UP.clone().multiplyScalar(Math.cos(st)).addScaledVector(r, -Math.sin(st));
      blatt(
        p
          .clone()
          .addScaledVector(UP, Hh * (0.06 + 0.5 * k))
          .addScaledVector(r, R * 0.05 * (1 - k)),
        d,
        o,
        L,
        L * breit * (k > 0.7 ? 0.85 : 1),
        F,
        { nu, nv, bogen: 0.12, mulde: 0.35, hell: rnd(0.88, 1.08) * (0.86 + 0.18 * k), dick: dick * L, ...m }
      );
    }
  }
  const SPITZ = s => (0.75 + 0.6 * s * (1 - s)) * Math.pow(1 - s, 0.62) * 1.18;
  function agave(p, R, Hh, F, { n = 30, breit = 0.17, nu = 4, streif = 0, flach = 0.2, saum = 0.4 } = {}) {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1),
        w = i * 2.39996 + 1,
        st = flach + 1.2 * Math.pow(k, 0.9) + rnd(-0.08, 0.08),
        L = Math.hypot(R * Math.cos(st), Hh * Math.sin(st)) * (1 - 0.3 * k * k) * rnd(0.9, 1.06),
        r = V(Math.cos(w), 0, Math.sin(w)),
        d = r.clone().multiplyScalar(Math.cos(st)).addScaledVector(UP, Math.sin(st)),
        o = UP.clone().multiplyScalar(Math.cos(st)).addScaledVector(r, -Math.sin(st));
      blatt(
        p
          .clone()
          .addScaledVector(r, 0.05 * R)
          .addScaledVector(UP, 0.02 * Hh * k),
        d,
        o,
        L,
        Math.max(R * breit * 1.25, 0.008),
        F,
        {
          profil: SPITZ,
          bogen: rnd(-0.1, 0.12),
          mulde: 0.7,
          nu,
          nv: 2,
          hell: rnd(0.85, 1.1) * (0.85 + 0.2 * k),
          saum,
          streif,
        }
      );
    }
  }
  function stacheln(p, n, l, c, z = 3) {
    const t = teil('blatt'),
      a = V()
        .crossVectors(n, Math.abs(n.y) > 0.8 ? V(1, 0, 0) : UP)
        .normalize(),
      b = V().crossVectors(n, a),
      w0 = rnd(0, 6);
    for (let i = 0; i < z; i++) {
      const w = w0 + (i / z) * 6.283,
        r = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)),
        s = p
          .clone()
          .addScaledVector(n, l * 0.6)
          .addScaledVector(r, l),
        q = V().crossVectors(r, n).multiplyScalar(0.0011),
        m = n.clone().add(r).normalize(),
        I = [punkt(t, p.clone().add(q), m, 0, 0, c), punkt(t, p.clone().sub(q), m, 0, 0, c), punkt(t, s, m, 0, 0, c)];
      t.idx.push(...I);
    }
  }
  // a round or tall cactus: ribs, a tuft of spines on each
  function kaktus(p, R, Hh, F, { rippen = 13, ringe = 7, dorn = 0xe9dca0, lang = 0.3, jede = 1, unten = -0.75 } = {}) {
    const t = teil('blatt'),
      N = rippen * 2,
      I = [],
      dc = lin(dorn);
    for (let j = 0; j <= ringe; j++) {
      const a = unten + (Math.PI / 2 - unten) * (j / ringe),
        y = Hh * ((Math.sin(a) - Math.sin(unten)) / (1 - Math.sin(unten))),
        rr = Math.max(0.02, Math.cos(a));
      for (let i = 0; i <= N; i++) {
        const w = (i / N) * 6.28319,
          grat = i % 2 === 0,
          r = R * rr * (grat ? 1.03 : 0.88),
          v = V(Math.cos(w), 0, Math.sin(w)),
          n = v
            .clone()
            .multiplyScalar(Math.cos(a))
            .addScaledVector(UP, Math.sin(a) * (R / Hh) * 1.3)
            .normalize();
        I.push(
          punkt(
            t,
            V(p.x + v.x * r, p.y + y, p.z + v.z * r),
            n,
            0,
            0,
            misch(F, grat ? 0.75 : 0.12).multiplyScalar(0.6 + 0.45 * (j / ringe))
          )
        );
        if (grat && i < N && j > 0 && j < ringe && (i / 2 + j) % jede === 0)
          stacheln(V(p.x + v.x * r, p.y + y, p.z + v.z * r), n, R * lang * rnd(0.8, 1.2), dc);
      }
    }
    for (let j = 0; j < ringe; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i;
        t.idx.push(I[a], I[a + N + 1], I[a + 1], I[a + 1], I[a + N + 1], I[a + N + 2]);
      }
  }
  function ohr(p, d, L, B, F, dreh) {
    // one pad of an opuntia
    const t = teil('blatt'),
      y = d.clone().normalize(),
      x = V(Math.cos(dreh), 0, Math.sin(dreh))
        .addScaledVector(y, -V(Math.cos(dreh), 0, Math.sin(dreh)).dot(y))
        .normalize(),
      z = V().crossVectors(x, y),
      I = [],
      nu = 6,
      nw = 9,
      h = rnd(0.88, 1.08);
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI,
        rr = Math.sin(a) * (1 - 0.16 * Math.cos(a));
      for (let j = 0; j <= nw; j++) {
        const w = (j / nw) * 6.28319,
          n = x
            .clone()
            .multiplyScalar((Math.cos(w) * rr) / B)
            .addScaledVector(z, (Math.sin(w) * rr) / (B * 0.2))
            .addScaledVector(y, -Math.cos(a) / L)
            .normalize(),
          q = p
            .clone()
            .addScaledVector(y, (L / 2) * (1 - Math.cos(a)))
            .addScaledVector(x, (B / 2) * rr * Math.cos(w))
            .addScaledVector(z, B * 0.1 * rr * Math.sin(w));
        I.push(punkt(t, q, n, 0, 0, misch(F, 0.3 + 0.5 * (i / nu)).multiplyScalar(h * (0.7 + 0.35 * (i / nu)))));
        if (i > 0 && i < nu && j % 2 === i % 2 && j < nw) stacheln(q, n, 0.007, lin(0xe8ddb0), 2);
      }
    }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nw; j++) {
        const a = i * (nw + 1) + j;
        t.idx.push(I[a], I[a + 1], I[a + nw + 1], I[a + 1], I[a + nw + 2], I[a + nw + 1]);
      }
    return p.clone().addScaledVector(y, L * 0.93);
  }
  const RUND = s => Math.pow(s, 0.5) * Math.pow(1 - s, 0.5) * 2;
  // a bush of round, thick leaves (jade, sedum): small stars of leaves all over a dome, each looking outwards, a dark heart behind them
  function kern(p, R, Hh, c) {
    const t = teil('blatt'),
      I = [],
      N = 8,
      M = 3;
    for (let j = 0; j <= M; j++) {
      const a = -0.5 + (Math.PI / 2 + 0.5) * (j / M);
      for (let i = 0; i <= N; i++) {
        const w = (i / N) * 6.28319,
          n = V(Math.cos(w) * Math.cos(a), Math.sin(a), Math.sin(w) * Math.cos(a));
        I.push(punkt(t, V(p.x + n.x * R, p.y + Hh * 0.36 + n.y * Hh * 0.64, p.z + n.z * R), n, 0, 0, c));
      }
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i;
        t.idx.push(I[a], I[a + N + 1], I[a + 1], I[a + 1], I[a + N + 1], I[a + N + 2]);
      }
  }
  function busch(p, R, Hh, F, { n = 16, gross = 0.05, blaetter = 9 } = {}) {
    kern(p, R * 0.62, Hh * 0.72, F[0].clone().multiplyScalar(0.32));
    for (let i = 0; i < n; i++) {
      const w = i * 2.39996,
        a = Math.asin(Math.min(0.99, 0.02 + 0.98 * Math.pow((i + 0.5) / n, 1.1))),
        N = V(Math.cos(w) * Math.cos(a), Math.sin(a) + 0.35, Math.sin(w) * Math.cos(a)).normalize(),
        q = V(
          p.x + Math.cos(w) * Math.cos(a) * (R - gross * 0.45),
          p.y + Math.max(0.012, Hh * 0.2 + Math.sin(a) * (Hh * 0.8 - gross * 0.5)),
          p.z + Math.sin(w) * Math.cos(a) * (R - gross * 0.45)
        ),
        x = V()
          .crossVectors(N, Math.abs(N.y) > 0.9 ? V(1, 0, 0) : UP)
          .normalize(),
        z = V().crossVectors(N, x),
        h = (0.62 + 0.45 * Math.sin(a)) * rnd(0.88, 1.1),
        g = gross * rnd(0.85, 1.15),
        w0 = rnd(0, 6);
      for (let k = 0; k < blaetter; k++) {
        const f = k / blaetter,
          b = w0 + k * 2.39996,
          st = 0.05 + 1.15 * f,
          r = x.clone().multiplyScalar(Math.cos(b)).addScaledVector(z, Math.sin(b)),
          d = r.clone().multiplyScalar(Math.cos(st)).addScaledVector(N, Math.sin(st)),
          o = N.clone().multiplyScalar(Math.cos(st)).addScaledVector(r, -Math.sin(st)),
          L = g * (1 - 0.45 * f);
        blatt(q.clone().addScaledVector(N, g * 0.12 * f), d, o, L, L * 0.66, F, {
          profil: RUND,
          nu: 3,
          nv: 2,
          bogen: 0.1,
          mulde: 0.35,
          hell: h * (0.85 + 0.25 * f),
        });
      }
    }
  }
  function wasWaechst(t, o) {
    const R = t.pb / 2,
      Hh = t.ph,
      F = farben(t.farbe || t.pflanze);
    switch (t.pflanze) {
      case 'echeveria':
        rosette(
          o,
          R,
          Hh,
          F,
          t.fein
            ? t.farbe === 'rosagruen'
              ? { n: 36, nu: 5, nv: 4, dick: 0.05, breit: 0.6, flach: 0.2 }
              : { n: 34, nu: 5, breit: 0.6, flach: 0.18 }
            : { n: 28, nu: 3, breit: 0.68 }
        );
        break;
      case 'agave':
        agave(o, R, Hh, farben(t.farbe || 'agave'), t.fein ? { n: 36, nu: 5, breit: 0.21 } : { n: 26, breit: 0.19 });
        break;
      case 'aloe':
        agave(o, R, Hh, farben(t.farbe || 'aloe'), { n: 20, breit: 0.26, flach: 0.5, nu: 3 });
        break;
      case 'haworthia':
        agave(o, R, Hh, F, { n: 30, breit: 0.21, flach: 0.35, streif: 0.55, nu: 5 });
        break;
      case 'stern':
        agave(o, R, Hh, F, { n: 16, breit: 0.24, flach: 0.35, nu: 3 });
        break;
      case 'jade':
        busch(o, R, Hh, farben(t.farbe === 'hell' ? 'hell' : 'jade'), {
          n: Math.round(7 + 58 * R),
          gross: 0.078,
          blaetter: 7,
        });
        break;
      case 'busch':
        busch(o, R, Hh, F, { n: inhalt === 'k' ? 10 : 14, gross: 0.055, blaetter: inhalt === 'k' ? 5 : 6 });
        break;
      case 'gruppe': {
        const G = t.farbe ? F : null,
          n = 6;
        for (let i = 0; i < n; i++) {
          const w = i * 2.4,
            r = i ? R * 0.62 : 0,
            f = G || farben(['rosa', 'mint', 'rosagruen', 'hell'][i % 4]);
          rosette(
            o.clone().add(V(Math.cos(w) * r, Hh * (i ? 0.12 + 0.25 * rnd() : 0.42), Math.sin(w) * r)),
            R * rnd(0.46, 0.58),
            R * 0.5,
            f,
            { n: 12, nu: 3, breit: 0.74, flach: 0.25 }
          );
        }
        break;
      }
      case 'kugelkaktus':
        kaktus(o, R * 0.92, Hh, farben('kaktus'), { rippen: 16, ringe: 7, lang: 0.17 });
        break;
      case 'saeulen':
        kaktus(o, R * 0.9, Hh, farben('gelb'), { rippen: 11, ringe: 7, lang: 0.24, dorn: 0xf4ead0 });
        break;
      case 'kakteen':
        for (const [x, z, r, h] of [
          [-0.62, 0.15, 0.36, 0.62],
          [-0.08, 0.3, 0.33, 0.55],
          [-0.2, -0.3, 0.42, 0.85],
          [0.42, -0.1, 0.36, 0.7],
        ])
          kaktus(V(o.x + x * R, o.y, o.z + z * R * 0.6), R * r, Hh * h, farben('kaktus'), {
            rippen: 11,
            ringe: 5,
            lang: 0.2,
          });
        // … and the sedum that hangs over the edge on the right
        for (let i = 0; i < 9; i++) {
          const w = -0.9 + i * 0.24;
          let q = V(o.x + R * 0.62, o.y + 0.035, o.z + R * 0.12);
          for (let k = 0; k < 9; k++) {
            q = q.clone().add(V(Math.cos(w) * 0.017, k < 2 ? 0.012 : -0.0145, Math.sin(w) * 0.017 * 0.8));
            if (k > 3) q.x -= Math.cos(w) * 0.013;
            for (let j = 0; j < 3; j++) {
              const a = rnd(0, 6.28);
              blatt(q, V(Math.cos(a), rnd(0.1, 0.8), Math.sin(a)), UP, 0.019, 0.013, farben('gruen'), {
                profil: RUND,
                nu: 2,
                nv: 2,
                hell: rnd(0.75, 1.1),
              });
            }
          }
        }
        break;
      case 'opuntie': {
        let q = o.clone(),
          n = t.n || 1,
          L = Math.min(0.105, Hh * (n === 1 ? 1 : 0.55)),
          B = L * 0.62;
        const P = [];
        for (let i = 0; i < Math.min(3, n); i++) {
          const w = i * 2.1 + 0.5,
            e = ohr(
              o.clone().add(V(Math.cos(w) * R * 0.4 * (n > 1), 0, Math.sin(w) * R * 0.4 * (n > 1))),
              V(Math.cos(w) * 0.25, 1, Math.sin(w) * 0.25),
              L,
              B,
              farben('opuntie'),
              rnd(-0.5, 0.5)
            );
          P.push([e, w]);
        }
        for (let i = 3; i < n; i++) {
          const [e, w] = P[i % 3];
          ohr(
            e,
            V(Math.cos(w + i) * 0.5, 1, Math.sin(w + i) * 0.5),
            L * 0.8,
            B * 0.8,
            farben('opuntie'),
            rnd(-0.8, 0.8)
          );
        }
        break;
      }
    }
    if (t.saeule) {
      const k = t.r / 54;
      kaktus(
        o.clone().add(V(R * 0.32, 0, -R * 0.32)),
        Math.max(0.018, t.saeule[2] * k * 0.5),
        t.saeule[1] * k,
        farben('kaktus'),
        { rippen: 10, ringe: 8, lang: 0.3, dorn: 0xf0e6c4 }
      );
    }
    if (t.bluete)
      for (let i = 0; i < 7; i++) {
        const w = i * 0.9;
        rosette(
          o.clone().add(V(Math.cos(w) * R * 0.7 - 0.02, Hh * 0.95 + rnd(0, 0.04), -0.03 + Math.sin(w) * R * 0.5)),
          0.022,
          0.012,
          [0x8a2a14, 0xd8492a, 0xf08a4a].map(lin),
          { n: 7, nu: 2, breit: 0.5, flach: 0.5 }
        );
      }
  }
  // nobody stands in a wall
  const KRAUT = ['gruen', 'hell', 'jade', 'stern', 'creme', 'mint'];
  if (inhalt !== '0')
    TOEPFE.forEach((t, i) => {
      const auf = t.p[1] > 0.05,
        rechts = t.p[0] > 0.16 * fx && t.p[2] > -0.1,
        p = V(
          rechts ? t.p[0] + 0.165 * (fx - 1) : t.p[0] * fx,
          auf ? t.p[1] * fy : t.p[1],
          rechts ? t.p[2] - 0.09 * (fz - 1) : t.p[2] * fz
        );
      for (const [a, n] of [
        [SL, nL],
        [SR, nR],
      ]) {
        const d = p.clone().sub(a).dot(n),
          soll = t.r * 1.02 + 0.045;
        if (d < soll) p.addScaledVector(n, soll - d);
      }
      const q =
        inhalt === 'k'
          ? {
              ...t,
              pflanze: 'busch',
              farbe: KRAUT[(i * 5) % 6],
              pb: Math.max(0.16, t.pb * 0.85),
              ph: Math.max(0.15, t.ph),
              saeule: null,
              bluete: 0,
              ton: t.ton === 'stein' ? 'kalk' : t.ton,
            }
          : t;
      wasWaechst(q, gefaess({ ...q, p }));
    });

  // ---------------- as lists of numbers, turned round (its front looked to +z so far) and with its middle in the middle ----------------
  let vorn = -9,
    hinten = 9;
  for (const t of Object.values(T))
    for (let i = 2; i < t.pos.length; i += 3)
      ((vorn = Math.max(vorn, t.pos[i])), (hinten = Math.min(hinten, t.pos[i])));
  const mz = (vorn + hinten) / 2;
  return Object.entries(T).map(([name, t]) => {
    const k = HELL[name] || 1,
      dreh = L => Float32Array.from(L, (v, i) => (i % 3 === 1 ? v : -v));
    return {
      name,
      pos: Float32Array.from(t.pos, (v, i) => (i % 3 === 1 ? v : i % 3 ? mz - v : -v)),
      nor: dreh(t.nor),
      uv: Float32Array.from(t.uv),
      far: Float32Array.from(t.col, c => Math.min(1, Math.max(0, c * k))),
      idx: Uint32Array.from(t.idx),
    };
  });
}
