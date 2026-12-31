// planer: the show while a garden loads – the picture (SCHAUBILD). Draws the small model of one's plot (schau_rein.js) on a canvas, a frame at a time, in a program beside the page
// (schau_arbeiter.js), so that it goes on while the page computes, or in the page itself.
//   SCHAUBILD.neu(cv, M, { b, h, dpr, frei: { l, r, o, u }, ablauf, worte }) → { male(t), klick(x, y, t), dreh(dx), ende(t), farben({ id: { wand, dach } }, t) }
//       frei: what of the picture lies free, in px; ablauf: SCHAUREIN.ablauf(…); worte: { m2: '412 m²', jahre: ['heute', 'in 1 Jahr' …] } what stands in the picture
// Nothing appears by itself: a hand brings it, it is drawn, or it comes out of the ground.
import { SCHAUREIN } from './schau_rein.js';
export const SCHAUBILD = (() => {
  const { min, max, hypot, sin, cos, abs, PI, floor, round, sqrt, pow } = Math;
  const { wuerfel, klemm, drin, inhalt } = SCHAUREIN;
  const ZWEI = PI * 2;
  // ---------------- time ----------------
  const zu = (a, b, t) => klemm((t - a) / (b - a), 0, 1), // how far between a and b
    weich = t => t * t * (3 - 2 * t),
    aus = t => 1 - pow(1 - t, 3),
    ein = t => t * t * t,
    huepf = t => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * pow(t - 1, 3) + 1.2 * pow(t - 1, 2)), // a little too far and back
    misch = (a, b, t) => a + (b - a) * t,
    mischP = (a, b, t) => [misch(a[0], b[0], t), misch(a[1], b[1], t)];
  // ---------------- colour ----------------
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)),
    rgb = (c, a = 1) => `rgba(${round(c[0])},${round(c[1])},${round(c[2])},${a})`,
    mischF = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    mal = (c, k) => c.map(v => klemm(v * k, 0, 255));
  const leinwand = (b, h) => {
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(b, h);
    const c = document.createElement('canvas');
    ((c.width = b), (c.height = h));
    return c;
  };
  // a value over the hours: [[hour, value …] …], numbers or colours
  const ueber = (L, h) => {
    let i = 0;
    while (i < L.length - 2 && h > L[i + 1][0]) i++;
    const [h0, a] = L[i],
      [h1, b] = L[i + 1],
      t = zu(h0, h1, h);
    return Array.isArray(a) ? mischF(a, b, t) : misch(a, b, t);
  };
  const farbe = (...L) => L.map(([h, c]) => [h, hex(c)]);
  const HIMMEL = [
    // top, middle, foot of the sky by the hour
    farbe([0, '#0b1430'], [4, '#141f45'], [5.4, '#4a5a94'], [6.8, '#9cc0dc'], [10, '#8cc3e2'], [15, '#8fc4e0'], [18, '#93b6d6'], [19.8, '#6f86b8'], [21, '#39417a'], [22.2, '#121b40'], [24, '#0b1430']), // prettier-ignore
    farbe([0, '#17224a'], [4, '#2a3364'], [5.4, '#c98f9b'], [6.8, '#f0dcc0'], [10, '#c9e2e8'], [15, '#d2e5e2'], [18, '#f0dfc0'], [19.8, '#f0b98e'], [21, '#9d6a8c'], [22.2, '#25305f'], [24, '#17224a']), // prettier-ignore
    farbe([0, '#2b3a66'], [4, '#4a4a78'], [5.4, '#f0b48e'], [6.8, '#fbeed2'], [10, '#f1f3e2'], [15, '#f4f1dc'], [18, '#fbe7bd'], [19.8, '#f9cf97'], [21, '#e29a83'], [22.2, '#4a4f80'], [24, '#2b3a66']), // prettier-ignore
  ];
  // the light on the model: all its colours are multiplied by this one
  const TON = farbe([0, '#4c5a85'], [4.4, '#56618c'], [5.4, '#a996b5'], [6.6, '#ffd3ab'], [8.5, '#fff3dc'], [11, '#ffffff'], [15.5, '#ffffff'], [17.5, '#ffeccb'], [19.4, '#ffc68f'], [20.7, '#d194a4'], [21.6, '#6c72a3'], [22.6, '#525f8c'], [24, '#4c5a85']), // prettier-ignore
    DUNKEL = [[0, 1], [4.6, 1], [5.8, 0], [20.4, 0], [21.8, 1], [24, 1]]; // prettier-ignore
  const LAUB = {
    gruen: ['#4a7534', '#76a347', '#b7d673'],
    tief: ['#386030', '#578743', '#92ba60'],
    nadel: ['#2a4c34', '#416a46', '#739c6a'],
    birke: ['#658d3c', '#93b757', '#d2e38f'],
    bluete: ['#dda9b8', '#f6d5dd', '#ffffff'],
    herbst: ['#a4511e', '#db8a31', '#f8c860'],
    rot: ['#8c2f24', '#c9573a', '#ef9c66'],
    schnee: ['#b5c4d2', '#e2ebf2', '#ffffff'],
  };
  const TINTE = '#23241f',
    PAPIER = '#f6f7f3';

  function neu(cv, M, opt) {
    const { b: BREITE, h: HOCH } = opt,
      D = opt.dpr || 1,
      F = { l: 0, r: 0, o: 0, u: 0, ...opt.frei },
      W = opt.worte || {},
      O = M.orte;
    cv.width = round(BREITE * D);
    cv.height = round(HOCH * D);
    const main = cv.getContext('2d', { alpha: false }),
      insel = leinwand(cv.width, cv.height),
      g = insel.getContext('2d'),
      tuch = leinwand(cv.width, cv.height),
      ts = tuch.getContext('2d');
    // ---------------- what is prepared once ----------------
    function ball(farben, z) {
      const S = 208,
        R = 80,
        k = leinwand(S, S),
        q = k.getContext('2d'),
        r = wuerfel(z),
        [d, m, l] = farben,
        v = q.createRadialGradient(S / 2 - 26, S / 2 - 34, 8, S / 2, S / 2, R);
      v.addColorStop(0, l);
      v.addColorStop(0.5, m);
      v.addColorStop(1, d);
      q.fillStyle = v;
      q.beginPath();
      q.arc(S / 2, S / 2, R * 0.92, 0, ZWEI);
      q.fill();
      for (let i = 0; i < 260; i++) {
        const a = r() * ZWEI,
          e = sqrt(r()) * R,
          x = cos(a) * e,
          y = sin(a) * e,
          t = -(x * 0.6 + y * 0.85) / R + (r() - 0.5) * 0.9;
        q.fillStyle = t > 0.32 ? l : t < -0.3 ? d : m;
        q.globalAlpha = 0.5 + 0.5 * r();
        q.beginPath();
        q.ellipse(S / 2 + x, S / 2 + y, 5 + r() * 7, 2.8 + r() * 3.4, r() * PI, 0, ZWEI);
        q.fill();
      }
      return k;
    }
    const BALL = {};
    for (const [n, f] of Object.entries(LAUB)) BALL[n] = [ball(f, 11), ball(f, 47)];
    const schein = (() => {
      const k = leinwand(128, 128),
        q = k.getContext('2d'),
        v = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      v.addColorStop(0, 'rgba(255,226,150,1)');
      v.addColorStop(0.18, 'rgba(255,200,110,.62)');
      v.addColorStop(0.5, 'rgba(255,160,70,.18)');
      v.addColorStop(1, 'rgba(255,140,50,0)');
      q.fillStyle = v;
      q.fillRect(0, 0, 128, 128);
      return k;
    })();
    const wolke = (() => {
      const k = leinwand(320, 130),
        q = k.getContext('2d'),
        r = wuerfel(5);
      for (let i = 0; i < 16; i++) {
        const x = 50 + r() * 220,
          R = 20 + 34 * r() * (1 - abs(x - 160) / 190),
          y = 82 - R * 0.55 + r() * 8,
          v = q.createRadialGradient(x, y - R * 0.3, 0, x, y, R);
        v.addColorStop(0, 'rgba(255,255,255,.85)');
        v.addColorStop(0.6, 'rgba(255,255,255,.5)');
        v.addColorStop(1, 'rgba(255,255,255,0)');
        q.fillStyle = v;
        q.fillRect(x - R, y - R, 2 * R, 2 * R);
      }
      return k;
    })();
    const rasen = (() => {
      const k = leinwand(256, 256),
        q = k.getContext('2d'),
        r = wuerfel(9);
      for (let i = 0; i < 26; i++) {
        const x = r() * 256,
          y = r() * 256,
          R = 18 + r() * 40;
        for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { // prettier-ignore
          const v = q.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R),
            f = i % 2 ? '255,255,190' : '50,90,30';
          v.addColorStop(0, `rgba(${f},.13)`);
          v.addColorStop(1, `rgba(${f},0)`);
          q.fillStyle = v;
          q.fillRect(0, 0, 256, 256);
        }
      }
      q.lineCap = 'round';
      for (let i = 0; i < 900; i++) {
        const x = r() * 256,
          y = r() * 256;
        q.strokeStyle = r() < 0.5 ? 'rgba(48,86,30,.22)' : 'rgba(240,250,170,.28)';
        q.lineWidth = 0.8 + r();
        q.beginPath();
        q.moveTo(x, y);
        q.lineTo(x + (r() - 0.5) * 4, y + 2 + r() * 5);
        q.stroke();
      }
      return k;
    })();
    const muster = g.createPattern(rasen, 'repeat'),
      KACHEL = max(5, M.weit / 5); // m (on a large plot small tiles would show as a grid)
    // the border in short pieces, with how deep the earth hangs there
    const R0 = wuerfel(3),
      TIEF = klemm(M.weit * 0.17, 1.5, 7),
      RAND = [];
    {
      const U = M.rand.reduce((s, a, i) => s + hypot(M.rand[(i + 1) % M.rand.length][0] - a[0], M.rand[(i + 1) % M.rand.length][1] - a[1]), 0), // prettier-ignore
        ph = [R0() * 6, R0() * 6, R0() * 6];
      let s = 0;
      M.rand.forEach((a, i) => {
        const b = M.rand[(i + 1) % M.rand.length],
          l = hypot(b[0] - a[0], b[1] - a[1]),
          n = max(1, round(l / (U / 110)));
        for (let j = 0; j < n; j++) {
          const t = j / n,
            w = ((s + l * t) / U) * ZWEI,
            f = k => sin(w * k + ph[k % 3]);
          RAND.push({ x: misch(a[0], b[0], t), y: misch(a[1], b[1], t), n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], ecke: !j, t: 0.84 + 0.13 * f(5) + 0.08 * f(13) + 0.1 * (R0() - 0.5), k: R0(), g: 0.75 + 0.5 * R0() }); // prettier-ignore
        }
        s += l;
      });
    }
    const STEINE = [...Array(46)].map(() => ({ i: floor(R0() * RAND.length), u: R0(), t: 0.3 + 0.55 * R0(), r: 0.5 + R0() * 0.9, f: R0() })), // prettier-ignore
      WURZELN = [...Array(22)].map(() => ({ i: floor(R0() * RAND.length), u: R0(), l: 0.18 + 0.3 * R0(), b: (R0() - 0.5) * 0.5 })); // prettier-ignore
    // grass and small flowers on the open ground
    const HALME = [];
    {
      const K = M.rand.reduce((k, q) => [min(k[0], q[0]), max(k[1], q[0]), min(k[2], q[1]), max(k[3], q[1])], [1e9, -1e9, 1e9, -1e9]), // prettier-ignore
        voll = (x, y) => M.haeuser.some(h => drin(h.P, x, y)) || M.flaechen.some(f => f.P && /terrasse|hof|park/.test(f.art) && drin(f.P, x, y)) || M.wasser.some(w => w.P && drin(w.P, x, y)) || M.neu.terrasse.some(P => drin(P, x, y)) || M.neu.weg.some(P => drin(P, x, y)); // prettier-ignore
      for (let i = 0; i < 900 && HALME.length < 230; i++) {
        const x = misch(K[0], K[1], R0()),
          y = misch(K[2], K[3], R0());
        if (drin(M.rand, x, y) && !voll(x, y)) HALME.push({ x, y, k: R0(), art: R0() < 0.3 ? floor(R0() * 4) : -1 });
      }
    }
    // hedges as leafy balls in a row, fences as posts
    const HECKE = [],
      meter = M.hecken.reduce((s, d) => s + d.L.reduce((q, a, i) => (i ? q + hypot(a[0] - d.L[i - 1][0], a[1] - d.L[i - 1][1]) : 0), 0), 0), // prettier-ignore
      laengs = (L, s, tu) => {
        for (let i = 1, rest = 0; i < L.length; i++) {
          const a = L[i - 1],
            b = L[i],
            l = hypot(b[0] - a[0], b[1] - a[1]);
          let q = rest;
          for (; q < l; q += s) tu(misch(a[0], b[0], q / l), misch(a[1], b[1], q / l), i);
          rest = q - l;
        }
      };
    for (const d of M.hecken) laengs(d.L, max(d.b * 0.62, meter / 210), (x, y) => HECKE.push({ x, y, b: d.b * (1.25 + R0() * 0.2), h: d.h * (0.95 + R0() * 0.12), v: R0() < 0.5 ? 0 : 1 })); // prettier-ignore
    for (const P of M.heckenF) { const m = SCHAUREIN.mitte(P), f = abs(inhalt(P)); let l = 0, u = [1, 0]; P.forEach((a, i) => { const b = P[(i + 1) % P.length], e = hypot(b[0] - a[0], b[1] - a[1]); if (e > l) ((l = e), (u = [(b[0] - a[0]) / e, (b[1] - a[1]) / e])); }); const bb = max(0.5, f / l); for (let q = -l / 2 + bb / 2; q <= l / 2 - bb / 2 + 0.01; q += bb * 0.7) HECKE.push({ x: m[0] + u[0] * q, y: m[1] + u[1] * q, b: bb * 1.3, h: 1.5, v: R0() < 0.5 ? 0 : 1 }); } // prettier-ignore
    const PFOSTEN = M.zaeune.map(d => { const L = []; laengs(d.L, 2.2, (x, y) => L.push([x, y])); const e = d.L[d.L.length - 1]; L.push([e[0], e[1]]); return { L, h: d.h }; }); // prettier-ignore
    // the balls of a crown, in parts of its size: [x, y, z, size]
    const KRONE = {
      rund: [[0, 0, 0.1, 0.62], [0.52, 0.1, -0.1, 0.46], [-0.5, 0.18, -0.06, 0.48], [0.1, 0.54, -0.12, 0.46], [-0.08, -0.54, -0.1, 0.48], [0.38, -0.4, 0.2, 0.42], [-0.38, -0.36, 0.24, 0.42], [0.34, 0.4, 0.28, 0.4], [-0.34, 0.4, 0.3, 0.4], [0.05, -0.05, 0.62, 0.44], [0.62, -0.25, -0.28, 0.34], [-0.64, -0.12, -0.3, 0.34]], // prettier-ignore
      schlank: [[0, 0, -0.62, 0.62], [0.3, 0.1, -0.3, 0.56], [-0.3, -0.12, -0.2, 0.56], [0.12, -0.3, 0.05, 0.54], [-0.14, 0.3, 0.14, 0.52], [0.16, 0.06, 0.4, 0.48], [-0.12, -0.08, 0.6, 0.42], [0.02, 0, 0.84, 0.32]], // prettier-ignore
      nadel: [[0.4, 0, -0.78, 0.6], [-0.4, 0.1, -0.76, 0.6], [0, 0.42, -0.74, 0.58], [0, -0.42, -0.76, 0.6], [0.24, 0.1, -0.36, 0.5], [-0.24, -0.08, -0.32, 0.5], [0.02, 0.2, -0.3, 0.46], [0.08, 0, 0.1, 0.4], [-0.08, 0.02, 0.2, 0.38], [0, 0, 0.55, 0.28], [0, 0, 0.84, 0.18]], // prettier-ignore
    };
    const STERNE = [...Array(110)].map(() => [R0() * BREITE, R0() * HOCH, 0.5 + R0() * 1.1, R0() * 6]),
      WOLKEN = [...Array(7)].map((_, i) => ({ x: R0(), y: 0.06 + 0.86 * R0(), k: 0.5 + R0() * 1.1, v: 0.5 + R0() * 0.8, i })), // prettier-ignore
      KAEFER = [...Array(16)].map(() => [R0() * ZWEI, 0.4 + R0() * 1.1, 0.5 + R0() * 1.8, 0.5 + R0(), R0() * 6]);
    const STEG = min(1.5, max(0.75, O.R * 0.2)),
      // the slabs of the way
      PLATTEN = [];
    {
      const s = STEG * 0.82;
      laengs(O.weg, s, (x, y) => PLATTEN.push({ x, y, P: [...Array(7)].map((_, i) => { const a = (i / 7) * ZWEI + R0() * 0.4, r = STEG * (0.36 + R0() * 0.08); return [cos(a) * r, sin(a) * r]; }), f: R0() })); // prettier-ignore
    }
    const LATERNEN = PLATTEN.filter((_, i) => i % max(3, round(3 / STEG)) === 1).map((q, i, L) => { const n = L[i + 1] || L[i - 1] || q, l = hypot(n.x - q.x, n.y - q.y) || 1, s = i % 2 ? 1 : -1, k = L[i + 1] ? 1 : -1; return [q.x - ((n.y - q.y) / l) * STEG * 0.85 * s * k, q.y + ((n.x - q.x) / l) * STEG * 0.85 * s * k]; }).slice(0, 7); // prettier-ignore

    // ---------------- the camera ----------------
    const C = {};
    let gedreht = 0,
      schwung = 0;
    // how large the whole plot may stand in the free part of the picture, seen steeply or from above
    function passend(psi, th) {
      const e1 = [cos(psi), -sin(psi)],
        e2 = [sin(psi), cos(psi)],
        X = M.rand.map(q => (q[0] - M.m[0]) * e1[0] + (q[1] - M.m[1]) * e1[1]),
        Y = M.rand.map(q => ((q[0] - M.m[0]) * e2[0] + (q[1] - M.m[1]) * e2[1]) * sin(th)),
        oben = max(3, ...M.haeuser.map(h => h.F * 0.7), ...M.baeume.map(b => (b.h > 5 ? b.h * 0.6 : 0))) * cos(th),
        b = BREITE - F.l - F.r,
        h = HOCH - F.o - F.u;
      const bx = max(...X) - min(...X),
        by = max(...Y) - min(...Y) + oben + TIEF * cos(th);
      return { s: min((b * 0.84) / bx, (h * 0.86) / by), y: (oben - TIEF * cos(th)) / 2, x: (max(...X) + min(...X)) / 2, m: (max(...Y) + min(...Y)) / 2 }; // prettier-ignore
    }
    function kamera({ psi, th, nah, hebe = 0 }) {
      const A = passend(psi, max(th, 0.5)),
        // near: the stage fills a good half of the free part
        s1 = min(((min(BREITE - F.l - F.r, (HOCH - F.o - F.u) * 1.25) / 2) * 0.78) / max(2.4, O.R), A.s * 8),
        k = nah < 0 ? 0 : min(1.4, nah),
        s = A.s * pow(max(1, s1 / A.s), k) * (nah < 0 ? 1 + nah : 1),
        z = min(1, k);
      Object.assign(C, { psi, th, s, e1x: cos(psi), e1y: -sin(psi), e2x: sin(psi), e2y: cos(psi), st: sin(th), ct: cos(th) }); // prettier-ignore
      C.tx = misch(M.m[0], O.x, z);
      C.ty = misch(M.m[1], O.y, z);
      C.tz = M.eben[0] * C.tx + M.eben[1] * C.ty + M.eben[2];
      const cx = F.l + (BREITE - F.l - F.r) / 2,
        cy = F.o + (HOCH - F.o - F.u) / 2;
      C.cx = cx - A.x * s * (1 - z);
      C.cy = cy + (A.m + A.y) * s * (1 - z) + z * O.R * 0.12 * s + hebe;
      // the ground as a picture of the plan: metres → px
      const k1 = C.e2x * C.st + M.eben[0] * C.ct,
        k2 = C.e2y * C.st + M.eben[1] * C.ct;
      C.T = [s * C.e1x, -s * k1, s * C.e1y, -s * k2, C.cx - s * (C.tx * C.e1x + C.ty * C.e1y), C.cy + s * (C.st * (C.tx * C.e2x + C.ty * C.e2y) - C.ct * (M.eben[2] - C.tz))]; // prettier-ignore
    }
    const pt = (x, y, z = 0) => [C.T[0] * x + C.T[2] * y + C.T[4], C.T[1] * x + C.T[3] * y + C.T[5] - z * C.ct * C.s],
      tief = (x, y) => (x - C.tx) * C.e2x + (y - C.ty) * C.e2y;
    const flach = (q, tu) => {
        // draw on the ground, in metres
        q.save();
        q.transform(...C.T);
        tu(q);
        q.restore();
      },
      zug = (q, P, zuM = true) => {
        P.forEach((p, i) => (i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])));
        if (zuM) q.closePath();
      };

    // ---------------- light ----------------
    const L = { h: 11, S: [0, 0, 1], dx: 0, dy: 0, k: 0.24, nacht: 0 };
    function licht(h) {
      L.h = ((h % 24) + 24) % 24;
      const S = SCHAUREIN.sonne(M.lat, L.h);
      L.S = S;
      L.nacht = ueber(DUNKEL, L.h);
      const hoch = max(0.2, S[2]),
        l = min(3.4, hypot(S[0], S[1]) / hoch),
        w = hypot(S[0], S[1]) || 1;
      L.dx = (-S[0] / w) * l;
      L.dy = (-S[1] / w) * l;
      L.k = 0.3 * klemm(S[2] / 0.2, 0, 1) * (1 - L.nacht);
      if (L.nacht > 0.2) ((L.dx = 0.5), (L.dy = 0.4), (L.k = 0.12 * L.nacht)); // (the moon)
      // the same direction in the picture, for what is round
      L.bx = -(L.dx * C.e1x + L.dy * C.e1y);
      L.by = (L.dx * C.e2x + L.dy * C.e2y) * C.st - 0.9;
      L.dreh = Math.atan2(L.by, L.bx) + 2.32;
    }
    const hell = n => 0.87 + 0.2 * max(0, n[0] * L.S[0] + n[1] * L.S[1] + n[2] * max(0.25, L.S[2])) + 0.03 * n[2];

    // ---------------- the sky ----------------
    function himmel(t, h, papier) {
      const H = ((h % 24) + 24) % 24,
        [a, b, c] = HIMMEL.map(Q => ueber(Q, H)),
        P = hex('#e3e6d8'),
        v = main.createLinearGradient(0, 0, 0, HOCH);
      v.addColorStop(0, rgb(mischF(a, P, papier)));
      v.addColorStop(0.55, rgb(mischF(b, P, papier)));
      v.addColorStop(1, rgb(mischF(c, P, papier)));
      main.fillStyle = v;
      main.fillRect(0, 0, BREITE, HOCH);
      const n = ueber(DUNKEL, H) * (1 - papier);
      if (n > 0.02) {
        main.fillStyle = '#fff';
        for (const [x, y, r, p] of STERNE) {
          main.globalAlpha = n * (0.35 + 0.45 * abs(sin(t / 900 + p)));
          main.beginPath();
          main.arc(x, y, r, 0, ZWEI);
          main.fill();
        }
        // the moon
        const x = BREITE - F.r - min(110, BREITE * 0.14),
          y = F.o + min(84, HOCH * 0.13);
        main.globalAlpha = 0.5 * n;
        main.drawImage(schein, x - 90, y - 90, 180, 180);
        main.globalAlpha = n;
        main.fillStyle = '#fdf6df';
        main.beginPath();
        main.arc(x, y, 21, 0, ZWEI);
        main.fill();
        main.fillStyle = rgb(mischF(a, b, 0.25));
        main.beginPath();
        main.arc(x + 9, y - 6, 18, 0, ZWEI);
        main.fill();
        main.globalAlpha = 1;
      }
      const w = (1 - papier) * (0.75 - 0.55 * n);
      if (w > 0.02)
        for (const o of WOLKEN) {
          const b = 320 * o.k * klemm(BREITE / 1100, 0.55, 1.2),
            x = ((o.x * (BREITE + b) + (t / 1000) * 7 * o.v) % (BREITE + b)) - b;
          main.globalAlpha = w * (0.35 + 0.4 * o.k * 0.6);
          main.drawImage(wolke, x, o.y * HOCH - b * 0.2, b, b * 0.4);
        }
      main.globalAlpha = 1;
    }

    // ---------------- the piece of earth ----------------
    const ERDE = ['#6b4a30', '#8d6643', '#a98458', '#bd9e74'].map(hex);
    function erde(wuchs, J) {
      // the sides one sees, from far to near, in runs
      const n = RAND.length,
        sicht = RAND.map(q => q.n[0] * C.e2x + q.n[1] * C.e2y < 0.02),
        d = TIEF * wuchs,
        U = q => pt(q.x, q.y, 0);
      if (d > 0.02 && C.ct > 0.02)
        for (let schicht = 0; schicht < 4; schicht++) {
          // each layer reaches down to the next one's end: drawn from the lowest to the uppermost
          const s = 3 - schicht,
            bis = [0.3, 0.58, 0.8, 1][s];
          for (let i = 0; i < n; i++) {
            if (!sicht[i]) continue;
            const a = RAND[i],
              b = RAND[(i + 1) % n],
              A = U(a),
              B = U(b),
              ta = d * a.t * (bis + (s < 3 ? 0.05 * sin(i * 0.9 + s * 2) : 0)) * C.ct * C.s,
              tb = d * b.t * (bis + (s < 3 ? 0.05 * sin((i + 1) * 0.9 + s * 2) : 0)) * C.ct * C.s,
              k = 0.72 + 0.36 * max(0, -(a.n[0] * C.e1x + a.n[1] * C.e1y) * 0.8 + 0.35) + 0.04 * a.k;
            g.fillStyle = rgb(mal(ERDE[s], k));
            g.beginPath();
            g.moveTo(A[0] - 0.4, A[1]);
            g.lineTo(B[0] + 0.4, B[1]);
            g.lineTo(B[0] + 0.4, B[1] + tb);
            g.lineTo(A[0] - 0.4, A[1] + ta);
            g.fill();
          }
        }
      if (wuchs > 0.5 && C.ct > 0.2) {
        const r = C.s * klemm(M.weit / 24, 0.5, 2) * 0.24;
        for (const q of STEINE) {
          if (!sicht[q.i]) continue;
          const a = RAND[q.i],
            b = RAND[(q.i + 1) % n],
            A = U(a),
            B = U(b),
            x = misch(A[0], B[0], q.u),
            y = misch(A[1], B[1], q.u) + d * q.t * C.ct * C.s * 0.86;
          g.fillStyle = q.f < 0.5 ? 'rgba(235,222,196,.55)' : 'rgba(90,70,52,.35)';
          g.beginPath();
          g.ellipse(x, y, r * q.r, r * q.r * 0.66, q.f, 0, ZWEI);
          g.fill();
        }
        g.strokeStyle = 'rgba(226,205,170,.6)';
        g.lineWidth = max(0.8, C.s * 0.035);
        g.beginPath();
        for (const q of WURZELN) {
          if (!sicht[q.i]) continue;
          const A = U(RAND[q.i]),
            l = d * q.l * C.ct * C.s;
          g.moveTo(A[0], A[1]);
          g.quadraticCurveTo(A[0] + q.b * l, A[1] + l * 0.5, A[0] + q.b * l * 1.8, A[1] + l);
        }
        g.stroke();
        // the grass hangs over the edge
        const gr = J.rand;
        g.fillStyle = gr;
        for (let i = 0; i < n; i++) {
          if (!sicht[i]) continue;
          const a = RAND[i],
            A = U(a),
            B = U(RAND[(i + 1) % n]),
            e = d * 0.085 * a.g * C.ct * C.s + 1;
          g.beginPath();
          g.moveTo(A[0] - 0.6, A[1] - 1);
          g.lineTo(B[0] + 0.6, B[1] - 1);
          g.lineTo(B[0] + 0.6, B[1] + e * 0.6);
          g.lineTo(misch(A[0], B[0], 0.6), misch(A[1], B[1], 0.6) + e * 1.5);
          g.lineTo(misch(A[0], B[0], 0.3), misch(A[1], B[1], 0.3) + e * 0.7);
          g.lineTo(A[0] - 0.6, A[1] + e);
          g.fill();
        }
      }
    }
    const GRUND = { terrasse: '#dccdb4', hof: '#d8d1c4', parkplatz: '#d0ccc4', beet: '#8b6a49', acker: '#a7865c', wiese: '#c2cf7d', rasen: '#a9ca69', wald: '#86a866', sand: '#ead9ae' }; // prettier-ignore
    function boden(gruen, J, t) {
      flach(g, q => {
        q.beginPath();
        zug(q, M.rand);
        q.save();
        q.clip();
        if (gruen < 1) {
          q.fillStyle = '#cdd6b4';
          q.fill();
          q.beginPath();
          q.arc(M.m[0], M.m[1], M.weit * 1.05 * gruen, 0, ZWEI);
        }
        q.fillStyle = J.gras;
        q.fill();
        q.save();
        q.scale(KACHEL / 256, -KACHEL / 256);
        q.fillStyle = muster;
        q.globalAlpha = J.muster;
        q.fill();
        q.restore();
        const F1 = (P, f) => {
          if (!P || P.length < 3) return;
          q.fillStyle = f;
          q.beginPath();
          zug(q, P);
          q.fill();
        };
        q.lineCap = q.lineJoin = 'round';
        q.globalAlpha = gruen;
        for (const f of M.flaechen) F1(f.P, GRUND[f.art] || GRUND.wiese);
        for (const [n, f] of [['huegel', '#b7d07b'], ['wiese', '#cbd37f'], ['rasen', '#b4d670'], ['beet', '#8d6d4b'], ['terrasse', '#dcc19a'], ['weg', '#eadfc6']]) for (const P of M.neu[n]) F1(P, f); // prettier-ignore
        for (const w of M.wege) {
          if (w.P) F1(w.P, '#e6dcc4');
          else ((q.strokeStyle = '#e6dcc4'), (q.lineWidth = w.b), q.beginPath(), zug(q, w.L, false), q.stroke());
        }
        for (const w of M.wasser) {
          const f = '#6fb1d2';
          if (w.P) (F1(w.P, f), (q.strokeStyle = '#e9e3cf'), (q.lineWidth = 0.18), q.stroke());
          else ((q.strokeStyle = '#8fa078'), (q.lineWidth = w.b + 0.5), q.beginPath(), zug(q, w.L, false), q.stroke(), (q.strokeStyle = f), (q.lineWidth = w.b), q.stroke(), (q.strokeStyle = 'rgba(255,255,255,.5)'), (q.lineWidth = 0.09), q.setLineDash([0.8, 2.6]), (q.lineDashOffset = -t / 700), q.stroke(), q.setLineDash([])); // prettier-ignore
        }
        for (const P of M.neu.ding) F1(P, '#b08d62');
        q.restore();
      });
    }
    // all shadows as one, so that they do not get darker where they meet
    const S = [];
    function schatten() {
      if (L.k < 0.01) return void (S.length = 0);
      flach(g, q => {
        q.beginPath();
        zug(q, M.rand);
        q.clip();
        q.beginPath();
        const l = hypot(L.dx, L.dy) || 1e-6,
          w = Math.atan2(L.dy, L.dx),
          st = sqrt(1 + l * l);
        for (const s of S) {
          if (!s.P) {
            if (!(s.r > 0)) continue;
            const x = s.x + L.dx * s.z,
              y = s.y + L.dy * s.z;
            q.moveTo(x + s.r * st * cos(w), y + s.r * st * sin(w));
            q.ellipse(x, y, s.r * min(st, 2.6), s.r, w, 0, ZWEI);
          } else {
            // a body: its foot, its top, and the way between them, all turned the same way round
            const P = s.P,
              Q = P.map(p => [p[0] + L.dx * p[2], p[1] + L.dy * p[2]]);
            zug(q, P);
            zug(q, Q);
            for (let i = 0; i < P.length; i++) {
              const j = (i + 1) % P.length,
                V = [P[i], P[j], Q[j], Q[i]];
              zug(q, inhalt(V) < 0 ? V.reverse() : V);
            }
          }
        }
        q.fillStyle = `rgba(28,36,66,${L.k})`;
        q.fill('nonzero');
      });
      S.length = 0;
    }
    // ---------------- what stands on it ----------------
    const bild = (k, x, y, b, h, w = L.dreh) => {
      g.save();
      g.translate(x, y);
      g.scale(b / 160, h / 160);
      if (w) g.rotate(w);
      g.drawImage(k, -104, -104);
      g.restore();
    };
    // the leaves in this season: [kind, kind, how much of the second]
    const JAHR = { zeit: 0.4, an: 0 };
    function laub(art, obst) {
      if (!JAHR.an) return [art, art, 0];
      const z = JAHR.zeit,
        L1 = art === 'nadel' ? [[0, 'nadel'], [0.66, 'nadel'], [0.8, 'schnee'], [0.93, 'schnee'], [1, 'nadel']] : [[0, obst ? 'bluete' : 'birke'], [0.14, obst ? 'bluete' : 'birke'], [0.26, art], [0.46, art], [0.58, obst ? 'rot' : 'herbst'], [0.68, 'herbst'], [0.8, 'schnee'], [0.93, 'schnee'], [1, obst ? 'bluete' : 'birke']]; // prettier-ignore
      let i = 0;
      while (i < L1.length - 2 && z > L1[i + 1][0]) i++;
      return [L1[i][1], L1[i + 1][1], zu(L1[i][0], L1[i + 1][0], z)];
    }
    function baum(b, k, t, extra = {}) {
      if (k <= 0.01) return;
      const h = b.h * k,
        r = b.r * k,
        hb = b.form === 'nadel' ? h * 0.1 : h * 0.24,
        zm = (h + hb) / 2,
        rz = (h - hb) / 2,
        art = b.form === 'nadel' ? 'nadel' : b.form === 'schlank' ? 'birke' : b.v ? 'tief' : 'gruen',
        [f1, f2, fm] = laub(art, b.obst),
        wind = sin(t / 1300 + b.x * 0.7) * 0.022 * h,
        fuss = pt(b.x, b.y, extra.z || 0),
        o = extra.z || 0;
      // trunk
      const kopf = pt(b.x + wind * 0.4, b.y, o + zm);
      g.strokeStyle = b.form === 'schlank' ? '#e8e2d2' : '#7a5a3c';
      g.lineCap = 'round';
      g.lineWidth = max(1, C.s * klemm(r * 0.13, 0.05, 0.6));
      g.beginPath();
      g.moveTo(...fuss);
      g.lineTo(...kopf);
      g.stroke();
      const B = KRONE[b.form].map(([x, y, z, e]) => {
        const X = x * r + wind * (0.6 + z * 0.5),
          Y = y * r;
        return { x: b.x + X, y: b.y + Y, z: zm + z * rz, e: e * r, d: (X * C.e2x + Y * C.e2y) * C.ct - z * rz * C.st };
      });
      B.sort((p, q) => q.d - p.d);
      B.forEach((q, i) => {
        const p = pt(q.x, q.y, q.z + o),
          e = q.e * 2 * C.s * 1.06;
        bild(BALL[f1][i % 2], p[0], p[1], e, e);
        if (fm > 0.02) ((g.globalAlpha = fm), bild(BALL[f2][i % 2], p[0], p[1], e, e), (g.globalAlpha = 1));
      });
      if (extra.aepfel > 0) {
        const R = wuerfel(21);
        for (let i = 0; i < 16; i++) {
          const a = R() * ZWEI,
            v = R() * 1.5 - 0.6,
            e = sqrt(max(0, 1 - min(1, v * v) * 0.8)),
            X = cos(a) * r * 0.8 * e,
            Y = sin(a) * r * 0.8 * e,
            z = zm + v * rz * 0.62;
          if (X * C.e2x + Y * C.e2y > r * 0.15) continue;
          const p = pt(b.x + X + wind, b.y + Y, z + o),
            q = C.s * 0.1 * klemm(r / 1.6, 0.7, 1.3) * extra.aepfel;
          g.fillStyle = '#cf3f2c';
          g.beginPath();
          g.arc(p[0], p[1], q, 0, ZWEI);
          g.fill();
          g.fillStyle = 'rgba(255,225,200,.8)';
          g.beginPath();
          g.arc(p[0] - q * 0.3, p[1] - q * 0.35, q * 0.28, 0, ZWEI);
          g.fill();
        }
      }
    }
    const baumSchatten = (b, k, z0 = 0) => {
      const h = b.h * k,
        r = b.r * k;
      if (r < 0.02) return;
      for (const z of b.form === 'nadel' ? [[0.2, 0.9], [0.5, 0.6], [0.8, 0.3]] : b.form === 'schlank' ? [[0.4, 0.8], [0.62, 0.85], [0.85, 0.5]] : [[0.5, 0.92], [0.72, 0.8]]) S.push({ x: b.x, y: b.y, z: h * z[0] + z0, r: r * z[1] }); // prettier-ignore
      S.push({ P: [[b.x - 0.1, b.y - 0.1, h * 0.5 + z0], [b.x + 0.1, b.y - 0.1, h * 0.5 + z0], [b.x + 0.1, b.y + 0.1, h * 0.5 + z0], [b.x - 0.1, b.y + 0.1, h * 0.5 + z0]] }); // prettier-ignore
    };
    const vieleck = (P, f, rand) => {
      g.beginPath();
      zug(g, P);
      if (f) ((g.fillStyle = f), g.fill());
      if (rand) ((g.strokeStyle = rand), g.stroke());
    };
    // a box: middle, half sizes, turn, from z0 to z1
    function kasten(x, y, a, b, w, z0, z1, f, kante) {
      const c = cos(w),
        s = sin(w),
        P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const p = P[i],
          q = P[(i + 1) % 4],
          l = hypot(q[0] - p[0], q[1] - p[1]) || 1,
          n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, 0];
        if (n[0] * C.e2x + n[1] * C.e2y >= 0) continue;
        vieleck([pt(p[0], p[1], z0), pt(q[0], q[1], z0), pt(q[0], q[1], z1), pt(p[0], p[1], z1)], rgb(mal(f, hell(n))));
      }
      vieleck(P.map(p => pt(p[0], p[1], z1)), rgb(mal(f, 1.06)), kante); // prettier-ignore
    }
    function haus(H, k, an) {
      const w = aus(zu(0, 0.62, k)),
        d = zu(0.5, 1, k),
        fall = (1 - (d < 0.72 ? ein(d / 0.72) : 1 - 0.09 * sin(((d - 0.72) / 0.28) * PI))) * (H.F * 0.7 + 2);
      if (k <= 0) return;
      // (its colours are known a moment later, from the photo: then they turn into those)
      const ton = (n, vor) => { const f = hex(H[n] || vor); return H.vorher && H.vorher[n] ? mischF(hex(H.vorher[n]), f, zu(0, 1100, uhrT - H.seit)) : f; }, // prettier-ignore
        wand = ton('wand', H.holz ? '#c39a68' : H.wohn ? '#f4ebd9' : '#c8a87c'),
        ziegel = ton('dach', H.wohn ? '#c5684a' : '#8b7a68'),
        n = H.P.length;
      g.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const a = H.P[i],
          b = H.P[(i + 1) % n],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.05) continue;
        const nx = (b[1] - a[1]) / l,
          ny = -(b[0] - a[0]) / l;
        if (nx * C.e2x + ny * C.e2y >= 0) continue;
        const an_ = z => [pt(a[0], a[1], z), pt(b[0], b[1], z)],
          [A0, B0] = an_(-0.25);
        const wf = rgb(mal(wand, hell([nx, ny, 0])));
        g.lineWidth = 0.8; // (no seam where two walls meet)
        vieleck([A0, B0, pt(b[0], b[1], b[2] * w), pt(a[0], a[1], a[2] * w)], wf, wf);
        // windows
        if (w < 0.97) continue;
        const fen = (u0, u1, z0, z1, tuer) => {
          const p = (u, z) => pt(misch(a[0], b[0], u), misch(a[1], b[1], u), z),
            Q = [p(u0, z0), p(u1, z0), p(u1, z1), p(u0, z1)];
          vieleck(Q, tuer ? '#7c5a3d' : an > 0.02 ? rgb(mischF(hex('#5d7280'), hex('#fff0c0'), an)) : '#5d7280');
          if (!tuer && an > 0.02) (LICHTER.push([(Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2, C.s * 1.5, 0.34 * an]), FLAMMEN.push(() => { main.globalAlpha = 0.92 * an; main.fillStyle = '#ffdc93'; main.beginPath(); zug(main, Q); main.fill(); main.strokeStyle = 'rgba(120,96,70,.55)'; main.lineWidth = max(0.6, C.s * 0.045); main.beginPath(); main.moveTo((Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2); main.lineTo((Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2); main.stroke(); main.globalAlpha = 1; }));
          g.strokeStyle = 'rgba(255,255,255,.9)';
          g.lineWidth = max(0.7, C.s * 0.07);
          g.stroke();
          if (!tuer && C.s > 9) {
            const m = (u0 + u1) / 2,
              v = [p(m, z0), p(m, z1)];
            g.lineWidth = max(0.5, C.s * 0.035);
            g.beginPath();
            g.moveTo(...v[0]);
            g.lineTo(...v[1]);
            g.stroke();
          }
        };
        const T = min(a[2], b[2]),
          m = H.wohn ? max(1, floor(l / 2.9)) : l > 2.4 ? 1 : 0,
          fb = (H.wohn ? 1.15 : 0.8) / l;
        for (let j = 0; j < m; j++) {
          const u = (j + 0.5) / m;
          if (H.wohn) {
            const tuer = H.tuer === i && j === floor(m / 2);
            if (T > 2.3) fen(u - fb / 2, u + fb / 2, tuer ? 0 : 0.95, 2.2, tuer);
            if (T > 4.4) fen(u - fb / 2, u + fb / 2, 3.45, 4.55 > T ? T - 0.15 : 4.55);
          } else if (T > 1.7) H.tuer === i ? fen(u - 0.5 / l, u + 0.5 / l, 0, min(T - 0.1, 1.95), true) : fen(u - fb / 2, u + fb / 2, 1, min(T - 0.2, 1.65)); // prettier-ignore
        }
        if (H.wohn && abs(a[2] - b[2]) > 1.6) {
          // (a small window in the gable)
          const u = a[2] > b[2] ? 0.7 / l : 1 - 0.7 / l;
          fen(u - 0.4 / l, u + 0.4 / l, T + (max(a[2], b[2]) - T) * 0.3, T + (max(a[2], b[2]) - T) * 0.3 + 0.95);
        }
      }
      if (d <= 0) return;
      const G = H.G.map(f => {
        let nx = 0,
          ny = 0,
          nz = 0;
        f.forEach((a, i) => { const b = f[(i + 1) % f.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }); // prettier-ignore
        if (nz < 0) ((nx = -nx), (ny = -ny), (nz = -nz));
        const l = hypot(nx, ny, nz) || 1;
        return { f, n: [nx / l, ny / l, nz / l], d: f.reduce((s, q) => s + tief(q[0], q[1]), 0) / f.length };
      }).sort((p, q) => q.d - p.d);
      g.globalAlpha = zu(0, 0.3, d);
      for (const { f, n: N } of G) {
        if (-(N[0] * C.e2x + N[1] * C.e2y) * C.ct + N[2] * C.st <= 0.01) {
          // (its underside, a dark edge)
          vieleck(f.map(q => pt(q[0], q[1], q[2] + fall)), rgb(mal(ziegel, 0.55))); // prettier-ignore
          continue;
        }
        const P = f.map(q => pt(q[0], q[1], q[2] + fall)),
          c = mal(ziegel, hell(N) * 0.98);
        g.lineWidth = max(1, C.s * 0.1);
        vieleck(P, rgb(c), rgb(mal(c, 0.86)));
        // rows of tiles
        if (H.wohn && C.s > 7) {
          const z0 = min(...f.map(q => q[2])),
            z1 = max(...f.map(q => q[2])),
            m = klemm(round((z1 - z0) / 0.42), 0, 14);
          g.lineWidth = max(0.5, C.s * 0.03);
          g.strokeStyle = rgb(mal(c, 0.87));
          g.beginPath();
          for (let j = 1; j < m; j++) {
            const z = misch(z0, z1, j / m),
              Q = [];
            f.forEach((a, i) => { const b = f[(i + 1) % f.length]; if (a[2] >= z !== b[2] >= z) { const s = (z - a[2]) / (b[2] - a[2]); Q.push(pt(misch(a[0], b[0], s), misch(a[1], b[1], s), z + fall)); } }); // prettier-ignore
            if (Q.length > 1) (g.moveTo(...Q[0]), g.lineTo(...Q[1]));
          }
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    // smoke of the chimney, sparks of the fire: puffs that rise
    function rauch(x, y, z, t, n, gr, f, hoch = 3.2) {
      for (let i = 0; i < n; i++) {
        const k = (t / 4200 + i / n) % 1,
          p = pt(x + sin(k * 5 + i) * 0.25 + k * 1.1, y + k * 0.3, z + k * hoch);
        g.fillStyle = `rgba(${f},${0.5 * sin(k * PI) * (1 - k * 0.4)})`;
        g.beginPath();
        g.arc(p[0], p[1], C.s * gr * (0.35 + k), 0, ZWEI);
        g.fill();
      }
    }
    function bank(x, y, w, z, k = 1) {
      const f = hex('#b9814c'),
        e = 0.92 * k,
        c = cos(w),
        s = sin(w),
        r = (a, b) => [x + a * c - b * s, y + a * s + b * c];
      const teil = [[0, 0.2, e, 0.045, 0.46, 0.92], [0, 0, e, 0.24, 0.4, 0.47], [-e * 0.8, 0, 0.05, 0.22, 0, 0.42], [e * 0.8, 0, 0.05, 0.22, 0, 0.42]] // prettier-ignore
        .map(q => ({ q, d: tief(...r(q[0], q[1])) - q[4] * 0.3 }))
        .sort((a, b) => b.d - a.d);
      for (const { q } of teil) kasten(...r(q[0], q[1]), q[2], q[3], w, z + q[4] * k, z + q[5] * k, f, 'rgba(90,60,35,.35)');
    }
    const bankSchatten = (x, y, w, z) => { const c = cos(w), s = sin(w); S.push({ P: [[-0.92, -0.2], [0.92, -0.2], [0.92, 0.22], [-0.92, 0.22]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c, z + 0.7]) }); }; // prettier-ignore
    function mensch(x, y, t, f, geht, k = 1) {
      const h = 1.72 * k,
        u = geht ? abs(sin(t / 130)) * 0.06 : 0,
        p = z => pt(x, y, z + u),
        q = C.s;
      g.lineCap = 'round';
      g.strokeStyle = '#4b4a45';
      g.lineWidth = max(1.4, 0.15 * q * k);
      const s = geht ? sin(t / 130) * 0.2 : 0.07;
      for (const v of [s, -s]) {
        g.beginPath();
        g.moveTo(...p(h * 0.48));
        g.lineTo(...pt(x + v * C.e1x, y + v * C.e1y, 0));
        g.stroke();
      }
      g.strokeStyle = f;
      g.lineWidth = max(3, 0.42 * q * k);
      g.beginPath();
      g.moveTo(...p(h * 0.52));
      g.lineTo(...p(h * 0.72));
      g.stroke();
      const m = p(h * 0.93);
      g.fillStyle = '#e8b991';
      g.beginPath();
      g.arc(m[0], m[1], max(2, 0.17 * q * k), 0, ZWEI);
      g.fill();
      g.fillStyle = '#c99b4a'; // a straw hat
      g.beginPath();
      g.ellipse(m[0], m[1] - 0.09 * q * k, max(3, 0.32 * q * k), max(1.4, 0.13 * q * k), 0, 0, ZWEI);
      g.fill();
      g.beginPath();
      g.ellipse(m[0], m[1] - 0.16 * q * k, max(2, 0.17 * q * k), max(1.2, 0.13 * q * k), 0, 0, ZWEI);
      g.fill();
    }
    function laterne(x, y, k, an, t) {
      if (k <= 0) return;
      const h = 1.05 * k,
        a = pt(x, y, 0),
        b = pt(x, y, h),
        q = C.s;
      g.strokeStyle = '#3f3d38';
      g.lineCap = 'round';
      g.lineWidth = max(1.2, 0.07 * q);
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
      const r = max(2, 0.17 * q);
      g.fillStyle = an > 0.05 ? rgb(mischF(hex('#d9d2bd'), hex('#ffe9ac'), an)) : '#d9d2bd';
      g.beginPath();
      g.arc(b[0], b[1] - r, r, 0, ZWEI);
      g.fill();
      g.fillStyle = '#3f3d38';
      g.beginPath();
      g.ellipse(b[0], b[1] - r * 2, r * 1.15, r * 0.45, 0, 0, ZWEI);
      g.fill();
      if (an > 0.02) LICHTER.push([b[0], b[1] - r, 1.15 * q * an * (1 + 0.03 * sin(t / 170 + x * 9)), 0.6 * an], [a[0], a[1], 2.3 * q * an, 0.3 * an, 0.55]); // prettier-ignore
    }
    const LICHTER = [];

    // ---------------- the hand ----------------
    function hand(x, y, art, k = 1) {
      const q = main,
        s = klemm(HOCH / 760, 0.72, 1.15) * k;
      q.save();
      q.translate(x, y);
      q.scale(s, s);
      q.rotate(-0.28);
      q.lineCap = q.lineJoin = 'round';
      const strich = (P, b, f) => {
          q.beginPath();
          q.moveTo(P[0], P[1]);
          if (P.length > 4) q.quadraticCurveTo(P[2], P[3], P[4], P[5]);
          else q.lineTo(P[2], P[3]);
          ((q.strokeStyle = TINTE), (q.lineWidth = b + 4), q.stroke());
          ((q.strokeStyle = f), (q.lineWidth = b), q.stroke());
        },
        W1 = '#fffaf0',
        G1 = '#5d9149';
      q.shadowColor = 'rgba(20,24,40,.28)';
      q.shadowBlur = 14 * D;
      q.shadowOffsetY = 8 * D;
      strich([12, 78, 24, 78], 27, G1); // the cuff
      q.shadowColor = 'transparent';
      if (art === 'zeigt') {
        strich([33, 34, 31, 48], 11, W1);
        strich([23, 29, 22, 46], 12, W1);
        strich([12.5, 27, 12, 46], 12.5, W1);
        strich([-13, 40, -9, 50, 4, 56], 11.5, W1);
        strich([0, 7, 1.5, 44], 12.5, W1);
        // (the palm covers where the fingers begin)
        q.fillStyle = W1;
        q.beginPath();
        q.roundRect ? q.roundRect(-3.4, 40, 39, 32, 13) : q.rect(-3.4, 40, 39, 32);
        q.fill();
      } else {
        strich([32, 22, 33, 34], 11, W1);
        strich([23, 15, 25, 32], 12, W1);
        strich([12, 6, 17, 10, 18, 30], 12.5, W1);
        strich([-6, 12, -8, 30, 6, 44], 12, W1);
        q.fillStyle = W1;
        q.beginPath();
        q.roundRect ? q.roundRect(-1, 26, 38, 44, 14) : q.rect(-1, 26, 38, 44);
        q.fill();
        q.strokeStyle = 'rgba(35,36,31,.28)';
        q.lineWidth = 1.6;
        for (const a of [14, 24]) (q.beginPath(), q.moveTo(a + 4, 30), q.lineTo(a + 5, 39), q.stroke());
      }
      q.strokeStyle = 'rgba(255,255,255,.5)';
      q.lineWidth = 2;
      q.beginPath();
      q.moveTo(4, 76);
      q.lineTo(31, 76);
      q.stroke();
      q.restore();
    }
    function schild(txt, x, y, { alpha = 1, gross = 1, dunkel } = {}) {
      if (alpha <= 0.01) return;
      const q = main,
        px = round(16 * gross * klemm(BREITE / 900, 0.85, 1.1));
      q.save();
      q.globalAlpha = alpha;
      q.font = `600 ${px}px "IBM Plex Sans",system-ui,"Segoe UI",sans-serif`;
      const b = q.measureText(txt).width + px * 1.5,
        h = px * 1.95;
      q.shadowColor = 'rgba(20,24,40,.22)';
      q.shadowBlur = 12 * D;
      q.shadowOffsetY = 3 * D;
      q.fillStyle = dunkel ? TINTE : PAPIER;
      q.beginPath();
      q.roundRect ? q.roundRect(x - b / 2, y - h / 2, b, h, h / 2) : q.rect(x - b / 2, y - h / 2, b, h);
      q.fill();
      q.shadowColor = 'transparent';
      q.fillStyle = dunkel ? '#fff' : TINTE;
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(txt, x, y + px * 0.06);
      q.restore();
    }
    // a ring on the ground, as the planner shows where something will stand
    const ring = (x, y, r, a, f = '255,255,255') => flach(g, q => { q.strokeStyle = `rgba(${f},${a})`; q.lineWidth = 0.1; q.setLineDash([0.35, 0.28]); q.beginPath(); q.arc(x, y, r, 0, ZWEI); q.stroke(); q.fillStyle = `rgba(${f},${a * 0.22})`; q.fill(); }); // prettier-ignore

    // ---------------- the mole ----------------
    function haufen(x, y, k, t) {
      if (k <= 0) return;
      const R = wuerfel(8);
      for (let i = 0; i < 26; i++) {
        const a = R() * ZWEI,
          e = sqrt(R()),
          r = 0.62 * k * e,
          z = 0.42 * k * (1 - e * e) * (0.7 + R() * 0.5),
          p = pt(x + cos(a) * r, y + sin(a) * r, z);
        g.fillStyle = rgb(mal(hex('#7a5637'), 0.8 + R() * 0.5));
        g.beginPath();
        g.ellipse(p[0], p[1], C.s * 0.17 * k * (0.7 + R() * 0.6), C.s * 0.13 * k, R() * 3, 0, ZWEI);
        g.fill();
      }
      S.push({ x, y, z: 0.1, r: 0.6 * k });
    }
    function maulwurf(px, py, k, blick, gr = C.s) {
      // (drawn at a place in the picture: he looks out of the ground or out of the side of the earth)
      if (k <= 0) return;
      const s = gr * 0.36;
      g.save();
      g.translate(px, py - s * 1.35 * k + s * 0.4);
      g.beginPath();
      g.rect(-s * 3, -s * 4, s * 6, s * 4 + s * 1.05 * k);
      g.clip();
      g.fillStyle = '#4c4650';
      g.beginPath();
      g.ellipse(0, 0, s * 0.95, s * 1.15, 0, 0, ZWEI);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.1)';
      g.beginPath();
      g.ellipse(-s * 0.3, -s * 0.5, s * 0.4, s * 0.45, 0, 0, ZWEI);
      g.fill();
      const b = blick * s * 0.28;
      g.fillStyle = '#6a6270';
      g.beginPath();
      g.ellipse(b, s * 0.02, s * 0.5, s * 0.36, 0, 0, ZWEI);
      g.fill();
      g.fillStyle = '#ef9aa0';
      g.beginPath();
      g.ellipse(b * 1.3, -s * 0.12, s * 0.22, s * 0.17, 0, 0, ZWEI);
      g.fill();
      g.fillStyle = '#fff';
      for (const e of [-1, 1]) (g.beginPath(), g.arc(b * 0.8 + e * s * 0.34, -s * 0.42, s * 0.15, 0, ZWEI), g.fill());
      g.fillStyle = '#1d1a20';
      for (const e of [-1, 1]) (g.beginPath(), g.arc(b * 0.8 + e * s * 0.34 + blick * s * 0.06, -s * 0.4, s * 0.08, 0, ZWEI), g.fill()); // prettier-ignore
      g.fillStyle = '#efb0a8';
      for (const e of [-1, 1]) (g.beginPath(), g.ellipse(e * s * 0.86, s * 0.42, s * 0.34, s * 0.2, e * 0.5, 0, ZWEI), g.fill());
      g.restore();
    }

    // ---------------- what moves by itself ----------------
    const VOEGEL = [0, 1, 2, 3].map(i => ({ p: i * 0.19, y: 0.13 + i * 0.045, g: 1 - i * 0.12 }));
    function voegel(t, a) {
      if (a <= 0.02) return;
      const q = main;
      q.strokeStyle = `rgba(45,50,60,${0.55 * a})`;
      q.lineCap = 'round';
      for (const v of VOEGEL) {
        const k = (t / 26000 + v.p * 0.16) % 1,
          x = F.l + (BREITE - F.l) * (1.15 - 1.4 * k) + v.p * 160,
          y = F.o + (HOCH - F.o - F.u) * (v.y + 0.05 * sin(k * 9 + v.p * 7)),
          s = 9 * v.g,
          f = sin(t / 110 + v.p * 30) * 0.6;
        q.lineWidth = 2 * v.g;
        q.beginPath();
        q.moveTo(x - s, y - s * f);
        q.quadraticCurveTo(x - s * 0.4, y - s * 0.35, x, y);
        q.quadraticCurveTo(x + s * 0.4, y - s * 0.35, x + s, y - s * f);
        q.stroke();
      }
    }
    function bienen(t, a, m, r, z) {
      if (a <= 0.02) return;
      for (let i = 0; i < 5; i++) {
        const w = t / (620 + i * 90) + i * 2.1,
          p = pt(m[0] + cos(w) * r * (0.7 + 0.3 * sin(w * 2.3)), m[1] + sin(w * 1.3) * r * 0.8, z + sin(w * 1.9) * 0.5),
          s = klemm(C.s * 0.055, 1.4, 4);
        g.globalAlpha = a;
        g.fillStyle = 'rgba(255,255,255,.75)';
        g.beginPath();
        g.ellipse(p[0], p[1] - s * 1.1, s * 0.9, s * (0.5 + 0.4 * abs(sin(t / 30 + i))), 0.4, 0, ZWEI);
        g.fill();
        g.fillStyle = '#f0b429';
        g.beginPath();
        g.ellipse(p[0], p[1], s * 1.25, s * 0.85, 0, 0, ZWEI);
        g.fill();
        g.fillStyle = '#3a2c14';
        g.fillRect(p[0] - s * 0.15, p[1] - s * 0.8, s * 0.45, s * 1.6);
        g.globalAlpha = 1;
      }
    }

    // ---------------- the programme ----------------
    const AB = opt.ablauf,
      NR = Object.fromEntries(SCHAUREIN.SZENEN.map((s, i) => [s.id, i])),
      ENDE = AB[AB.length - 1].bis;
    // which scene plays, and how far it is; after the last one it goes on with the first that asks for nothing
    function szene(t) {
      const a0 = AB.findIndex(s => s.nr >= 0);
      let T = t;
      if (T >= ENDE) T = AB[a0].von + ((T - ENDE) % (ENDE - AB[a0].von));
      const s = AB.find(q => T < q.bis) || AB[AB.length - 1];
      return { s, u: T - s.von, k: (T - s.von) / (s.bis - s.von), rest: s.bis - T };
    }
    const APFEL = { x: O.baum[0], y: O.baum[1], form: 'rund', obst: true },
      gross = klemm(O.R / 3.2, 0.72, 1.5),
      WAND_TUER = () => {
        // the door stands where the way begins
        const w = O.weg[0];
        for (const H of M.haeuser) {
          let d = 1.2;
          H.P.forEach((a, i) => { const b = H.P[(i + 1) % H.P.length], e = SCHAUREIN.naechster([a, b], w[0], w[1], true).d; if (e < d && hypot(a[0] - b[0], a[1] - b[1]) > 1.6) ((d = e), (H.tuer = i)); }); // prettier-ignore
        }
      };
    WAND_TUER();
    const bankZu = (() => {
        // the bench looks at whoever looks at the model, a little to the side of the fire
        const v = [O.feuer[0] - O.bank[0], O.feuer[1] - O.bank[1]];
        return Math.atan2(v[1], v[0]) + PI / 2;
      })(),
      falsch = [misch(O.haufen[0], O.bank[0], 0.35), misch(O.haufen[1], O.bank[1], 0.35)];
    const BLUMEN = [];
    let endeAb = null,
      letzte = null;

    let uhrT = 0;
    function male(t) {
      uhrT = t;
      const { s: SZ, u, k: SK } = szene(t),
        id = SZ.id,
        nr = SZ.nr,
        ab = AB.find(q => q.nr >= 0).nr,
        jetzt = nr < 0 ? ab : nr,
        war = n => (t < ENDE ? NR[n] < jetzt : NR[n] < jetzt); // this scene has been already: what it brought stands there
      // ---- the camera ----
      const ua = id === 'anfang' ? (u * 3800) / (SZ.bis - SZ.von) : 9e9, // (as if it took 3.8 s)
        kipp = weich(zu(1500, 3700, ua)),
        ZIEL = { anfang: [0, 0], heute: [0.06, 0], baum: [0.7, 0], weg: [0.5, 0.1], bank: [0.86, 0.16], maulwurf: [1.02, 0.08], jahre: [0.72, -0.06], sonne: [-0.34, 0.02], abend: [0.82, 0.12], hinein: [0.62, 0.02] }, // prettier-ignore
        i0 = AB.indexOf(SZ),
        vor = i0 > 0 ? AB[i0 - 1] : t >= ENDE ? AB[AB.length - 1] : SZ,
        zk = weich(zu(0, 1300, u)),
        Z = ZIEL[id].map((v, i) => misch(ZIEL[vor.id][i], v, zk));
      let nah = Z[0] + (nr >= 0 ? 0.05 * SK : 0),
        psi = M.psi + Z[1] + 0.09 * sin(t / 5200) + (id === 'anfang' ? -0.62 * (1 - weich(zu(1500, 3800, ua))) : 0),
        th = misch(PI / 2 - 0.001, 0.7, kipp) + (id === 'hinein' ? -0.17 * weich(zu(1200, 4600, u)) : 0) + (vor.id === 'hinein' && id !== 'hinein' ? -0.17 * (1 - zk) : 0); // prettier-ignore
      if (id === 'sonne') psi += 0.16 * weich(SK);
      if (vor.id === 'sonne' && id !== 'sonne') psi += 0.16 * (1 - zk);
      if (abs(schwung) > 1e-4) ((gedreht += schwung), (schwung *= 0.93));
      psi += gedreht;
      const e = endeAb === null ? 0 : weich(zu(0, 700, t - endeAb));
      nah = misch(nah, 0.12, e);
      const senk = id === 'sonne' ? zk : vor.id === 'sonne' ? 1 - zk : 0;
      kamera({ psi, th, nah, hebe: 4 * sin(t / 1700) * kipp + senk * (HOCH - F.o - F.u) * 0.1 });
      // ---- the hour ----
      let h = 10.4;
      if (id === 'sonne') h = misch(7.4, 20.4, weich(zu(500, 4900, u)));
      else if (id === 'abend') h = misch(20.4, 22.9, weich(zu(0, 2700, u)));
      else if (id === 'hinein') h = misch(vor.id === 'abend' ? 22.9 : 10.4, vor.id === 'abend' ? 33.6 : 10.4, weich(zu(0, 1900, u)));
      else if (id === 'jahre' && vor.id === 'maulwurf') h = 10.4;
      if (id === 'sonne' && u < 500) h = misch(10.4, 7.4, weich(u / 500));
      if (vor.id === 'hinein' && u < 900 && id !== 'hinein') h = misch(9.6, 10.4, u / 900);
      if (vor.id === 'sonne' && id !== 'abend' && id !== 'sonne') h = misch(20.4, 34.4, weich(zu(0, 1200, u)));
      h = misch(h, h > 24 ? 39.2 : 15.2, e);
      licht(h);
      const papier = 1 - zu(1500, 3200, ua);
      // ---- the years ----
      const j = id === 'jahre' ? weich(zu(900, 5000, u)) : war('jahre') ? 1 : 0;
      JAHR.an = id === 'jahre' && u > 900 && u < 5000 ? 1 : 0;
      JAHR.zeit = (0.4 + j * 3) % 1;
      const J = (() => {
        const G = [[0, hex('#bcd77e')], [0.3, hex('#a8ca68')], [0.55, hex('#b5bd66')], [0.68, hex('#b9ae6e')], [0.78, hex('#eef3f5')], [0.94, hex('#eef3f5')], [1, hex('#bcd77e')]], // prettier-ignore
          c = JAHR.an ? ueber(G, JAHR.zeit) : hex('#a8ca68'),
          sch = JAHR.an ? zu(0.68, 0.78, JAHR.zeit) * (1 - zu(0.94, 1, JAHR.zeit)) : 0,
          k = 0.94 + 0.1 * hell([-M.eben[0], -M.eben[1], 1]);
        return { gras: rgb(mal(c, min(1.06, k))), rand: rgb(mal(c, 0.72)), muster: 1 - 0.75 * sch, schnee: sch };
      })();

      // ---------------- the picture ----------------
      main.setTransform(D, 0, 0, D, 0, 0);
      himmel(t, h, papier);
      g.setTransform(D, 0, 0, D, 0, 0);
      g.clearRect(0, 0, BREITE, HOCH);
      LICHTER.length = 0;
      voegel(t, (1 - papier) * (1 - L.nacht));

      const gruen = id === 'anfang' ? aus(zu(1100, 2500, ua)) : 1,
        dick = id === 'anfang' ? aus(zu(1700, 3600, ua)) : 1;
      if (id === 'anfang' && ua < 1500) {
        // the plan: the border is drawn, corner by corner
        const P = M.rand.map(q => pt(q[0], q[1])),
          k = weich(zu(150, 1250, ua)),
          Q = [...P, P[0]],
          l = Q.map((q, i) => (i ? hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]) : 0)),
          summe = l.reduce((a, b) => a + b, 0);
        if (gruen > 0) boden(gruen, J, t);
        g.setTransform(D, 0, 0, D, 0, 0);
        g.strokeStyle = TINTE;
        g.lineWidth = 2.4;
        g.lineJoin = 'round';
        g.beginPath();
        let rest = summe * k;
        Q.forEach((q, i) => {
          if (!i) return g.moveTo(...q);
          if (rest <= 0) return;
          const s = min(1, rest / (l[i] || 1));
          g.lineTo(misch(Q[i - 1][0], q[0], s), misch(Q[i - 1][1], q[1], s));
          rest -= l[i];
        });
        g.stroke();
        let weg = 0;
        P.forEach((q, i) => {
          const r = huepf(zu(0, 0.12, k - weg / summe)) * 5;
          weg += l[i + 1];
          if (r <= 0) return;
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(q[0], q[1], r, 0, ZWEI);
          g.fill();
          g.lineWidth = 2;
          g.stroke();
        });
      } else {
        erde(dick, J);
        boden(gruen, J, t);
      }
      // ---- how far each thing has come out of the ground ----
      const da = q => {
        // from the house outwards
        if (id === 'anfang') return 0;
        if (id !== 'heute') return 1;
        const d = hypot(q.x - M.m[0], q.y - M.m[1]) / M.weit;
        return zu(0, 620, (u * 3200) / (SZ.bis - SZ.von) - 200 - d * 1500);
      };
      // ---- the scenes ----
      let zeiger = null; // the hand: [x, y, kind, size]
      const drauf = [], // what is drawn in the order of depth: [depth, draw]
        dazu = (x, y, tu, plus = 0) => drauf.push([tief(x, y) + plus, tu]);
      const rausX = F.l > 40 ? F.l - 60 : BREITE * 0.5 + 40,
        rausY = F.l > 40 ? F.o + (HOCH - F.o - F.u) * 0.5 : HOCH + 80,
        start = [rausX, rausY]; // from where the library stands: at the left, on a phone below
      // the apple tree: carried in, dropped, grown
      const alter = j,
        AB1 = { r: misch(0.62, 2.05, alter) * gross, h: misch(2.3, 4.9, alter) * gross };
      if (war('baum') || id === 'baum') {
        let z = 0,
          x = APFEL.x,
          y = APFEL.y,
          k = nr < 0 ? huepf(da(APFEL)) : 1,
          q = 1;
        if (id === 'baum') {
          const m = weich(zu(300, 1900, u)),
            p0 = invers(start[0], start[1]);
          x = misch(p0[0], APFEL.x, m);
          y = misch(p0[1], APFEL.y, m);
          z = 1.9 * gross * (1 - ein(zu(1950, 2230, u))) * zu(0, 300, u + 200);
          q = 1 + 0.16 * sin(zu(2230, 2700, u) * PI * 3) * (1 - zu(2230, 2700, u));
          if (u < 2230) ring(APFEL.x, APFEL.y, 1.1 * gross, 0.75 * zu(500, 1000, u));
          else if (u < 2900) ring(APFEL.x, APFEL.y, 1.1 * gross + 1.6 * aus(zu(2230, 2900, u)), 0.8 * (1 - zu(2230, 2900, u)));
          const p = pt(x, y, z + AB1.h * 0.42),
            weg = weich(zu(2350, 3300, u));
          zeiger = u < 3300 ? [misch(p[0] + 8, start[0], weg), misch(p[1] + 4, start[1], weg), u < 2300 ? 'haelt' : 'zeigt'] : null;
        }
        const b = { ...APFEL, x, y, r: AB1.r * (2 - q), h: AB1.h * q };
        baumSchatten(b, k, z);
        const reif = id === 'jahre' ? zu(5000, 5500, u) : war('jahre') ? 1 : 0;
        dazu(x, y, () => {
          baum(b, k, t, { z, aepfel: reif });
          if (id === 'baum' && u < 2230) {
            // its root ball
            const w = pt(x, y, z - 0.12);
            g.fillStyle = '#7a5637';
            g.beginPath();
            g.ellipse(w[0], w[1], C.s * 0.32 * gross, C.s * 0.24 * gross, 0, 0, ZWEI);
            g.fill();
          }
        });
        if (id === 'baum' && u > 2230 && u < 3000) for (let i = 0; i < 9; i++) { const a = (i / 9) * ZWEI, v = aus(zu(2230, 3000, u)), p = pt(APFEL.x + cos(a) * v * 1.5 * gross, APFEL.y + sin(a) * v * 1.5 * gross, 0.5 * sin(v * PI)); g.fillStyle = `rgba(150,112,74,${0.7 * (1 - v)})`; g.beginPath(); g.arc(p[0], p[1], C.s * 0.09 * (1 + v), 0, ZWEI); g.fill(); } // prettier-ignore
      }
      // the way: behind the finger
      if (war('weg') || id === 'weg') {
        const m = id === 'weg' ? zu(750, 3300, u) : 1,
          n = PLATTEN.length,
          k0 = nr < 0 ? da({ x: O.x, y: O.y }) : 1;
        flach(g, q => {
          q.beginPath();
          zug(q, M.rand);
          q.clip();
          if (id === 'weg' && u < 4100) {
            const W1 = O.weg,
              l = max(1, floor(W1.length * m));
            q.strokeStyle = `rgba(255,255,255,${0.9 * (1 - zu(3500, 4100, u))})`;
            q.lineWidth = 0.13;
            q.lineCap = 'round';
            q.setLineDash([0.4, 0.34]);
            q.beginPath();
            zug(q, W1.slice(0, l), false);
            q.stroke();
            q.setLineDash([]);
          }
          PLATTEN.forEach((p, i) => {
            const k = (nr < 0 ? huepf(k0) : 1) * (id === 'weg' ? huepf(zu(0, 420, u - 1050 - (i / n) * 2550)) : 1);
            if (k <= 0) return;
            for (const [d, f] of [[0.05, 'rgba(60,70,40,.35)'], [0, ['#e9dfcb', '#dfd3bb', '#f1e9d8'][floor(p.f * 3)]]]) { // prettier-ignore
              q.fillStyle = f;
              q.beginPath();
              zug(q, p.P.map(v => [p.x + v[0] * k + d * C.e1x - d * C.e2x, p.y + v[1] * k + d * C.e1y - d * C.e2y]));
              q.fill();
            }
          });
        });
        if (id === 'weg') {
          const W1 = O.weg,
            f = m * (W1.length - 1),
            a = W1[floor(f)],
            b = W1[min(W1.length - 1, floor(f) + 1)],
            p = pt(...mischP(a, b, f % 1)),
            hin = weich(zu(100, 750, u)),
            weg = weich(zu(3450, 4300, u));
          zeiger = u < 4300 ? [misch(misch(start[0], p[0], hin), start[0], weg), misch(misch(start[1], p[1], hin), start[1], weg), 'zeigt'] : null; // prettier-ignore
        }
      }
      // the bench: brought, turned, moved
      if (war('bank') || id === 'bank') {
        let p = O.bank,
          w = bankZu,
          z = 0,
          k = nr < 0 ? huepf(da({ x: O.bank[0], y: O.bank[1] })) : 1;
        if (id === 'bank') {
          const p0 = invers(start[0], start[1]),
            m1 = weich(zu(100, 1100, u)),
            m2 = weich(zu(1750, 3050, u));
          p = u < 1500 ? mischP(p0, falsch, m1) : mischP(falsch, O.bank, m2);
          w = misch(bankZu + 2.5, bankZu, m2);
          z = u < 1500 ? 0.9 * (1 - ein(zu(1100, 1330, u))) : 0.7 * sin(zu(1600, 3200, u) * PI);
          if (u > 1500 && u < 3200) ring(...O.bank, 1.25, 0.75 * zu(1600, 1900, u));
          else if (u >= 3200 && u < 3800) ring(...O.bank, 1.25 + aus(zu(3200, 3800, u)), 0.8 * (1 - zu(3200, 3800, u)));
          const q = pt(p[0], p[1], z + 0.7),
            weg = weich(zu(3350, 4200, u));
          zeiger = [misch(q[0] + 4, start[0], weg), misch(q[1], start[1], weg), u > 1360 && u < 1560 ? 'zeigt' : u < 3260 ? 'haelt' : 'zeigt']; // prettier-ignore
          if (u > 1700 && u < 3150) {
            // the arrow that turns it
            const v = pt(p[0], p[1], z + 0.2),
              r = C.s * 1.35,
              a = 0.3 + t / 260;
            main.strokeStyle = 'rgba(255,255,255,.9)';
            main.lineWidth = 3;
            main.lineCap = 'round';
            drehpfeil = [v[0], v[1], r, a, sin(zu(1700, 3150, u) * PI)];
          }
        }
        bankSchatten(p[0], p[1], w, z);
        dazu(p[0], p[1], () => bank(p[0], p[1], w, z, max(0.02, k)));
      }
      // the mole – and all of it backwards
      if (id === 'maulwurf') {
        const r = u < 3000 ? u : max(0, 3000 - (u - 3000) * 2.6), // (from here on time runs back)
          [x, y] = O.haufen,
          k1 = huepf(zu(250, 1000, r)),
          x2 = x + C.e1x * 1.7 - C.e2x * 0.35,
          y2 = y + C.e1y * 1.7 - C.e2y * 0.35,
          k2 = huepf(zu(1500, 2100, r)),
          x3 = x - C.e1x * 1.6 + C.e2x * 0.5,
          y3 = y - C.e1y * 1.6 + C.e2y * 0.5,
          k3 = huepf(zu(1900, 2500, r));
        dazu(x, y, () => {
          haufen(x, y, k1, t);
          const p = pt(x, y, 0.36 * k1);
          maulwurf(p[0], p[1], aus(zu(900, 1300, r)) * (1 - zu(2650, 2850, r)), sin(zu(1300, 2500, r) * PI * 3), C.s * 1.25);
          if (r > 900 && r < 2850) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; const q = pt(x + cos(a) * 0.42, y + sin(a) * 0.42 - 0.05, 0.26); if (sin(a) * C.e2y + cos(a) * C.e2x > 0.1) continue; g.fillStyle = '#6d4c31'; g.beginPath(); g.ellipse(q[0], q[1], C.s * 0.2, C.s * 0.15, a, 0, ZWEI); g.fill(); } // prettier-ignore
        });
        dazu(x2, y2, () => haufen(x2, y2, k2 * 0.85, t));
        dazu(x3, y3, () => haufen(x3, y3, k3 * 0.75, t));
        // the button, pressed by the hand
        const p = pt(x + C.e2x * 1.5, y + C.e2y * 1.5, 2.6 * gross),
          a = zu(2100, 2400, u) * (1 - zu(3900, 4200, u)),
          druck = u > 2900 && u < 3100;
        knopf = a > 0 ? [p[0], p[1], a, druck, u > 3000 && u < 4000 ? (u - 3000) / 1000 : 0] : null;
        const hin = weich(zu(2200, 2850, u)),
          weg = weich(zu(3300, 4100, u));
        if (u > 2100 && u < 4100) zeiger = [misch(misch(start[0], p[0] + 4, hin), start[0], weg), misch(misch(start[1], p[1] + 8, hin), start[1], weg), 'zeigt', druck ? 0.93 : 1]; // prettier-ignore
      }
      // evening: lanterns, a fire, two who sit by it, a string of lights
      const ab_ = war('abend') || id === 'abend';
      let an = 0;
      if (ab_) {
        const raus = id === 'abend' ? 1 : 1;
        an = id === 'abend' ? zu(1500, 3000, u) : id === 'hinein' ? 1 - zu(500, 1300, u) : 0;
        LATERNEN.forEach((q, i) => {
          const k = nr < 0 ? da({ x: q[0], y: q[1] }) : id === 'abend' ? huepf(zu(150 + i * 130, 620 + i * 130, u)) : 1,
            l = id === 'abend' ? zu(1700 + i * 230, 1900 + i * 230, u) : an;
          dazu(q[0], q[1], () => laterne(q[0], q[1], k * raus, l, t));
        });
        const [x, y] = O.feuer,
          kf = nr < 0 ? da({ x, y }) : id === 'abend' ? huepf(zu(700, 1200, u)) : 1,
          fl = id === 'abend' ? zu(2300, 3000, u) : an;
        S.push({ x, y, z: 0.15, r: 0.45 * kf });
        dazu(x, y, () => {
          const p = pt(x, y, 0.22 * kf),
            r = C.s * 0.5 * kf;
          g.fillStyle = '#4a463f';
          g.beginPath();
          g.ellipse(p[0], p[1] + r * 0.3, r, r * 0.62, 0, 0, ZWEI);
          g.fill();
          g.fillStyle = '#2a2723';
          g.beginPath();
          g.ellipse(p[0], p[1], r * 0.92, r * 0.5, 0, 0, ZWEI);
          g.fill();
          if (fl > 0) FLAMMEN.push(() => {
            const g = main;
            for (const [f, br, ho, v] of [['#f2762e', 0.6, 1.5, 0], ['#ffb03a', 0.42, 1.1, 2], ['#fff0b0', 0.22, 0.62, 4]]) {
              const w = 0.8 + 0.2 * sin(t / 90 + v) + 0.12 * sin(t / 47 + v * 2),
                hf = r * ho * 1.25 * fl * w,
                bf = r * br * fl;
              g.fillStyle = f;
              g.beginPath();
              g.moveTo(p[0] - bf, p[1]);
              g.quadraticCurveTo(p[0] - bf * 0.9, p[1] - hf * 0.55, p[0] + sin(t / 130 + v) * bf * 0.4, p[1] - hf);
              g.quadraticCurveTo(p[0] + bf * 0.9, p[1] - hf * 0.5, p[0] + bf, p[1]);
              g.quadraticCurveTo(p[0], p[1] + bf * 0.5, p[0] - bf, p[1]);
              g.fill();
            }
          });
          if (fl > 0) {
            LICHTER.push([p[0], p[1] - r * 0.5, C.s * 2.2 * fl * (0.94 + 0.06 * sin(t / 80)), 0.5 * fl], [p[0], p[1] + r * 0.4, C.s * 5.4 * fl, 0.55 * fl, 0.55]); // prettier-ignore
            for (let i = 0; i < 12; i++) { const k = (t / 1700 + i / 12) % 1, q = pt(x + sin(i * 7 + k * 4) * 0.35 * k, y, 0.5 + k * 2.6); FUNKEN.push([q[0], q[1], 0.9 * (1 - k) * fl]); } // prettier-ignore
          }
        });
        // a string of lights from the apple tree to a pole behind the bench
        {
          const a = [APFEL.x, APFEL.y, AB1.h * 0.8],
            b = [O.bank[0] + C.e2x * 0.9 + C.e1x * 0.9, O.bank[1] + C.e2y * 0.9 + C.e1y * 0.9, 2.7 * min(1.15, gross)],
            kp = nr < 0 ? da({ x: b[0], y: b[1] }) : id === 'abend' ? huepf(zu(500, 1000, u)) : 1,
            zg = nr < 0 ? kp : id === 'abend' ? weich(zu(950, 1800, u)) : 1, // (how far the string has been drawn)
            m = 11,
            P = v => [misch(b[0], a[0], v), misch(b[1], a[1], v), misch(b[2], a[2], v) - 0.75 * 4 * v * (1 - v)];
          dazu(b[0], b[1], () => { g.strokeStyle = '#6b5a44'; g.lineCap = 'round'; g.lineWidth = max(1.4, C.s * 0.09); g.beginPath(); g.moveTo(...pt(b[0], b[1], 0)); g.lineTo(...pt(b[0], b[1], b[2] * kp)); g.stroke(); }); // prettier-ignore
          if (zg > 0)
            dazu((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, () => {
              g.strokeStyle = 'rgba(40,38,34,.75)';
              g.lineWidth = max(0.8, C.s * 0.028);
              g.beginPath();
              for (let i = 0; i <= 24; i++) { const v = (i / 24) * zg, q = pt(...P(v)); i ? g.lineTo(...q) : g.moveTo(...q); } // prettier-ignore
              g.stroke();
              for (let i = 1; i < m; i++) {
                if (i / m > zg) continue;
                const q = pt(...P(i / m)),
                  l = id === 'abend' ? zu(2000 + i * 70, 2150 + i * 70, u) : an,
                  r = max(1.6, C.s * 0.075);
                g.fillStyle = l > 0.05 ? '#ffeab0' : '#efe7d2';
                g.beginPath();
                g.arc(q[0], q[1] + r, r, 0, ZWEI);
                g.fill();
                if (l > 0.02) LICHTER.push([q[0], q[1] + r, C.s * 0.62 * l, 0.62 * l]);
              }
            }, -0.4);
        }
        if (id === 'abend' || (id === 'hinein' && u < 700)) {
          const km = id === 'abend' ? aus(zu(1900, 2600, u)) : 1 - zu(300, 700, u);
          for (const [a, f] of [[0.9, '#c65b4a'], [2.3, '#4d7aa8']]) { const mx = x + (cos(a) * C.e1x + sin(a) * C.e2x) * 1.35, my = y + (cos(a) * C.e1y + sin(a) * C.e2y) * 1.35; if (km > 0) dazu(mx, my, () => mensch(mx, my, t, f, false, 0.72 * km)); } // prettier-ignore
        }
      }
      // somebody goes in
      if (id === 'hinein' && u > 1300) {
        const k = zu(1300, 4700, u),
          f = weich(k) * 0.86 * (O.weg.length - 1),
          p = mischP(O.weg[floor(f)], O.weg[min(O.weg.length - 1, floor(f) + 1)], f % 1);
        S.push({ x: p[0], y: p[1], z: 0.9, r: 0.26 });
        dazu(p[0], p[1], () => mensch(p[0], p[1], t, '#c65b4a', k < 0.97, zu(1300, 1600, u) * 1.12));
      }
      // ---- what is there today ----
      if (id !== 'anfang') {
        for (const H of M.haeuser) {
          const k = da({ x: H.m[0], y: H.m[1] });
          if (k <= 0) continue;
          const w = aus(zu(0, 0.62, k));
          S.push({ P: H.P.map(q => [q[0], q[1], q[2] * w]) });
          if (k > 0.9) for (const f of H.G) S.push({ P: inhalt(f) < 0 ? [...f].reverse() : f }); // prettier-ignore
          // (a house is as far away as its middle; what leans against its front is nearer)
          dazu(H.m[0], H.m[1], () => { haus(H, k, id === 'hinein' ? an : max(an, 0)); if ((H.kamin ?? H.wohn) && k >= 1) { const f = H.G[0].reduce((a, b) => (b[2] > a[2] ? b : a)); const c = [misch(f[0], H.m[0], 0.35), misch(f[1], H.m[1], 0.35)]; kasten(c[0], c[1], 0.32, 0.32, 0, H.F - 0.7, H.F + 0.75, hex('#a9563c')); rauch(c[0], c[1], H.F + 0.9, t, 5, 0.42, L.nacht > 0.5 ? '190,196,220' : '255,255,255'); } }); // prettier-ignore
        }
        for (const b of M.baeume) { const k = huepf(da(b)); if (k > 0) (baumSchatten(b, k), dazu(b.x, b.y, () => baum(b, k, t))); } // prettier-ignore
        for (const b of M.strauch) { const k = huepf(da(b)); if (k > 0) (S.push({ x: b.x, y: b.y, z: b.h * 0.4 * k, r: b.r * k }), dazu(b.x, b.y, () => { const p = pt(b.x, b.y, b.h * 0.45 * k), [f1, f2, m] = laub('tief', false), e = b.r * 2.2 * C.s * k; bild(BALL[f1][0], p[0], p[1], e, e * 0.92); if (m > 0.02) ((g.globalAlpha = m), bild(BALL[f2][0], p[0], p[1], e, e * 0.92), (g.globalAlpha = 1)); })); } // prettier-ignore
        for (const q of HECKE) { const k = huepf(da(q)); if (k > 0) (S.push({ x: q.x, y: q.y, z: q.h * 0.5 * k, r: q.b * 0.52 * k }), dazu(q.x, q.y, () => { const p = pt(q.x, q.y, q.h * 0.48 * k), [f1, f2, m] = laub('tief', false), b = q.b * C.s * 1.12, h = (q.h * C.ct + q.b * C.st) * C.s * k * 1.02; bild(BALL[f1][q.v], p[0], p[1], b, h, 0); if (m > 0.02) ((g.globalAlpha = m), bild(BALL[f2][q.v], p[0], p[1], b, h, 0), (g.globalAlpha = 1)); })); } // prettier-ignore
        for (const Z1 of PFOSTEN) Z1.L.forEach((q, i) => { const k = aus(da({ x: q[0], y: q[1] })), n = Z1.L[i + 1]; if (k <= 0) return; dazu(q[0], q[1], () => { g.strokeStyle = '#b09468'; g.lineCap = 'round'; g.lineWidth = max(0.9, C.s * 0.075); g.beginPath(); const a = pt(q[0], q[1], 0), b = pt(q[0], q[1], Z1.h * k); g.moveTo(...a); g.lineTo(...b); if (n && k > 0.9) for (const z of [0.35, 0.85]) (g.moveTo(...pt(q[0], q[1], Z1.h * z)), g.lineTo(...pt(n[0], n[1], Z1.h * z))); g.stroke(); }); }); // prettier-ignore
        for (const w of M.mauern) for (let i = 1; i < w.L.length; i++) { const a = w.L[i - 1], b = w.L[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]), k = da({ x: m[0], y: m[1] }); if (k > 0) dazu(m[0], m[1], () => kasten(m[0], m[1], l / 2, w.b / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, w.h * aus(k), hex('#bdb6a8'))); } // prettier-ignore
        for (const [x, y, d] of M.stauden) dazu(x, y, () => { const p = pt(x, y, 0.25); g.fillStyle = ['#d8738c', '#f0c94c', '#9684cf', '#f4f1e6'][floor(abs(x * 7 + y * 3)) % 4]; g.beginPath(); g.arc(p[0], p[1], max(1, C.s * d * 0.28), 0, ZWEI); g.fill(); }); // prettier-ignore
        // grass and flowers
        const kh = id === 'heute' ? aus(zu(300, 1500, u)) : 1;
        g.lineCap = 'round';
        const hoch = klemm(C.s * 0.22, 1.6, 7) * kh * (1 - J.schnee);
        if (hoch > 0.5)
          for (const seite of [0, 1]) {
            g.strokeStyle = seite ? 'rgba(74,112,46,.55)' : 'rgba(206,226,128,.75)';
            g.lineWidth = max(0.7, C.s * 0.028);
            g.beginPath();
            for (const q of HALME) {
              if (q.k < 0.5 !== !seite) continue;
              const p = pt(q.x, q.y),
                v = sin(t / 700 + q.x) * 0.25;
              for (const a of [-0.45, 0.05, 0.5]) (g.moveTo(p[0], p[1]), g.lineTo(p[0] + (a + v) * hoch, p[1] - hoch * (1 - abs(a) * 0.4)));
            }
            g.stroke();
          }
        if (!J.schnee)
          for (const q of HALME) {
            if (q.art < 0) continue;
            const p = pt(q.x, q.y, 0.16 * kh);
            g.fillStyle = ['#ffffff', '#ffd84d', '#ef8fa6', '#b39be0'][q.art];
            g.beginPath();
            g.arc(p[0], p[1] - hoch * 0.6, klemm(C.s * 0.055, 0.9, 3) * kh, 0, ZWEI);
            g.fill();
          }
      }
      // flowers where somebody has clicked
      for (const q of BLUMEN) {
        const k = huepf(zu(0, 520, t - q.t));
        if (k <= 0) continue;
        dazu(q.x, q.y, () => blume(q, k, t));
      }
      schatten();
      g.setTransform(D, 0, 0, D, 0, 0);
      drauf.sort((a, b) => b[0] - a[0]);
      for (const d of drauf) d[1]();
      if (id !== 'anfang' && !JAHR.an) bienen(t, (1 - L.nacht) * (id === 'heute' ? zu(1800, 2600, u) : 1), war('baum') ? O.baum : [O.x, O.y], 1.6 * gross, war('baum') ? 1.8 * gross : 0.9); // prettier-ignore
      // snow falls in the winters of the years
      if (J.schnee > 0) { g.fillStyle = `rgba(255,255,255,${0.9 * J.schnee})`; for (let i = 0; i < 70; i++) { const x = (i * 97.3 + sin(t / 500 + i) * 14) % (BREITE - F.l), y = (i * 53.7 + t * 0.09 * (1 + (i % 3) * 0.3)) % HOCH; g.beginPath(); g.arc(F.l + x, y, 1.4 + (i % 3) * 0.7, 0, ZWEI); g.fill(); } } // prettier-ignore

      // ---- the light of the hour over the model ----
      const ton = mischF(ueber(TON, L.h), [255, 255, 255], papier);
      if (min(...ton) < 252) {
        // (its outline filled with the colour, laid on it: what lies round it stays empty)
        ts.globalCompositeOperation = 'copy';
        ts.drawImage(insel, 0, 0);
        ts.globalCompositeOperation = 'source-in';
        ts.fillStyle = rgb(ton);
        ts.fillRect(0, 0, insel.width, insel.height);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'multiply';
        g.drawImage(tuch, 0, 0);
        g.globalCompositeOperation = 'source-over';
      }
      main.setTransform(1, 0, 0, 1, 0, 0);
      main.drawImage(insel, 0, 0);
      main.setTransform(D, 0, 0, D, 0, 0);
      // ---- lamps, fire, sparks, fireflies ----
      if (LICHTER.length || L.nacht > 0.05 || an > 0) {
        main.globalCompositeOperation = 'lighter';
        for (const [x, y, r, a, f = 1] of LICHTER) {
          main.globalAlpha = a;
          main.drawImage(schein, x - r, y - r * f, 2 * r, 2 * r * f);
        }
        main.globalAlpha = 1;
        main.globalCompositeOperation = 'source-over';
        for (const f of FLAMMEN) f();
        FLAMMEN.length = 0;
        main.globalCompositeOperation = 'lighter';
        for (const [x, y, a] of FUNKEN) ((main.globalAlpha = a), (main.fillStyle = '#ffc36b'), main.beginPath(), main.arc(x, y, 1.6, 0, ZWEI), main.fill()); // prettier-ignore
        FUNKEN.length = 0;
        const gl = id === 'abend' ? zu(2600, 3800, u) : 0;
        if (gl > 0)
          for (const [a, r, z, v, p0] of KAEFER) {
            const w = a + (t / 2600) * v,
              p = pt(O.x + cos(w) * O.R * r, O.y + sin(w * 1.4 + p0) * O.R * r * 0.8, z + 0.4 * sin(t / 800 + p0)),
              f = pow(max(0, sin(t / 620 + p0 * 3)), 2) * gl;
            main.globalAlpha = f;
            const e = klemm(C.s * 0.34, 5, 13);
            main.drawImage(schein, p[0] - e, p[1] - e, 2 * e, 2 * e);
          }
        main.globalAlpha = 1;
        main.globalCompositeOperation = 'source-over';
      }
      // ---- the way of the sun over the garden ----
      if (id === 'sonne') sonnenbogen(h, sin(zu(0, 500, u) * (PI / 2)) * (1 - zu(4900, 5400, u)));
      if (drehpfeil) {
        const [x, y, r, a, k] = drehpfeil;
        main.save();
        main.globalAlpha = k;
        main.strokeStyle = '#fff';
        main.lineWidth = 3.4;
        main.lineCap = 'round';
        main.beginPath();
        main.ellipse(x, y, r, r * 0.6, 0, a, a + 1.9);
        main.stroke();
        const p = [x + cos(a + 1.9) * r, y + sin(a + 1.9) * r * 0.6],
          w = Math.atan2(cos(a + 1.9) * 0.6, -sin(a + 1.9));
        main.translate(...p);
        main.rotate(w);
        main.beginPath();
        main.moveTo(-9, -8);
        main.lineTo(1, 0);
        main.lineTo(-9, 8);
        main.stroke();
        main.restore();
        drehpfeil = null;
      }
      if (knopf) {
        // „Rückgängig“, as it stands in the bar of the planner
        const [x, y, a, druck, dreh] = knopf,
          r = 24 * klemm(HOCH / 760, 0.8, 1.15) * (druck ? 0.9 : 1);
        main.save();
        main.globalAlpha = a;
        main.translate(x, y);
        main.shadowColor = 'rgba(20,24,40,.3)';
        main.shadowBlur = 14 * D;
        main.shadowOffsetY = 4 * D;
        main.fillStyle = druck ? TINTE : PAPIER;
        main.beginPath();
        main.arc(0, 0, r, 0, ZWEI);
        main.fill();
        main.shadowColor = 'transparent';
        main.rotate(-dreh * ZWEI);
        main.strokeStyle = druck ? '#fff' : TINTE;
        main.lineWidth = r * 0.13;
        main.lineCap = main.lineJoin = 'round';
        main.beginPath();
        main.moveTo(-r * 0.12, -r * 0.5);
        main.lineTo(-r * 0.42, -r * 0.2);
        main.lineTo(-r * 0.12, r * 0.1);
        main.moveTo(-r * 0.4, -r * 0.2);
        main.lineTo(r * 0.12, -r * 0.2);
        main.arc(r * 0.12, r * 0.12, r * 0.32, -PI / 2, PI / 2);
        main.lineTo(-r * 0.08, r * 0.44);
        main.stroke();
        main.restore();
        knopf = null;
      }
      if (id === 'anfang' && W.m2) { const p = pt(M.m[0], M.m[1]); schild(W.m2, p[0], p[1], { alpha: zu(900, 1250, ua) * (1 - zu(2700, 3200, ua)), gross: 1.15 }); } // prettier-ignore
      if (id === 'jahre') { const p = pt(APFEL.x, APFEL.y, AB1.h + 0.9); schild(W.jahre ? W.jahre[round(j * 10)] : String(round(j * 10)), p[0], p[1] - 14, { alpha: zu(300, 700, u) * (1 - zu(5800, 6200, u)), dunkel: true }); } // prettier-ignore
      if (zeiger) hand(...zeiger);
      letzte = t;
    }
    let drehpfeil = null,
      knopf = null;
    const FUNKEN = [],
      FLAMMEN = [];
    // the way of the sun as architects draw it: a bow over the model, the hours on it, the sun where it is now
    function sonnenbogen(h, a) {
      if (a <= 0.01) return;
      const R = M.weit * 1.02,
        q = main,
        P = v => { const S1 = SCHAUREIN.sonne(M.lat, v); return pt(M.m[0] + S1[0] * R, M.m[1] + S1[1] * R, max(0, S1[2]) * R - (M.eben[0] * S1[0] + M.eben[1] * S1[1]) * R); }; // prettier-ignore
      q.save();
      q.globalAlpha = a;
      q.lineCap = 'round';
      const Q = [];
      for (let v = 5.2; v <= 21.21; v += 0.4) Q.push(P(v));
      for (const [f, b, s] of [['rgba(255,255,255,.5)', 7, []], ['#f2b632', 2.6, [2, 9]]]) { // prettier-ignore
        q.strokeStyle = f;
        q.lineWidth = b;
        q.setLineDash(s);
        q.beginPath();
        zug(q, Q, false);
        q.stroke();
      }
      q.setLineDash([]);
      q.font = '600 12px "IBM Plex Sans",system-ui,sans-serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      for (const v of [6, 9, 12, 15, 18, 21]) {
        const p = P(v);
        q.fillStyle = PAPIER;
        q.beginPath();
        q.arc(p[0], p[1], 11, 0, ZWEI);
        q.fill();
        q.fillStyle = TINTE;
        q.fillText(String(v), p[0], p[1] + 0.5);
      }
      const p = P(klemm(h, 5.2, 21.2)),
        r = 17 * klemm(HOCH / 760, 0.85, 1.2);
      q.globalCompositeOperation = 'lighter';
      q.drawImage(schein, p[0] - r * 4, p[1] - r * 4, r * 8, r * 8);
      q.globalCompositeOperation = 'source-over';
      q.fillStyle = '#ffd24a';
      q.beginPath();
      q.arc(p[0], p[1], r, 0, ZWEI);
      q.fill();
      q.strokeStyle = '#fff3c4';
      q.lineWidth = 2.5;
      q.stroke();
      const m = floor((h % 1) * 6) * 10;
      schild(`${floor(h)}:${String(m).padStart(2, '0')}`, p[0], p[1] - r - 22, { alpha: a });
      q.restore();
    }
    function blume(q, k, t) {
      const s = klemm(C.s, 9, 40) * 0.5 * k,
        p = pt(q.x, q.y),
        w = sin(t / 600 + q.x) * s * 0.08,
        o = [p[0] + w, p[1] - s * 1.5];
      g.strokeStyle = '#5a8a3c';
      g.lineWidth = max(1.4, s * 0.12);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(...p);
      g.quadraticCurveTo(p[0], p[1] - s * 0.8, ...o);
      g.moveTo(p[0], p[1] - s * 0.35);
      g.lineTo(p[0] + s * 0.45, p[1] - s * 0.72);
      g.stroke();
      g.fillStyle = ['#ef6f8e', '#ffd34d', '#9a86dd', '#ffffff', '#f58a4b'][q.art];
      for (let i = 0; i < 6; i++) { const a = (i / 6) * ZWEI + q.x; g.beginPath(); g.arc(o[0] + cos(a) * s * 0.3, o[1] + sin(a) * s * 0.26, s * 0.24, 0, ZWEI); g.fill(); } // prettier-ignore
      g.fillStyle = q.art === 1 ? '#8a5a2b' : '#ffcf4a';
      g.beginPath();
      g.arc(o[0], o[1], s * 0.19, 0, ZWEI);
      g.fill();
    }
    // a place of the picture on the ground
    function invers(x, y) {
      const [a, b, c, d, e, f] = C.T,
        n = a * d - b * c || 1e-9;
      return [(d * (x - e) - c * (y - f)) / n, (a * (y - f) - b * (x - e)) / n];
    }
    let zahl = 0;
    return {
      male,
      // a click in the grass: a flower
      klick(x, y, t) {
        if (!C.T) return false;
        const [px, py] = invers(x, y);
        if (!drin(M.rand, px, py) || M.haeuser.some(h => drin(h.P, px, py))) return false;
        if (BLUMEN.length > 60) BLUMEN.shift();
        BLUMEN.push({ x: px, y: py, t, art: zahl++ % 5 });
        return true;
      },
      dreh(dx, los) {
        if (los) schwung = klemm(dx, -0.05, 0.05);
        else ((gedreht += dx), (schwung = 0));
      },
      ende(t) {
        endeAb = t;
      },
      // how the houses really look: { id: { wand, dach } }
      farben(F, t) {
        for (const H of M.haeuser) if (F[H.id] && (F[H.id].wand !== H.wand || F[H.id].dach !== H.dach)) ((H.vorher = { wand: H.wand, dach: H.dach }), (H.seit = t), Object.assign(H, F[H.id])); // prettier-ignore
      },
      // (for the tests: what is going on)
      stand: () => ({ zeit: letzte, blumen: BLUMEN.length, gedreht, s: C.s, wo: C.T && pt(O.haufen[0], O.haufen[1]) }),
    };
  }
  return { neu };
})();
