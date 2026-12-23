// ===================== natur-insekten: how the small ones sound (INSTON) =====================
// Falko, 22.12.2026: „… vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken“. No recordings: a wing beat is a tone with many
// overtones, so it is made here – a honey bee 230 times a second, a bumblebee 160, a fly 190 and nervous, a gnat 500 and thin. Each of the
// nearest five has a voice of its own: how loud by how far it is from the ear (a bee is hardly heard beyond three metres), from the side
// where it flies, higher when it comes and lower when it goes (Doppler), higher when it lands, turns or climbs (insekten_rein.js: ton);
// silent while it sits. Over a bed in full bloom on a warm day the many further ones make one soft hum; from the meadow in high summer the
// grasshoppers. Everything goes through the surroundings' bus of audio/audio.js: its slider, the sound switch and the walls of a house (muffled
// indoors) hold for it. Without a running sound nothing is made and nothing is worked out.
//   INSTON.schritt(dt, insects, L, zieht)   each frame; L: the moment (insekten.js lage), zieht: how rich the flowers are for bees round one
//   (the overtones by kind, the loudness by distance and the Doppler shift are pure: INSREIN.WELLEN, .laut(d), .doppler(v))
//   INSTON.stand()                          { an, stimmen, summen, zirpen, gebaut }
import { cam } from '../core/head.js';
import { audio } from '../audio/audio.js';
import { INSREIN } from './insekten_rein.js';
export const INSTON = (() => {
  const S = {
    stimmen: [],
    summ: null,
    summBau: null,
    zirp: [],
    zirpT: 4,
    t: 0,
    gebaut: 0,
    an: false,
    summLaut: 0,
    zirpen: 0,
    max: 0,
  };
  const MAX = 5,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // (how strong the overtones are, how loud by the distance, how much higher when it comes: pure – insekten_rein.js)
  const { WELLEN, laut, doppler } = INSREIN;

  const roh = () => {
    if (!audio.ready || !audio.ready()) return null;
    const r = audio.raw && audio.raw();
    return r && r.ctx && r.ctx.state === 'running' ? r : null;
  };
  const PW = {};
  function welle(ctx, art) {
    const k = WELLEN[art] ? art : 'biene';
    if (PW[k] && PW[k].ctx === ctx) return PW[k].w;
    const o = WELLEN[k].o,
      re = new Float32Array(o.length + 1),
      im = new Float32Array(o.length + 1);
    // (each overtone starts at its own place, else the wave would be one hard click a beat)
    o.forEach((v, i) => {
      const p = i * i * 0.9 + i * 1.7;
      re[i + 1] = v * Math.cos(p);
      im[i + 1] = v * Math.sin(p);
    });
    const w = ctx.createPeriodicWave(re, im);
    PW[k] = { ctx, w };
    return w;
  }
  // ---------------- a voice: two tones a hair apart (four wings), a soft roof over the treble, its side ----------------
  function stimme(r, a) {
    const c = r.ctx,
      t = c.currentTime,
      g = c.createGain(),
      lp = c.createBiquadFilter(),
      pn = c.createStereoPanner ? c.createStereoPanner() : null,
      o1 = c.createOscillator(),
      o2 = c.createOscillator(),
      g2 = c.createGain(),
      w = welle(c, a.id);
    o1.setPeriodicWave(w);
    o2.setPeriodicWave(w);
    g2.gain.value = 0.55;
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    lp.Q.value = 0.4;
    g.gain.value = 0;
    o1.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    if (pn) {
      g.connect(pn);
      pn.connect(r.amb);
    } else g.connect(r.amb);
    const f = grund(a);
    o1.frequency.value = f;
    o2.frequency.value = f * 1.009;
    o1.start(t);
    o2.start(t);
    return { a, g, lp, pn, o1, o2, wo: 0, still: 0, art: a.id, seite: 0 };
  }
  function stop(v, r) {
    try {
      const t = r ? r.ctx.currentTime : 0;
      v.g.gain.setTargetAtTime(0, t, 0.03);
      v.o1.stop(t + 0.25);
      v.o2.stop(t + 0.25);
    } catch (e) {}
  }
  const grund = a => {
    const A = INSREIN.ARTEN[a.id];
    // (small ones beat faster)
    return ((A && A.hz) || 220) * (1 - (a.gr - 1) * 0.7) * (0.95 + a.muster * 0.1);
  };
  const ohr = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0 };
  function hoere() {
    const e = cam.matrixWorld.elements;
    ohr.x = cam.position.x;
    ohr.y = -cam.position.z;
    ohr.z = cam.position.y;
    ohr.rx = e[0];
    ohr.ry = -e[2];
    ohr.rz = e[1];
  }
  let upd = 0;
  function stimmen(r, dt, L) {
    // the loudest first; who has a voice keeps it a little longer than somebody new would get one
    const K = [];
    for (const a of L) {
      const dx = a.x - ohr.x,
        dy = a.y - ohr.y,
        dz = a.z - ohr.z,
        d = Math.hypot(dx, dy, dz);
      if (d > 5 || !WELLEN[a.id]) continue;
      const v = laut(d) * WELLEN[a.id].laut * a.laut;
      K.push({ a, v, d, w: v * (a.stimme ? 1.5 : 1), dx, dy, dz });
    }
    K.sort((p, q) => q.w - p.w);
    const oben = K.slice(0, MAX),
      set = new Set(oben.filter(k => k.v > 0.0012 || k.a.stimme).map(k => k.a));
    for (let i = S.stimmen.length - 1; i >= 0; i--) {
      const v = S.stimmen[i],
        drin = set.has(v.a) && v.a.laut > 0.02 && !v.a.weg;
      v.still = drin ? 0 : v.still + dt;
      if (v.still > 0.5) {
        stop(v, r);
        v.a.stimme = null;
        S.stimmen.splice(i, 1);
      }
    }
    for (const k of oben) {
      if (k.a.stimme || k.v < 0.0016 || S.stimmen.length >= MAX) continue;
      k.a.stimme = stimme(r, k.a);
      S.stimmen.push(k.a.stimme);
    }
    // (thirty times a second is enough for the ear)
    if ((upd += dt) < 0.03) return;
    const h = upd,
      t = r.ctx.currentTime;
    upd = 0;
    for (const v of S.stimmen) {
      const a = v.a,
        W = WELLEN[v.art],
        k = K.find(q => q.a === a),
        d = k ? k.d : 9,
        q = Math.max(0.05, d),
        // towards the ear: positive
        vr = k ? -(a.vx * k.dx + a.vy * k.dy + a.vz * k.dz) / q : 0,
        pan = k ? ((k.dx * ohr.rx + k.dy * ohr.ry + k.dz * ohr.rz) / q) * Math.min(1, 0.35 + d * 0.6) : v.seite;
      // the tone is never quite steady
      v.wo += -v.wo * Math.min(1, h * W.takt) + (Math.random() - 0.5) * W.zittern * Math.sqrt(h * W.takt) * 3;
      v.seite = pan;
      const f = grund(a) * a.ton * doppler(vr) * (1 + v.wo),
        ziel = k && v.still === 0 ? k.v * (0.86 + Math.random() * 0.28) : 0;
      v.o1.frequency.setTargetAtTime(f, t, 0.03);
      v.o2.frequency.setTargetAtTime(f * (1.007 + v.wo * 0.3), t, 0.03);
      v.g.gain.setTargetAtTime(ziel, t, ziel ? 0.035 : 0.05);
      // near the ear one hears the sharp edge of it, further off only the hum
      v.lp.frequency.setTargetAtTime(clamp(5200 / (0.6 + d), 900, 6500), t, 0.05);
      if (v.pn) v.pn.pan.setTargetAtTime(clamp(pan, -0.95, 0.95), t, 0.04);
      S.max = Math.max(S.max, ziel);
    }
  }
  // ---------------- the hum over a bed in bloom: many bees one cannot tell apart ----------------
  // eight seconds in stereo that close on themselves, made bee by bee, a few milliseconds a frame, on the first warm bed
  function summenBau(r) {
    const c = r.ctx,
      sr = Math.min(c.sampleRate, 24000),
      n = Math.floor(sr * 8);
    if (!S.summBau) {
      const T = new Float32Array(1024),
        o = WELLEN.biene.o;
      for (let i = 0; i < 1024; i++)
        for (let k = 0; k < 7; k++) T[i] += o[k] * Math.sin(((k + 1) * i * 2 * Math.PI) / 1024 + k * k * 0.9 + k * 1.7);
      S.summBau = { b: c.createBuffer(2, n, sr), k: 0, T };
    }
    const Q = S.summBau,
      L = Q.b.getChannelData(0),
      Rr = Q.b.getChannelData(1),
      k = Q.k++;
    if (k < 13) {
      // one bee: it hums a while, stops at a blossom, hums on
      const f0 = (k % 5 === 4 ? 158 : 216) + ((k * 37) % 41),
        p = ((k * 61) % 100) / 100,
        gl = Math.cos((p * Math.PI) / 2),
        gr = Math.sin((p * Math.PI) / 2);
      let ph = (k * 311) % 1024,
        w = 0,
        an = 0,
        ziel = 0,
        bis = 0,
        x = 1234 + k * 977;
      const z = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
      for (let i = 0; i < n; i++) {
        if (i >= bis) {
          bis = i + Math.floor(sr * (0.5 + z() * 1.9));
          ziel = z() < 0.62 ? 0.4 + z() * 0.6 : 0;
        }
        if (i % 64 === 0) w += -w * 0.02 + (z() - 0.5) * 0.004;
        an += (ziel - an) * 0.0004;
        ph += (f0 * (1 + w) * 1024) / sr;
        if (ph >= 1024) ph -= 1024;
        // (the two ends of the loop meet in silence of this bee, each at another moment)
        const m = ((i / n + k / 13) % 1) * 2 - 1,
          v = Q.T[ph | 0] * an * (1 - m * m * m * m * m * m) * 0.05;
        L[i] += v * gl;
        Rr[i] += v * gr;
      }
      return false;
    }
    S.summBuf = Q.b;
    S.summBau = null;
    S.gebaut++;
    return true;
  }
  function summen(r, L, zieht) {
    const k = L ? INSREIN.aktiv('biene', L) * clamp((zieht - 24) / 110, 0, 1) : 0,
      ziel = k * 0.16;
    if (ziel <= 0.002 && !S.summ) return;
    if (!S.summBuf) return void summenBau(r);
    const t = r.ctx.currentTime;
    if (!S.summ) {
      const s = r.ctx.createBufferSource(),
        g = r.ctx.createGain(),
        f = r.ctx.createBiquadFilter();
      s.buffer = S.summBuf;
      s.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 1100;
      g.gain.value = 0;
      s.connect(f);
      f.connect(g);
      g.connect(r.amb);
      s.start(t, Math.random() * 7);
      S.summ = { s, g };
    }
    if (Math.abs(ziel - S.summLaut) > 0.002 || (ziel <= 0.002 && S.summLaut)) {
      S.summLaut = ziel;
      S.summ.g.gain.setTargetAtTime(ziel, t, 1.2);
      if (ziel <= 0.002) {
        try {
          S.summ.s.stop(t + 6);
        } catch (e) {}
        S.summ = null;
        S.summLaut = 0;
      }
    }
  }
  // ---------------- grasshoppers of the meadow by day, from July on (the crickets of the night are in audio/audio.js) ----------------
  function zirpBuf(r, i) {
    if (S.zirp[i]) return S.zirp[i];
    const c = r.ctx,
      sr = c.sampleRate,
      verse = 6 + i * 2,
      gap = 0.12 + i * 0.045,
      n = Math.floor(sr * (verse * gap + 0.1)),
      b = c.createBuffer(1, n, sr),
      d = b.getChannelData(0);
    // each verse a few strokes of the leg over the wing: rushing, high, growing louder through the song
    let h1 = 0,
      h2 = 0;
    for (let k = 0; k < n; k++) {
      const t = k / sr,
        v = Math.floor(t / gap),
        u = t - v * gap,
        l = gap * 0.62;
      const x = Math.random() * 2 - 1;
      // (twice what is left after taking the low away)
      h1 += (x - h1) * 0.55;
      const y = x - h1;
      h2 += (y - h2) * 0.5;
      const w = y - h2;
      if (v >= verse || u > l) continue;
      const strich = Math.pow(Math.abs(Math.sin((u / l) * Math.PI * (3 + i))), 1.6);
      d[k] = w * strich * Math.sin((u / l) * Math.PI) * (0.35 + (0.65 * v) / verse) * 0.8;
    }
    S.gebaut++;
    return (S.zirp[i] = b);
  }
  function zirpen(r, dt, L) {
    S.zirpT -= dt;
    if (S.zirpT > 0) return;
    // from the end of June to the middle of October, warm and dry, the sun up
    const k = L
      ? INSREIN.trapez(L.doy, 172, 192, 262, 288) *
        INSREIN.sst(15, 21, L.T) *
        INSREIN.sst(2, 9, L.el) *
        (1 - INSREIN.sst(0.02, 0.2, L.regen || 0))
      : 0;
    if (k < 0.05 || !S.wiese) {
      S.zirpT = 3;
      return;
    }
    S.zirpT = (1.3 + Math.random() * 4.5) / k;
    const o = S.wiese();
    if (!o) return;
    const c = r.ctx,
      s = c.createBufferSource(),
      g = c.createGain(),
      dx = o[0] - ohr.x,
      dy = o[1] - ohr.y,
      d = Math.max(1, Math.hypot(dx, dy)),
      p = c.createStereoPanner ? c.createStereoPanner() : null;
    s.buffer = zirpBuf(r, Math.floor(Math.random() * 3));
    s.playbackRate.value = 0.92 + Math.random() * 0.16;
    g.gain.value = (0.1 * k) / (1 + (d / 5) * (d / 5));
    s.connect(g);
    if (p) {
      p.pan.value = clamp((dx * ohr.rx + dy * ohr.ry) / d, -0.9, 0.9);
      g.connect(p);
      p.connect(r.amb);
    } else g.connect(r.amb);
    s.start(c.currentTime + 0.02);
    S.zirpen++;
  }
  function schritt(dt, tiere, L, zieht) {
    const r = roh();
    S.an = !!r;
    if (!r) {
      // (the sound was switched off: let everything go)
      if (S.stimmen.length || S.summ) {
        for (const v of S.stimmen) {
          stop(v, null);
          v.a.stimme = null;
        }
        S.stimmen.length = 0;
        if (S.summ)
          try {
            S.summ.s.stop();
          } catch (e) {}
        S.summ = null;
        S.summLaut = 0;
      }
      return;
    }
    if (!tiere.length && !S.stimmen.length && !S.summ && !L) return;
    S.t += dt;
    hoere();
    stimmen(r, dt, tiere);
    summen(r, L, zieht);
    zirpen(r, dt, L);
  }
  return {
    S,
    schritt,
    stand: () => ({
      an: S.an,
      stimmen: S.stimmen.length,
      arten: S.stimmen.map(v => v.art),
      summen: +S.summLaut.toFixed(3),
      zirpen: S.zirpen,
      gebaut: S.gebaut,
      max: +S.max.toFixed(4),
    }),
  };
})();
if (typeof window !== 'undefined') window.INSTON = INSTON;
