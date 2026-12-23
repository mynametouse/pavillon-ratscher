// ===================== natur-stimmung: what the rain falls on – tin, wood, leaves, water (STIMKLANG) =====================
// The weather has the sound of the rain as such (wetter/wx_ton.js, recordings). In the garden it is heard on what stands near: bright and
// ringing on the tin garage and the carport's sheet, duller on wooden and felt roofs, a soft rustle in the crowns, round drops in the
// brook; and after the rain single drops from the eaves. Four short loops worked out once (noise and small damped tones, no recordings),
// their loudness and side by the nearest of each kind, five times a second, only while it rains. The first rain in the garden mode
// builds them; dry, nothing of it runs (the sources are stopped).
import { audio } from '../audio/audio.js';
import { KLANG } from '../audio/klang.js'; // natur-klang
import { KERN } from '../core/kern.js';
import { STREAM } from '../garden/stream_geo.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { P } from '../game/walkable.js';
import { WETTER } from '../wetter/wetter.js';
import { STIMMUNG } from './stimmung.js';
import { STIMDINGE } from './stimmung_dinge.js';
export const STIMKLANG = (() => {
  // how loud each kind is at its nearest, how far it carries (m)
  const ART = {
    blech: { v: 0.3, ref: 4.5 },
    holz: { v: 0.26, ref: 4 },
    laub: { v: 0.17, ref: 6 },
    wasser: { v: 0.3, ref: 4 },
  };
  const S = { an: false, pegel: { blech: 0, holz: 0, laub: 0, wasser: 0 }, acc: 0, N: null, tropf: 0 };
  // one loop: many small events in 3 s, wrapped round its end (no seam)
  function schleife(ctx, art) {
    const sr = ctx.sampleRate,
      n = Math.floor(sr * 3),
      b = ctx.createBuffer(1, n, sr),
      d = b.getChannelData(0),
      R = Math.random;
    const ton = (anz, f0, f1, dauer, rausch, steigt = 0) => {
      for (let k = 0; k < anz; k++) {
        const s = Math.floor(R() * n),
          f = f0 * Math.pow(f1 / f0, R()),
          a = 0.2 + 0.8 * R() * R(),
          len = Math.floor(sr * dauer * 6);
        let ph = R() * 6.28;
        for (let i = 0; i < len; i++) {
          const t = i / sr,
            e = Math.exp(-t / dauer) * Math.min(1, i / 12);
          ph += (6.2832 * f * (1 + steigt * t * 18)) / sr;
          d[(s + i) % n] += a * e * ((1 - rausch) * Math.sin(ph) + rausch * (R() * 2 - 1));
        }
      }
    };
    if (art === 'blech') {
      ton(260, 1500, 5200, 0.007, 0.35);
      ton(70, 420, 1100, 0.03, 0.05);
    } else if (art === 'holz') ton(240, 190, 640, 0.012, 0.35);
    else if (art === 'laub') ton(620, 3000, 7000, 0.0035, 0.95);
    else ton(120, 620, 1900, 0.016, 0.02, 1);
    let mx = 0.001;
    for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] *= 0.8 / mx;
    return b;
  }
  function bauen(A) {
    const N = { ctx: A.ctx, buf: {}, q: {} };
    for (const k of Object.keys(ART)) N.buf[k] = schleife(A.ctx, k);
    return N;
  }
  function laufen(A, an) {
    const N = S.N;
    for (const k of Object.keys(ART)) {
      if (an && !N.q[k]) {
        const s = A.ctx.createBufferSource(),
          g = A.ctx.createGain(),
          p = A.ctx.createStereoPanner ? A.ctx.createStereoPanner() : null;
        s.buffer = N.buf[k];
        s.loop = true;
        g.gain.value = 0;
        s.connect(g);
        if (p) {
          g.connect(p);
          p.connect(A.amb);
        } else g.connect(A.amb);
        s.start(0, Math.random() * 2.5);
        N.q[k] = { s, g, p };
      } else if (!an && N.q[k]) {
        try {
          N.q[k].s.stop();
        } catch (e) {}
        N.q[k].g.disconnect();
        N.q[k] = null;
      }
    }
  }
  // the nearest of each kind to the listener: [x, y] or null
  function naechste(x, y) {
    const st = GPLAN.site() || {},
      D = { blech: null, holz: null, laub: null, wasser: null },
      nimm = (k, px, py, r = 0) => {
        const d = Math.max(0, Math.hypot(px - x, py - y) - r);
        if (!D[k] || d < D[k][2]) D[k] = [px, py, d];
      };
    for (const b of st.buildings || []) {
      if (!b.foot || !b.foot.length) continue;
      const c = b.foot.reduce((q, p) => [q[0] + p[0] / b.foot.length, q[1] + p[1] / b.foot.length], [0, 0]),
        r = Math.hypot(b.foot[0][0] - c[0], b.foot[0][1] - c[1]) * 0.75;
      nimm(/garage|carport|gew/i.test((b.key || '') + b.name) ? 'blech' : 'holz', c[0], c[1], r);
    }
    for (const l of GB3D.LIVE.values())
      if (l.B && l.B.innen && l.it)
        nimm(/blech|well/.test(JSON.stringify(l.it.o || {})) ? 'blech' : 'holz', l.it.x, l.it.y, 1.6);
    for (const b of st.trees || []) nimm('laub', b.x ?? b[0], b.y ?? b[1], b.r || 1.5);
    for (let t = STREAM.TB - 34; t < STREAM.TB + 34; t += 4) {
      const p = STREAM.wpt(t, STREAM.cOff(t));
      nimm('wasser', p[0], p[1], 2);
    }
    return D;
  }
  // one drop from the eaves: a small round plink
  function plink(A) {
    const c = A.ctx,
      t = c.currentTime + 0.01,
      o = c.createOscillator(),
      g = c.createGain(),
      f = 900 + Math.random() * 1400;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.05);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.02 + 0.03 * Math.random(), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g);
    g.connect(A.sfx);
    o.start(t);
    o.stop(t + 0.09);
  }
  function takt(dt) {
    if ((S.acc += dt) < 0.2) return;
    const vt = S.acc;
    S.acc = 0;
    const rain = WETTER.S.cur.rain,
      // (natur-klang makes the rain on every roof, in the leaves and from the eaves by what they are: then this one is silent)
      an = STIMMUNG.aktiv() && rain > 0.05 && !KLANG.voegelHier(),
      A = audio.raw && audio.raw(),
      hoert = !!(A && A.ctx.state === 'running');
    if (an) {
      const walk = P.mode === 'walk',
        x = walk ? P.x : P.tgt[0],
        y = walk ? P.y : P.tgt[1],
        innen = !!(audio.inside && audio.inside()),
        D = naechste(x, y),
        stark = Math.min(1, 0.3 + 0.28 * Math.log2(1 + rain)) * (walk ? 1 : 0.35);
      for (const [k, q] of Object.entries(ART)) {
        const d = D[k] ? D[k][2] : 99;
        S.pegel[k] = (stark * q.v * (innen ? 0.3 : 1)) / (1 + (d / q.ref) * (d / q.ref));
      }
      if (hoert) {
        if (!S.N) S.N = bauen(A);
        if (!S.an) laufen(A, true);
        S.an = true;
        for (const k of Object.keys(ART)) {
          const q = S.N.q[k];
          if (!q) continue;
          q.g.gain.setTargetAtTime(S.pegel[k], A.ctx.currentTime, 0.4);
          if (q.p && D[k])
            q.p.pan.setTargetAtTime(
              Math.max(-0.8, Math.min(0.8, audio.spatial(D[k][0], D[k][1]).pan)),
              A.ctx.currentTime,
              0.3
            );
        }
      }
    } else {
      for (const k of Object.keys(ART)) S.pegel[k] = 0;
      if (S.an) {
        S.an = false;
        if (A) laufen(A, false);
      }
      // after the rain: a drop now and then near the eaves
      if (hoert && STIMDINGE.S.nahT && STIMMUNG.aktiv() && !KLANG.voegelHier() && Math.random() < vt * 2.4) {
        plink(A);
        S.tropf++;
      }
    }
  }
  KERN.tick(takt, 'render/stimmung_klang');
  return { S, naechste };
})();
window.STIMKLANG = STIMKLANG;
