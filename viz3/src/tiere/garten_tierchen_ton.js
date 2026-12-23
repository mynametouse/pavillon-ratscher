// ===================== natur-tierchen 3: the small animals' sounds, soft and in their place, all synthesised (GTTON) =====================
// No recordings: a few notes each, made of oscillators and filtered noise at the moment they are heard, through the game's effects bus with
// pan, distance and damping (audio/audio.js spatial).  GTTON.play(kind, x, y, vol) → true when something sounded
import { audio } from '../audio/audio.js';
export const GTTON = (() => {
  const S = { played: [], n: 0 };
  let RAU = null;
  const raw = () => {
    try {
      const r = audio.raw && audio.raw();
      return r && r.ctx && r.ctx.state === 'running' ? r : null;
    } catch (e) {
      return null;
    }
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // a note: gliding from f0 to f1 (Hz) over d seconds, starting at t; fm: { f, tiefe } a trembling of the pitch
  function note(c, out, t, d, f0, f1, v, o = {}) {
    const q = c.createOscillator(),
      g = c.createGain();
    q.type = o.art || 'sine';
    q.frequency.setValueAtTime(f0, t);
    if (o.mitte) {
      q.frequency.linearRampToValueAtTime(o.mitte, t + d * 0.4);
      q.frequency.linearRampToValueAtTime(f1, t + d);
    } else q.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    if (o.fm) {
      const m = c.createOscillator(),
        mg = c.createGain();
      m.frequency.value = o.fm.f;
      mg.gain.value = o.fm.tiefe;
      m.connect(mg);
      mg.connect(q.frequency);
      m.start(t);
      m.stop(t + d + 0.02);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.an || Math.min(0.012, d * 0.3)));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    q.connect(g);
    g.connect(out);
    q.start(t);
    q.stop(t + d + 0.03);
  }
  // a breath of noise through a band: f (Hz), its width q
  function hauch(c, out, t, d, f, q, v, an = 0.3) {
    if (!RAU) {
      RAU = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const a = RAU.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = RAU;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + d * an);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    s.connect(b);
    b.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.8, d + 0.05);
  }
  // [reference distance (m), loudness, how it is made]
  const T = {
    // the blackbird's scolding as it flies off
    zetern: [
      9,
      0.2,
      (c, o, t) => {
        for (let i = 0; i < 9; i++)
          note(c, o, t + i * (0.075 + 0.004 * i), 0.055, 3300 + rnd(-200, 500), 2300, 0.7, { art: 'triangle' });
      },
    ],
    // the robin's hard little ticks
    tick: [
      6,
      0.14,
      (c, o, t) => {
        const n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) note(c, o, t + i * rnd(0.09, 0.16), 0.018, 5200, 3400, 0.8, { art: 'triangle' });
      },
    ],
    meise: [
      8,
      0.12,
      (c, o, t) => {
        for (let i = 0; i < 2; i++) note(c, o, t + i * 0.13, 0.09, 6300, 6100, 0.5);
        for (let i = 0; i < 3; i++)
          note(c, o, t + 0.3 + i * 0.12, 0.1, 3900, 3700, 0.4, { fm: { f: 120, tiefe: 500 } });
      },
    ],
    tschilp: [
      8,
      0.13,
      (c, o, t) => {
        const f = rnd(0.9, 1.12);
        note(c, o, t, 0.11, 3000 * f, 3300 * f, 0.7, { mitte: 4700 * f, art: 'triangle' });
      },
    ],
    zilipp: [
      10,
      0.13,
      (c, o, t) => {
        note(c, o, t, 0.06, 4300, 5200, 0.6);
        note(c, o, t + 0.1, 0.09, 5400, 4100, 0.7);
      },
    ],
    zrit: [10, 0.12, (c, o, t) => note(c, o, t, 0.13, 4700, 4300, 0.6, { fm: { f: 95, tiefe: 900 } })],
    pfiff: [
      16,
      0.17,
      (c, o, t) => {
        note(c, o, t, 0.17, 7000, 7700, 0.6);
        note(c, o, t + 0.3, 0.15, 6900, 7600, 0.45);
      },
    ],
    keckern: [
      8,
      0.12,
      (c, o, t) => {
        const n = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          note(c, o, t + i * 0.17, 0.05, 1500, 900, 0.6, { art: 'square' });
          hauch(c, o, t + i * 0.17, 0.05, 2600, 2, 0.5, 0.1);
        }
      },
    ],
    // snuffling: short breaths, in and out
    schnauf: [
      3,
      0.3,
      (c, o, t) => {
        const n = 4 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++)
          hauch(c, o, t + i * 0.19 + rnd(0, 0.03), 0.12, i % 2 ? 900 : 1500, 2.4, i % 2 ? 0.7 : 0.45);
      },
    ],
    fauch: [3, 0.3, (c, o, t) => hauch(c, o, t, 0.35, 1900, 1.2, 0.8, 0.15)],
    raschel: [
      3.5,
      0.2,
      (c, o, t) => {
        for (let i = 0; i < 6; i++)
          hauch(c, o, t + i * rnd(0.05, 0.1), rnd(0.03, 0.08), rnd(3000, 6500), 1.4, rnd(0.2, 0.6), 0.2);
      },
    ],
    // a frog goes in: the drop's note and the splash
    plumps: [
      6,
      0.35,
      (c, o, t) => {
        note(c, o, t, 0.12, 330, 760, 0.8);
        hauch(c, o, t, 0.16, 1500, 0.8, 0.5, 0.05);
        note(c, o, t + 0.16, 0.05, 900, 1500, 0.25);
      },
    ],
    tropf: [4, 0.16, (c, o, t) => note(c, o, t, 0.07, 700, 1500, 0.6)],
    // the edible frog's croak: a train of pulses
    quak: [
      14,
      0.16,
      (c, o, t) => {
        const f = rnd(0.92, 1.1);
        for (let i = 0; i < 13; i++)
          note(c, o, t + i * 0.036, 0.03, 1250 * f, 950 * f, 0.25 + 0.5 * Math.sin((i / 12) * Math.PI), {
            art: 'sawtooth',
          });
      },
    ],
    // the common frog in March: a soft growl
    knurr: [
      6,
      0.2,
      (c, o, t) => {
        for (let i = 0; i < 16; i++)
          note(c, o, t + i * 0.048, 0.04, 420, 330, 0.5 * Math.sin((i / 15) * Math.PI) + 0.05, { art: 'triangle' });
      },
    ],
    miau: [
      7,
      0.13,
      (c, o, t) => {
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 1.6;
        f.frequency.setValueAtTime(900, t);
        f.frequency.linearRampToValueAtTime(1900, t + 0.22);
        f.frequency.linearRampToValueAtTime(800, t + 0.62);
        f.connect(o);
        note(c, f, t, 0.65, 480, 400, 0.9, { art: 'sawtooth', mitte: 690, an: 0.09 });
      },
    ],
  };
  function play(kind, x, y, vol = 1) {
    S.played.push(kind);
    if (S.played.length > 40) S.played.shift();
    const E = T[kind],
      r = raw();
    if (!E || !r) return false;
    const sp = audio.spatial(x, y, E[0]),
      v = E[1] * vol * sp.vol;
    if (v < 0.0025) return false;
    try {
      const c = r.ctx,
        g = c.createGain(),
        lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = sp.lp;
      g.gain.value = v;
      lp.connect(g);
      let out = g;
      if (c.createStereoPanner) {
        out = c.createStereoPanner();
        out.pan.value = Math.max(-1, Math.min(1, sp.pan));
        g.connect(out);
      }
      out.connect(r.sfx);
      E[2](c, lp, c.currentTime + 0.01);
      setTimeout(() => out.disconnect(), 2500);
      S.n++;
      return true;
    } catch (e) {
      return false;
    }
  }
  S.play = play;
  S.arten = Object.keys(T);
  return S;
})();
window.GTTON = GTTON;
