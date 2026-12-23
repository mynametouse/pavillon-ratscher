// ===================== natur-gaeste 4: how a garden party sounds (GGGATON) =====================
// Quiet voices that say nothing one could make out, soft laughter, glasses, the plate – all worked out here (no recordings): a voice is a buzz at the pitch of
// a man, a woman or a child through three wandering resonances, in syllables and pauses. A small radio on the table plays a piano roll that is free of
// rights (snd/music, as the piano in the bungalow has it), narrow and thin as such a thing sounds – only when it is switched on.
//   GGGATON.rechne(art, k) → Float32Array (pure)      art: 'm' | 'f' | 'k' voices, 'lachen-m' …, 'klirren'
//   GGGATON.spiele(art, x, y, laut)      at its place, through the game's effects volume      GGGATON.radio(an, x, y)      GGGATON.takt() · GGGATON.weg()
import { BASE, cam } from '../core/head.js';
import { audio } from '../audio/audio.js';
export const GGGATON = (() => {
  const SR = 22050,
    S = { gespielt: 0, arten: {}, radio: false };
  const wuerfel = k => {
    let a = (Math.imul(k + 11, 2654435761) ^ 0x9e3779b9) >>> 0;
    return () => {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      return a / 4294967296;
    };
  };
  const HOEHE = { m: 112, f: 198, k: 285 },
    ROHR = { m: 1, f: 1.16, k: 1.38 };
  // the resonances of a, e, i, o, u and of the murmur between them
  const LAUTE = [
    [730, 1090, 2440],
    [530, 1840, 2480],
    [300, 2100, 2900],
    [570, 840, 2410],
    [330, 870, 2240],
    [480, 1350, 2400],
  ];
  function stimme(g, k, lacht) {
    const R = wuerfel(k * 13 + HOEHE[g]),
      T = lacht ? 1.1 + R() * 0.7 : 1.8 + R() * 1.9,
      n = Math.round(T * SR),
      x = new Float32Array(n);
    // the syllables: [start, length, strength, sound, pitch]
    const L = [];
    let t = 0.03,
      h = lacht ? 1.5 : 1.12;
    while (t < T - 0.25) {
      const d = lacht ? 0.085 + R() * 0.03 : 0.1 + R() * 0.14;
      L.push([
        t,
        d,
        0.55 + R() * 0.45,
        LAUTE[lacht ? 0 : Math.floor(R() * LAUTE.length)],
        h * (1 + (R() - 0.5) * 0.12),
      ]);
      t += d + (lacht ? 0.085 + R() * 0.03 : R() < 0.16 ? 0.18 + R() * 0.25 : 0.015 + R() * 0.04);
      h = lacht ? h * 0.93 : Math.max(0.86, h * (0.965 + R() * 0.03)); // the voice falls towards the end of the sentence
      if (lacht) L[L.length - 1][2] *= 1 - (t / T) * 0.6;
    }
    let ph = 0;
    const z = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    let f = LAUTE[5].slice();
    for (const [t0, d, a, laut, hh] of L) {
      const i0 = Math.round(t0 * SR),
        m = Math.round(d * SR);
      for (let i = 0; i < m && i0 + i < n; i++) {
        const u = i / m,
          env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 0.7),
          f0 = HOEHE[g] * hh * (1 + 0.012 * Math.sin((i0 + i) * 0.0016) + 0.05 * (0.5 - u));
        ph += f0 / SR;
        if (ph > 1) ph -= 1;
        // the buzz of the vocal cords and some breath
        const q = (ph < 0.42 ? Math.sin((ph / 0.42) * Math.PI) : -0.25) + (R() * 2 - 1) * (lacht ? 0.35 : 0.09);
        let y = 0;
        for (let j = 0; j < 3; j++) {
          f[j] += (laut[j] * ROHR[g] - f[j]) * 0.0016;
          const w = (2 * Math.PI * f[j]) / SR,
            r = 1 - (Math.PI * (60 + j * 45)) / SR,
            s = q * (1 - r) * 5 + 2 * r * Math.cos(w) * z[j][0] - r * r * z[j][1];
          z[j][1] = z[j][0];
          z[j][0] = s;
          y += s * [1, 0.55, 0.22][j];
        }
        x[i0 + i] += y * env * a * 0.2;
      }
    }
    return x;
  }
  function klirren(k) {
    const R = wuerfel(k + 71),
      x = new Float32Array(Math.round(SR * 0.7)),
      nr = R() < 0.4 ? 2 : 1;
    for (let s = 0; s < nr; s++) {
      const t0 = Math.round(s * (0.09 + R() * 0.12) * SR),
        f = 2300 + R() * 1500;
      for (const [v, a, ab] of [
        [1, 1, 9],
        [1.52, 0.6, 13],
        [2.37, 0.45, 19],
        [3.1, 0.25, 30],
      ])
        for (let i = t0; i < x.length; i++) {
          const t = (i - t0) / SR;
          x[i] += Math.sin(2 * Math.PI * f * v * t) * a * Math.exp(-ab * t) * Math.min(1, t * 900) * 0.22;
        }
    }
    return x;
  }
  const rechne = (art, k = 0) =>
    art === 'klirren' ? klirren(k) : art.startsWith('lachen-') ? stimme(art.slice(7), k, true) : stimme(art, k, false);
  // ---------------- playing ----------------
  const BUF = new Map();
  let RAD = null;
  const roh = () => {
    try {
      return audio.raw();
    } catch (e) {
      return null;
    }
  };
  function puffer(ctx, art, k) {
    const n = art + k;
    let b = BUF.get(n);
    if (!b) {
      const x = rechne(art, k);
      b = ctx.createBuffer(1, x.length, SR);
      b.getChannelData(0).set(x);
      BUF.set(n, b);
    }
    return b;
  }
  // how loud and from which side a place is heard
  function ort(x, y, nah = 2.2) {
    const dx = x - cam.position.x,
      dy = y + cam.position.z,
      d = Math.hypot(dx, dy, cam.position.y - 1.4),
      e = cam.matrixWorld.elements;
    return {
      d,
      laut: Math.min(1, nah / Math.max(0.8, d)),
      pan: Math.max(-0.8, Math.min(0.8, ((dx * e[0] - dy * e[2]) / Math.max(1, d)) * 0.85)),
    };
  }
  function spiele(art, x, y, laut = 1) {
    S.gespielt++;
    S.arten[art] = (S.arten[art] || 0) + 1;
    const r = roh();
    if (!r || r.ctx.state !== 'running') return false;
    const o = ort(x, y);
    if (o.d > 38) return false;
    const { ctx, sfx } = r,
      s = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter();
    s.buffer = puffer(ctx, art, Math.floor(Math.random() * 5));
    s.playbackRate.value = 0.94 + Math.random() * 0.13;
    f.type = 'lowpass';
    f.frequency.value = Math.max(700, (art === 'klirren' ? 9000 : 3400) - o.d * 110); // (farther off it gets duller)
    g.gain.value = laut * o.laut * (art === 'klirren' ? 0.09 : 0.2);
    let z = g;
    if (ctx.createStereoPanner) {
      z = ctx.createStereoPanner();
      z.pan.value = o.pan;
      g.connect(z);
    }
    s.connect(f);
    f.connect(g);
    z.connect(sfx);
    s.start();
    return true;
  }
  function radio(an, x = 0, y = 0, stueck = 'mapleleaf') {
    S.radio = !!an;
    if (!an) {
      if (RAD) {
        try {
          RAD.el.pause();
          RAD.g.disconnect();
        } catch (e) {}
        RAD = null;
      }
      return;
    }
    const r = roh();
    if (!r || RAD) return;
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.src = BASE + 'snd/music/' + stueck + '.mp3';
    el.loop = true;
    const { ctx } = r,
      q = ctx.createMediaElementSource(el),
      hp = ctx.createBiquadFilter(),
      lp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    hp.type = 'highpass';
    hp.frequency.value = 380;
    lp.type = 'lowpass';
    lp.frequency.value = 3100;
    g.gain.value = 0;
    q.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(r.mus || r.sfx);
    RAD = { el, g, x, y, ctx };
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
  }
  function takt() {
    if (!RAD) return;
    const o = ort(RAD.x, RAD.y, 2.6);
    RAD.g.gain.setTargetAtTime(o.d > 45 ? 0 : 0.3 * o.laut, RAD.ctx.currentTime, 0.15);
  }
  function weg() {
    radio(false);
    BUF.clear();
  }
  return { S, SR, rechne, spiele, radio, takt, weg };
})();
