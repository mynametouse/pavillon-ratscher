// ===================== natur-verweilen: music in the garden, on and off (GGMUSIK) =====================
// Falko, 23.12.2026: „vielleicht sogar Musik, die man ein- und ausschalten kann“. The pieces and tones of gg/gg_musik_rein.js in the game's sound engine:
// three moods, one button in the bar of gg/gg_verweilen.js (M on and off, N the next mood), a small note in the garden mode's top bar while one walks.
// Where a radio or a ukulele stands near, the music comes from there – quieter with every step, from its side, through a small loudspeaker; else it is
// simply there, softly, round about. Tones are worked out one at a time, some seconds before they are heard, and kept as long as they are used.
//   GGMUSIK.an  .schalte(v)  .stimmung(id)  .naechste()  .quelle()  .S  .takt(dt)
//   GGMUSIK.still(who, v)   somebody else makes music now (the guests' band, a song at the fire, a film): this one waits and goes on afterwards
//   GGMUSIK.radio(who, f)   one more radio it can come from: f() → { x, y, z } or null (the one on the guests' table)
// (v26: the only music of the garden – the guests' radio had pieces and a switch of its own)
// Nothing is made before the first time somebody switches it on; switched off, only its button is left.
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { P } from '../game/walkable.js';
import { PLAY, SFX } from '../game/play.js';
import { audio, setSound, toast } from '../audio/audio.js';
import { opt } from '../game/player.js';
import { ABEND } from '../time/abend.js'; // v26
import { GB3D } from '../gbau/gb_3d.js';
import { GGMUSIKREIN } from './gg_musik_rein.js';
import { GGVERWEILEN } from './gg_verweilen.js';
export const GGMUSIK = (() => {
  const M = GGMUSIKREIN,
    VORAUS = 2.2, // s: what lies nearer is handed to the sound engine
    BEREIT = 9, // s: … and what lies nearer than this is worked out
    WEIT = { radio: 16, plattenspieler: 16, ukulele: 11 };
  const S = {
    an: false,
    id: '',
    gewaehlt: false, // the mood was chosen by hand
    nr: 0, // the piece's number
    stueck: null,
    t0: 0, // the engine's time at which it began
    i: 0, // the next tone to hand over
    b: 0, // the next one to work out
    A: null, // the chain
    werk: null, // the tone being worked out: { A, e, g }
    q: null, // where it comes from: { art, x, y, z }
    toene: 0,
    stuecke: 0,
    ms: 0,
    sucheT: 9,
  };
  const KEY = 'pav-ggmusik-v1',
    ids = M.STIMMUNGEN.map(s => s.id),
    okS = v => v === null || (!!v && v.v === 1 && ids.includes(v.s));
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Musik im Garten: die gewählte Stimmung', kind: 'json', def: null, check: okS });
  try {
    const v = SAVE.get(KEY);
    if (v && okS(v)) {
      S.id = v.s;
      S.gewaehlt = true;
    }
  } catch (e) {
    S.id = '';
  }
  // ---------------- the chain: instruments → past the room | through it → stereo | from one place → on, off → the game's music ----------------
  const RAEUME = new Map(),
    STILL = new Set(), // who else makes music now
    RADIOS = new Map();
  function kette() {
    const R = audio.raw && audio.raw();
    if (!R || !R.ctx) return null;
    if (S.A && S.A.c === R.ctx && S.A.id === S.id) return S.A;
    if (S.A) abbauen(S.A, 1.6);
    const c = R.ctx,
      g = v => {
        const n = c.createGain();
        n.gain.value = v;
        return n;
      },
      A = { c, id: S.id, B: new Map() };
    A.aus = g(0.0001);
    A.aus.connect(R.mus || R.sfx);
    A.summe = g(1);
    // round about …
    A.rund = g(1);
    A.summe.connect(A.rund);
    A.rund.connect(A.aus);
    // … or from a small wooden box somewhere: one channel, no deep bass, a bit of nose
    A.ort = g(0);
    A.ort.channelCount = 1;
    A.ort.channelCountMode = 'explicit';
    const f = (t, hz, q, db) => {
      const n = c.createBiquadFilter();
      n.type = t;
      n.frequency.value = hz;
      n.Q.value = q;
      if (db) n.gain.value = db;
      return n;
    };
    A.box = [f('highpass', 170, 0.7), f('peaking', 950, 0.8, 3.5), f('lowpass', 5200, 0.6)];
    A.luft = f('lowpass', 14000, 0.5);
    A.pan = c.createStereoPanner ? c.createStereoPanner() : g(1);
    A.summe.connect(A.ort);
    let n = A.ort;
    for (const b of [...A.box, A.luft, A.pan]) {
      n.connect(b);
      n = b;
    }
    n.connect(A.aus);
    // the instrument's box and the room
    const k = S.id + c.sampleRate;
    if (!RAEUME.has(k)) {
      const h = M.raum(S.id, c.sampleRate),
        b = c.createBuffer(2, h[0].length, c.sampleRate);
      b.copyToChannel(h[0], 0);
      b.copyToChannel(h[1], 1);
      RAEUME.set(k, b);
    }
    A.raum = c.createConvolver();
    A.raum.normalize = false;
    A.raum.buffer = RAEUME.get(k);
    A.raum.connect(A.summe);
    A.kanal = {};
    for (const [i, m] of Object.entries(M.MISCH)) {
      const e = g(M.PEGEL[S.id] * m.g);
      if (m.trocken) {
        const t = g(m.trocken);
        e.connect(t);
        t.connect(A.summe);
      }
      if (m.nass) {
        const w = g(m.nass);
        e.connect(w);
        w.connect(A.raum);
      }
      A.kanal[i] = e;
    }
    S.A = A;
    return A;
  }
  function abbauen(A, s) {
    const t = A.c.currentTime;
    A.aus.gain.cancelScheduledValues(t);
    A.aus.gain.setTargetAtTime(0, t, s / 4);
    setTimeout(
      () => {
        try {
          A.aus.disconnect();
          A.raum.disconnect();
        } catch (e) {
          /* the engine has gone */
        }
      },
      s * 1000 + 200
    );
    if (S.A === A) S.A = null;
  }
  // ---------------- tones ----------------
  const name = e => (e.i === 'flaeche' ? null : e.i + e.m + '|' + Math.round(e.v * 7) + '|' + e.d);
  function kennt(A, e) {
    const k = name(e),
      b = k && A.B.get(k);
    if (!b) return null;
    A.B.delete(k);
    A.B.set(k, b); // used just now: kept longest
    return b;
  }
  const puffer = (A, e) => kennt(A, e) || ablegen(A, e, M.ton(e.i, e.m, e.v, e.d, true));
  function ablegen(A, e, x) {
    if (!x) return null;
    const k = name(e),
      zwei = Array.isArray(x),
      b = A.c.createBuffer(zwei ? 2 : 1, (zwei ? x[0] : x).length, zwei ? M.SRF : M.SR);
    if (zwei) x.forEach((y, c) => b.copyToChannel(y, c));
    else b.copyToChannel(x, 0);
    if (k) {
      A.B.set(k, b);
      if (A.B.size > 64) A.B.delete(A.B.keys().next().value);
    }
    S.toene++;
    return b;
  }
  // the tone being worked out: a few milliseconds of it per picture
  function weiter(A) {
    const w = S.werk,
      t0 = performance.now();
    let r = w.g.next();
    while (!r.done && performance.now() - t0 < 3.5) r = w.g.next();
    S.ms = Math.max(S.ms * 0.995, performance.now() - t0);
    if (!r.done) return;
    S.werk = null;
    if (w.A === A) w.e.b = ablegen(A, w.e, r.value);
  }
  function spiele(A, e, t) {
    const b = e.b || puffer(A, e);
    e.b = null;
    if (!b) return;
    const c = A.c,
      s = c.createBufferSource();
    s.buffer = b;
    if (e.i === 'flaeche' || !c.createStereoPanner) s.connect(A.kanal[e.i]);
    else {
      const p = c.createStereoPanner(),
        g = c.createGain();
      p.pan.value = Math.max(-1, Math.min(1, e.p));
      g.gain.value = Math.SQRT2 * 0.94; // (GGMUSIKREIN.seiten: the same balance)
      s.connect(p);
      p.connect(g);
      g.connect(A.kanal[e.i]);
    }
    s.start(Math.max(t, c.currentTime + 0.005));
  }
  // ---------------- where it comes from ----------------
  function quelle() {
    let best = null;
    for (const f of RADIOS.values()) {
      const q = f(),
        d = q ? Math.hypot(q.x - P.x, q.y - P.y) : 99;
      if (d < WEIT.radio && (!best || d < best.r)) best = { r: d, d, art: 'radio', x: q.x, y: q.y, z: q.z };
    }
    const G = window.GGINNEN;
    if (!G || !G.ALL) return best;
    for (const [id, E] of G.ALL) {
      const L = GB3D.LIVE.get(id);
      if (!L) continue;
      for (const t of E.things) {
        const w = WEIT[t.e.d];
        if (!w || !t.g) continue;
        const p = GB3D.toSite(L.r, t.e.x, t.e.y),
          d = Math.hypot(p[0] - P.x, p[1] - P.y);
        // a radio, a record player is what music comes from; the ukulele only when there is none
        const r = (t.e.d === 'ukulele' ? 100 : 0) + d;
        if (d < w && (!best || r < best.r))
          best = { r, d, art: t.e.d, id, i: t.i, x: p[0], y: p[1], z: L.gz + L.B.innen.raum.zf + (t.e.z || 0) };
      }
    }
    return best;
  }
  function stelle(A) {
    const t = A.c.currentTime,
      q = S.q;
    A.rund.gain.setTargetAtTime(q ? 0 : 1, t, 0.5);
    if (!q) return void A.ort.gain.setTargetAtTime(0, t, 0.5);
    const sp = audio.spatial(q.x, q.y, 3.2);
    A.ort.gain.setTargetAtTime(Math.min(1.5, 1.7 * sp.vol), t, 0.25);
    if (A.pan.pan) A.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, sp.pan)), t, 0.2);
    A.luft.frequency.setTargetAtTime(Math.max(1200, 9000 - sp.dist * 420), t, 0.3);
  }
  // ---------------- on, off, another mood ----------------
  function neuesStueck(in_s) {
    const A = kette();
    if (!A) return;
    S.stueck = M.stueck(S.id, ++S.nr);
    S.stuecke++;
    S.t0 = A.c.currentTime + in_s;
    S.i = S.b = 0;
  }
  function schalte(v) {
    const an = v === undefined ? !S.an : !!v;
    if (an === S.an) return S.an;
    if (an) {
      if (!opt.sound) setSound(true);
      if (!S.gewaehlt) S.id = ABEND.nacht ? 'abend' : 'gitarre';
      S.an = true;
      // another piece on every visit and every time
      if (!S.nr) S.nr = Math.floor((Date.now() / 60000) % 5000);
      S.sucheT = 9;
      los();
    } else {
      S.an = false;
      if (S.A) abbauen(S.A, 2.2);
      S.stueck = S.werk = null;
    }
    KERN.emit('ggmusik', { an: S.an, s: S.id });
    zeige();
    return S.an;
  }
  function los() {
    S.stueck = S.werk = null;
    const A = STILL.size ? null : kette();
    if (!A) return;
    A.aus.gain.setTargetAtTime(1, A.c.currentTime, 0.9);
    neuesStueck(0.9);
  }
  function still(wer, v) {
    if (!!v === STILL.has(wer)) return;
    if (v) STILL.add(wer);
    else STILL.delete(wer);
    if (!S.an) return;
    if (v && STILL.size === 1) {
      if (S.A) abbauen(S.A, 1.4);
      S.stueck = S.werk = null;
    } else if (!STILL.size) los();
  }
  function stimmung(id) {
    if (!ids.includes(id)) return false;
    S.gewaehlt = true;
    try {
      SAVE.set(KEY, { v: 1, s: id });
    } catch (e) {
      /* a full or closed store: the choice holds for this visit */
    }
    if (S.id !== id || !S.an) {
      S.id = id;
      if (S.an) los();
      else schalte(true);
    }
    KERN.emit('ggmusik', { an: S.an, s: S.id });
    zeige();
    return true;
  }
  const naechste = () => stimmung(ids[(ids.indexOf(S.id || 'gitarre') + 1) % ids.length]);
  const wort = () => M.STIMMUNGEN.find(s => s.id === S.id) || M.STIMMUNGEN[0];
  function zeige() {
    GGVERWEILEN.malen();
    if (window.GG && window.GG.on) window.GG.neu();
  }
  // ---------------- per frame ----------------
  let acc = 0;
  function takt(dt) {
    if (!S.an || STILL.size) return;
    if (S.werk && S.A) weiter(S.A);
    acc += dt;
    if (acc < 0.07) return;
    S.sucheT += acc;
    acc = 0;
    const A = S.A && S.A.c.state === 'running' ? S.A : null;
    if (!A) {
      if (!S.A && audio.ready && audio.ready()) los();
      return;
    }
    if (S.sucheT > 0.8) {
      S.sucheT = 0;
      S.q = quelle();
    }
    stelle(A);
    const T = S.stueck;
    if (!T) return void neuesStueck(0.5);
    const jetzt = A.c.currentTime - S.t0;
    // hand over what is due
    while (S.i < T.L.length && T.L[S.i].t < jetzt + VORAUS) {
      const e = T.L[S.i++];
      // (the page stood still for a while: what should have sounded long ago is left out)
      if (e.t > jetzt - 0.12) spiele(A, e, S.t0 + e.t);
    }
    if (S.b < S.i) S.b = S.i;
    // work out one tone after the other, long before it is heard
    while (!S.werk && S.b < T.L.length && T.L[S.b].t < jetzt + BEREIT) {
      const e = T.L[S.b++];
      if (!(e.b = kennt(A, e))) S.werk = { A, e, g: M.werk(e.i, e.m, e.v, e.d) };
    }
    if (S.i >= T.L.length && jetzt > T.dauer) neuesStueck(M.pause(S.id, S.nr));
  }
  KERN.tick(dt => {
    try {
      takt(dt);
    } catch (e) {
      console.warn('gg/gg_musik', e);
      S.an = false;
    }
  }, 'gg/gg_musik');
  // ---------------- the radio is a thing one switches on by hand ----------------
  function amRadio() {
    const q = quelle();
    return q && q.art === 'radio' && q.d < 1.7 ? q : null;
  }
  let nahT = 0,
    nah = null;
  KERN.tick(dt => {
    nahT += dt;
    if (nahT < 0.4) return;
    nahT = 0;
    nah = P.mode === 'walk' && !PLAY.seat ? amRadio() : null;
  }, 'gg/gg_musik:radio');
  KERN.act({
    id: 'ggmusik:radio',
    r: 1.8,
    // (gg/gg_nutzen.js vorGriff: at hand the use comes before taking the thing up.) A radio often stands beside a bench: E sits down there, unless one
    // looks straight at the radio
    get prio() {
      const v = window.GGGRIFF && window.GGGRIFF.an ? 3 : 0,
        a = nah ? (Math.atan2(nah.x - P.x, nah.y - P.y) * 180) / Math.PI - P.yaw : 180;
      return v + (Math.abs(((a + 540) % 360) - 180) < 16 ? 0.1 : -0.3);
    },
    label: () => (nah && !PLAY.seat ? (S.an ? 'Radio ausmachen' : 'Radio anmachen') : null),
    pos: () => (nah ? [nah.x, nah.y, nah.z + 0.2] : null),
    run: () => {
      if (SFX.click) SFX.click();
      schalte();
    },
  });
  // ---------------- its places: the bar while one rests, a note in the garden mode's bar ----------------
  const NOTE =
      '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.6 14.4V4.8l8-1.6v9.4"/><ellipse cx="5.6" cy="14.5" rx="2.1" ry="1.7"/><ellipse cx="13.6" cy="12.7" rx="2.1" ry="1.7"/></svg>',
    WEITER =
      '<svg width="14" height="20" viewBox="0 0 14 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 5.5 4.5 4.5L5 14.5"/></svg>';
  GGVERWEILEN.teil({
    id: 'musik',
    order: 10,
    knopf: k =>
      k('musik', NOTE, S.an ? wort().name : 'Musik', S.an ? 'Musik aus (M)' : 'Musik an (M)', S.an) +
      (S.an ? k('musik-weiter', WEITER, '', 'Eine andere Stimmung (N)') : ''),
    klick(id) {
      if (id === 'musik') {
        schalte();
        if (S.an) GGVERWEILEN.sage(wort().name + ' – ' + wort().zeile, 3600);
        return true;
      }
      if (id === 'musik-weiter') {
        naechste();
        GGVERWEILEN.sage(wort().name + ' – ' + wort().zeile, 3600);
        return true;
      }
      return false;
    },
    taste(k) {
      if (k === 'm') return this.klick('musik');
      if (k === 'n' && S.an) return this.klick('musik-weiter');
      return false;
    },
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.leiste.knopf({
      id: 'musik',
      order: 88,
      html: () => NOTE + '<span>Musik</span>',
      an: () => S.an,
      klick: () => {
        schalte();
        if (S.an) toast(wort().name + ' – ' + wort().zeile, 2600);
      },
    });
  });
  // the garden mode ends: the music with it (while one rests in the open world it goes on until one gets up)
  KERN.on('gg:modus', d => {
    if (d && !d.on && !GGVERWEILEN.an) schalte(false);
  });
  KERN.on('ggverweilen:aus', () => {
    if (S.an && !(window.GG && window.GG.on) && !(S.q && S.q.art !== 'ukulele')) schalte(false);
  });
  return {
    S,
    get an() {
      return S.an;
    },
    schalte,
    stimmung,
    naechste,
    still,
    radio: (wer, f) => void (f ? RADIOS.set(wer, f) : RADIOS.delete(wer)),
    quelle,
    takt,
    wort,
  };
})();
window.GGMUSIK = GGMUSIK;
