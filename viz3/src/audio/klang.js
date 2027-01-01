// ===================== natur-klang: the sound of the garden (KLANG) =====================
// Falko, 22.12.2026 (ticked): „Klang des Gartens – Vögel nach Art und Tageszeit, Schritte je Belag, Regen je Dach, Wind je Baum“.
// The connection between the rules (klang_rein.js), the sounds made of numbers (klang_voegel.js, klang_schritte.js, klang_wetter.js), the roofs and rooms
// (klang_haus.js) and the game: who sits in which tree and sings when, what lies under the feet, which roof the rain falls on, which crown the gust goes
// through. Everything sounds from a place, gets softer and duller with the distance and the leaves in between, and comes back from the edge of the wood (one
// reverb for all). In a house one hears through its walls or its open door.
//   Nothing runs while the sound is off. Sounds are computed in slices of half a millisecond a picture (rechne), so no picture waits for a bird.
//   At most MAXV voices of birds, MAXD drops and MAXL loops at once, the nearest first.
//   KLANG.schritt(typ, laut, stufe)   called by audio.step (audio/audio.js): true when it made the step
//   KLANG.schrittBei(x, y, laut)      … of somebody else, at his place
//   KLANG.feuer([x, y, z], art)       a fire burns there ('ofen' | 'lagerfeuer') – said again every second or two while it does
//   KLANG.boden(x, y, z)              { t, art, … } what lies there · KLANG.stand() for tests: who sings where, what sounds
//   KLANG.probe({ doy, min, regen, wind … } | null)   tests: another hour and another weather for this module alone
import { LATE } from '../core/late.js';
import { KERN } from '../core/kern.js';
import { QS } from '../core/head.js';
import { LAGE } from '../core/gartenrahmen.js';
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
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { BWPHAENO } from '../bewuchs/bw_phaeno.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { WXWIND } from '../wetter/wx_wind.js';
import { WETTER } from '../wetter/wetter.js';
import { audio } from './audio.js';
import { KLANGHAUS } from './klang_haus.js';
import { KLANGREIN } from './klang_rein.js';
import { KLANGSCHRITT } from './klang_schritte.js';
import { KLANGVOGEL } from './klang_voegel.js';
import { KLANGWETTER } from './klang_wetter.js';
import { KLANGZUG } from './klang_zug.js';
export const KLANG = (() => {
  const MAXV = 10, // voices of birds at once
    MAXD = 14, // drops and cracks at once
    MAXL = 18, // loops at once
    ZIEL = -21, // a blackbird 10 m away (dB, its loudest 50 ms) – a step on gravel is as loud
    SCHEIBE = 0.5; // ms of computing a picture
  const S = {
    aus: QS.has('noklang'),
    t: 0,
    ms: 0,
    msMax: 0,
    lang: ['', 0, 0],
    bilder: 0,
    teuer: 0, // pictures in which this module took more than 4 ms
    gerechnet: 0,
    log: [],
    voegel: [],
    stimmen: [],
    probe: null,
    fehler: null,
    tropft: [],
  };
  const zuf = KLANGVOGEL.zufall((Date.now() & 0xfffffff) ^ 0x2f1b),
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    hyp = Math.hypot,
    db = v => Math.pow(10, v / 20),
    zw = (a, b) => a + (b - a) * zuf(),
    lw = (a, b) => a * Math.pow(b / a, zuf());
  const wand = () => performance.now();
  // ---------------- the sound engine: a bus of its own (slider „Natur“), one reverb ----------------
  let N = null;
  function graph() {
    const r = audio.raw && audio.raw();
    if (!r || !r.nat || r.ctx.state !== 'running') return null;
    if (N && N.ctx === r.ctx) return N;
    const c = r.ctx;
    // nat: out of doors (muffled in a house) · innen: what sounds in the room itself – the rain overhead, a stove
    N = { ctx: c, nat: r.nat, innen: r.natIn || r.nat, sfx: r.sfx, hall: null, hallIn: c.createGain() };
    N.hallIn.gain.value = 1;
    // the garden lies in a valley between hedges, houses and the wood: the answer comes after 15 ms, thick, dies away in a good second, the high notes first
    const b = c.createBuffer(2, Math.round(1.5 * c.sampleRate), c.sampleRate);
    auftrag(hallRechner(b, c.sampleRate), () => {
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
  // a short sound made in one go
  const kurz = fn => ({
    x: null,
    weiter() {
      this.x = fn();
      return true;
    },
  });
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
  let blattJetzt = 1,
    waldHier = 0,
    RAUM = null; // the room one stands in (KLANGHAUS.raum), null out of doors
  const oben = () => (audio.ohr ? audio.ohr() : null); // v25-erleben: { x, y, z, yaw, hoch } above the garden and in flight
  function ohr() {
    // v25-erleben: above the garden planned, and on the way down into it, the ear goes with the camera (audio/audio.js)
    const F = oben();
    if (F) {
      OHR.x = F.x;
      OHR.y = F.y;
      OHR.z = F.z;
      OHR.vx = Math.sin(F.yaw);
      OHR.vy = Math.cos(F.yaw);
      OHR.rx = Math.cos(F.yaw);
      OHR.ry = -Math.sin(F.yaw);
      return OHR;
    }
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
    if (RAUM && RAUM.tuer && !o.drinnen) {
      // in a house everything from outside comes through the door: from its side, the wider it stands open
      const ax = RAUM.tuer[0] - OHR.x,
        ay = RAUM.tuer[1] - OHR.y,
        e = hyp(ax, ay) || 0.01;
      g.pan = g.pan * 0.25 + clamp((ax * OHR.rx + ay * OHR.ry) / e, -1, 1) * Math.min(1, e / 1.2) * 0.7 * RAUM.auf;
    }
    return g;
  }
  // metres of leaves between here and there: little in the open garden, much in the wood; none in winter
  const laubDazwischen = d =>
    (0.15 + 0.85 * blattJetzt) * (waldHier > 0.3 ? d * 0.32 * waldHier : clamp((d - 14) * 0.09, 0, 13));

  // ---------------- the hour and the weather ----------------
  const Z = { doy: 160, min: 720, auf: 290, unter: 1290 },
    W = {
      regen: 0,
      wind: 1.5,
      gust: 2.5,
      gustK: null,
      gewitter: false,
      sicht: 60000,
      schnee: 0,
      frost: 0,
      nass: 0,
      kalt: 0,
      temp: 12,
    };
  const LICHT = { day: 11 * 60, gold: 19 * 60, dusk: 22 * 60 };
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
    // v25-erleben: the hour or the day has jumped (a mood, a season, the walk through a day): who sang before is not to be heard any more (zeile)
    const n = Z.min + (DN.e0 || 0) * 1440;
    if (Math.abs(n - (S.minute ?? n)) > 20)
      for (let i = S.log.length - 1; i >= 0; i--) if (S.log[i].art) S.log.splice(i, 1);
    S.minute = n;
    // a fixed light (Tag, Abend, Nacht) without the course of the day: its hour
    if (!DN.active && audio.zeit) Z.min = LICHT[audio.zeit()] || Z.min;
    const w = WETTER.S,
      zeigt = DN.active && DN.mode === 'auto' && !!w.w,
      c = w.cur;
    W.regen = zeigt ? c.rain : 0;
    W.wind = zeigt ? c.wind : 1.8;
    W.gust = zeigt ? Math.max(c.gust, c.wind) : 3.2;
    W.gustK = null;
    W.gewitter = zeigt && !!(w.w && w.w.thunder);
    W.sicht = zeigt ? c.vis : 60000;
    W.schnee = w.snowC || 0;
    W.frost = w.frostC || 0;
    W.nass = w.wet || 0;
    W.temp = zeigt && w.w && Number.isFinite(w.w.temp) ? w.w.temp : 12;
    W.kalt = clamp((2 - W.temp) / 10, 0, 1);
    if (S.probe) {
      for (const k of Object.keys(Z)) if (S.probe[k] !== undefined) Z[k] = S.probe[k];
      for (const k of Object.keys(W)) if (S.probe[k] !== undefined) W[k] = S.probe[k];
    }
    blattJetzt = laubVon('oakA').anteil;
    waldHier = FOREST && FOREST.amb ? FOREST.amb() : 0;
    S.t0 = true;
  }
  const LAUBTAG = new Map();
  function laubVon(art) {
    const k = LAUBREIN.ARTEN[art] ? art : 'oakA',
      e = LAUBTAG.get(k);
    if (e && e.doy === Z.doy) return e.z;
    const z = LAUBREIN.zustand(Z.doy, k);
    LAUBTAG.set(k, { doy: Z.doy, z });
    return z;
  }

  // ---------------- trees, bushes, roofs around: where birds sit, where the wind goes through ----------------
  let ORTE = null; // { x, y, baum, busch, hoch, wald, dach, dorf, bach, fern, krone: [x, y, z, height, kind] }
  const HECKE = { bushA: 1, bushB: 1 },
    DORFART = ['oakA', 'ash', 'oakB', 'aspen', 'pine'];
  function orte() {
    if (ORTE && hyp(ORTE.x - OHR.x, ORTE.y - OHR.y) < 32 && S.t - ORTE.t < 60) return ORTE;
    const x0 = OHR.x,
      y0 = OHR.y,
      O = { x: x0, y: y0, t: S.t };
    for (const k of ['baum', 'busch', 'hoch', 'wald', 'dach', 'dorf', 'bach', 'teich', 'fern', 'krone']) O[k] = [];
    const nimm = (x, y, h, garten, art) => {
      const d = hyp(x - x0, y - y0);
      if (d > 330 || h < 1.2) return;
      const q = [x, y, h * (h > 5 ? 0.86 : 0.8), h, art];
      if (d < 78 && h > 1.6) O.krone.push([x, y, h * 0.62, h, art]);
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
    for (const [k, K] of Object.entries(TREES))
      for (const it of K.items)
        if (!(it[4] != null && window.PHASE >= it[4]))
          nimm(it[0], it[1], HECKE[k] ? Math.min(it[2], 4) : it[2], true, k);
    geplantePflanzen(nimm);
    if (RATSCHER.treeRecs && RATSCHER.treeRecs.length) {
      for (const q of RATSCHER.treeRecs)
        if (Math.abs(q.x - x0) < 330 && Math.abs(q.y - y0) < 330)
          nimm(q.x, q.y, q.h, false, q.con ? 'pine' : DORFART[q.kind] || 'ash');
    }
    if (FOREST && FOREST.trunks && waldHier > 0) {
      const A = FOREST.trunks;
      for (let i = 0; i < A.length; i += 9)
        if (hyp(A[i] - x0, A[i + 1] - y0) < 110) nimm(A[i], A[i + 1], 17, false, 'pine');
    }
    // a wood is where many stand together
    if (waldHier < 0.3) {
      const M = new Map(),
        key = q => Math.round(q[0] / 24) + ',' + Math.round(q[1] / 24);
      for (const q of O.wald) M.set(key(q), (M.get(key(q)) || 0) + 1);
      const dicht = O.wald.filter(q => M.get(key(q)) >= 6);
      if (dicht.length > 5) O.wald = dicht;
    }
    for (const r of KLANGHAUS.daecher())
      if (r.haus !== 'carport' && hyp(r.c[0] - x0, r.c[1] - y0) < 80) O.dach.push([r.c[0], r.c[1], r.h + 0.9, 3]);
    for (const b of (VILLAGE && VILLAGE.bld) || []) {
      const d = hyp(b.cx - x0, b.cy - y0);
      if (!(d < 170)) continue;
      const h = 6.5 + (Number.isFinite(b.h) ? Math.min(6, b.h * 0.6) : 2);
      O.dorf.push([b.cx, b.cy, h, h]);
      if (d > 8) O.dach.push([b.cx, b.cy, h, h]);
    }
    for (let i = -8; i <= 8; i++) {
      const t = clamp(STREAM.loc(x0, y0)[0] + i * 6, STREAM.tLim[0], STREAM.TE),
        p = STREAM.wpt(t, STREAM.cOff(t) + (i % 2 ? 1.6 : -1.6));
      if (hyp(p[0] - x0, p[1] - y0) < 70) O.bach.push([p[0], p[1], 0.7, 1]);
    }
    // the rim of a planned pond
    for (const L of GB3D.LIVE.values()) {
      const it = L.it;
      if (!/^teich/.test(it.typ) || !L.group || !L.group.visible || hyp(it.x - x0, it.y - y0) > 70) continue;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283,
          u = Math.cos(a) * ((it.o && it.o.w) || 3) * 0.4,
          v = Math.sin(a) * ((it.o && it.o.d) || 2) * 0.4;
        O.teich.push([it.x + u * L.r.c - v * L.r.s, it.y + u * L.r.s + v * L.r.c, 0.05, 0]);
      }
    }
    return (ORTE = O);
  }
  // what the plan has planted: its trees and shrubs, young as they are
  function geplantePflanzen(nimm) {
    try {
      const D = GPLAN.data && GPLAN.data.db;
      for (const q of (D && GPLAN.state && GPLAN.state.items) || []) {
        const p = D.byId && (D.byId.get ? D.byId.get(q.id) : D.byId[q.id]);
        if (!p || !p.hoehe_m || p.hoehe_m[1] < 1.6) continue;
        const h = Math.min(p.hoehe_m[0], p.pflanzhoehe_m ? p.pflanzhoehe_m + 2 : 3);
        nimm(q.x, q.y, h, true, (p.name || '') + ' ' + (p.art || ''));
      }
    } catch (e) {
      melde(e);
    }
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
  // the one of a list with the greatest worth within `bis` metres
  function naechste(L, bis, wert) {
    let best = null,
      bw = 0;
    for (const q of L) {
      if (Math.abs(q[0] - OHR.x) > bis || Math.abs(q[1] - OHR.y) > bis) continue;
      const w = wert(q);
      if (w > bw) {
        bw = w;
        best = q;
      }
    }
    return best;
  }
  // (the perches above come with their height over the ground; the land rises towards the Klinge)
  const gelaende = (x, y) => {
    const z = KERN.ground(x, y);
    return Number.isFinite(z) ? z : 0;
  };
  function platz(art, wo, lage) {
    const q = platz0(art, wo, lage);
    return q && [q[0], q[1], q[2] + gelaende(q[0], q[1])];
  }
  function platz0(art, wo, lage) {
    const O = orte();
    if (wo === 'teich') return O.teich.length ? O.teich[Math.floor(zuf() * O.teich.length)] : null;
    if (!O.baum.length && !O.dorf.length) {
      // the towns: no list of their trees – somebody sits on the gables there too
      if (waldHier > 0.4 || !['baum', 'busch', 'dach', 'dorf'].includes(wo)) return null;
      const a = zw(0, 6.283),
        d = zw(18, 85);
      return [OHR.x + Math.sin(a) * d, OHR.y + Math.cos(a) * d, zw(6, 13), 9];
    }
    if (wo === 'himmel') {
      if (waldHier > 0.4) return null;
      const a = zw(0, 6.283),
        d = zw(55, 130);
      return [OHR.x + Math.sin(a) * d, OHR.y + Math.cos(a) * d, zw(45, 80), 1];
    }
    if (wo === 'dach' || (art === 'amsel' && lage === 'abend' && zuf() < 0.75)) {
      const q = waehle(O.dach, 5, 110);
      if (q) return q;
    }
    if (wo === 'dorf') return waehle(O.dorf, 6, 150);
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
    // (others have their say too: in the futures' dead forest hardly anybody is left, zukunft/zk_zeitwelt_ton.js – what the weather says is in the rules)
    const amb = WETTER.S.amb ? WETTER.S.amb.birds : 1,
      fremd = audio.vogelmass && !S.probe ? clamp(audio.vogelmass() / Math.max(0.04, amb), 0, 1) : 1,
      L = KLANGREIN.stunde(Z, W)
        .map(e => ({ ...e, v: e.v * fremd, ruf: e.ruf * fremd }))
        .filter(e => e.v > 0.02 || e.ruf > 0.03);
    wunsch.clear();
    for (const e of L) wunsch.set(e.art, e);
    S.chor = KLANGREIN.chor(Z, W) * fremd;
    S.ferne = KLANGREIN.chor(Z); // (the recorded murmur of the far ones: audio/audio.js knows the weather itself)
    // whose hour is over, or who is out of earshot, falls silent
    for (let i = S.voegel.length - 1; i >= 0; i--) {
      const b = S.voegel[i],
        d = hyp(b.p[0] - OHR.x, b.p[1] - OHR.y),
        weit = b.wo === 'fern' ? 420 : b.wo === 'wald' ? 280 : 175;
      if (!wunsch.has(b.art) || d > weit) S.voegel.splice(i, 1);
    }
    // when evening comes the blackbird moves to the ridge
    for (const b of S.voegel) {
      const e = wunsch.get(b.art);
      if (b.lage === e.lage || b.singt) continue;
      if (b.art === 'amsel' && (e.lage === 'abend' || b.lage === 'abend')) {
        const q = platz(b.art, b.wo, e.lage);
        if (q) b.p = q;
      }
      b.lage = e.lage;
    }
    let neu = 0; // three newcomers at a time: nobody notices, and no picture waits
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
      for (; da < n && neu < 3 && S.voegel.length < 26; da++) {
        const p = platz(e.art, V.wo, e.lage);
        if (!p) break;
        neu++;
        S.voegel.push({
          art: e.art,
          wo: V.wo,
          V: KLANGVOGEL.vogel(e.art, 1 + Math.floor(zuf() * 1e6)),
          p,
          lage: e.lage,
          t: S.t + zw(0.2, 7) / clamp(e.v, 0.15, 1),
          singt: null,
        });
      }
    }
    return neu >= 3;
  }
  // the frogs fall silent when somebody walks up to the pond; the nearest jumps in
  function scheu(b) {
    const d = hyp(b.p[0] - OHR.x, b.p[1] - OHR.y);
    if (P.mode !== 'walk' || d > 5.5 || P.speed < 0.3) return false;
    b.t = S.t + zw(14, 40);
    for (const M of S.stimmen) if (M.art === b.art && M.p === b.p) M.v = 0;
    if (d < 3 && !(b.sprung > S.t)) {
      b.sprung = S.t + 45;
      const p = b.p;
      auftrag(
        kurz(() => KLANGSCHRITT.schritt('wasser', zuf, { nass: 1, lauf: 0.2 })),
        r => spiele(puffer(r.x), p, 0.8, { art: 'platsch', ref: 2.5, laub: 0, rate: 1.35, fest: true })
      );
    }
    return true;
  }
  function vogelTakt() {
    for (const b of S.voegel) {
      if (b.wo === 'teich' && scheu(b)) continue;
      if (b.t > S.t || b.singt) continue;
      const e = wunsch.get(b.art);
      if (!e) continue;
      let n = S.imBau || 0,
        gleich = false;
      for (const s of S.stimmen)
        if (s.vogel) {
          n++;
          if (s.art === b.art && s.bis > S.t + 0.3) gleich = true;
        }
      // two of a kind answer each other rather than sing at once
      if (gleich && zuf() < 0.7) {
        b.t = S.t + zw(0.5, 2.4);
        continue;
      }
      if (n >= MAXV || weg(b.p).v * db(KLANGVOGEL.ARTEN[b.art].db) < 0.02) {
        b.t = S.t + zw(1, 5);
        continue;
      }
      const ruf = zuf() > e.v / (e.v + 0.45 * e.ruf + 1e-6),
        lage = ruf ? 'ruf' : e.lage,
        plan = KLANGVOGEL.strophe(b.V, zuf, { lage }),
        eifer = clamp(ruf ? e.ruf * 1.2 : e.v, 0.1, 1);
      b.singt = plan;
      S.imBau = (S.imBau || 0) + 1;
      auftrag(KLANGVOGEL.rechner(plan), r => {
        S.imBau = Math.max(0, S.imBau - 1);
        b.singt = null;
        b.t = S.t + plan.dauer + KLANGVOGEL.pause(b.art, lage, zuf) / eifer;
        const p = b.p.map(v => Math.round(v * 10) / 10);
        merke({ art: b.art, lage, p, d: Math.round(weg(b.p).d), dauer: +plan.dauer.toFixed(2), seed: plan.seed });
        spiele(puffer(r.x), b.p, db(ZIEL + KLANGVOGEL.ARTEN[b.art].db - plan.laut), { art: b.art, vogel: true });
        // now and then it flies on to another perch
        if (zuf() < 0.1) {
          const q = platz(b.art, b.wo, e.lage);
          if (q) b.p = q;
        }
      });
    }
  }
  function merke(e) {
    e.t = +S.t.toFixed(1);
    S.log.push(e);
    if (S.log.length > 80) S.log.shift();
  }
  // how much comes back from all around: more in the wood, hardly anything over fresh snow
  const echo = () => (1 + 0.8 * waldHier) * (1 - 0.7 * W.schnee);
  // ---------------- a voice in the world ----------------
  function spiele(buf, p, v, o = {}) {
    const c = N.ctx,
      g = weg(p, o),
      s = c.createBufferSource(),
      lp = c.createBiquadFilter(),
      a = c.createGain(),
      h = o.drinnen || o.ziel ? null : c.createGain();
    s.buffer = buf;
    if (o.rate) s.playbackRate.value = o.rate;
    lp.type = 'lowpass';
    lp.Q.value = 0.3;
    lp.frequency.value = g.lp;
    a.gain.value = v * g.v;
    s.connect(lp);
    lp.connect(a);
    if (h) {
      h.gain.value = v * g.hall * echo();
      lp.connect(h);
      h.connect(N.hallIn);
    }
    const ziel = o.ziel || (o.drinnen ? N.innen : N.nat);
    let pn = null;
    if (c.createStereoPanner) {
      pn = c.createStereoPanner();
      pn.pan.value = g.pan;
      a.connect(pn);
      pn.connect(ziel);
    } else a.connect(ziel);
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
  // whoever turns his head or walks hears them from elsewhere: ten times a second (drops are over before that)
  function folge() {
    const t = N.ctx.currentTime;
    for (const M of S.stimmen) {
      if (M.o.fest) continue;
      const g = weg(M.p, M.o);
      M.a.gain.setTargetAtTime(M.v * g.v, t, 0.07);
      if (M.h) M.h.gain.setTargetAtTime(M.v * g.hall * echo(), t, 0.15);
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
    teich: 'wasser',
    'teich-frei': 'wasser',
    'teich-rund': 'wasser',
    'teich-lang': 'wasser',
    wasserlauf: 'wasser',
    'wasserlauf-frei': 'wasser',
  };
  const UMRISS = new WeakMap();
  // what is planned at (x, y): { art, haus: a closed house and one stands in it, offen: under an open roof }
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
      const T0 = GBKAT.typ(it.typ),
        haus = T0 && (T0.kind === 'haus' || T0.kind === 'offen');
      if (!drin && !(haus && Math.abs(u) < o.w / 2 + 1 && Math.abs(v) < o.d / 2 + (o.veranda || 0) + 1)) continue;
      const art =
        o.belag ||
        (it.typ === 'beet-frei' &&
          { steingarten: 'splitt', kiesbeet: 'splitt', gemuese: 'erde', leer: 'erde' }[o.pflanzung]) ||
        FLAECHE[it.typ] ||
        null;
      if (haus) best = { typ: it.typ, haus: drin && T0.kind === 'haus', offen: T0.kind === 'offen' && drin, id: it.id };
      else if (art && !(best && best.haus)) best = { typ: it.typ, art, id: it.id };
    }
    return best;
  }
  const STRASSE = ['asphalt', 'beton', 'pflaster', 'kies', 'erde', 'gras'];
  function boden(x, y, z) {
    const [, t] = floorInfo(x, y, z),
      G = geplant(x, y),
      // (the pavilion has its own rule for inside: audio/audio.js)
      drin = KERN.inside(x, y, z) || !!(G && G.haus) || (hyp(x - P.x, y - P.y) < 1.2 && audio.inside());
    const B = {
      t: t === 'ladder' ? 'leiter' : t === 'ground' ? 'boden' : t === 'stone' ? 'stein' : 'holz',
      art: null,
      dach: drin || !!(G && G.offen),
      hohl: false,
      laub: 0,
      nass: W.nass,
      schnee: W.schnee,
      frost: W.frost,
    };
    if (B.t === 'boden') {
      const steg = STREAM.onBridge(x, y);
      if (STREAM.inWater(x, y) && (!steg || z < -0.4)) B.art = 'wasser';
      else if (steg) {
        // the slab over the culvert: old concrete today, asphalt later (garden/stream.js) – hard either way
        B.t = 'stein';
        B.art = 'platten';
      } else if (G && G.art) B.art = G.art;
      else if (gravelMask(x, y) > 100 / 255) B.art = 'kies';
      else {
        let r = null;
        try {
          r = KERN.surface(x, y);
        } catch (e) {}
        if (r && r.e > -0.15) B.art = STRASSE[r.surf] || 'gras';
        else B.art = waldHier > 0.6 ? 'waldboden' : halme(x, y) > 0.28 ? 'wiese' : 'gras';
      }
      // from the end of October leaves lie under the crowns and the hedges, until spring there less and less
      if (drin && B.art === 'gras') B.art = 'erde'; // (no lawn grows in a house)
      if (Z.doy > 296 || Z.doy < 84)
        B.laub = laubUnten(x, y) * (Z.doy > 296 ? clamp((Z.doy - 296) / 16, 0, 1) : clamp((84 - Z.doy) / 60, 0, 1));
    } else if (B.t !== 'leiter') {
      if (G && G.art) {
        B.art = G.art;
        B.t =
          G.art === 'holz' || G.art === 'bohlen' ? 'holz' : G.art === 'platten' || G.art === 'tritt' ? 'stein' : B.t;
      }
      // boards out of doors lie over a hollow, a floor in a house does not
      B.hohl = !drin;
    }
    return B;
  }
  // how high the grass stands there today (m) – the vegetation's own map and year (bewuchs/bw_karte.js, bw_phaeno.js)
  function halme(x, y) {
    try {
      const k = BWPHAENO.K[BWKARTE.codeAt(x, y) & 31];
      return k ? BWPHAENO.heightAt(k, Z.doy) : 0;
    } catch (e) {
      return 0;
    }
  }
  function laubUnten(x, y) {
    const O = orte();
    let m = 0;
    for (const q of O.baum) {
      const r = Math.max(2, q[3] * 0.36) + 1.6,
        d = hyp(q[0] - x, q[1] - y);
      if (d < r && q[4] !== 'pine') m = Math.max(m, clamp((r - d) / 1.8, 0, 1));
    }
    for (const q of O.busch) if (m < 0.8 && hyp(q[0] - x, q[1] - y) < 1.5) m = 0.8;
    return m;
  }
  // computed ahead: three steps of the ground one walks on, each used once
  const VORRAT = new Map();
  let fuss = 1;
  const eile = () => clamp((P.speed - 2.9) / 1.8, 0, 1);
  function vorrat(B, lauf) {
    const k = B.art + '|' + (lauf > 0.4 ? 1 : 0) + '|' + Math.round(B.nass * 2);
    let L = VORRAT.get(k);
    if (!L) {
      VORRAT.set(k, (L = []));
      if (VORRAT.size > 10) VORRAT.delete(VORRAT.keys().next().value);
    }
    if (L.length < 3 && !(L.offen > S.t)) {
      L.offen = S.t + 0.15;
      auftrag(
        kurz(() => KLANGSCHRITT.schritt(B.art, zuf, { nass: B.nass, lauf })),
        r => L.push(puffer(r.x)),
        true
      );
    }
    return L;
  }
  function schritt(typ, laut, stufe) {
    if (S.aus || typ === 'ladder' || !graph()) return false;
    try {
      ohr();
      if (!S.t0) lageJetzt();
      const r = boden(P.x, P.y, P.feet),
        B = KLANGREIN.belag(r);
      // floors indoors and the stairs of the houses keep their recordings
      if (!B || B.art === 'diele' || (stufe && r.t === 'holz' && r.dach)) return false;
      const lauf = eile(),
        b = vorrat(B, lauf).shift() || puffer(KLANGSCHRITT.schritt(B.art, zuf, { nass: B.nass, lauf, stufe })),
        c = N.ctx,
        s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.playbackRate.value = zw(0.97, 1.03);
      g.gain.value = laut * zw(0.86, 1.06);
      s.connect(g);
      // left foot, right foot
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

  // somebody else's step at (x, y), by what lies there (false: none ready – the caller keeps its own sound)
  function schrittBei(x, y, laut = 0.3) {
    if (S.aus || !audio.ready() || !graph()) return false;
    try {
      const B = KLANGREIN.belag(boden(x, y, KERN.ground(x, y) + 0.2)),
        b = B && vorrat(B, 0).shift();
      if (!b) return false;
      spiele(b, [x, y, 0.1], laut * 2.4, {
        art: 'schritt',
        ref: 3,
        laub: 0,
        rate: zw(0.93, 1.07),
        ziel: N.sfx,
        fest: true,
      });
      return true;
    } catch (e) {
      melde(e);
      return false;
    }
  }

  // ---------------- what goes on and on: loops, faded in and out, at their place ----------------
  const BUF = new Map(), // 'blech|1' → { buf, t: last asked for }
    LAUF = new Map(); // name → { s, lp, a, pn, art, laut, gehoert }
  function schleife(k, art, dichte) {
    let b = BUF.get(k);
    if (!b) {
      BUF.set(k, (b = { buf: null, t: S.t }));
      auftrag(KLANGWETTER.schleife(art, dichte), r => (b.buf = puffer(r.x)));
    }
    b.t = S.t;
    return b.buf;
  }
  // a loop wished for in this round: v its loudness (1 = as made), p its place or null (all around, overhead)
  function halte(name, art, dichte, p, v, o = {}) {
    if (!(v > 0.0016)) return;
    const k = art + '|' + dichte,
      buf = schleife(k, art, dichte),
      c = N.ctx;
    let M = LAUF.get(name);
    if (M && M.art !== k) {
      ende(name, M);
      M = null;
    }
    if (!M) {
      if (LAUF.size >= MAXL || !buf) return;
      const s = c.createBufferSource(),
        lp = c.createBiquadFilter(),
        a = c.createGain(),
        ziel = o.drinnen ? N.innen : N.nat;
      s.buffer = buf;
      s.loop = true;
      s.playbackRate.value = o.rate || zw(0.96, 1.04);
      lp.type = 'lowpass';
      lp.Q.value = 0.3;
      lp.frequency.value = 3000;
      a.gain.value = 0;
      s.connect(lp);
      lp.connect(a);
      let pn = null;
      if (p && c.createStereoPanner) {
        pn = c.createStereoPanner();
        a.connect(pn);
        pn.connect(ziel);
      } else a.connect(ziel);
      s.start(c.currentTime + 0.01, zuf() * buf.duration * 0.9);
      LAUF.set(name, (M = { s, lp, a, pn, art: k }));
    }
    M.gehoert = S.runde;
    const t = c.currentTime,
      g = p ? weg(p, { ref: o.ref || 8, laub: 0, drinnen: o.drinnen }) : { v: 1, lp: 17000, pan: 0 };
    M.laut = v * g.v;
    M.a.gain.setTargetAtTime(M.laut, t, o.traege || 0.25);
    M.lp.frequency.setTargetAtTime(Math.min(g.lp, o.lp || 17000), t, 0.2);
    if (M.pn) M.pn.pan.setTargetAtTime(g.pan, t, 0.12);
  }
  function ende(name, M) {
    LAUF.delete(name);
    const t = N.ctx.currentTime;
    M.a.gain.setTargetAtTime(0, t, 0.35);
    M.s.stop(t + 1.8);
    M.s.onended = () => {
      for (const n of [M.s, M.lp, M.a, M.pn]) if (n) n.disconnect();
    };
  }
  function runde() {
    S.runde = (S.runde || 0) + 1;
    RAUM = P.mode === 'walk' && !((oben() || OHR).hoch > 0.02) ? KLANGHAUS.raum(P.x, P.y, P.feet + 0.1) : null; // v25-erleben: hoch
    regnen();
    wehen();
    fliessen();
    brennen();
    for (const [name, M] of LAUF) if (M.gehoert !== S.runde) ende(name, M);
    // what nobody has asked for in two minutes is thrown away (a megabyte a loop)
    for (const [k, b] of BUF) if (b.buf && S.t - b.t > 120) BUF.delete(k);
  }

  // ---------------- rain on what it falls on ----------------
  // out of doors the roofs nearby, overhead when one stands under one; on leaves and on water; then the eaves and the downpipe, some minutes longer
  const UEBER = { blech: 0.62, wagen: 0.75, glas: 0.8, plane: 0.7, schindel: 0.75, ziegel: 0.5, gruen: 0.35 }, // under the roof
    DANEBEN = { blech: 0.6, wagen: 0.5, glas: 0.55, plane: 0.55, schindel: 0.45, ziegel: 0.6, gruen: 0.16 }; // 5 m beside it
  let nachlauf = 0; // what still runs off the roofs, 0 … 1
  function regnen() {
    const R = KLANGREIN.regen(W.regen),
      nass = R.v > 0,
      tau = W.schnee > 0.1 && W.temp > 1.2 ? clamp((W.temp - 1) / 6, 0.12, 0.8) : 0; // the snow on the roofs melts
    nachlauf += ((nass ? 1 : 0) - nachlauf) * (nass ? 0.02 : 0.0022);
    S.ueber = null;
    S.tropft = [];
    S.blattTropf = 0;
    if (P.mode === 'top' || (!nass && !tau && nachlauf < 0.02)) return;
    const x = OHR.x,
      y = OHR.y,
      D = [];
    for (const r of KLANGHAUS.daecher()) {
      const k = KLANGHAUS.kante(r, x, y);
      if (k.d < 24) D.push({ r, d: k.d, p: k.p });
    }
    D.sort((a, b) => a.d - b.d);
    const drunter = RAUM ? RAUM.dach : P.mode === 'walk' ? KLANGHAUS.unter(P.x, P.y, P.feet) : null;
    const regne = (name, art, p, v, o) => {
      for (let k = 0; k < 3; k++) if (R.w[k] > 0.05) halte(name + k, art, k, p, v * R.w[k] * R.v, o);
    };
    if (nass) {
      if (drunter) {
        // overhead: from everywhere – the caravan under the carport hears the sheet above it dulled
        const wagen = RAUM && RAUM.haus === 'wohnwagen';
        S.ueber = drunter.deck;
        regne('ueber', drunter.deck, null, UEBER[drunter.deck] * (wagen ? 0.4 : 1), {
          drinnen: true,
          lp: wagen ? 1400 : 17000,
        });
      }
      let n = 0;
      for (const q of D)
        if (q.r !== drunter && n++ < 2)
          regne('dach' + q.r.id, q.r.deck, [q.p[0], q.p[1], q.r.h], DANEBEN[q.r.deck], { ref: 5 });
      if (!RAUM) {
        const K =
            blattJetzt > 0.25 && naechste(orte().krone, 12, q => (q[3] > 4 ? q[3] / (3 + hyp(q[0] - x, q[1] - y)) : 0)),
          B = wasserNah(x, y);
        if (K) regne('blaetter', 'laub', K, 0.8 * blattJetzt, { ref: 4 });
        if (B.d < 10) regne('wasserhaut', 'wasser', [B.p[0], B.p[1], -0.4], 0.55, { ref: 3 });
      }
    }
    // the eaves: every spot drips at its own beat, slower and slower when the rain is over
    const q = nass ? clamp(0.35 + W.regen * 0.45, 0.35, 2.4) : Math.max(nachlauf > 0.03 ? nachlauf * 0.7 : 0, tau);
    if (q > 0)
      for (const e of D.slice(0, 2)) {
        if (e.d > 14) break;
        for (const T0 of traufe(e.r))
          if (T0.naechst === undefined || T0.naechst < S.t - 3) T0.naechst = S.t + zuf() * T0.takt;
        S.tropft.push([e.r, q]);
      }
    // under trees it goes on dripping
    if (P.mode === 'walk' && !RAUM) S.blattTropf = blattJetzt * (nass ? 2.5 : clamp(nachlauf * 2.2, 0, 1.6));
    // the downpipe
    for (const e of D) {
      if (!e.r.rinne || e.d > 14) continue;
      const v = nass ? clamp(0.25 + W.regen * 0.18, 0, 1) * nachlauf : nachlauf * nachlauf * 0.6;
      halte('rinne' + e.r.id, 'rinne', 1, [e.r.rinne[0], e.r.rinne[1], 0.8], v * 1.1, { ref: 1.8 });
    }
  }
  const TROPFSTELLEN = new Map();
  function traufe(r) {
    const k = r.id + '|' + r.c[0].toFixed(1) + '|' + r.c[1].toFixed(1) + '|' + r.az.toFixed(0);
    let L = TROPFSTELLEN.get(k);
    if (L) return L;
    L = [];
    for (const [ax, ay, bx, by] of r.traufen) {
      const n = clamp(Math.round(hyp(bx - ax, by - ay) * 1.1), 2, 7);
      for (let i = 0; i < n; i++) {
        const u = (i + zw(0.15, 0.85)) / n,
          x = ax + (bx - ax) * u,
          y = ay + (by - ay) * u;
        let auf = 'boden';
        try {
          const b = boden(x, y, KERN.ground(x, y));
          // where it always drips a small puddle stands
          auf = zuf() < 0.4 ? 'wasser' : b.t !== 'boden' || b.art === 'platten' || b.art === 'kies' ? 'stein' : 'boden';
        } catch (e) {}
        L.push({ p: [x, y, 0.05], takt: lw(0.35, 2.4), f: lw(0.82, 1.22), auf, v: zw(0.55, 1) });
      }
    }
    if (TROPFSTELLEN.size > 30) TROPFSTELLEN.clear();
    TROPFSTELLEN.set(k, L);
    return L;
  }
  const TROPFEN = new Map();
  function tropfen(auf) {
    let L = TROPFEN.get(auf);
    if (!L) TROPFEN.set(auf, (L = []));
    if (L.length < 5 && !(L.offen > S.t)) {
      L.offen = S.t + 0.05;
      auftrag(
        kurz(() => KLANGWETTER.tropfen(auf, zuf)),
        r => L.push(puffer(r.x))
      );
    }
    return L.length ? L[Math.floor(zuf() * L.length)] : null;
  }
  const kleine = () => S.stimmen.reduce((n, s) => n + (s.vogel ? 0 : 1), 0);
  function tropfenTakt(dt) {
    if (!S.tropft.length && !S.blattTropf) return;
    let n = 0;
    const platzDa = MAXD - kleine();
    const fall = (auf, p, v, rate) => {
      const b = n < platzDa && n < 4 ? tropfen(auf) : null;
      if (!b) return;
      n++;
      spiele(b, p, v, { art: 'tropfen', ref: 3, laub: 0, rate, fest: true });
    };
    for (const [r, q] of S.tropft)
      for (const T0 of traufe(r)) {
        if (!(T0.naechst <= S.t)) continue;
        T0.naechst = S.t + (T0.takt / q) * zw(0.9, 1.12);
        fall(T0.auf, T0.p, T0.v * 1.5, T0.f * zw(0.98, 1.02));
      }
    if (S.blattTropf > 0 && zuf() < S.blattTropf * dt * 3) {
      const K = naechste(orte().krone, 9, q => (q[3] > 3.5 ? 1 / (1.5 + hyp(q[0] - OHR.x, q[1] - OHR.y)) : 0));
      if (K) {
        const a = zuf() * 6.283,
          d = Math.sqrt(zuf()) * K[3] * 0.36,
          p = [K[0] + Math.sin(a) * d, K[1] + Math.cos(a) * d, zw(0.05, 1.2)];
        fall(zuf() < 0.7 ? 'laub' : 'boden', p, zw(0.6, 1.3), zw(0.8, 1.25));
      }
    }
  }

  // ---------------- the wind, crown by crown ----------------
  // four crowns at most, each with the voice of its kind, louder and brighter with the gust that moves it: the same sway as in the picture (wetter/wx_wind.js)
  let KRONEN = [],
    kronenT = -9;
  const WINDART = { laub: 'laubwind', flirr: 'flirr', nadel: 'nadel', trocken: 'trocken', kahl: 'kahl', halm: 'halm' };
  function wehen() {
    if (P.mode === 'top') return;
    const k =
        W.gustK !== null
          ? W.gustK
          : W.wind > 2.5 && !S.probe
            ? WETTER.fall.S.gustK || 0
            : 0.5 + 0.5 * Math.sin(S.t * 0.31) * Math.sin(S.t * 0.13 + 1),
      w = W.wind + Math.max(0, W.gust - W.wind) * clamp(k, 0, 1);
    S.windJetzt = w;
    if (S.t - kronenT > 1.1) {
      kronenT = S.t;
      const alt = new Set(KRONEN.map(q => q.id)),
        C = [];
      for (const q of orte().krone) {
        const d = hyp(q[0] - OHR.x, q[1] - OHR.y),
          K = KLANGREIN.krone(q[4], { laub: laubVon(q[4]).anteil, gelb: laubVon(q[4]).gelb }),
          id = q[0].toFixed(1) + ',' + q[1].toFixed(1);
        // (who sounds already stays a little longer: no coming and going at every step)
        C.push({ id, q, K, g: ((Math.min(q[3], 14) * K.v) / (4 + d)) * (alt.has(id) ? 1.35 : 1) });
      }
      C.sort((a, b) => b.g - a.g);
      KRONEN = [];
      for (const c of C) {
        if (KRONEN.some(e => e.K.art === c.K.art && hyp(e.q[0] - c.q[0], e.q[1] - c.q[1]) < 9)) continue;
        c.p = [c.q[0], c.q[1], c.q[2] + gelaende(c.q[0], c.q[1])];
        KRONEN.push(c);
        if (KRONEN.length >= 4) break;
      }
    }
    const sway = WXWIND.U.wxSw.value,
      z = sway[0] > 0 ? sway[2] : S.t;
    for (const c of KRONEN) {
      // the crown's own swing, as its leaves show it
      const ph = c.q[0] * 0.21 - c.q[1] * 0.17,
        sw = 0.5 + 0.5 * (0.6 * Math.sin(z * 1.3 + ph) + 0.4 * Math.sin(z * 2.9 + ph * 1.7)),
        wk = w * (0.72 + 0.42 * sw),
        v = db(KLANGREIN.windLaut(wk) + 22) * c.K.v * clamp(Math.sqrt(c.q[3] / 9), 0.4, 1.3);
      halte('krone' + c.id, WINDART[c.K.art], 1, c.p, v, { ref: 8, lp: 1500 + 1150 * wk, traege: 0.3 });
    }
  }

  // ---------------- the brook ----------------
  // louder where it has to bend, falls into the culvert or runs down a step; what is planned at the water counts too
  let SCHNELLEN = null;
  function schnellen() {
    if (SCHNELLEN) return SCHNELLEN;
    const O = [],
      c = t => STREAM.cOff(t),
      krumm = t => Math.abs(c(t + 1.5) - 2 * c(t) + c(t - 1.5)),
      auf = (t, v) => {
        const p = STREAM.wpt(t, c(t));
        if (!O.some(q => hyp(q[0] - p[0], q[1] - p[1]) < 6)) O.push([p[0], p[1], -0.5, v]);
      };
    for (const u of [-1.7, 1.7]) {
      const p = STREAM.wpt(STREAM.TB + u, c(STREAM.TB + u));
      O.push([p[0], p[1], -0.5, 1.25]); // the culvert's two mouths
    }
    for (const s of STREAM.STAIRS || []) auf(s.t, 0.9);
    for (let t = STREAM.tLim[0] + 2; t < Math.min(STREAM.TE, STREAM.tLim[1]) - 2; t += 0.5) {
      const k = krumm(t);
      if (k > 0.05 && k >= krumm(t - 0.5) && k > krumm(t + 0.5)) auf(t, 0.8);
    }
    return (SCHNELLEN = O);
  }
  const wasserNah = (x, y) => {
    const t = clamp(STREAM.loc(x, y)[0], STREAM.tLim[0], STREAM.TE),
      p = STREAM.wpt(t, STREAM.cOff(t));
    return { p, d: hyp(p[0] - x, p[1] - y) };
  };
  function fliessen() {
    if (P.mode === 'top') return;
    const L = [];
    const nimm = q => {
      const d = hyp(q[0] - OHR.x, q[1] - OHR.y);
      if (d < 17) L.push({ q, d });
    };
    schnellen().forEach(nimm);
    for (const G of GB3D.LIVE.values())
      if (G.group && G.group.visible && /staustufe|quellstein|wasserlauf|bachlauf|kaskade|wasserfall/.test(G.it.typ))
        nimm([G.it.x, G.it.y, 0, 1.2]);
    // after rain it carries more
    const voll = 1 + 0.7 * W.nass + 0.4 * clamp(W.regen / 4, 0, 1);
    L.sort((a, b) => a.d - b.d);
    for (const { q } of L.slice(0, 2)) {
      const eigen = Math.abs(Math.sin(q[0] * 3.1 + q[1])) % 1; // every place gurgles at its own pitch
      halte('bach' + q[0].toFixed(0) + '_' + q[1].toFixed(0), 'gurgel', 1, q, 0.6 * q[3] * voll, {
        ref: 2.6,
        rate: 0.9 + 0.2 * eigen,
      });
    }
    if (audio.hasLoop('brook')) audio.loopVol('brook', 0.9 * voll);
  }

  // ---------------- fire ----------------
  // whoever tends a fire says so now and then (garden/garten_in.js, gg/gg_feuer.js): it lives three seconds longer each time
  const FEUER = new Map();
  function feuer(p, art = 'ofen') {
    if (S.aus || !audio.ready() || !graph()) return false;
    const id = p[0].toFixed(1) + ',' + p[1].toFixed(1),
      f = FEUER.get(id) || { t: S.t + zw(0.3, 2) };
    f.p = [p[0], p[1], p[2] === undefined ? 0.6 : p[2]];
    f.art = art;
    f.bis = S.t + 3;
    FEUER.set(id, f);
    return true;
  }
  const KNACKS = { feuer: [], holz: [] };
  function knack(art) {
    const L = KNACKS[art];
    if (L.length < 4 && !(L.offen > S.t)) {
      L.offen = S.t + 0.1;
      auftrag(
        kurz(() => KLANGWETTER.knacken(art, zuf)),
        r => L.push(puffer(r.x))
      );
    }
    return L.shift() || null;
  }
  let holzT = 20;
  function brennen() {
    const drinnen = !!RAUM;
    for (const [id, f] of FEUER) {
      if (f.bis < S.t) {
        FEUER.delete(id);
        continue;
      }
      halte('feuer' + id, f.art, 1, f.p, f.art === 'ofen' ? 1.1 : 1.6, { ref: 2.4, drinnen });
      if (f.t > S.t) continue;
      f.t = S.t + lw(0.5, 5);
      const b = knack('feuer');
      if (b)
        spiele(b, f.p, zw(0.25, 0.9), { art: 'knacken', ref: 2.6, laub: 0, rate: zw(0.8, 1.3), drinnen, fest: true });
    }
    // the quiet of a wooden house: only its timber gives now and then
    if (RAUM && RAUM.wand === 'holz' && RAUM.auf < 0.3 && (holzT -= 0.1) <= 0) {
      const b = knack('holz'),
        r = RAUM.dach;
      holzT = b ? zw(14, 55) : 0.5;
      if (b)
        spiele(b, [r.c[0] + zw(-r.hx, r.hx), r.c[1] + zw(-r.hy, r.hy), zw(0.3, 2.3)], zw(0.5, 1), {
          art: 'holz',
          ref: 2.4,
          laub: 0,
          drinnen,
          fest: true,
        });
    }
  }

  // ---------------- cranes ----------------
  // a flock comes over every few minutes on the days they travel: to the south-west in autumn, back in spring
  let ZUG = null,
    zugT = 40;
  function kranichTakt(dt) {
    const e = wunsch.get('kranich');
    if (!ZUG) {
      if (!e || waldHier > 0.8 || (zugT -= dt * e.v) > 0) return;
      zugT = zw(150, 480);
      const w = ((Z.doy > 200 ? 228 : 48) + zw(-14, 14)) * (Math.PI / 180),
        r = [Math.sin(w), Math.cos(w)],
        q = zw(-260, 260);
      ZUG = {
        V: KLANGVOGEL.vogel('kranich', 1 + Math.floor(zuf() * 1e6)),
        r, // where they fly
        m: [OHR.x + r[1] * q, OHR.y - r[0] * q], // where they pass
        h: zw(180, 380),
        n: zw(3, 6),
        l: -640,
        t: S.t,
      };
    }
    ZUG.l += dt * 14;
    const p = [ZUG.m[0] + ZUG.r[0] * ZUG.l, ZUG.m[1] + ZUG.r[1] * ZUG.l, ZUG.h];
    ZUG.p = p;
    for (const M of S.stimmen) if (M.art === 'kranich') M.p = p;
    if (ZUG.l > 900) {
      ZUG = null;
      KLANGZUG.weg();
      return;
    }
    // seen by day, as far as the air allows
    if (Z.min > Z.auf - 20 && Z.min < Z.unter + 20 && hyp(p[0] - OHR.x, p[1] - OHR.y, p[2]) < Math.min(1100, W.sicht))
      KLANGZUG.zeige(p, ZUG.r, S.t);
    else KLANGZUG.weg();
    if (ZUG.t > S.t || ZUG.baut) return;
    ZUG.baut = true;
    const Q = ZUG,
      plan = KLANGVOGEL.strophe(Q.V, zuf, { sek: 7, n: Q.n, jung: Z.doy > 200 });
    auftrag(KLANGVOGEL.rechner(plan), r => {
      Q.baut = false;
      Q.t = S.t + plan.dauer - 1.1;
      const d = Math.round(hyp(Q.p[0] - OHR.x, Q.p[1] - OHR.y, Q.h));
      merke({ art: 'kranich', lage: 'zug', p: Q.p.map(Math.round), d, dauer: +plan.dauer.toFixed(1), seed: plan.seed });
      spiele(puffer(r.x), Q.p, db(ZIEL + 4 - plan.laut), { art: 'kranich', ref: 65, laub: 0 });
    });
  }

  // ---------------- each picture ----------------
  const T = { lage: 0, volk: 0, folge: 0, fuss: 0, runde: 0 };
  function takt(dt) {
    if (S.aus) return;
    if (!audio.ready() || !graph()) {
      // no sound: nothing is computed, nobody is waited for
      if (JOBS.length || S.voegel.length || LAUF.size) stille();
      return;
    }
    const t0 = wand();
    dt = Math.min(dt, 0.25);
    S.t += dt;
    // which part took longest of all (tests)
    let t1 = t0;
    const teil = name => {
      const n = wand();
      if (n - t1 > S.lang[1]) S.lang = [name, n - t1, S.t];
      t1 = n;
    };
    try {
      ohr();
      if ((T.lage -= dt) <= 0) {
        T.lage = 1;
        lageJetzt();
        teil('lage');
      }
      if (!ORTE) {
        orte();
        teil('orte');
      } else if ((T.volk -= dt) <= 0) {
        T.volk = bevoelkere() ? 0.12 : 1.7;
        teil('voelker');
      }
      if ((T.runde -= dt) <= 0) {
        T.runde = 0.1;
        runde();
        teil('runde');
      }
      tropfenTakt(dt);
      vogelTakt();
      kranichTakt(dt);
      teil('stimmen');
      if ((T.folge -= dt) <= 0) {
        T.folge = 0.09;
        folge();
      }
      if (P.mode === 'walk' && P.speed > 0.3 && (T.fuss -= dt) <= 0) {
        T.fuss = 0.12;
        const B = KLANGREIN.belag(boden(P.x + P.mvx * 0.6, P.y + P.mvy * 0.6, P.feet));
        if (B && B.art !== 'diele') vorrat(B, eile());
        teil('fuss');
      }
      rechne(SCHEIBE);
      teil('rechnen');
    } catch (e) {
      melde(e);
    }
    const ms = wand() - t0;
    S.ms += (ms - S.ms) * 0.02;
    S.bilder++;
    if (ms > 4) S.teuer++;
    if (ms > S.msMax) S.msMax = ms;
  }
  function stille() {
    JOBS.length = 0;
    S.imBau = 0;
    S.voegel.length = 0;
    S.tropft = [];
    S.blattTropf = 0;
    ZUG = null;
    KLANGZUG.weg();
    // (what was asked for and not made yet has to be asked for again)
    for (const [k, b] of BUF) if (!b.buf) BUF.delete(k);
    for (const [name, M] of LAUF) ende(name, M);
  }
  // ---------------- „Gerade zu hören“: one line for the menu (audio/klang_probe.js) ----------------
  function zeile() {
    if (S.aus || !S.t || !audio.ready()) return '';
    const V = new Map();
    // who sang in the last 25 seconds, the nearest first
    for (const e of S.log) if (e.art && S.t - e.t < 25 && !(V.get(e.art) < e.d)) V.set(e.art, e.d);
    const W0 = [...V].sort((a, b) => a[1] - b[1]).map(([a]) => KLANGVOGEL.ARTEN[a].name),
      laut = (re, m) => [...LAUF].some(([k, M]) => re.test(k) && M.laut > m);
    const D = [];
    if (S.ueber) D.push('Regen auf dem Dach');
    else if (W.regen > 0.05) D.push('Regen');
    if (laut(/^krone/, 0.09)) D.push('Wind in den Bäumen');
    if (laut(/^bach/, 0.12)) D.push('der Bach');
    if (laut(/^feuer/, 0.1)) D.push('das Feuer');
    const L = [...W0.slice(0, 6 - D.length), ...D];
    return L.length ? 'Gerade zu hören: ' + L.join(', ') + '.' : 'Gerade ist es still.';
  }
  KERN.tick(takt, 'audio/klang');
  const API = {
    S,
    schritt,
    schrittBei,
    feuer,
    boden,
    zeile,
    takt,
    // what audio/audio.js asks: does this module do the birds, how full is the choir of the far ones (0 … 1)
    voegelHier: () => !S.aus && S.t > 0,
    chor: () => (S.ferne === undefined ? 1 : S.probe ? S.chor : S.ferne),
    // while one listens to another hour: is it day there? null: it is now
    tag: () => (S.probe && !S.aus ? Z.min > Z.auf - 40 && Z.min < Z.unter + 10 : null),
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
    // the room one stands in, for the muffling of everything outside: { v, lp, hall }; null: out of doors, or in a house that is not of the garden
    raumton: () => (S.aus || !S.t || !RAUM ? null : KLANGREIN.raum(RAUM.wand, RAUM.auf)),
    // the rain on the roof overhead is made here (wetter/wx_ton.js leaves its own out)
    dachRegen: () => !S.aus && !!S.ueber,
    // the garden's own trees and hedges [x, y, height, kind] (tests)
    baeume: () => Object.entries(TREES).flatMap(([k, K]) => K.items.map(i => [i[0], i[1], i[2], k])),
    probe(o) {
      S.probe = o || null;
      S.log.length = 0;
      T.lage = T.volk = T.runde = 0;
      stille();
      nachlauf = 0;
      zugT = o && o.zug ? 0 : 40;
    },
    stand: () => ({
      t: +S.t.toFixed(1),
      ms: +S.ms.toFixed(3),
      msMax: +S.msMax.toFixed(2),
      lang: [S.lang[0], +S.lang[1].toFixed(2), +S.lang[2].toFixed(1)],
      teuer: [S.teuer, S.bilder],
      zeit: { ...Z },
      wetter: { ...W },
      chor: S.chor,
      voegel: S.voegel.map(b => ({
        art: b.art,
        wo: b.wo,
        p: b.p.map(v => +v.toFixed(1)),
        in: +(b.t - S.t).toFixed(1),
      })),
      stimmen: S.stimmen.map(s => ({ art: s.art, vogel: s.vogel, laut: +(s.a.gain.value || 0).toFixed(4) })),
      schleifen: [...LAUF].map(([k, M]) => ({ name: k, art: M.art, laut: +(M.laut || 0).toFixed(4) })),
      raum: RAUM && { haus: RAUM.haus, wand: RAUM.wand, auf: +RAUM.auf.toFixed(2) },
      ueber: S.ueber || null,
      wind: +(S.windJetzt || 0).toFixed(1),
      nachlauf: +nachlauf.toFixed(2),
      zug: ZUG && ZUG.p ? ZUG.p.map(Math.round) : null,
      zugSichtbar: KLANGZUG.da(),
      mb: +([...BUF.values()].reduce((a, b) => a + (b.buf ? b.buf.length * 4 : 0), 0) / 1048576).toFixed(1),
      jobs: JOBS.length,
      gerechnet: S.gerechnet,
      log: S.log.slice(-60),
      fehler: S.fehler,
      boden: P.mode === 'walk' ? boden(P.x, P.y, P.feet) : null,
      orte:
        ORTE && Object.fromEntries(Object.entries(ORTE).flatMap(([k, v]) => (Array.isArray(v) ? [[k, v.length]] : []))),
    }),
  };
  LATE.KLANG = API;
  return API;
})();
window.KLANG = KLANG;
