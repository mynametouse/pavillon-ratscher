// ===================== natur-fertigung 7: the sound of the router (FTON) =====================
// Computed, not recorded: the router's motor sings with its fan and its brushes, at the pitch of its teeth when it cuts, comes up and runs out as the program
// says; the motors of the axes whine with their speed; the extraction roars evenly, the compressor fills its tank now and then; a change of tools hisses and
// clacks. Everything goes through the game's effects volume and falls off with the distance.
//   FTON.lauf({ an, rpm, schneiden, last (0 … 1), v (mm/min), sauger, pumpe, nah (0 … 1), agg })   every frame while the machine runs; agg: the petrol generator, how near (0 … 1)
//   FTON.klang(kind, loud)    single sounds: luft zisch klack tick ratsche ablass taste holz fertig          FTON.still()
import { audio } from '../audio/audio.js';
export const FTON = (() => {
  let K = null; // the running voices
  const S = { an: false, einzeln: 0, letzter: '', agg: 0 };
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
      // the fan and the brushes of the motor, the compressor: a low hum and its strokes
      rauh = ger(2400, 1.4, 0),
      pumpe = osz('sawtooth', 49, 0),
      stoss = ger(170, 1.3, 0),
      hub = ctx.createOscillator(),
      hubA = ctx.createGain(),
      weich = ctx.createBiquadFilter();
    weich.type = 'lowpass';
    weich.frequency.value = 3400;
    hub.frequency.value = 12.2;
    hubA.gain.value = 0;
    hub.connect(hubA);
    hubA.connect(stoss.a.gain);
    hub.start();
    for (const x of [dreh, zahn, ober, schnitt, tief, luft, motor, rauh, pumpe, stoss]) x.a.connect(weich);
    weich.connect(g);
    // V34: the generator outside: one cylinder, four strokes, 3000 turns a minute – 25 beats a second out of its silencer, the fan over them. It has a way of its own to the ear
    const agg = {
      g: ctx.createGain(),
      tief: ctx.createBiquadFilter(),
      takt: osz('sawtooth', 25, 0.3),
      zwei: osz('square', 50, 0.07),
      puff: ger(150, 1.2, 0.5),
      wind: ger(900, 0.5, 0.06),
      hub: ctx.createOscillator(),
      hubA: ctx.createGain(),
    };
    agg.g.gain.value = 0;
    agg.tief.type = 'lowpass';
    agg.tief.frequency.value = 620;
    agg.hub.type = 'sawtooth';
    agg.hub.frequency.value = 25;
    agg.hubA.gain.value = 0.45;
    agg.hub.connect(agg.hubA);
    agg.hubA.connect(agg.puff.a.gain);
    agg.hub.start();
    for (const x of [agg.takt, agg.zwei, agg.puff, agg.wind]) x.a.connect(agg.tief);
    agg.tief.connect(agg.g);
    agg.g.connect(sfx);
    return { ctx, g, dreh, zahn, ober, schnitt, tief, luft, motor, rauh, pumpe, stoss, hub, hubA, agg, drz: 0 };
  }
  function lauf(o) {
    const q = audio.raw();
    if (!q || !q.ctx || q.ctx.state === 'closed') return false;
    if (!o.an && !o.sauger && !o.pumpe && !o.agg && !K) return false;
    if (!K || K.ctx !== q.ctx) K = bau(q);
    const t = K.ctx.currentTime,
      zu = (p, v, z = 0.08) => p.setTargetAtTime(v, t, z);
    // (the program knows how the motor comes up and runs out; here only no steps)
    K.drz += ((o.rpm || 0) - K.drz) * 0.35;
    const f = Math.max(20, K.drz / 60),
      an = Math.min(1, K.drz / 6000),
      l = o.last || 0;
    zu(K.dreh.o.frequency, f * (1 - 0.03 * l));
    zu(K.zahn.o.frequency, Math.min(4000, f * (o.schneiden || 2) * (1 - 0.03 * l)));
    zu(K.ober.o.frequency, Math.min(7000, f * 9)); // nine blades of its fan
    zu(K.rauh.fi.frequency, Math.min(5200, 500 + f * 8.5));
    zu(K.rauh.a.gain, 0.05 * an * an + 0.03 * l);
    zu(K.dreh.a.gain, 0.05 * an);
    zu(K.zahn.a.gain, an * (0.012 + 0.05 * l));
    zu(K.ober.a.gain, an * 0.006);
    zu(K.schnitt.a.gain, 0.34 * l, 0.03);
    zu(K.schnitt.fi.frequency, 1300 + 900 * l);
    zu(K.tief.a.gain, 0.26 * l, 0.04);
    zu(K.luft.a.gain, o.sauger ? 0.16 : 0, 0.3);
    zu(K.motor.o.frequency, 60 + (o.v || 0) * 0.13);
    zu(K.motor.a.gain, o.v ? 0.006 : 0, 0.02);
    zu(K.pumpe.a.gain, o.pumpe ? 0.018 : 0, 0.25); // (a quiet one)
    zu(K.stoss.a.gain, o.pumpe ? 0.075 : 0, 0.25);
    zu(K.hubA.gain, o.pumpe ? 0.06 : 0, 0.25);
    zu(K.g.gain, 0.8 * (o.nah ?? 1), 0.12);
    // (it goes down a little when a machine bites)
    const T = 25 * (1 - 0.035 * l);
    for (const x of [K.agg.takt.o, K.agg.hub]) zu(x.frequency, T, 0.15);
    zu(K.agg.zwei.o.frequency, 2 * T, 0.15);
    zu(K.agg.g.gain, 0.3 * (o.agg || 0) * (1 + 0.25 * l), 0.25);
    S.agg = o.agg || 0;
    S.an = true;
    return true;
  }
  function still() {
    if (!K) return;
    const { ctx, g } = K,
      alt = K;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    K.agg.g.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
    setTimeout(() => {
      for (const x of [alt.dreh, alt.zahn, alt.ober, alt.motor, alt.pumpe, alt.agg.takt, alt.agg.zwei]) x.o.stop();
      for (const x of [alt.schnitt, alt.tief, alt.luft, alt.rauh, alt.stoss, alt.agg.puff, alt.agg.wind]) x.s.stop();
      alt.hub.stop();
      alt.agg.hub.stop();
      alt.g.disconnect();
      alt.agg.g.disconnect();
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
    // the changer opens: a short sharp hiss; the shoe touches down, the tip on the sensor; a clamp's screw; the tank's valve; a key
    zisch: {
      ger: [
        [4300, 0.6, 0.34, 0.1],
        [1500, 0.8, 0.12, 0.05],
      ],
      ton: [],
    },
    tick: { ger: [[3600, 3, 0.16, 0.008]], ton: [[1650, 0.05, 0.03]] },
    ratsche: { ger: [[1900, 2.4, 0.26, 0.012]], ton: [[620, 0.08, 0.02]], mal: 7, takt: 0.11 },
    ablass: { ger: [[2600, 0.5, 0.22, 0.32]], ton: [] },
    taste: { ger: [[2300, 1.8, 0.16, 0.009]], ton: [[260, 0.05, 0.02]] },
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
    for (let i = 0; i < (A.mal || 1); i++)
      einmal(q, A, art, laut * (1 - 0.04 * i), q.ctx.currentTime + i * (A.takt || 0));
  }
  function einmal({ ctx, sfx }, A, art, laut, t) {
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
