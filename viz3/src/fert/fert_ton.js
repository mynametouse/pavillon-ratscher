// ===================== natur-fertigung 7: the sound of the router (FTON) =====================
// Computed, not recorded: a spindle sings at the pitch of its teeth, louder and rougher when it cuts; the motors of the axes whine with their speed; the
// extraction roars evenly; a tool change hisses and clacks. Everything goes through the game's effects volume and falls off with the distance.
//   FTON.lauf({ an, rpm, schneiden, last (0 … 1), v (mm/min), sauger, nah (0 … 1) })   every frame while the machine runs
//   FTON.klang('luft' | 'klack' | 'haube' | 'holz' | 'fertig', loud)                      single sounds      FTON.still()
import { audio } from '../audio/audio.js';
export const FTON = (() => {
  let K = null; // the running voices
  const S = { an: false, einzeln: 0, letzter: '' };
  let RAUSCH = null;
  const rausch = ctx => {
    if (RAUSCH && RAUSCH.sampleRate === ctx.sampleRate) return RAUSCH;
    const n = ctx.sampleRate * 2,
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0);
    let a = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      a = a * 0.82 + w * 0.18;
      d[i] = 0.55 * w + 1.1 * a;
    }
    return (RAUSCH = b);
  };
  function bau(q) {
    const { ctx, sfx } = q,
      g = ctx.createGain(),
      osz = (typ, f, v) => {
        const o = ctx.createOscillator(),
          a = ctx.createGain();
        o.type = typ;
        o.frequency.value = f;
        a.gain.value = v;
        o.connect(a);
        o.start();
        return { o, a };
      },
      ger = (f, q0, v, typ = 'bandpass') => {
        const s = ctx.createBufferSource(),
          fi = ctx.createBiquadFilter(),
          a = ctx.createGain();
        s.buffer = rausch(ctx);
        s.loop = true;
        fi.type = typ;
        fi.frequency.value = f;
        fi.Q.value = q0;
        a.gain.value = v;
        s.connect(fi);
        fi.connect(a);
        s.start();
        return { s, fi, a };
      };
    g.gain.value = 0;
    g.connect(sfx);
    // the spindle: turning, teeth, a thin upper voice; the cut: a rough band; the extraction: broad air; the motors: a soft square
    const dreh = osz('triangle', 230, 0),
      zahn = osz('sawtooth', 700, 0),
      ober = osz('sine', 2100, 0),
      schnitt = ger(1700, 0.9, 0),
      tief = ger(260, 1.1, 0),
      luft = ger(720, 0.45, 0),
      motor = osz('square', 180, 0),
      weich = ctx.createBiquadFilter();
    weich.type = 'lowpass';
    weich.frequency.value = 3400;
    for (const x of [dreh, zahn, ober, schnitt, tief, luft, motor]) x.a.connect(weich);
    weich.connect(g);
    return { ctx, g, dreh, zahn, ober, schnitt, tief, luft, motor, drz: 0 };
  }
  function lauf(o) {
    const q = audio.raw();
    if (!q || !q.ctx || q.ctx.state === 'closed') return false;
    if (!o.an && !o.sauger && !K) return false;
    if (!K || K.ctx !== q.ctx) K = bau(q);
    const t = K.ctx.currentTime,
      zu = (p, v, z = 0.08) => p.setTargetAtTime(v, t, z);
    // it takes a second to come up to speed
    K.drz += ((o.an ? o.rpm : 0) - K.drz) * 0.06;
    const f = Math.max(20, K.drz / 60),
      an = Math.min(1, K.drz / 6000),
      l = o.last || 0;
    zu(K.dreh.o.frequency, f * (1 - 0.03 * l));
    zu(K.zahn.o.frequency, Math.min(4000, f * (o.schneiden || 2) * (1 - 0.03 * l)));
    zu(K.ober.o.frequency, Math.min(7000, f * (o.schneiden || 2) * 3));
    zu(K.dreh.a.gain, 0.05 * an);
    zu(K.zahn.a.gain, an * (0.012 + 0.05 * l));
    zu(K.ober.a.gain, an * 0.006);
    zu(K.schnitt.a.gain, 0.34 * l, 0.03);
    zu(K.schnitt.fi.frequency, 1300 + 900 * l);
    zu(K.tief.a.gain, 0.26 * l, 0.04);
    zu(K.luft.a.gain, o.sauger ? 0.16 : 0, 0.3);
    zu(K.motor.o.frequency, 60 + (o.v || 0) * 0.13);
    zu(K.motor.a.gain, o.v ? 0.006 : 0, 0.02);
    zu(K.g.gain, 0.8 * (o.nah ?? 1), 0.12);
    S.an = true;
    return true;
  }
  function still() {
    if (!K) return;
    const { ctx, g } = K,
      alt = K;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => {
      for (const x of [alt.dreh, alt.zahn, alt.ober, alt.motor]) x.o.stop();
      for (const x of [alt.schnitt, alt.tief, alt.luft]) x.s.stop();
      alt.g.disconnect();
    }, 700);
    K = null;
    S.an = false;
  }
  // a short sound: noise and a few tones with their own fall
  const ARTEN = {
    luft: { ger: [[3200, 0.7, 0.3, 0.22]], ton: [] },
    klack: {
      ger: [[2400, 2, 0.4, 0.03]],
      ton: [
        [410, 0.22, 0.05],
        [890, 0.12, 0.035],
      ],
    },
    haube: { ger: [[420, 0.8, 0.4, 0.09]], ton: [[96, 0.4, 0.13]] },
    holz: {
      ger: [[900, 1.2, 0.3, 0.05]],
      ton: [
        [178, 0.36, 0.09],
        [310, 0.16, 0.06],
      ],
    },
    fertig: {
      ger: [],
      ton: [
        [659, 0.12, 0.5],
        [880, 0.1, 0.7],
      ],
    },
  };
  function klang(art, laut = 1) {
    S.einzeln++;
    S.letzter = art;
    const q = audio.raw(),
      A = ARTEN[art];
    if (!q || !q.ctx || !A) return;
    const { ctx, sfx } = q,
      t = ctx.currentTime;
    for (const [f, g0, v, z] of A.ger) {
      const s = ctx.createBufferSource(),
        fi = ctx.createBiquadFilter(),
        a = ctx.createGain();
      s.buffer = rausch(ctx);
      fi.type = 'bandpass';
      fi.frequency.value = f;
      fi.Q.value = g0;
      a.gain.setValueAtTime(v * laut, t);
      a.gain.exponentialRampToValueAtTime(0.0004, t + z * 5);
      s.connect(fi);
      fi.connect(a);
      a.connect(sfx);
      s.start(t, Math.random());
      s.stop(t + z * 5 + 0.05);
    }
    A.ton.forEach(([f, v, z], i) => {
      const o = ctx.createOscillator(),
        a = ctx.createGain(),
        t1 = t + (art === 'fertig' ? i * 0.16 : 0);
      o.type = 'sine';
      o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, t);
      a.gain.setValueAtTime(v * laut, t1);
      a.gain.exponentialRampToValueAtTime(0.0004, t1 + z * 4);
      o.connect(a);
      a.connect(sfx);
      o.start(t1);
      o.stop(t1 + z * 4 + 0.05);
    });
  }
  return { S, lauf, still, klang };
})();
