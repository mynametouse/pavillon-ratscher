// ===================== natur-klang: the sound of the garden (KLANG) =====================
// Falko, 22.12.2026 (ticked): „Klang des Gartens – Vögel nach Art und Tageszeit, Schritte je Belag, Regen je Dach, Wind je Baum“.
// The connection between the rules (klang_rein.js), the voices made of numbers (klang_voegel.js, klang_schritte.js, klang_wetter.js) and the
// game: who sits in which tree and sings when, what lies under the feet, which roof the rain falls on, which crown the gust goes through. Everything sounds
// from a place, gets softer and duller with the distance and the leaves in between, and comes back from the edge of the wood (one reverb for all).
//   Nothing runs while the sound is off. Sounds are computed in slices of half a millisecond a picture (rechne), so no picture waits for a bird.
//   At most MAXV voices of birds at once, the nearest first.
//   KLANG.schritt(typ, laut, stufe)   called by audio.step (audio/audio.js): true when it made the step
//   KLANG.boden(x, y, z)              { art, nass, … } what lies there · KLANG.stand() for tests: who sings where, what sounds
//   KLANG.probe({ doy, min, regen … } | null)   tests: another hour and another weather for this module alone
import { LATE } from '../core/late.js';
import { KERN } from '../core/kern.js';
import { QS } from '../core/head.js';
import { LAGE } from '../core/gartenrahmen.js';
import { bldRects, BUILD } from '../core/geo.js';
import { STREAM } from '../garden/stream_geo.js';
import { TREES } from '../garden/trees.js';
import { gravelMask } from '../garden/grass.js';
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { floorInfo, P } from '../game/walkable.js';
import { RATSCHER } from '../world/ratscher.js';
import { FOREST } from '../world/forest.js';
import { VILLAGE } from '../world/village.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { WETTER } from '../wetter/wetter.js';
import { audio } from './audio.js';
import { KLANGREIN } from './klang_rein.js';
import { KLANGSCHRITT } from './klang_schritte.js';
import { KLANGVOGEL } from './klang_voegel.js';
export const KLANG = (() => {
  const MAXV = 10, // voices of birds at once
    ZIEL = -21, // a blackbird 10 m away (dB, its loudest 50 ms) – a step on gravel is as loud
    SCHEIBE = 0.5; // ms of computing a picture
  const S = {
    aus: QS.has('noklang'),
    t: 0,
    ms: 0,
    msMax: 0,
    gerechnet: 0,
    log: [],
    voegel: [],
    stimmen: [],
    probe: null,
    fehler: null,
  };
  const zuf = KLANGVOGEL.zufall((Date.now() & 0xfffffff) ^ 0x2f1b),
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    hyp = Math.hypot,
    db = v => Math.pow(10, v / 20),
    zw = (a, b) => a + (b - a) * zuf();
  const wand = () => performance.now();
  // ---------------- the sound engine: a bus of its own (slider „Natur“), one reverb ----------------
  let N = null;
  function graph() {
    const r = audio.raw && audio.raw();
    if (!r || !r.nat || r.ctx.state !== 'running') return null;
    if (N && N.ctx === r.ctx) return N;
    const c = r.ctx;
    N = { ctx: c, nat: r.nat, sfx: r.sfx, hall: null, hallIn: c.createGain() };
    N.hallIn.gain.value = 1;
    // the garden lies in a valley between hedges, houses and the wood: the answer comes after 15 ms, thick, dies away in a good second, the high notes first
    const n = Math.round(1.5 * c.sampleRate),
      b = c.createBuffer(2, n, c.sampleRate),
      sr = c.sampleRate;
    const g = hallRechner(b, sr);
    auftrag(g, () => {
      const v = c.createConvolver();
      v.normalize = false;
      v.buffer = b;
      N.hallIn.connect(v);
      v.connect(N.nat);
      N.hall = v;
    });
    return N;
  }
  // its picture is made in slices too
  function hallRechner(b, sr) {
    let ch = 0,
      i = 0,
      lp = 0,
      e = 0;
    const n = b.length,
      R = KLANGVOGEL.zufall(77);
    return {
      weiter(ms) {
        const t0 = wand();
        while (ch < 2) {
          const d = b.getChannelData(ch);
          for (const bis = Math.min(n, i + 3000); i < bis; i++) {
            const t = i / sr;
            // the first answers singly, then ever thicker
            const da = t < 0.012 ? 0 : t < 0.09 ? (R() < 0.05 ? 3.2 : 0.12) : 1;
            const k = 0.62 * Math.exp(-t * 2.6) + 0.05; // darker and darker
            lp += ((R() * 2 - 1) * da - lp) * k;
            const y = (lp / Math.sqrt(k)) * Math.exp(-t * 5.2);
            d[i] = y;
            e += y * y;
          }
          if (i >= n) {
            const g = 1 / Math.sqrt(e);
            for (let j = 0; j < n; j++) d[j] *= g;
            ch++;
            i = 0;
            lp = 0;
            e = 0;
          }
          if (wand() - t0 > ms) return false;
        }
        return true;
      },
    };
  }
  // ---------------- computing: a queue worked off in slices ----------------
  const JOBS = [];
  function auftrag(r, fertig, vorn) {
    JOBS[vorn ? 'unshift' : 'push']({ r, fertig });
  }
  function rechne(budget) {
    const t0 = wand();
    while (JOBS.length) {
      const J = JOBS[0],
        rest = budget - (wand() - t0);
      if (rest <= 0.02) return;
      let da = true;
      try {
        da = J.r.weiter(rest);
      } catch (e) {
        melde(e);
      }
      if (!da) return;
      JOBS.shift();
      S.gerechnet++;
      try {
        J.fertig(J.r);
      } catch (e) {
        melde(e);
      }
    }
  }
  function melde(e) {
    if (!S.fehler) console.warn('klang', e);
    S.fehler = String((e && e.message) || e).slice(0, 200);
  }
  function puffer(x) {
    const b = N.ctx.createBuffer(1, x.length, KLANGVOGEL.SR);
    if (b.copyToChannel) b.copyToChannel(x, 0);
    else b.getChannelData(0).set(x);
    return b;
  }

  // ---------------- the ear ----------------
  const OHR = { x: 0, y: 0, z: 1.6, rx: 1, ry: 0, vx: 0, vy: 1 };
  function ohr() {
    const walk = P.mode === 'walk',
      top = P.mode === 'top',
      a = (P.az * Math.PI) / 180;
    OHR.x = walk ? P.x : top ? P.tx : LAGE.C[0] + Math.sin(a) * P.r * 0.5;
    OHR.y = walk ? P.y : top ? P.ty : LAGE.C[1] + Math.cos(a) * P.r * 0.5;
    OHR.z = walk
      ? P.feet + (P.eyeH || 1.6)
      : top
        ? P.th * 0.35
        : 3 + Math.sin(((P.el || 0) * Math.PI) / 180) * P.r * 0.6;
    const w = ((walk ? P.yaw : top ? 0 : P.az + 180) * Math.PI) / 180;
    OHR.vx = Math.sin(w);
    OHR.vy = Math.cos(w);
    OHR.rx = Math.cos(w);
    OHR.ry = -Math.sin(w);
    return OHR;
  }
  // how a sound at p = [x, y, z] reaches it
  function weg(p, o = {}) {
    const dx = p[0] - OHR.x,
      dy = p[1] - OHR.y,
      dz = (p[2] || 0) - OHR.z,
      d = hyp(dx, dy, dz) || 0.01,
      flach = hyp(dx, dy) || 0.01,
      hinten = clamp(-(dx * OHR.vx + dy * OHR.vy) / flach, 0, 1),
      g = KLANGREIN.gehoer(d, { ref: o.ref, laub: o.laub === undefined ? laubDazwischen(d) : o.laub, hinten });
    g.pan = clamp(((dx * OHR.rx + dy * OHR.ry) / d) * Math.min(1, d / 3), -1, 1) * 0.86;
    g.d = d;
    return g;
  }
  // metres of leaves between here and there: little in the open garden, much in the wood; none in winter
  let blattJetzt = 1,
    waldHier = 0;
  const laubDazwischen = d =>
    (0.15 + 0.85 * blattJetzt) * (waldHier > 0.3 ? d * 0.32 * waldHier : clamp((d - 14) * 0.09, 0, 13));

  // ---------------- the hour and the weather ----------------
  const Z = { doy: 160, min: 720, auf: 290, unter: 1290 },
    W = {
      regen: 0,
      wind: 1.5,
      gust: 2.5,
      gustK: 0,
      gewitter: false,
      sicht: 60000,
      schnee: 0,
      frost: 0,
      nass: 0,
      kalt: 0,
    };
  function lageJetzt() {
    const t = CLOCK.t;
    try {
      Z.doy = LAUBREIN.doy(new Date((DN.jdOf(t) - 2440587.5) * 864e5));
      const r = DN.riseSet(t, 'sun');
      Z.auf = r && r.up != null ? r.up : 420;
      Z.unter = r && r.down != null ? r.down : 1080;
    } catch (e) {
      melde(e);
    }
    Z.min = ((Math.floor(t) % 1440) + 1440) % 1440;
    const w = WETTER.S,
      zeigt = DN.active && DN.mode === 'auto' && !!w.w,
      c = w.cur;
    W.regen = zeigt ? c.rain : 0;
    W.wind = zeigt ? c.wind : 1.8;
    W.gust = zeigt ? Math.max(c.gust, c.wind) : 3.2;
    W.gewitter = zeigt && !!(w.w && w.w.thunder);
    W.sicht = zeigt ? c.vis : 60000;
    W.schnee = w.snowC || 0;
    W.frost = w.frostC || 0;
    W.nass = w.wet || 0;
    W.kalt = zeigt && w.w && Number.isFinite(w.w.temp) ? clamp((2 - w.w.temp) / 10, 0, 1) : 0;
    // a fixed light (Tag, Abend, Nacht) without the course of the day: its hour
    if (!DN.active) Z.min = P_LICHT[S.licht] || Z.min;
    if (S.probe) {
      for (const k of Object.keys(Z)) if (S.probe[k] !== undefined) Z[k] = S.probe[k];
      for (const k of Object.keys(W)) if (S.probe[k] !== undefined) W[k] = S.probe[k];
    }
    const L = LAUBREIN.zustand(Z.doy, 'oakA');
    blattJetzt = L.anteil;
    S.gelb = L.gelb;
    waldHier = FOREST && FOREST.amb ? FOREST.amb() : 0;
  }
  const P_LICHT = { day: 11 * 60, gold: 19 * 60, dusk: 22 * 60 };

  // ---------------- where birds sit ----------------
  let ORTE = null; // { x, y, baum, busch, hoch, wald, dach, dorf, bach, fern }
  const HECKE = { bushA: 1, bushB: 1 };
  function orte() {
    if (ORTE && hyp(ORTE.x - OHR.x, ORTE.y - OHR.y) < 32 && S.t - ORTE.t < 90) return ORTE;
    const x0 = OHR.x,
      y0 = OHR.y,
      O = { x: x0, y: y0, t: S.t, baum: [], busch: [], hoch: [], wald: [], dach: [], dorf: [], bach: [], fern: [] };
    const nimm = (x, y, h, garten) => {
      const d = hyp(x - x0, y - y0);
      if (d > 330 || h < 1.2) return;
      const b = 0,
        q = [x, y, b + h * (h > 5 ? 0.86 : 0.8), h];
      if (d < 125) {
        if (h >= 4.5) O.baum.push(q);
        if (h < 6.5) O.busch.push(q);
        if (h >= 9 && d > 16) O.hoch.push(q);
        if (!garten && d > 30) O.wald.push(q);
      } else {
        if (d < 230 && h >= 9) O.wald.push(q);
        if (h >= 10) O.fern.push(q);
      }
    };
    for (const [k, T] of Object.entries(TREES))
      for (const it of T.items)
        if (!(it[4] != null && window.PHASE >= it[4])) nimm(it[0], it[1], HECKE[k] ? Math.min(it[2], 4) : it[2], true);
    if (RATSCHER.treeXY) {
      const A = RATSCHER.treeXY;
      for (let i = 0; i < A.length; i += 3)
        if (Math.abs(A[i] - x0) < 330 && Math.abs(A[i + 1] - y0) < 330) nimm(A[i], A[i + 1], A[i + 2], false);
    }
    if (FOREST && FOREST.trunks && waldHier > 0) {
      const A = FOREST.trunks;
      for (let i = 0; i < A.length; i += 9) if (hyp(A[i] - x0, A[i + 1] - y0) < 110) nimm(A[i], A[i + 1], 17, false);
    }
    // a wood is where many stand together
    if (waldHier < 0.3) {
      const Z2 = new Map(),
        key = q => Math.round(q[0] / 24) + ',' + Math.round(q[1] / 24);
      for (const q of O.wald) Z2.set(key(q), (Z2.get(key(q)) || 0) + 1);
      const dicht = O.wald.filter(q => Z2.get(key(q)) >= 6);
      if (dicht.length > 5) O.wald = dicht;
    }
    for (const k of Object.keys(BUILD)) {
      if (k === 'carport' || (k === 'garage' && window.GARAGE && window.GARAGE.off)) continue;
      for (const r of bldRects(BUILD[k]) || [])
        if (hyp(r.c[0] - x0, r.c[1] - y0) < 80) O.dach.push([r.c[0], r.c[1], 3.1, 3]);
    }
    for (const b of (VILLAGE && VILLAGE.bld) || []) {
      const d = hyp(b.cx - x0, b.cy - y0);
      if (d < 170) {
        const h = 6.5 + (Number.isFinite(b.h) ? Math.min(6, b.h * 0.6) : 2);
        O.dorf.push([b.cx, b.cy, h, h]);
        if (d > 8) O.dach.push([b.cx, b.cy, h, h]);
      }
    }
    for (let i = -8; i <= 8; i++) {
      const t = clamp(STREAM.loc(x0, y0)[0] + i * 6, STREAM.tLim[0], STREAM.TE),
        p = STREAM.wpt(t, STREAM.cOff(t) + (i % 2 ? 1.6 : -1.6));
      if (hyp(p[0] - x0, p[1] - y0) < 70) O.bach.push([p[0], p[1], 0.7, 1]);
    }
    return (ORTE = O);
  }
  const frei = (q, m) => S.voegel.every(b => hyp(b.p[0] - q[0], b.p[1] - q[1]) > m);
  // one of a list: near ones more often than far ones, not where somebody sits already
  function waehle(L, von, bis, schwer = 26) {
    let best = null,
      bw = -1;
    for (let k = 0; k < 26 && L.length; k++) {
      const q = L[Math.floor(zuf() * L.length)],
        d = hyp(q[0] - OHR.x, q[1] - OHR.y);
      if (d < von || d > bis || !frei(q, 5)) continue;
      const w = zuf() / (1 + d / schwer);
      if (w > bw) {
        bw = w;
        best = q;
      }
    }
    return best;
  }
  function platz(art, wo, lage) {
    const O = orte();
    if (wo === 'himmel' || wo === 'zug') {
      if (waldHier > 0.4) return null;
      const a = zw(0, 6.283),
        d = zw(55, 130);
      return [OHR.x + Math.sin(a) * d, OHR.y + Math.cos(a) * d, zw(45, 80), 1];
    }
    if (wo === 'dach' || (art === 'amsel' && lage === 'abend' && zuf() < 0.75)) {
      const q = waehle(O.dach, 5, 110);
      if (q) return q;
    }
    if (wo === 'dorf') return waehle(O.dorf.length ? O.dorf : [], 6, 150);
    if (wo === 'bach') return waehle(O.bach, 4, 60) || waehle(O.busch, 8, 70);
    if (wo === 'busch') return waehle(O.busch, 6, 70) || waehle(O.baum, 8, 80);
    if (wo === 'wald') return waehle(O.wald, waldHier > 0.3 ? 10 : 30, 230, 60);
    if (wo === 'rand' || wo === 'feld') return waehle(O.hoch, 22, 125, 45) || waehle(O.baum, 15, 125);
    if (wo === 'fern') return waehle(O.fern, 125, 320, 90) || waehle(O.hoch, 60, 125);
    return waehle(O.baum, 6, 105);
  }

  // ---------------- who is there ----------------
  const wunsch = new Map(); // kind → { v, ruf, lage }
  function bevoelkere() {
    const L = KLANGREIN.stunde(Z, W);
    wunsch.clear();
    for (const e of L) wunsch.set(e.art, e);
    S.chor = KLANGREIN.chor(Z, W);
    // whose hour is over, or who is out of earshot, falls silent
    for (let i = S.voegel.length - 1; i >= 0; i--) {
      const b = S.voegel[i],
        d = hyp(b.p[0] - OHR.x, b.p[1] - OHR.y),
        weit = b.wo === 'fern' ? 420 : b.wo === 'wald' ? 280 : 175;
      if (!wunsch.has(b.art) || d > weit) S.voegel.splice(i, 1);
    }
    for (const e of L) {
      if (e.art === 'kranich') continue;
      const V = KLANGREIN.VOEGEL[e.art],
        n = Math.ceil(V.n * clamp(e.v * 1.4 + (e.ruf > 0.1 ? 0.35 : 0), 0.05, 1));
      let da = 0;
      for (const b of S.voegel) if (b.art === e.art) da++;
      while (da > n) {
        const i = S.voegel.findIndex(b => b.art === e.art && !b.singt);
        if (i < 0) break;
        S.voegel.splice(i, 1);
        da--;
      }
      for (; da < n && S.voegel.length < 26; da++) {
        const p = platz(e.art, V.wo, e.lage);
        if (!p) break;
        S.voegel.push({
          art: e.art,
          wo: V.wo,
          V: KLANGVOGEL.vogel(e.art, 1 + Math.floor(zuf() * 1e6)),
          p: p.slice(0, 3),
          t: S.t + zw(0.2, 7) / clamp(e.v, 0.15, 1),
          singt: null,
        });
      }
    }
  }
  function vogelTakt() {
    for (const b of S.voegel) {
      if (b.t > S.t || b.singt) continue;
      const e = wunsch.get(b.art);
      if (!e) continue;
      // two of a kind answer each other rather than sing at once
      if (S.stimmen.some(s => s.art === b.art && s.bis > S.t + 0.3) && zuf() < 0.7) {
        b.t = S.t + zw(0.5, 2.4);
        continue;
      }
      const g = weg(b.p),
        laut = g.v * db(KLANGVOGEL.ARTEN[b.art].db);
      let n = 0;
      for (const s of S.stimmen) if (s.vogel) n++;
      if (n + (S.imBau || 0) >= MAXV || laut < 0.02) {
        b.t = S.t + zw(1, 5);
        continue;
      }
      const ruf = zuf() > e.v / (e.v + 0.45 * e.ruf + 1e-6),
        lage = ruf ? 'ruf' : e.lage,
        plan = KLANGVOGEL.strophe(b.V, zuf, { lage });
      b.singt = plan;
      S.imBau = (S.imBau || 0) + 1;
      const eifer = clamp(ruf ? e.ruf * 1.2 : e.v, 0.1, 1);
      auftrag(KLANGVOGEL.rechner(plan), r => {
        S.imBau--;
        b.singt = null;
        b.t = S.t + plan.dauer + KLANGVOGEL.pause(b.art, lage, zuf) / eifer;
        merke({
          art: b.art,
          lage,
          p: b.p.map(v => Math.round(v * 10) / 10),
          d: Math.round(weg(b.p).d),
          dauer: +plan.dauer.toFixed(2),
          seed: plan.seed,
        });
        spiele(puffer(r.x), b.p, db(ZIEL + KLANGVOGEL.ARTEN[b.art].db - plan.laut), { art: b.art, vogel: true });
        // now and then it flies on to another perch
        if (zuf() < 0.1) {
          const p = platz(b.art, b.wo, e.lage);
          if (p) b.p = p.slice(0, 3);
        }
      });
    }
  }
  function merke(e) {
    e.t = +S.t.toFixed(1);
    S.log.push(e);
    if (S.log.length > 80) S.log.shift();
  }
  // ---------------- a voice in the world ----------------
  function spiele(buf, p, v, o = {}) {
    const c = N.ctx,
      g = weg(p, o),
      s = c.createBufferSource(),
      lp = c.createBiquadFilter(),
      a = c.createGain(),
      h = c.createGain();
    s.buffer = buf;
    if (o.rate) s.playbackRate.value = o.rate;
    lp.type = 'lowpass';
    lp.Q.value = 0.3;
    lp.frequency.value = g.lp;
    a.gain.value = v * g.v;
    h.gain.value = v * g.hall * (1 + 0.8 * waldHier);
    s.connect(lp);
    lp.connect(a);
    lp.connect(h);
    h.connect(N.hallIn);
    let pn = null;
    if (c.createStereoPanner) {
      pn = c.createStereoPanner();
      pn.pan.value = g.pan;
      a.connect(pn);
      pn.connect(o.ziel || N.nat);
    } else a.connect(o.ziel || N.nat);
    const M = { s, lp, a, h, pn, p, v, o, art: o.art, vogel: !!o.vogel, bis: S.t + buf.duration / (o.rate || 1) };
    S.stimmen.push(M);
    s.onended = () => {
      const i = S.stimmen.indexOf(M);
      if (i >= 0) S.stimmen.splice(i, 1);
      for (const n of [s, lp, a, h, pn]) if (n) n.disconnect();
    };
    s.start(c.currentTime + 0.01);
    return M;
  }
  // whoever turns his head or walks hears them from elsewhere: ten times a second
  function folge() {
    const t = N.ctx.currentTime;
    for (const M of S.stimmen) {
      const g = weg(M.p, M.o);
      M.a.gain.setTargetAtTime(M.v * g.v, t, 0.07);
      M.h.gain.setTargetAtTime(M.v * g.hall * (1 + 0.8 * waldHier), t, 0.15);
      M.lp.frequency.setTargetAtTime(g.lp, t, 0.09);
      if (M.pn) M.pn.pan.setTargetAtTime(g.pan, t, 0.06);
    }
  }

  // ---------------- under the feet ----------------
  const FLAECHE = {
    kies: 'kies',
    platten: 'platten',
    mulchweg: 'mulch',
    trittsteine: 'platten',
    rasen: 'gras',
    wiese: 'wiese',
    gemuese: 'erde',
    stauden: 'erde',
    'beet-frei': 'mulch',
    'wiese-frei': 'wiese',
    'rasen-frei': 'gras',
    holzsteg: 'holz',
    holzdeck: 'holz',
    sitzplatz: 'platten',
    sandkasten: 'sand',
    'teich-frei': 'wasser',
    teich: 'wasser',
    'teich-rund': 'wasser',
    'teich-lang': 'wasser',
    wasserlauf: 'wasser',
  };
  const UMRISS = new WeakMap();
  // what is planned at (x, y): { art, haus: the thing is a closed house and one stands in it, hohl }
  function geplant(x, y) {
    let best = null;
    for (const L of GB3D.LIVE.values()) {
      if (!L.group || !L.group.visible) continue;
      const it = L.it,
        o = it.o || {},
        dx = x - it.x,
        dy = y - it.y,
        m = hyp(o.w || 2, o.d || 2) / 2 + 1.4;
      if (dx * dx + dy * dy > m * m) continue;
      const u = dx * L.r.c + dy * L.r.s,
        v = -dx * L.r.s + dy * L.r.c;
      let drin;
      if (o.f && o.f.p) {
        let q = UMRISS.get(L.B);
        if (!q) UMRISS.set(L.B, (q = GBFORM.umriss(o.f)));
        drin = GBFORM.drin(q, u, v);
      } else drin = Math.abs(u) <= o.w / 2 + 0.05 && Math.abs(v) <= o.d / 2 + 0.05;
      const T = GBKAT.typ(it.typ),
        haus = T && (T.kind === 'haus' || T.kind === 'offen');
      if (!drin && !(haus && Math.abs(u) < o.w / 2 + 1 && Math.abs(v) < o.d / 2 + (o.veranda || 0) + 1)) continue;
      const art = o.belag || FLAECHE[it.typ] || null;
      if (haus)
        best = {
          typ: it.typ,
          haus: drin && T.kind === 'haus',
          offen: T.kind === 'offen' && drin,
          deck: o.deck,
          dach: o.dach,
          id: it.id,
          h: L.gz,
        };
      else if (art && !(best && best.haus)) best = { typ: it.typ, art, id: it.id };
    }
    return best;
  }
  const STRASSE = ['asphalt', 'beton', 'pflaster', 'kies', 'erde', 'gras'];
  function boden(x, y, z) {
    const [, t] = floorInfo(x, y, z),
      G = geplant(x, y),
      drin = KERN.inside(x, y, z) || !!(G && G.haus);
    const B = {
      t: t === 'ladder' ? 'leiter' : t === 'ground' ? 'boden' : t === 'stone' ? 'stein' : 'holz',
      art: null,
      dach: drin || !!(G && G.offen),
      hohl: false,
      laub: 0,
    };
    if (B.t === 'boden') {
      const wasser = STREAM.inWater(x, y) && !STREAM.onBridge(x, y);
      if (wasser) B.art = 'wasser';
      else if (G && G.art) B.art = G.art;
      else if (gravelMask(x, y) > 100 / 255) B.art = 'kies';
      else {
        let r = null;
        try {
          r = KERN.surface(x, y);
        } catch (e) {}
        if (r && r.e > -0.15) B.art = STRASSE[r.surf] || 'gras';
        else if (waldHier > 0.6) B.art = 'waldboden';
        else B.art = 'gras';
      }
      // from the end of October leaves lie under the crowns and the hedges, until spring there less and less
      if (Z.doy > 296 || Z.doy < 84)
        B.laub = laubUnten(x, y) * (Z.doy > 296 ? clamp((Z.doy - 296) / 16, 0, 1) : clamp((84 - Z.doy) / 60, 0, 1));
    } else if (B.t === 'holz' || B.t === 'stein') {
      if (G && G.art) {
        B.art = G.art;
        B.t =
          G.art === 'holz' || G.art === 'bohlen' ? 'holz' : B.art === 'platten' || B.art === 'tritt' ? 'stein' : B.t;
      }
      // boards out of doors lie over a hollow, a floor in a house does not
      B.hohl = !drin;
    }
    B.nass = W.nass;
    B.schnee = W.schnee;
    B.frost = W.frost;
    return B;
  }
  function laubUnten(x, y) {
    const O = orte();
    let m = 0;
    for (const q of O.baum) {
      const d = hyp(q[0] - x, q[1] - y),
        r = Math.max(2, q[3] * 0.36);
      if (d < r + 1.6) m = Math.max(m, clamp((r + 1.6 - d) / 1.8, 0, 1));
    }
    for (const q of O.busch) if (m < 0.8 && hyp(q[0] - x, q[1] - y) < 1.5) m = 0.8;
    return m;
  }
  // computed ahead: three steps of the ground one walks on, each used once
  const VORRAT = new Map();
  let fuss = 1;
  const schluessel = (B, lauf) => B.art + '|' + (lauf > 0.4 ? 1 : 0) + '|' + Math.round(B.nass * 2);
  function schrittBau(B, lauf, k) {
    auftrag(
      {
        x: null,
        weiter() {
          this.x = KLANGSCHRITT.schritt(B.art, zuf, { nass: B.nass, lauf });
          return true;
        },
      },
      r => {
        const L = VORRAT.get(k);
        if (L && N) L.push(puffer(r.x));
      },
      true
    );
  }
  function vorrat(B, lauf, n = 3) {
    const k = schluessel(B, lauf);
    let L = VORRAT.get(k);
    if (!L) {
      VORRAT.set(k, (L = []));
      if (VORRAT.size > 10) VORRAT.delete(VORRAT.keys().next().value);
    }
    if (L.length < n && !(L.offen > S.t)) {
      L.offen = S.t + 0.15;
      schrittBau(B, lauf, k);
    }
    return L;
  }
  function schritt(typ, laut, stufe) {
    if (S.aus || typ === 'ladder' || !graph()) return false;
    let B = null;
    try {
      ohr();
      if (!S.t0) lageJetzt();
      const r = boden(P.x, P.y, P.feet);
      B = KLANGREIN.belag(r);
      // floors indoors and the stairs of the houses keep their recordings
      if (!B || B.art === 'diele' || (stufe && r.t === 'holz' && r.dach)) return false;
      const lauf = clamp((P.speed - 2.9) / 1.8, 0, 1),
        L = vorrat(B, lauf);
      const b = L.shift() || puffer(KLANGSCHRITT.schritt(B.art, zuf, { nass: B.nass, lauf, stufe }));
      const c = N.ctx,
        s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.playbackRate.value = zw(0.97, 1.03);
      g.gain.value = laut * zw(0.86, 1.06);
      s.connect(g);
      if (c.createStereoPanner) {
        const pn = c.createStereoPanner();
        pn.pan.value = 0.13 * (fuss = -fuss);
        g.connect(pn);
        pn.connect(N.sfx);
      } else g.connect(N.sfx);
      s.start(c.currentTime + 0.004);
      merke({ schritt: B.art, nass: +B.nass.toFixed(2), p: [+P.x.toFixed(1), +P.y.toFixed(1)] });
      return true;
    } catch (e) {
      melde(e);
      return false;
    }
  }

  // ---------------- each picture ----------------
  const T = { lage: 0, volk: 0, folge: 0, fuss: 0 };
  function takt(dt) {
    if (S.aus) return;
    const t0 = wand();
    if (!audio.ready() || !graph()) {
      // no sound: nothing is computed, nobody is waited for
      if (JOBS.length) stille();
      return;
    }
    dt = Math.min(dt, 0.25);
    S.t += dt;
    S.t0 = true;
    try {
      ohr();
      if ((T.lage -= dt) <= 0) {
        T.lage = 1;
        lageJetzt();
      }
      if ((T.volk -= dt) <= 0) {
        T.volk = 1.7;
        bevoelkere();
      }
      vogelTakt();
      if ((T.folge -= dt) <= 0) {
        T.folge = 0.09;
        folge();
      }
      if (P.mode === 'walk' && P.speed > 0.3 && (T.fuss -= dt) <= 0) {
        T.fuss = 0.12;
        const B = KLANGREIN.belag(boden(P.x + P.mvx * 0.6, P.y + P.mvy * 0.6, P.feet));
        if (B && B.art !== 'diele') vorrat(B, clamp((P.speed - 2.9) / 1.8, 0, 1));
      }
      rechne(SCHEIBE);
    } catch (e) {
      melde(e);
    }
    const ms = wand() - t0;
    S.ms += (ms - S.ms) * 0.02;
    if (ms > S.msMax) S.msMax = ms;
  }
  function stille() {
    JOBS.length = 0;
    S.imBau = 0;
    S.voegel.length = 0;
  }
  KERN.tick(takt, 'audio/klang');
  const API = {
    S,
    schritt,
    boden,
    takt,
    // what the ambience of audio/audio.js asks: does this module do the birds, how full is the choir of the far ones (0 … 1)
    voegelHier: () => !S.aus && S.t > 0,
    // the garden's own trees and hedges [x, y, height, kind] (tests)
    baeume: () => Object.entries(TREES).flatMap(([k, T]) => T.items.map(i => [i[0], i[1], i[2], k])),
    chor: () => (S.chor === undefined ? 1 : S.chor),
    // the recorded dusk (thrushes and a robin far off): only around sunset, only while they sing, not in the rain
    nacht: () =>
      KLANGREIN.linie(
        [
          [-25, 0],
          [5, 1],
          [30, 1],
          [52, 0],
        ],
        Z.min - Z.unter
      ) *
      KLANGREIN.linie(KLANGREIN.VOEGEL.singdrossel.jahr, Z.doy) *
      clamp(1 - W.regen, 0.1, 1),
    licht: m => (S.licht = m),
    probe(o) {
      S.probe = o || null;
      T.lage = T.volk = 0;
      S.voegel.length = 0;
      JOBS.length = 0;
      S.imBau = 0;
    },
    stand: () => ({
      t: +S.t.toFixed(1),
      ms: +S.ms.toFixed(3),
      msMax: +S.msMax.toFixed(2),
      zeit: { ...Z },
      wetter: { ...W },
      chor: S.chor,
      voegel: S.voegel.map(b => ({
        art: b.art,
        wo: b.wo,
        p: b.p.map(v => +v.toFixed(1)),
        in: +(b.t - S.t).toFixed(1),
      })),
      stimmen: S.stimmen.map(s => ({ art: s.art, laut: +(s.v * s.a.gain.value).toFixed(3) })),
      jobs: JOBS.length,
      gerechnet: S.gerechnet,
      log: S.log.slice(-40),
      fehler: S.fehler,
      boden: P.mode === 'walk' ? boden(P.x, P.y, P.feet) : null,
      orte:
        ORTE &&
        Object.fromEntries(
          Object.entries(ORTE)
            .filter(([, v]) => Array.isArray(v))
            .map(([k, v]) => [k, v.length])
        ),
    }),
  };
  LATE.KLANG = API;
  return API;
})();
window.KLANG = KLANG;
