// ===================== v25-roboter 12: what the garden's helpers sound like (ROBKLANG) =====================
// Quiet things: the mower hums and its blades whisper through the grass, the motors of the bed robot sing with the speed they turn at. Both are computed on
// first use (two seconds that close without a seam), water is the brook's own loop, high and soft. Nothing is played without a sound card.
//   ROBKLANG.lauf(name, art, x, y, vol, rate)   art 'maeher' | 'motor' | 'wasser': keeps a loop at that place, starts it when it is not running
//   ROBKLANG.still(name)                        ends it          ROBKLANG.rechne(art, n, f)  the samples (pure)
//   ROBKLANG.einmal(art, x, y, vol, rate)       'plumps' an apple into a net or onto its like, 'klock' wood, 'gack' a hen that talks to herself
import { audio } from '../audio/audio.js';
export const ROBKLANG = (() => {
  const L = new Map(),
    B = {};
  // the same noise every time
  function rausch(n, k) {
    const a = new Float32Array(n);
    let s = k;
    for (let i = 0; i < n; i++) {
      s = (s * 16807) % 2147483647;
      a[i] = s / 1073741823.5 - 1;
    }
    return a;
  }
  // its band around f0 (a two-pole filter run twice round the loop, so that its end meets its beginning)
  function band(a, f0, g, f) {
    const n = a.length,
      r = Math.exp((-Math.PI * g) / f),
      c = 2 * r * Math.cos((2 * Math.PI * f0) / f),
      o = new Float32Array(n);
    let y1 = 0,
      y2 = 0;
    for (let i = 0; i < 2 * n; i++) {
      const y = a[i % n] * (1 - r) + c * y1 - r * r * y2;
      y2 = y1;
      y1 = y;
      if (i >= n) o[i - n] = y;
    }
    return o;
  }
  function rechne(art, n, f) {
    const o = new Float32Array(n),
      T = n / f,
      ganz = q => Math.round(q * T) / T; // a tone that fits into the loop a whole number of times
    const ton = (q, v, ph = 0) => {
      const w = (2 * Math.PI * ganz(q)) / f;
      for (let i = 0; i < n; i++) o[i] += v * Math.sin(w * i + ph);
    };
    if (art === 'maeher') {
      // two wheel motors and the plate with its three blades: a low hum, a thin whine above it, air and grass
      for (const [q, v] of [[92, 0.2], [184, 0.12], [276, 0.06], [553, 0.035], [1106, 0.022], [1659, 0.008]]) ton(q, v, q); // prettier-ignore
      const a = band(rausch(n, 17), 2600, 2400, f),
        b = band(rausch(n, 91), 700, 700, f),
        w = 2 * Math.PI * ganz(46);
      for (let i = 0; i < n; i++) o[i] += (0.55 * a[i] + 0.4 * b[i]) * (0.75 + 0.25 * Math.sin((w * i) / f));
    } else {
      // a stepper motor: the step itself and its overtones, a little rough
      for (const [q, v] of [[212, 0.22], [424, 0.13], [636, 0.09], [848, 0.03], [1272, 0.035], [2120, 0.012]]) ton(q, v, q * 0.7); // prettier-ignore
      const a = band(rausch(n, 5), 1900, 900, f),
        w = 2 * Math.PI * ganz(212);
      for (let i = 0; i < n; i++) o[i] = (o[i] + 0.25 * a[i]) * (0.86 + 0.14 * Math.sin((w * i) / f / 8));
    }
    let m = 0;
    for (const v of o) m = Math.max(m, Math.abs(v));
    for (let i = 0; i < n; i++) o[i] *= 0.7 / (m || 1);
    return o;
  }
  // short sounds: a dull blow that dies away at once, or a knock on wood
  function kurz(art, n, f) {
    const o = new Float32Array(n),
      a = rausch(n, 7);
    if (art === 'gack') {
      // a voice of a tenth of a second: its pitch climbs and falls, the throat lets two bands through
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / f,
          q = 330 + 210 * Math.exp(-(((t - 0.03) / 0.028) ** 2));
        ph += (2 * Math.PI * q) / f;
        let y = 0;
        for (let k = 1; k < 9; k++) y += Math.sin(k * ph) * (Math.exp(-(((k * q - 1150) / 520) ** 2)) + 0.45 * Math.exp(-(((k * q - 2700) / 600) ** 2)) + 0.12 / k); // prettier-ignore
        o[i] = (0.5 * y + 0.06 * a[i]) * Math.min(1, t / 0.007) * Math.exp(-Math.max(0, t - 0.035) * 34);
      }
      return o;
    }
    const
      M = art === 'plumps' ? [[88, 0.8, 26], [141, 0.45, 34], [233, 0.2, 55]] : [[310, 0.6, 48], [644, 0.4, 70], [1130, 0.24, 95], [1720, 0.1, 130]]; // prettier-ignore
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / f;
      for (const [q, v, d] of M) o[i] += v * Math.sin(2 * Math.PI * q * t) * Math.exp(-d * t);
      y += (a[i] - y) * (art === 'plumps' ? 0.12 : 0.4);
      o[i] += y * 0.7 * Math.exp(-(art === 'plumps' ? 70 : 160) * t);
      o[i] *= Math.min(1, t * 900);
    }
    return o;
  }
  function einmal(art, x, y, vol = 0.5, rate = 1) {
    try {
      const r = audio.ready() && audio.raw && audio.raw();
      if (!r) return;
      if (!B[art]) {
        const n = 6600,
          b = r.ctx.createBuffer(1, n, 22050);
        b.getChannelData(0).set(kurz(art, n, 22050));
        B[art] = b;
      }
      audio.at(null, x, y, { vol, rate, ref: 3, buf: B[art] });
    } catch (e) {
      /* silent then */
    }
  }
  function puffer(c, art) {
    if (B[art]) return B[art];
    const f = 22050,
      n = 2 * f,
      b = c.createBuffer(1, n, f);
    b.getChannelData(0).set(rechne(art, n, f));
    return (B[art] = b);
  }
  function lauf(name, art, x, y, vol, rate = 1) {
    try {
      if (!audio.ready()) return;
      if (art === 'wasser') {
        if (!audio.hasLoop(name)) audio.loopAt(name, 'stream', x, y, { vol, ref: 1.4, rate: 1.75 });
        else {
          audio.loopVol(name, vol);
          audio.moveLoop(name, x, y);
        }
        L.set(name, null);
        return;
      }
      let l = L.get(name);
      if (!l) {
        const r = audio.raw && audio.raw();
        if (!r) return;
        const c = r.ctx,
          s = c.createBufferSource(),
          g = c.createGain(),
          p = c.createStereoPanner ? c.createStereoPanner() : null;
        s.buffer = puffer(c, art);
        s.loop = true;
        g.gain.value = 0;
        s.connect(g);
        if (p) {
          g.connect(p);
          p.connect(r.sfx);
        } else g.connect(r.sfx);
        s.start();
        L.set(name, (l = { c, s, g, p }));
      }
      const w = audio.spatial(x, y, 5),
        t = l.c.currentTime;
      l.g.gain.setTargetAtTime(vol * w.vol, t, 0.12);
      l.s.playbackRate.setTargetAtTime(Math.max(0.3, rate), t, 0.09);
      if (l.p) l.p.pan.setTargetAtTime(w.pan, t, 0.1);
    } catch (e) {
      /* silent then */
    }
  }
  function still(name) {
    if (!L.has(name)) return;
    const l = L.get(name);
    L.delete(name);
    try {
      if (!l) return void audio.stopLoop(name, 0.4);
      l.g.gain.setTargetAtTime(0, l.c.currentTime, 0.12);
      l.s.stop(l.c.currentTime + 0.7);
    } catch (e) {
      /* already silent */
    }
  }
  return { lauf, still, einmal, rechne, kurz, L };
})();
window.ROBKLANG = ROBKLANG;
