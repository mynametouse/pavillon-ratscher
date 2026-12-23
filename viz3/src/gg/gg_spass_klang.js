// ===================== natur-spass 3: what the funny things sound like (GGSPKLANG) =====================
// Computed like the building site's sounds (gg_schau_klang.js: struck modes, filtered noise, grains) into small mono buffers when first needed,
// played at their place through the game's effects volume (audio/audio.js at). No recordings, no download.
//   GGSPKLANG.spiele(art, x, y, { vol, rate, ref })     one sound at a place
//   GGSPKLANG.schleife(art) → { setze(vol, rate, x, y), aus() }     a loop that follows a movement (null without a sound card)
import { audio } from '../audio/audio.js';
import { GGKLANG } from './gg_schau_klang.js';
export const GGSPKLANG = (() => {
  const { zufall, mode, rauschen, koerner, koerper, saite, raum, fertig } = GGKLANG.TON,
    SR = GGKLANG.SR,
    leer = s => new Float32Array(Math.ceil(s * SR)),
    zw = (R, a, b) => a + (b - a) * R();
  // art: [variants, loudness aim (dB), share of reflections, how it is made]
  const ARTEN = {
    // a pawl falling into the ratchet of a wooden winch
    ratsche: [
      4,
      -21,
      0.12,
      R => {
        const x = leer(0.22);
        mode(x, 0, zw(R, 1250, 1500), 0.5, 0.05);
        mode(x, 0, zw(R, 2500, 2900), 0.3, 0.03);
        koerper(x, R, 0.001, 260, 1400, 9, 0.35, 0.12, 0.04);
        rauschen(x, R, 0, 0.02, { f: 2600, q: 0.8, a: 0.4 });
        return x;
      },
    ],
    // the arm swings through the air
    wurf: [
      2,
      -20,
      0.1,
      R => {
        const x = leer(0.75);
        rauschen(x, R, 0, 0.7, {
          f: u => 260 + 900 * Math.pow(Math.sin(Math.PI * u), 2),
          q: 0.9,
          a: 0.6,
          env: u => Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 2),
        });
        koerper(x, R, 0.02, 70, 420, 8, 0.3, 0.28, 0.1);
        return x;
      },
    ],
    // the crate comes to a stop, wood and stones
    rums: [
      3,
      -18,
      0.2,
      R => {
        const x = leer(0.7);
        mode(x, 0, zw(R, 82, 96), 0.9, 0.22, 0.001, -0.2);
        koerper(x, R, 0, 150, 900, 14, 0.5, 0.25, 0.07);
        koerner(x, R, 0.01, 0.4, 26, { f: [900, 3600], a: 0.22, d: [0.006, 0.02], dichte: u => 1 - u });
        return x;
      },
    ],
    // a ripe pumpkin on the meadow: dull, then wet
    platsch: [
      4,
      -17,
      0.12,
      R => {
        const x = leer(0.6);
        mode(x, 0, zw(R, 105, 140), 1, 0.12, 0.0008, -0.35);
        mode(x, 0.004, zw(R, 210, 260), 0.5, 0.07, 0.0008, -0.3);
        rauschen(x, R, 0.002, 0.16, { art: 'lp', f: u => 1700 - 1200 * u, q: 0.6, a: 0.8 });
        koerner(x, R, 0.05, 0.42, 34, { f: [350, 1900], a: 0.24, d: [0.008, 0.03], dichte: u => (1 - u) * (1 - u) });
        return x;
      },
    ],
    // trolley wheels on a steel rope: a singing whirr, repeating
    surren: [
      1,
      -23,
      0,
      R => {
        const x = leer(1.6);
        rauschen(x, R, 0, 1.6, { f: 640, q: 3.2, a: 0.5, env: () => 1, unr: [22, 0.35] });
        rauschen(x, R, 0, 1.6, { f: 1420, q: 5, a: 0.28, env: () => 1, unr: [31, 0.4] });
        rauschen(x, R, 0, 1.6, { art: 'lp', f: 190, q: 0.7, a: 0.5, env: () => 1, unr: [9, 0.5] });
        return schliesse(x);
      },
    ],
    // a rope or a beam that works under a load
    knarr: [
      5,
      -25,
      0.12,
      R => {
        const x = leer(0.8),
          n = 9 + Math.floor(R() * 7),
          f = zw(R, 260, 430);
        let t = 0;
        for (let i = 0; i < n; i++) {
          mode(x, t, f * (1 + 0.05 * i), 0.35 * Math.sin((Math.PI * (i + 1)) / (n + 1)), 0.03);
          mode(x, t, f * 2.7, 0.16, 0.015);
          t += zw(R, 0.018, 0.05) * (1 + 0.4 * Math.abs(i / n - 0.5));
        }
        return x;
      },
    ],
    // the coil of the brake
    feder: [
      2,
      -20,
      0.15,
      R => {
        const x = leer(1.1);
        for (const [f, a, d] of [
          [178, 0.5, 0.9],
          [311, 0.4, 0.7],
          [493, 0.32, 0.55],
          [842, 0.2, 0.35],
          [1330, 0.12, 0.22],
        ])
          mode(x, zw(R, 0, 0.01), f * zw(R, 0.99, 1.01), a, d, 0.004, 0.06);
        rauschen(x, R, 0, 0.12, { f: 900, q: 0.8, a: 0.3 });
        return x;
      },
    ],
    // feet pushing off from boards
    abstoss: [
      2,
      -22,
      0.12,
      R => {
        const x = leer(0.35);
        koerper(x, R, 0, 90, 700, 10, 0.6, 0.16, 0.05);
        rauschen(x, R, 0.02, 0.2, { f: 1400, q: 0.6, a: 0.2 });
        return x;
      },
    ],
    glocke: [
      1,
      -20,
      0.25,
      (R, o) => {
        const x = leer(2.4),
          f = (o && o.f) || 1180;
        for (const [k, a, d] of [
          [0.5, 0.16, 2.2],
          [1, 0.6, 2],
          [1.19, 0.3, 1.5],
          [1.56, 0.18, 1.1],
          [2, 0.34, 1.2],
          [2.74, 0.16, 0.7],
          [4.07, 0.08, 0.4],
        ])
          mode(x, 0, f * k, a, d, 0.0002);
        return x;
      },
    ],
    // a pane
    klirr: [
      2,
      -17,
      0.2,
      R => {
        const x = leer(1.3);
        rauschen(x, R, 0, 0.03, { f: 6000, q: 0.5, a: 0.6 });
        for (let i = 0; i < 46; i++) {
          const t = Math.pow(R(), 2.2) * 0.8;
          mode(x, t, zw(R, 2300, 9800), 0.32 * (1 - t), zw(R, 0.06, 0.32));
        }
        return x;
      },
    ],
    // two steel balls
    klack: [
      4,
      -18,
      0.1,
      R => {
        const x = leer(0.35);
        for (const [f, a, d] of [
          [2150, 0.6, 0.09],
          [3380, 0.5, 0.07],
          [5200, 0.35, 0.05],
          [7400, 0.2, 0.03],
        ])
          mode(x, 0, f * zw(R, 0.97, 1.03), a, d);
        rauschen(x, R, 0, 0.006, { f: 5000, q: 0.6, a: 0.5 });
        return x;
      },
    ],
    // something heavy lands on gravel or grass
    plumps: [
      3,
      -20,
      0.1,
      R => {
        const x = leer(0.3);
        mode(x, 0, zw(R, 120, 150), 0.9, 0.08, 0.0006, -0.3);
        koerner(x, R, 0, 0.18, 30, { f: [1500, 6000], a: 0.25, d: [0.003, 0.01], dichte: u => (1 - u) * (1 - u) });
        return x;
      },
    ],
    // a glass marble changing from one log to the next
    murmel: [
      5,
      -22,
      0.12,
      R => {
        const x = leer(0.3);
        mode(x, 0, zw(R, 1700, 2100), 0.5, 0.05);
        mode(x, 0, zw(R, 4200, 5200), 0.3, 0.03);
        koerper(x, R, 0, 240, 1300, 8, 0.45, 0.12, 0.04);
        return x;
      },
    ],
    // … and rolling in it
    rollen: [
      1,
      -27,
      0,
      R => {
        const x = leer(1.4);
        rauschen(x, R, 0, 1.4, { f: 620, q: 1.1, a: 0.5, env: () => 1, unr: [26, 0.55] });
        rauschen(x, R, 0, 1.4, { f: 2300, q: 1.6, a: 0.16, env: () => 1, unr: [40, 0.6] });
        return schliesse(x);
      },
    ],
    // a tuned bar of robinia struck by a wooden ball (a¹; the other notes are made with its speed): the ground tone, the double octave, the
    // third partial, and the knock itself
    klangholz: [
      3,
      -18,
      0.16,
      R => {
        const x = leer(1.15);
        mode(x, 0, 440 * zw(R, 0.998, 1.002), 0.66, 0.92, 0.0007);
        mode(x, 0, 440 * 3.98, 0.2, 0.24, 0.0004);
        mode(x, 0, 440 * 9.7, 0.07, 0.07);
        koerper(x, R, 0, 190, 900, 5, 0.16, 0.06, 0.02);
        rauschen(x, R, 0, 0.004, { f: 3200, q: 0.7, a: 0.16 });
        return x;
      },
    ],
    // a copper tube struck by a small wooden head (c³; the others with its speed): free bar, 1 : 2,76 : 5,4 : 8,9
    rohr: [
      2,
      -21,
      0.24,
      R => {
        const x = leer(2.6);
        mode(x, 0, 1046.5, 0.5, 2.3, 0.0006);
        mode(x, 0, 1048.1, 0.26, 2.1, 0.0006); // (never quite round: it beats slowly)
        mode(x, 0, 1046.5 * 2.756, 0.3, 1.2, 0.0004);
        mode(x, 0, 1046.5 * 5.404, 0.12, 0.5);
        mode(x, 0, 1046.5 * 8.93, 0.05, 0.22);
        rauschen(x, R, 0, 0.004, { f: 4200, q: 0.7, a: 0.12 });
        return x;
      },
    ],
    // water running from a wooden flume into buckets and from them into a trough, repeating
    wasserrad: [
      1,
      -25,
      0,
      R => {
        const x = leer(2.9);
        rauschen(x, R, 0, 2.9, { f: 1150, q: 0.6, a: 0.32, env: () => 1, unr: [7, 0.35] });
        rauschen(x, R, 0, 2.9, { f: 3300, q: 0.8, a: 0.1, env: () => 1, unr: [13, 0.5] });
        // bubbles: every one a short rising tone
        for (let i = 0; i < 190; i++) {
          const t = zw(R, 0, 2.8),
            f = 380 * Math.pow(5.5, R());
          mode(x, t, f, 0.16 * Math.pow(R(), 1.6) * Math.pow(500 / f, 0.35), zw(R, 0.02, 0.07), 0.002, zw(R, 0.1, 0.5));
        }
        return schliesse(x);
      },
    ],
    // a wooden ball in a zinc pail
    eimer: [
      2,
      -19,
      0.14,
      R => {
        const x = leer(1),
          f = zw(R, 0.97, 1.03);
        for (const [t, g] of [
          [0, 1],
          [zw(R, 0.13, 0.17), 0.4],
          [zw(R, 0.24, 0.29), 0.18],
        ]) {
          for (const [q, a, d] of [
            [318, 0.4, 0.42],
            [742, 0.34, 0.36],
            [1185, 0.26, 0.3],
            [1930, 0.18, 0.2],
            [3120, 0.1, 0.12],
          ])
            mode(x, t, q * f * zw(R, 0.99, 1.01), a * g, d);
          koerper(x, R, t, 260, 1500, 7, 0.35 * g, 0.07, 0.02);
        }
        return x;
      },
    ],
    // the wind in one's ears, repeating
    sausen: [
      1,
      -26,
      0,
      R => {
        const x = leer(2.2);
        rauschen(x, R, 0, 2.2, { art: 'lp', f: 420, q: 0.7, a: 0.7, env: () => 1, unr: [5, 0.45] });
        rauschen(x, R, 0, 2.2, { f: 980, q: 0.8, a: 0.22, env: () => 1, unr: [7, 0.6] });
        return schliesse(x);
      },
    ],
    // a ball against squared timber
    holz: [
      3,
      -21,
      0.12,
      R => {
        const x = leer(0.35);
        mode(x, 0, zw(R, 190, 240), 0.8, 0.07, 0.0006);
        koerper(x, R, 0, 260, 1500, 9, 0.5, 0.1, 0.03);
        return x;
      },
    ],
    // a small-gauge projector: the claw takes the film 18 times a second, the motor hums, the reels sing – repeating (1 s = 18 pictures)
    projektor: [
      1,
      -27,
      0,
      R => {
        const x = leer(2.16);
        for (let i = 0; i < 39; i++) {
          const t = i / 18 + zw(R, -0.0012, 0.0012);
          if (t < 0) continue;
          mode(x, t, 1850 * zw(R, 0.96, 1.04), 0.34, 0.008);
          mode(x, t + 0.012, 1120 * zw(R, 0.96, 1.04), 0.22, 0.011);
          rauschen(x, R, t, 0.01, { f: 3600, q: 0.9, a: 0.22 });
        }
        for (const [f, a] of [
          [100, 0.05],
          [200, 0.032],
          [300, 0.018],
        ])
          for (let i = 0; i < x.length; i++) x[i] += a * Math.sin((2 * Math.PI * f * i) / SR);
        rauschen(x, R, 0, 2.16, { f: 820, q: 1.2, a: 0.05, env: () => 1, unr: [9, 0.5] });
        return schliesse(x);
      },
    ],
    // one tooth of a music box (a¹; the tune is made with its speed)
    spieluhr: [
      1,
      -27,
      0.3,
      R => {
        const x = leer(2.6);
        for (const [k, a, d] of [
          [1, 0.6, 1.9],
          [2.02, 0.12, 0.9],
          [3.01, 0.07, 0.5],
          [6.27, 0.12, 0.16],
        ])
          mode(x, 0, 440 * k, a, d, 0.0006);
        rauschen(x, R, 0, 0.006, { f: 5200, q: 0.7, a: 0.12 });
        return x;
      },
    ],
    saite: [
      3,
      -22,
      0.2,
      R => {
        const x = leer(1.2);
        saite(x, R, 0, zw(R, 92, 118), 0.5, 0.35, 0.994);
        return x;
      },
    ],
    // a sheet of cloth filling with wind
    segel: [
      2,
      -27,
      0.1,
      R => {
        const x = leer(0.9);
        rauschen(x, R, 0, 0.8, {
          art: 'lp',
          f: u => 500 + 500 * u,
          q: 0.7,
          a: 0.6,
          env: u => Math.sin(Math.PI * u),
          unr: [14, 0.6],
        });
        return x;
      },
    ],
  };
  // a loop without a click: its end faded over its beginning
  function schliesse(x) {
    const n = Math.floor(SR * 0.16),
      m = x.length - n,
      y = x.slice(0, m);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      y[i] = x[i] * Math.sqrt(k) + x[m + i] * Math.sqrt(1 - k);
    }
    y.schleife = true;
    return y;
  }
  const BUF = new Map();
  const S = { gespielt: [], gerechnet: 0 };
  function rechne(art, nr = 0, o) {
    const A = ARTEN[art];
    if (!A) return null;
    const R = zufall(art.length * 977 + art.charCodeAt(0) * 31 + nr * 7 + 3),
      x = A[3](R, o);
    if (x.schleife) {
      const y = fertig(x, A[1], 0, 0);
      return y;
    }
    return fertig(A[2] ? raum(x, R, A[2]) : x, A[1], 0.0003, 0.03);
  }
  function puffer(art, nr, o) {
    const k = art + '|' + nr + (o && o.f ? '|' + o.f : ''),
      r = audio.raw && audio.raw();
    let b = BUF.get(k);
    if (b || !r) return b || null;
    const x = rechne(art, nr, o);
    if (!x) return null;
    b = r.ctx.createBuffer(1, x.length, SR);
    b.getChannelData(0).set(x);
    BUF.set(k, b);
    S.gerechnet++;
    return b;
  }
  let letzte = {};
  function spiele(art, x, y, o = {}) {
    const A = ARTEN[art];
    if (!A) return null;
    let nr = Math.floor(Math.random() * A[0]);
    if (A[0] > 1 && nr === letzte[art]) nr = (nr + 1) % A[0];
    letzte[art] = nr;
    S.gespielt.push(art);
    if (S.gespielt.length > 40) S.gespielt.shift();
    try {
      if (!audio.ready()) return null;
      const b = puffer(art, nr, o);
      return b ? audio.at(null, x, y, { vol: o.vol ?? 1, rate: o.rate ?? 1, ref: o.ref ?? 12, buf: b }) : null;
    } catch (e) {
      return null;
    }
  }
  function schleife(art) {
    S.gespielt.push(art);
    if (S.gespielt.length > 40) S.gespielt.shift();
    try {
      const r = audio.ready() && audio.raw && audio.raw(),
        b = r && puffer(art, 0);
      if (!b) return null;
      const c = r.ctx,
        s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.loop = true;
      g.gain.value = 0;
      s.connect(g);
      let pan = null;
      if (c.createStereoPanner) {
        pan = c.createStereoPanner();
        g.connect(pan);
        pan.connect(r.sfx);
      } else g.connect(r.sfx);
      s.start();
      return {
        setze(vol, rate, x, y) {
          const w = audio.spatial(x, y, 12),
            t = c.currentTime;
          g.gain.setTargetAtTime(vol * w.vol, t, 0.05);
          s.playbackRate.setTargetAtTime(Math.max(0.2, rate), t, 0.05);
          if (pan) pan.pan.setTargetAtTime(w.pan, t, 0.08);
        },
        aus() {
          try {
            g.gain.setTargetAtTime(0, c.currentTime, 0.08);
            s.stop(c.currentTime + 0.5);
          } catch (e) {
            /* already silent */
          }
        },
      };
    } catch (e) {
      return null;
    }
  }
  return { S, ARTEN, rechne, spiele, schleife };
})();
window.GGSPKLANG = GGSPKLANG;
