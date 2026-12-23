// ===================== natur-insekten: crickets, bush-crickets and grasshoppers, heard and – by who sits still – seen (INSSANG) =====================
// Falko, 23.12.2026: „alles was sozusagen gemütlich macht … ein Gefühl dafür zu bekommen, wie es ist … Zeit in dem Garten zu verbringen … ob jetzt bei
// Tag oder Nacht“. A summer night is heard before it is seen: a cricket here, one over there, further off many. This part gives each its place in
// the grass and in the hedges round one (by the vegetation's own map; the same place every evening), lets it sing in its season, at its hours and
// temperature, from its side and as loud as it is far – and fall silent as soon as somebody walks up to it (tiere/insekten_sang_rein.js knows who, when,
// where, how it sounds and how shy it is). While this part sings, the three plain crickets of audio/audio.js are quiet (INSSANG.da()).
// Nothing is made before the first evening near the garden; the waves are woven a millisecond a frame; at most seven singers sound at once; without a
// running sound nothing is worked out.
//   INSSANG.schritt(dt, L, nah, v, hoert)  each frame; L: the moment (tiere/insekten.js lage), nah: one is in the garden on foot, v: how fast one
//                                          walks (m/s), hoert(id, dt): called while a kind is clearly heard (the discovery book)
//   INSSANG.da()                           it is evening in the garden and somebody of ours sings
//   INSSANG.sichtbar(x, y, r)              singers near (x, y) that show themselves: [{ id, x, y, z, k, an }]
//   INSSANG.stand()                        { orte, stimmen, arten, still, gebaut }
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { audio } from '../audio/audio.js';
import { STREAM } from '../garden/stream_geo.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { INSREIN } from './insekten_rein.js';
import { INSSANGREIN } from './insekten_sang_rein.js';
import { INSORTE } from './insekten_orte.js';
export const INSSANG = (() => {
  const G = INSSANGREIN,
    MAX = 7,
    hyp = Math.hypot,
    R = Math.random,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    S = {
      L: [],
      ox: NaN,
      oy: NaN,
      takt: 0,
      puffer: {},
      bau: null,
      k: {},
      da: false,
      gebaut: 0,
      rufe: 0,
      haus: [],
      t: 0,
      leise: 1,
    };
  // how well a place suits, by the kind of ground (bewuchs/bw_phaeno.js CLASSES)
  const PASST = {
    grille: { 1: 0.3, 2: 0.3, 4: 0.9, 5: 0.95, 6: 0.8, 7: 0.4, 15: 0.5, 18: 0.5 },
    heupferd: { 4: 0.2, 7: 0.75, 8: 0.8, 10: 0.5, 11: 0.35, 12: 1 },
    strauch: { 7: 0.7, 8: 0.8, 11: 0.4, 12: 1 },
    huepfer: { 1: 0.1, 3: 0.6, 4: 1, 5: 0.9, 6: 0.8, 7: 0.7, 10: 0.6, 15: 0.5, 18: 0.3 },
  };
  function wo(id, x, y) {
    let k = PASST[id][BWKARTE.codeAt(x, y) & 31] || 0;
    if ((id === 'heupferd' || id === 'strauch') && k < 1) k = Math.max(k, INSORTE.busch(x, y));
    if (k && STREAM.inDitch && STREAM.inDitch(x, y, 0) && id === 'grille') k = 0;
    if (k && INSREIN.drin(x, y, KERN.ground(x, y) + 0.5, S.haus)) k = 0;
    return k;
  }
  function orte(x, y, L) {
    const alt = new Map(S.L.map(s => [s.key, s])),
      ids = Object.keys(G.SAENGER).filter(id => G.singt(id, L) > 0 || (S.zwang && S.zwang[id]));
    S.L = G.plaetze(x, y, wo, ids).map(s => {
      const a = alt.get(s.key);
      if (a) {
        alt.delete(s.key);
        return a;
      }
      const g = KERN.ground(s.x, s.y);
      s.z = (Number.isFinite(g) ? g : 0) + s.h;
      s.t = 2 + R() * 18;
      return s;
    });
    for (const s of alt.values()) aus(s);
    S.ox = x;
    S.oy = y;
  }

  // ---------------- the sound ----------------
  const roh = () => {
    if (!audio.ready || !audio.ready()) return null;
    const r = audio.raw && audio.raw();
    return r && r.ctx && r.ctx.state === 'running' ? r : null;
  };
  const RATE = { grille: 24000, heupferd: 44100, strauch: 44100, huepfer: 44100 };
  // the wave of a kind; not there yet: woven bit by bit (at most one at a time)
  function puffer(r, art) {
    const p = S.puffer[art];
    if (p) return p;
    if (!S.bau) S.bau = { art, g: G.weben(art, RATE[art.replace(/\d$/, '')], R) };
    return null;
  }
  function weben(r) {
    if (!S.bau) return;
    const t0 = performance.now();
    while (performance.now() - t0 < 1.4) {
      const q = S.bau.g.next();
      if (!q.done) continue;
      const sr = RATE[S.bau.art.replace(/\d$/, '')],
        b = r.ctx.createBuffer(1, q.value.length, sr);
      b.copyToChannel(q.value, 0);
      S.puffer[S.bau.art] = b;
      S.gebaut++;
      S.bau = null;
      return;
    }
  }
  function kette(r, s) {
    const c = r.ctx,
      lp = c.createBiquadFilter(),
      g = c.createGain(),
      p = c.createStereoPanner ? c.createStereoPanner() : null;
    lp.type = 'lowpass';
    lp.Q.value = 0.3;
    lp.frequency.value = 12000;
    g.gain.value = 0;
    lp.connect(g);
    if (p) {
      g.connect(p);
      p.connect(r.amb);
    } else g.connect(r.amb);
    s.n = { lp, g, p, q: null };
  }
  function an(r, s, T) {
    const b = puffer(r, s.id);
    if (!b) return false;
    kette(r, s);
    const q = r.ctx.createBufferSource();
    q.buffer = b;
    q.loop = true;
    q.playbackRate.value = (2 - s.gr) * G.tempo(T);
    q.connect(s.n.lp);
    q.start(r.ctx.currentTime, s.k * b.duration * 0.98);
    s.n.q = q;
    return true;
  }
  function aus(s) {
    const n = s.n;
    s.n = null;
    if (!n) return;
    try {
      const t = n.g.context.currentTime;
      n.g.gain.setTargetAtTime(0, t, 0.05);
      if (n.q) n.q.stop(t + 0.4);
    } catch (e) {}
  }
  // one call („zrit“, a grasshopper's verse) at its place
  function ruf(r, s, v, pan, d, T) {
    const art = s.id + Math.floor(R() * 3),
      b = puffer(r, art);
    if (!b) return false;
    kette(r, s);
    const n = s.n,
      t = r.ctx.currentTime + 0.01,
      q = r.ctx.createBufferSource();
    s.n = null;
    q.buffer = b;
    q.playbackRate.value = (2 - s.gr) * G.tempo(T) * (0.97 + R() * 0.06);
    n.lp.frequency.value = daempf(d);
    n.g.gain.value = v * (0.8 + R() * 0.3);
    if (n.p) n.p.pan.value = pan;
    q.connect(n.lp);
    q.start(t);
    S.rufe++;
    return true;
  }
  // the air takes the treble: the further, the duller
  const daempf = d => clamp(15000 / (1 + d / 22), 3500, 15000);

  const ohr = { x: 0, y: 0, z: 0, rx: 1, ry: 0 };
  let upd = 0;
  function schritt(dt, L, nah, v, hoert) {
    const r = nah && L && S.leise > 0 ? roh() : null;
    if (!r) {
      if (S.da || S.L.some(s => s.n)) {
        for (const s of S.L) aus(s);
        S.da = false;
      }
      S.t = 0;
      return;
    }
    weben(r);
    const x = cam.position.x,
      y = -cam.position.z,
      z = cam.position.y;
    S.takt -= dt;
    if (S.takt <= 0) {
      S.takt = 0.8;
      let alle = 0,
        wer = '';
      for (const id of Object.keys(G.SAENGER)) {
        alle += S.k[id] = (S.zwang && S.zwang[id]) || G.singt(id, L);
        if (S.k[id] > 0) wer += id + ' ';
      }
      // (another kind begins, one has done for this year)
      if (wer !== S.wer) S.ox = NaN;
      S.wer = wer;
      if (!alle) {
        for (const s of S.L) aus(s);
        S.L = [];
        S.ox = NaN;
        S.da = false;
        return;
      }
      S.alter = (S.alter || 0) + 0.8;
      if (!(hyp(x - S.ox, y - S.oy) < 5) || S.alter > 25) {
        orte(x, y, L);
        S.alter = 0;
      }
      S.da = S.L.some(s => s.id !== 'huepfer');
    }
    if (!S.L.length) return;
    // (twenty times a second: who is near is noticed at once)
    if ((upd += dt) < 0.05) return;
    const h = Math.min(upd, 0.3),
      t = r.ctx.currentTime,
      e = cam.matrixWorld.elements;
    upd = 0;
    S.t += h;
    ohr.rx = e[0];
    ohr.ry = -e[2];
    const K = [];
    let still = 0;
    for (const s of S.L) {
      const dx = s.x - x,
        dy = s.y - y,
        d = hyp(dx, dy, s.z - z),
        a = G.stille(s, d, v, h, R),
        // (not all at once when evening comes: the timid ones wait until it is really theirs)
        k = clamp((S.k[s.id] - s.k * 0.55) * 2.4, 0, 1);
      if (!a) still++;
      s.d = d;
      s.pan = clamp(((dx * ohr.rx + dy * ohr.ry) / (d || 1)) * Math.min(1, d / 1.5), -0.92, 0.92);
      s.v = a * k * G.laut(s.id, d) * S.leise;
      if (s.v > 0.0004) K.push(s);
      if (hoert && s.v > 0.0022) hoert(s.id, h);
    }
    S.still = still;
    K.sort((p, q) => q.v * (q.n ? 1.4 : 1) - p.v * (p.n ? 1.4 : 1));
    // ---- those with a song without end: the nearest seven keep a voice ----
    let n = 0;
    const laut = new Set();
    for (const s of K) {
      if (s.id !== 'grille' && s.id !== 'heupferd') continue;
      if (n++ >= MAX) break;
      laut.add(s);
      // the bush-cricket draws breath: half a minute of song, a few seconds of silence
      if (s.id === 'heupferd') {
        s.t -= h;
        if (s.t < 0) {
          s.pause = !s.pause;
          s.t = s.pause ? 1.2 + R() * 5 : 12 + R() * 34;
        }
      }
      if (!s.n && !an(r, s, L.T)) continue;
      const ziel = s.pause ? 0 : s.v;
      s.n.g.gain.setTargetAtTime(ziel, t, ziel ? 0.12 : 0.03);
      s.n.lp.frequency.setTargetAtTime(daempf(s.d), t, 0.2);
      if (s.n.p) s.n.p.pan.setTargetAtTime(s.pan, t, 0.06);
    }
    for (const s of S.L)
      if (s.n && !laut.has(s)) {
        // silent: at once; not among the nearest any more: let go
        if (s.an > 0) aus(s);
        else s.n.g.gain.setTargetAtTime(0, t, 0.02);
        if (s.ruhe > 0 && s.d > 12) aus(s);
      }
    // ---- those with single calls ----
    let vor = 0;
    for (const s of K) {
      if (s.id !== 'strauch' && s.id !== 'huepfer') continue;
      if (++vor > 9) break;
      s.t -= h;
      if (s.t > 0) continue;
      if (!ruf(r, s, s.v, s.pan, s.d, L.T)) {
        s.t = 0.3;
        continue;
      }
      s.t = s.id === 'strauch' ? 1.6 + R() * R() * 6.5 : 3.5 + R() * 11;
      // the neighbour answers
      if (s.id === 'strauch') {
        const q = K.find(o => o !== s && o.id === 'strauch' && hyp(o.x - s.x, o.y - s.y) < 7 && o.t > 1);
        if (q && R() < 0.7) q.t = 0.45 + R() * 0.6;
      }
    }
  }
  const leer = () => {
    for (const s of S.L) aus(s);
    S.L = [];
    S.ox = NaN;
    S.takt = 0;
  };
  // something was planted or built
  for (const e of ['gbau:geaendert', 'gg:modus']) KERN.on(e, () => (S.ox = NaN));
  return {
    S,
    schritt,
    leer,
    da: () => S.da,
    haeuser: H => (S.haus = H),
    sichtbar: (x, y, r) => S.L.filter(s => hyp(s.x - x, s.y - y) < r && (s.an > 0.3 || s.id === 'heupferd')),
    stand: () => ({
      orte: S.L.length,
      zahl: S.L.reduce((a, s) => ((a[s.id] = (a[s.id] || 0) + 1), a), {}),
      stimmen: S.L.filter(s => s.n).length,
      still: S.still || 0,
      rufe: S.rufe,
      gebaut: S.gebaut,
      k: Object.fromEntries(Object.entries(S.k).map(([a, b]) => [a, +(+b).toFixed(2)])),
      da: S.da,
    }),
  };
})();
if (typeof window !== 'undefined') window.INSSANG = INSSANG;
