// ===================== sound: real recordings (CC0 / CC BY), synthesized fallback =====================
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { LATE } from '../core/late.js';
import { tonLager } from './ton_lager.js';
import { KERN } from '../core/kern.js';
import { MELDUNG } from '../core/meldung.js';
import { SAVE } from '../core/save.js';
import { $, BASE, cam, stage } from '../core/head.js';
import { DOOR, G, ORT, P } from '../game/walkable.js';
import { LAGE } from '../core/gartenrahmen.js';
import { opt } from '../game/player.js';
import { TEMPO } from '../grund/tempo/an.js';
// the short notice (core/meldung.js); muss: it has to be read and is not pushed away by the next one
export const toast = (msg, ms, muss) => MELDUNG.zeig(msg, ms, muss);
// The one-time "Neu: …" hints (each marked as seen by its SAVE.once when it is queued). Since 23.10.2026 (Falko on the iPhone: the hints kept
// coming and covered the view) at most one per visit – a first visit queued a chain of nine, one per version –, and a tap on a hint closes
// it for good; what else was queued is dropped (it counts as seen).
let newsQ = [],
  newsOn = false,
  newsDone = false;
// While the introduction runs (game/tutorial.js, body data-tut) no hint: it explains the same and would cover the card.
// (v26-menue: nor over the garden planner – they are about the game)
const tutOn = () => document.body.dataset.tut === '1' || !!document.body.dataset.gg;
export function news(msg, ms = 11000) {
  if (newsDone || tutOn()) return;
  newsQ.push([msg, ms]);
  if (!newsOn) newsNext();
}
function newsNext() {
  const n = newsDone || tutOn() ? null : newsQ.shift();
  if (!n) {
    newsOn = false;
    return;
  }
  newsOn = true;
  newsDone = true; // the one hint of this visit
  newsQ = [];
  toast(n[0], n[1]);
  setTimeout(newsNext, n[1] + 1200);
}
// a tap closes a hint at once
$('toast')?.addEventListener('click', () => {
  MELDUNG.zu();
  newsQ = [];
});
export function soundLabel() {
  const b = $('soundbtn');
  if (!b) return;
  const st = audio.state();
  b.setAttribute('aria-pressed', opt.sound ? 'true' : 'false');
  const sp = b.querySelector('span');
  const txt = opt.sound ? 'an' : 'aus';
  if (sp.textContent !== txt) sp.textContent = txt;
  b.title = opt.sound && st !== 'running' ? 'Ton startet mit dem ersten Klick oder Tippen' : '';
}
export function setSound(v) {
  opt.sound = v;
  try {
    SAVE.setRaw('pav-sound', v ? '1' : '0');
  } catch (e) {}
  audio.enable(v);
  soundLabel();
}
$('soundbtn')?.addEventListener('click', () => setSound(!opt.sound));
const gesture = e => {
  if (TEMPO.an && !e.isTrusted) return; // (a click the page makes itself is nobody's tap)
  if (e.target && e.target.closest && e.target.closest('#soundbtn')) return;
  if (opt.sound) audio.enable(true);
};
['pointerup', 'touchend', 'click', 'keydown', 'mousedown'].forEach(t =>
  window.addEventListener(t, gesture, { capture: true, passive: true })
);
document.addEventListener('visibilitychange', () => audio.visible(!document.hidden));
const SNDMAN = window.SNDMAN || []; // [{file, kind, loop}]
const LOOPLEN = {};
for (const s of SNDMAN) if (s.loop) LOOPLEN[s.kind] = s.loop;
export const audio = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const VDEF = { gesamt: 1, stimmen: 1, umgebung: 1, effekte: 1, musik: 1, natur: 1 }; // natur-klang: natur
  const KVOL = SAVE.key('pav-ton-v1', {
    owner: 'audio',
    def: VDEF,
    check: v => !!v && typeof v === 'object',
    migrate: v => {
      const o = { ...VDEF };
      for (const k of Object.keys(VDEF)) if (v && Number.isFinite(+v[k])) o[k] = Math.max(0, Math.min(1, +v[k]));
      return o;
    },
  });
  const VOLS = SAVE.get(KVOL);
  // squared: the slider's middle sounds like half as loud
  // V48: somebody tells what one sees (gg/gg_film_ton.js): birds, wind, steps and music make room for him, 0 … 1 of their loudness; the voices stay. Falko,
  // 26.12.2026: „Bitte darauf achten, dass die Hintergrundgeräusche nicht lauter sind als die Stimme.“
  const NEBEN = new Set(['umgebung', 'effekte', 'musik']);
  let raum = 1;
  function platz(k) {
    if (raum === k) return;
    raum = k;
    if (!UV || !ctx) return;
    for (const n of NEBEN) UV[n].gain.setTargetAtTime(VOLS[n] * VOLS[n] * k, ctx.currentTime, k < 1 ? 0.1 : 0.45);
  }
  function applyVols() {
    if (!UV || !ctx) return;
    for (const k of Object.keys(UV))
      UV[k].gain.setTargetAtTime(VOLS[k] * VOLS[k] * (NEBEN.has(k) ? raum : 1), ctx.currentTime, 0.05);
    if (natIn) natIn.gain.setTargetAtTime(VOLS.natur * VOLS.natur, ctx.currentTime, 0.05); // natur-klang
  }
  let mufF = null,
    mufG = null,
    mufK = 0;
  let ctx = null,
    comp,
    master,
    sfx,
    amb,
    ambLP,
    wetBus,
    vox,
    mus,
    nat, // natur-klang: birds, wind, rain, the brook – a part of the surroundings with a slider of its own
    natIn, // natur-klang: … and what of it sounds in the room itself (rain overhead, a stove): not muffled there
    UV = null,
    on = false,
    vis = true,
    tod = 'gold',
    greeted = false,
    checkT = null,
    lastLbl = 0;
  let nb = null,
    wb = null,
    windG = null,
    windF = null,
    windSynth = null;
  const BUF = {};
  const loops = {};
  let loading = false;
  const tmr = [];
  const IOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const later = (fn, ms) => {
    tmr.push(setTimeout(fn, ms));
    if (tmr.length > 60) tmr.splice(0, 30);
  };
  let lager = null; // V63: on a phone, and wherever loading counts (grund/tempo), what unpacks a sound when it is asked for (audio/ton_lager.js)
  const liegt = k => BUF[k] && BUF[k].length,
    has = k => (lager && lager.hole(k), liegt(k));
  const pick = k => BUF[k][Math.floor(Math.random() * BUF[k].length)];
  const gain = v => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };
  const filt = (type, f, q = 0.7) => {
    const x = ctx.createBiquadFilter();
    x.type = type;
    x.frequency.value = f;
    x.Q.value = q;
    return x;
  };
  function panned(node, pan, dest) {
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(p);
      p.connect(dest);
    } else node.connect(dest);
  }
  function playBuf(buf, dest, { vol = 1, rate = 1, pan = 0, t = 0 } = {}) {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    const g = gain(vol);
    s.connect(g);
    panned(g, pan, dest);
    s.start(t || ctx.currentTime);
    return s;
  }
  function mkNoise(sec, pink) {
    const sr = ctx.sampleRate,
      n = Math.floor(sr * sec),
      F = Math.floor(sr * 0.05),
      raw = new Float32Array(n + F);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      mx = 1e-6;
    for (let i = 0; i < n + F; i++) {
      const w = Math.random() * 2 - 1;
      let v = w;
      if (pink) {
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965194;
        b2 = 0.57 * b2 + w * 1.0526913;
        v = b0 + b1 + b2 + w * 0.1848;
      }
      raw[i] = v;
      if (i > sr * 0.2) mx = Math.max(mx, Math.abs(v));
    }
    const b = ctx.createBuffer(1, n, sr),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (raw[i] * 0.85) / mx;
    for (let i = 0; i < F; i++) {
      const k = i / F;
      d[i] = d[i] * k + ((raw[n + i] * 0.85) / mx) * (1 - k);
    }
    return b;
  }
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function burst(t, o) {
    const { buf = wb, type = 'bandpass', f = 1000, q = 1, peak = 0.3, a = 0.002, d = 0.05, dest = sfx, pan = 0 } = o;
    const fl = filt(type, f, q),
      g = gain(0);
    env(g, t, a, peak, d);
    fl.connect(g);
    panned(g, pan, dest);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(fl);
    s.start(t, Math.random() * (buf.duration - 0.6), a + d + 0.05);
  }
  function tone(t, o) {
    const { f0 = 200, f1 = f0, type = 'sine', peak = 0.2, a = 0.003, d = 0.1, dest = sfx, pan = 0 } = o;
    const os = ctx.createOscillator();
    os.type = type;
    os.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    const g = gain(0);
    env(g, t, a, peak, d);
    os.connect(g);
    panned(g, pan, dest);
    os.start(t);
    os.stop(t + a + d + 0.05);
  }
  // short room reverb (impulse from decaying noise) for indoor footsteps and doors
  function mkIR(sec, decay) {
    const sr = ctx.sampleRate,
      n = Math.floor(sr * sec),
      b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }
  // ear defenders (V15b): a low-pass and less level on everything that reaches the ears
  function muffle(k) {
    mufK = k;
    if (!ctx || !mufF) return;
    const t = ctx.currentTime;
    mufF.frequency.setTargetAtTime(k ? 1100 : 20000, t, 0.08);
    mufG.gain.setTargetAtTime(k ? 0.5 : 1, t, 0.08);
  }
  function init() {
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      ctx = new AC();
    }
    nb = mkNoise(4, true);
    wb = mkNoise(2, false);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    master = gain(0);
    // the player's volumes (menu → Einstellungen → Lautstärke): one gain each for everything, voices, surroundings, effects, music
    UV = { gesamt: gain(1), stimmen: gain(1), umgebung: gain(1), effekte: gain(1), musik: gain(1), natur: gain(1) };
    master.connect(UV.gesamt);
    UV.gesamt.connect(comp);
    mufF = filt('lowpass', 20000, 0.6);
    mufG = gain(1);
    comp.connect(mufF);
    mufF.connect(mufG);
    mufG.connect(ctx.destination);
    if (mufK) muffle(mufK);
    sfx = gain(1);
    sfx.connect(UV.effekte);
    UV.effekte.connect(master);
    const conv = ctx.createConvolver();
    conv.buffer = mkIR(0.55, 3.2);
    wetBus = gain(0);
    UV.effekte.connect(wetBus);
    wetBus.connect(conv);
    conv.connect(master);
    // voices (recorded lines, the free conversations) and music (record player, piano) on buses of their own
    vox = gain(1);
    vox.connect(UV.stimmen);
    UV.stimmen.connect(master);
    UV.stimmen.connect(wetBus);
    mus = gain(1);
    mus.connect(UV.musik);
    UV.musik.connect(master);
    ambLP = filt('lowpass', 16000, 0.5);
    amb = gain(1);
    amb.connect(ambLP);
    ambLP.connect(UV.umgebung);
    UV.umgebung.connect(master);
    nat = gain(1); // natur-klang
    nat.connect(UV.natur);
    UV.natur.connect(amb);
    natIn = gain(1);
    natIn.connect(UV.umgebung);
    applyVols();
    loadAll();
    scheduleOneShots();
  }
  function loadAll() {
    if (loading) return;
    loading = true;
    later(() => {
      if (!has('amb_wind')) startSynthWind();
    }, 2500);
    if (GERAET.leicht || TEMPO.an) {
      lager = tonLager({
        ctx,
        man: SNDMAN,
        saetze: (window.VOICEMAN && VOICEMAN.lines) || [],
        basis: BASE + 'snd/',
        rate: GERAET.leicht ? 24000 : ctx.sampleRate,
        leicht: u => (GERAET.leicht && window.LEICHT ? window.LEICHT.fuer(u) : null),
        da(kind, buf) {
          (BUF[kind] || (BUF[kind] = [])).push(buf);
          if (kind.startsWith('amb_')) startLoops();
        },
      });
      return;
    }
    for (const s of SNDMAN) {
      fetch(BASE + 'snd/' + s.file)
        .then(r => {
          if (!r.ok) throw 0;
          return r.arrayBuffer();
        })
        .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then(buf => {
          (BUF[s.kind] || (BUF[s.kind] = [])).push(buf);
          if (s.kind.startsWith('amb_')) startLoops();
        })
        .catch(() => {});
    }
    for (const l of (window.VOICEMAN && VOICEMAN.lines) || []) {
      fetch(BASE + 'snd/' + l.file)
        .then(r => {
          if (!r.ok) throw 0;
          return r.arrayBuffer();
        })
        .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then(buf => {
          BUF['v:' + l.id] = [buf];
        })
        .catch(() => {});
    }
  }
  // v25-erleben: where one listens from above the garden planned, and on the way down into it. It was a fixed point beside the pavilion: whoever looked at the
  // other end of the garden heard its middle, and going in changed nothing – the plan sounded like the lawn. Now the ear goes with the camera: half the way
  // down to what one looks at (never higher than 30 m), its own place on foot. hoch: 0 on the ground … 1 from forty metres up. null: as everywhere else
  const OHR = { x: 0, y: 0, z: 0, yaw: 0, hoch: 0 };
  let ohrDa = false;
  function hoere() {
    const D = document.body.dataset,
      flug = D.ggFlug === '1' || D.rundgang === '1' || D.ankommen === '1';
    ohrDa = flug || (!!(window.GG && window.GG.on) && P.mode !== 'walk');
    if (!ohrDa) return;
    const m = cam.matrixWorld.elements,
      // the camera looks along −z of its own axes
      f = [-m[8], -m[9], -m[10]],
      c = cam.position,
      g = KERN.ground ? KERN.ground(c.x, -c.z) : 0,
      h = Math.max(0, c.y - (Number.isFinite(g) ? g : 0)),
      e = h <= 2.5 ? h : Math.min(30, 2.5 + (h - 2.5) * 0.5),
      weg = Math.min((h - e) / Math.max(0.12, -f[1]), h > 60 ? 1e4 : 70);
    OHR.x = c.x + f[0] * weg;
    OHR.y = -(c.z + f[2] * weg);
    OHR.z = c.y + f[1] * weg;
    // (straight down the top of the picture says where ahead is)
    OHR.yaw = Math.hypot(f[0], f[2]) > 0.06 ? Math.atan2(f[0], -f[2]) : Math.atan2(m[4], -m[6]);
    const k = THREE.MathUtils.clamp((h - 2.5) / 38, 0, 1);
    OHR.hoch = k * k * (3 - 2 * k);
  }
  // ---- positional one-shots and loops (stereo pan from the view direction, distance attenuation, air damping) ----
  function spatial(x, y, ref = 8) {
    if (ohrDa) {
      const dx = x - OHR.x,
        dy = y - OHR.y,
        d = Math.hypot(dx, dy, Math.max(0, OHR.z - 1.6)) || 0.01,
        pan = ((dx * Math.cos(OHR.yaw) - dy * Math.sin(OHR.yaw)) / d) * Math.min(1, d / 2);
      return { pan, vol: 1 / (1 + (d / ref) * (d / ref)), dist: d, lp: Math.max(900, 14000 - d * 160) };
    }
    const top = P.mode === 'top',
      lx = P.mode === 'walk' ? P.x : top ? P.tx : LAGE.C[0] + Math.sin((P.az * Math.PI) / 180) * P.r * 0.5,
      ly = P.mode === 'walk' ? P.y : top ? P.ty : LAGE.C[1] + Math.cos((P.az * Math.PI) / 180) * P.r * 0.5;
    const yaw = ((P.mode === 'walk' ? P.yaw : top ? 0 : P.az + 180) * Math.PI) / 180;
    const dx = x - lx,
      dy = y - ly,
      d = Math.hypot(dx, dy, top ? P.th * 0.6 : 0) || 0.01;
    const rx = Math.cos(yaw),
      ry = -Math.sin(yaw);
    const pan = ((dx * rx + dy * ry) / d) * Math.min(1, d / 2);
    return { pan, vol: 1 / (1 + (d / ref) * (d / ref)), dist: d, lp: Math.max(900, 14000 - d * 160) };
  }
  function at(kind, x, y, { vol = 1, rate = 1, ref = 8, dest = sfx, buf = null } = {}) {
    if (!ready()) return null;
    const b = buf || (has(kind) ? pick(kind) : null);
    if (!b) return null;
    const sp = spatial(x, y, ref);
    if (sp.vol * vol < 0.004) return null;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const f = filt('lowpass', sp.lp, 0.5),
      g = gain(vol * sp.vol);
    s.connect(f);
    f.connect(g);
    panned(g, sp.pan, dest);
    s.start(ctx.currentTime + 0.005);
    return s;
  }
  // a decoded voice (npc/ki.js: a sentence of a free conversation) at a place, on the voices' bus; resolves when it has been said
  function voiceBuf(b, x, y, { vol = 1.2, ref = 7 } = {}) {
    return new Promise(res => {
      const s = b && at(null, x, y, { vol, ref, buf: b, dest: vox });
      if (!s) return res(false);
      s.onended = () => res(true);
    });
  }
  async function voice(id, x, y, { vol = 1.2, ref = 7 } = {}) {
    const b = lager ? ready() && (await lager.satz(id)) : BUF['v:' + id] && BUF['v:' + id][0];
    return new Promise(res => {
      if (!ready() || !b) {
        res(false);
        return;
      }
      const s = at(null, x, y, { vol, ref, buf: b, dest: vox });
      if (!s) {
        res(false);
        return;
      }
      s.onended = () => res(true);
    });
  }
  const posLoops = {};
  function loopAt(name, kind, x, y, { vol = 1, ref = 10, rate = 1 } = {}) {
    if (!ready() || posLoops[name] || !has(kind)) return;
    const s = ctx.createBufferSource();
    s.buffer = BUF[kind][0];
    s.loop = true;
    {
      const ls = LOOPLEN[kind];
      if (ls) s.loopEnd = Math.min(s.buffer.duration, ls / 48000);
    }
    s.playbackRate.value = rate;
    const f = filt('lowpass', 8000, 0.5),
      g = gain(0);
    let pn = null;
    if (ctx.createStereoPanner) {
      pn = ctx.createStereoPanner();
      g.connect(pn);
      pn.connect(name === 'brook' ? nat : amb); // natur-klang: the brook is nature
    } else g.connect(name === 'brook' ? nat : amb);
    s.connect(f);
    f.connect(g);
    s.start(ctx.currentTime + 0.02, Math.random() * s.buffer.duration * 0.8);
    posLoops[name] = { s, g, f, pn, vol, ref };
    moveLoop(name, x, y);
  }
  function moveLoop(name, x, y) {
    const L = posLoops[name];
    if (!L || !ctx) return;
    const sp = spatial(x, y, L.ref),
      t = ctx.currentTime;
    L.g.gain.setTargetAtTime(L.vol * sp.vol, t, 0.1);
    L.f.frequency.setTargetAtTime(sp.lp, t, 0.2);
    if (L.pn) L.pn.pan.setTargetAtTime(sp.pan, t, 0.1);
  }
  function loopVol(name, v) {
    const L = posLoops[name];
    if (L) L.vol = v;
  }
  function loopRate(name, r, tau = 0.4) {
    const L = posLoops[name];
    if (L && ctx) L.s.playbackRate.setTargetAtTime(r, ctx.currentTime, tau);
  }
  function stopLoop(name, fade = 0.5) {
    const L = posLoops[name];
    if (!L) return;
    L.g.gain.setTargetAtTime(0, ctx.currentTime, fade * 0.4);
    setTimeout(
      () => {
        try {
          L.s.stop();
        } catch (e) {}
      },
      fade * 1000 + 100
    );
    delete posLoops[name];
  }
  function loopNode(kind, dest) {
    if (loops[kind] || !liegt(kind)) return null;
    const s = ctx.createBufferSource();
    s.buffer = BUF[kind][0];
    s.loop = true;
    const ls = LOOPLEN[kind];
    if (ls) s.loopEnd = Math.min(s.buffer.duration, ls / 48000);
    const g = gain(0);
    s.connect(g);
    g.connect(dest);
    s.start(ctx.currentTime + 0.05, Math.random() * (s.loopEnd || s.buffer.duration) * 0.8);
    loops[kind] = { s, g };
    return loops[kind];
  }
  function startLoops() {
    if (!ctx) return;
    for (const k of ['amb_birds_day', 'amb_wind', 'amb_dusk']) loopNode(k, nat); // natur-klang: nat
    if (liegt('amb_stove')) loopNode('amb_stove', sfx);
    if (liegt('amb_wind') && windSynth) {
      windSynth.gain.setTargetAtTime(0, ctx.currentTime, 1);
    }
  }
  function startSynthWind() {
    if (windSynth || !ctx) return;
    windF = filt('lowpass', 600, 0.5);
    windG = gain(0.25);
    windSynth = gain(1);
    const s = ctx.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    s.connect(windF);
    windF.connect(windG);
    windG.connect(windSynth);
    windSynth.connect(amb);
    s.start();
    gusts();
  }
  function gusts() {
    if (!ctx || !windG) return;
    const t = ctx.currentTime,
      g = Math.random(),
      d = 2.5 + Math.random() * 5;
    windG.gain.setTargetAtTime((0.08 + g * 0.24) * windMul * wxWind, t, d * 0.35); // feat/wetter: × wxWind
    windF.frequency.setTargetAtTime(380 + g * 520, t, d * 0.4);
    later(gusts, d * 1000);
  }
  // feat/wetter: the weather's say on the surroundings (wetter/wetter.js, audio.weather) – birds fall silent in the rain, the light
  // wind loop follows the real wind; 1 and 1 without weather
  let wxBirds = 1,
    wxWind = 1;
  let windMul = 1,
    stoveVol = 0,
    forest = 0;
  // natur-klang: the birds of the garden by kind, season and hour, each from its tree, are audio/klang.js – then only the bells are left here
  const klang = () => (LATE.KLANG && LATE.KLANG.voegelHier() ? LATE.KLANG : null);
  // birds and distant sounds: recorded one-shots when available, else synthesized phrases
  function scheduleOneShots() {
    const bird = () => {
      if (!ctx) return;
      const dusk = tod === 'dusk';
      // feat/wetter: fewer birds in the rain
      if (on && vis && !klang() && Math.random() < wxBirds) {
        const kinds = ['bird_blackbird', 'bird_greattit', 'bird_chaffinch', 'bird_robin'].filter(has);
        const pan = Math.random() * 1.6 - 0.8,
          v = (dusk ? 0.35 : 0.6) * (0.4 + Math.random() * 0.6);
        const kk =
          forest > 0.5 && kinds.includes('bird_chaffinch') && Math.random() < 0.5
            ? 'bird_chaffinch'
            : kinds[Math.floor(Math.random() * kinds.length)]; // V16c: finches in the forest
        if (kinds.length) playBuf(pick(kk), amb, { vol: v, pan, rate: 0.97 + Math.random() * 0.06 });
        else synthBird(pan, v * 0.2);
      }
      later(bird, (dusk ? 9000 : has('amb_birds_day') ? 6000 : 2200) + Math.random() * (dusk ? 14000 : 7000));
    };
    const distant = () => {
      if (!ctx) return;
      if (on && vis) {
        const r = Math.random(),
          pan = Math.random() * 1.6 - 0.8,
          t = ctx.currentTime + 0.1;
        if (klang()) {
          // natur-klang
          if (r > 0.6 && r < 0.8) has('bells') ? playBuf(pick('bells'), amb, { vol: 0.28, pan: -0.4 }) : synthBells(t);
        } else if (tod === 'dusk') {
          if (r < 0.5) has('owl') ? playBuf(pick('owl'), amb, { vol: 0.45, pan }) : synthOwl(t, pan);
          else if (r < 0.75) has('bells') ? playBuf(pick('bells'), amb, { vol: 0.3, pan: -0.4 }) : synthBells(t);
        } else if (forest > 0.5 && r < 0.55)
          has('woodpecker') ? playBuf(pick('woodpecker'), amb, { vol: 0.5, pan }) : synthWoodpecker(t, pan); // V16c: woodpeckers in the forest
        else {
          if (r < 0.35) has('crow') ? playBuf(pick('crow'), amb, { vol: 0.4, pan }) : synthCrow(t, pan);
          else if (r < 0.6)
            has('woodpecker') ? playBuf(pick('woodpecker'), amb, { vol: 0.4, pan }) : synthWoodpecker(t, pan);
          else if (r < 0.8) has('bells') ? playBuf(pick('bells'), amb, { vol: 0.28, pan: -0.4 }) : synthBells(t);
        }
      }
      later(distant, (forest > 0.5 ? 9000 : 24000) + Math.random() * (forest > 0.5 ? 14000 : 36000));
    };
    // V16a: summer nights (May–September of the game's date): field crickets, three of them at different pitches, chirps of four pulses
    const cricket = () => {
      if (!ctx) return;
      // natur-insekten: while the garden's own crickets sing (each in its place, tiere/insekten_sang.js) these three are quiet
      const garten = window.INSSANG && window.INSSANG.da();
      if (on && vis && !garten && tod === 'dusk' && (!window.DN || !LATE.DN.active || LATE.DN.summer())) {
        const t0 = ctx.currentTime + 0.05;
        for (let k = 0; k < 3; k++) {
          if (Math.random() < 0.22) continue;
          const f = [4300, 4650, 4950][k],
            pan = [-0.65, 0.15, 0.7][k],
            tt = t0 + k * 0.14 + Math.random() * 0.05;
          for (let i = 0; i < 4; i++)
            tone(tt + i * 0.034, {
              f0: f,
              f1: f * 0.985,
              type: 'sine',
              peak: 0.008,
              a: 0.003,
              d: 0.017,
              dest: amb,
              pan,
            });
        }
      }
      later(cricket, 500 + Math.random() * 140);
    };
    later(bird, 1200);
    later(distant, 9000 + Math.random() * 9000);
    later(cricket, 3000);
  }
  function synthBird(pan, v) {
    const t = ctx.currentTime + 0.05;
    let tt = t;
    for (let i = 0; i < 6; i++) {
      const f = 1500 + Math.random() * 1100,
        d = 0.08 + Math.random() * 0.18;
      tone(tt, {
        f0: f,
        f1: f * (0.85 + Math.random() * 0.35),
        type: 'triangle',
        peak: v,
        a: d * 0.15,
        d: d * 0.85,
        dest: amb,
        pan,
      });
      tt += d + 0.03;
    }
  }
  function synthCrow(t, pan) {
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.55,
        o = ctx.createOscillator();
      o.type = 'sawtooth';
      const f1 = filt('bandpass', 1150, 3),
        g = gain(0);
      o.frequency.setValueAtTime(640, tt);
      o.frequency.linearRampToValueAtTime(470, tt + 0.32);
      g.gain.setValueAtTime(0, tt);
      g.gain.linearRampToValueAtTime(0.1, tt + 0.04);
      g.gain.linearRampToValueAtTime(0, tt + 0.34);
      o.connect(f1);
      f1.connect(g);
      panned(g, pan, amb);
      o.start(tt);
      o.stop(tt + 0.4);
    }
  }
  function synthWoodpecker(t, pan) {
    let tt = t;
    for (let i = 0; i < 16; i++) {
      burst(tt, { type: 'bandpass', f: 1300, q: 3, peak: 0.05 * (1 - i / 22), a: 0.001, d: 0.02, dest: amb, pan });
      tt += 0.055 - i * 0.0012;
    }
  }
  function synthOwl(t, pan) {
    tone(t, { f0: 420, f1: 395, peak: 0.05, a: 0.08, d: 0.8, dest: amb, pan });
    let tt = t + 2.2;
    for (let i = 0; i < 5; i++) {
      tone(tt, { f0: 410, f1: 400, peak: 0.035, a: 0.02, d: 0.1, dest: amb, pan });
      tt += 0.16;
    }
  }
  function synthBells(t) {
    for (let k = 0; k < 3; k++)
      for (const [m, a, d] of [
        [0.5, 0.5, 6],
        [1, 1, 4],
        [1.19, 0.6, 3],
        [1.5, 0.4, 2.5],
        [2, 0.3, 2],
      ]) {
        const tt = t + k * 2.2,
          o = ctx.createOscillator();
        o.frequency.value = 392 * m;
        const g = gain(0);
        g.gain.setValueAtTime(0, tt);
        g.gain.linearRampToValueAtTime(0.04 * a, tt + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
        o.connect(g);
        g.connect(amb);
        o.start(tt);
        o.stop(tt + d + 0.1);
      }
  }
  const ready = () => on && ctx && ctx.state === 'running';
  function step(type, loud = 1, stair = false) {
    if (!ready()) return;
    if (LATE.KLANG && LATE.KLANG.schritt(type, loud, stair)) return; // natur-klang: by what lies under the feet
    if (type === 'ladder') {
      type = 'wood';
      stair = true;
      loud *= 0.85;
    }
    const t = ctx.currentTime + 0.005,
      v = loud * (0.8 + Math.random() * 0.35),
      rate = 0.92 + Math.random() * 0.16;
    const kind =
      type === 'wood'
        ? stair && has('step_stairs')
          ? 'step_stairs'
          : P.feet > G.zD - 0.3 && has('step_deck')
            ? 'step_deck'
            : 'step_wood'
        : type === 'stone'
          ? 'step_gravel'
          : 'step_grass';
    if (has(kind)) {
      playBuf(pick(kind), sfx, { vol: v * (kind === 'step_grass' ? 0.8 : 0.65), rate });
      return;
    }
    if (type === 'wood') {
      for (const [dt, k] of [
        [0, 1],
        [0.07 + Math.random() * 0.03, 0.45],
      ]) {
        const tt = t + dt;
        burst(tt, { buf: nb, type: 'lowpass', f: 280, q: 0.8, peak: 1.1 * v * k, d: 0.09 });
        burst(tt, { type: 'bandpass', f: 650 + Math.random() * 450, q: 1.2, peak: 0.9 * v * k, a: 0.001, d: 0.045 });
      }
    } else if (type === 'stone') {
      burst(t, { buf: nb, type: 'lowpass', f: 450, peak: 0.5 * v, a: 0.003, d: 0.08 });
      for (let i = 0; i < 22; i++)
        burst(t + Math.pow(Math.random(), 1.7) * 0.2, {
          type: 'bandpass',
          f: 1500 + Math.random() * 4500,
          q: 2 + Math.random() * 3,
          peak: (0.35 + Math.random() * 0.75) * v,
          a: 0.001,
          d: 0.01 + Math.random() * 0.03,
        });
    } else {
      burst(t, { buf: nb, type: 'lowpass', f: 230, peak: 0.6 * v, a: 0.004, d: 0.09 });
      burst(t + 0.01, { type: 'bandpass', f: 2600 + Math.random() * 1600, q: 0.7, peak: 0.28 * v, a: 0.03, d: 0.2 });
    }
  }
  function door(k, open) {
    if (!ready()) return;
    const t = ctx.currentTime + 0.005;
    const kind = k === 'eg' ? (open ? 'door_open' : 'door_close') : open ? 'slide_open' : 'slide_close';
    const alt = k === 'og' && !has(kind) && has('slide_open') ? 'slide_open' : null;
    if (has(kind) || alt) {
      playBuf(pick(alt || kind), sfx, { vol: 0.8, rate: alt && !open ? 0.94 : 1 });
      return;
    }
    const latch = (tt, v) => {
      burst(tt, { type: 'bandpass', f: 2600, q: 3, peak: v, a: 0.001, d: 0.03 });
      tone(tt, { f0: 1900, f1: 1700, type: 'triangle', peak: v * 0.25, d: 0.05 });
    };
    if (k === 'eg') {
      latch(t, 0.8);
      if (!open) {
        burst(t + 0.62, { buf: nb, type: 'lowpass', f: 380, peak: 1.4, a: 0.002, d: 0.16 });
        latch(t + 0.64, 0.9);
      }
    } else {
      const s = ctx.createBufferSource();
      s.buffer = nb;
      const f = filt('bandpass', 450, 0.8),
        g = gain(0);
      f.frequency.setValueAtTime(380, t);
      f.frequency.linearRampToValueAtTime(900, t + 0.35);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.9, t + 0.08);
      g.gain.linearRampToValueAtTime(0, t + 0.62);
      s.connect(f);
      f.connect(g);
      g.connect(sfx);
      s.start(t, Math.random(), 0.7);
      latch(t + 0.63, 0.5);
    }
  }
  function insideNow() {
    if (P.mode !== 'walk' || P.feet >= G.zC) return false;
    const [px, py] = ORT.pav(), // lage: the pavilion's boxes in its own drawing
      eg = px > 0 && px < 4 && py > 0 && py < 4 && P.feet < G.zE,
      og = px > G.OG.x0 && px < G.OG.x1 && py > G.OG.y0 && py < G.OG.y1 && P.feet >= G.zE,
      tw = px > G.TW.x0 && px < G.TW.x1 && py > G.TW.y0 && py < G.TW.y1;
    return eg || og || tw || KERN.inside(P.x, P.y, P.feet);
  }
  function update(dt) {
    if (!ctx) return;
    const now = performance.now();
    if (now - lastLbl > 400) {
      lastLbl = now;
      soundLabel();
    }
    if (!on) return;
    const t = ctx.currentTime,
      show = vis && stage.offsetParent !== null;
    master.gain.setTargetAtTime(show ? 1 : 0, t, 0.15);
    hoere(); // v25-erleben
    const hoch = ohrDa ? OHR.hoch : 0,
      inside = hoch > 0.02 ? false : insideNow(),
      high = P.mode === 'walk' ? THREE.MathUtils.clamp(P.feet / G.zD, 0, 1) : 0.6;
    windMul = 0.75 + high * 1.0;
    forest = window.FOREST && LATE.FOREST.amb ? LATE.FOREST.amb() : 0;
    windMul *= 1 + 0.7 * forest; // V16c: the wind in the crowns of the forest at the Klinge
    const openEG = DOOR.eg ? DOOR.eg.t > 0.5 : false,
      openOG = DOOR.ogE ? DOOR.ogE.t > 0.5 : false,
      inOG = P.feet > G.zU - 0.2;
    const RT = hoch > 0.02 ? null : LATE.KLANG && LATE.KLANG.raumton(); // natur-klang: the garden's houses by their walls and by how far their doors stand open
    // v25-erleben: from above the garden is quieter and duller (down to 45 %, 2600 Hz); coming down it opens
    ambLP.frequency.setTargetAtTime(
      hoch > 0
        ? 16000 * Math.pow(2600 / 16000, hoch)
        : RT
          ? RT.lp
          : inside
            ? (inOG ? openOG : openEG)
              ? 5500
              : 900
            : 16000,
      t,
      0.25
    );
    amb.gain.setTargetAtTime(hoch > 0 ? 1 - 0.55 * hoch : RT ? RT.v : inside ? 0.55 : 1, t, 0.25);
    wetBus.gain.setTargetAtTime(RT ? RT.hall : inside ? 0.22 : 0.0, t, 0.2);
    const K = klang(), // natur-klang
      hier = K ? K.tag() : null, // natur-klang: listening to another hour (audio/klang_probe.js)
      day = hier === null ? tod !== 'dusk' : hier;
    if (loops.amb_birds_day)
      loops.amb_birds_day.g.gain.setTargetAtTime(
        (day ? (tod === 'day' ? 0.75 : 0.6) * (hier === null ? wxBirds : 1) : 0) * (K ? K.chor() : 1), // feat/wetter: × wxBirds; natur-klang: × the choir of the hour
        t,
        1.5
      );
    if (loops.amb_dusk) loops.amb_dusk.g.gain.setTargetAtTime(day ? 0 : 0.8 * (K ? K.nacht() : 1), t, 1.5); // natur-klang: × nacht
    if (loops.amb_wind) loops.amb_wind.g.gain.setTargetAtTime(0.35 * windMul * wxWind, t, 1.0); // feat/wetter: × wxWind
    const [px, py] = ORT.pav(),
      ds = Math.hypot(px - G.STV[0], py - G.STV[1]);
    const inEG = P.mode === 'walk' && P.feet < G.zU - 0.4 && inside;
    const fire = window.STOVE ? LATE.STOVE.level() : tod !== 'day' ? 1 : 0; // V14: the fire burns once it has been lit (game/quests.js)
    stoveVol = inEG && fire > 0 ? THREE.MathUtils.clamp(0.9 / (ds * ds + 0.6), 0, 0.9) * fire : 0;
    if (loops.amb_stove) loops.amb_stove.g.gain.setTargetAtTime(stoveVol, t, 0.3);
    // (V63: on a phone what surrounds one is unpacked when it is to be heard: a minute of birds takes five megabytes)
    if (lager) {
      lager.hole('amb_wind');
      lager.hole(day ? 'amb_birds_day' : 'amb_dusk');
      if (stoveVol > 0.01) lager.hole('amb_stove');
    }
    if (!greeted && ctx.state === 'running') {
      greeted = true;
      toast(
        IOS
          ? 'Ton an. Falls es still bleibt: Lautstärke hoch und Stummschalter prüfen.'
          : 'Ton an: Es singt, wer um diese Zeit hier singt, und jeder Boden klingt anders.' // natur-klang
      );
    }
  }
  function iosUnlock() {
    try {
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, 22050);
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) {}
  }
  return {
    ohr: () => (ohrDa ? OHR : null), // v25-erleben: { x, y, z, yaw (rad), hoch } from above and in flight, null: as before
    enable(v) {
      on = v;
      if (v) {
        try {
          if (navigator.audioSession && navigator.audioSession.type !== 'playback')
            navigator.audioSession.type = 'playback';
        } catch (e) {}
        if (!ctx) {
          try {
            init();
          } catch (e) {
            console.warn('audio', e);
            return;
          }
        }
        iosUnlock();
        if (ctx.state !== 'running') {
          const p = ctx.resume();
          if (p && p.then) p.then(soundLabel, () => {});
          if (!checkT)
            checkT = setTimeout(() => {
              checkT = null;
              if (on && ctx.state !== 'running')
                toast('Der Browser hält den Ton hier noch zurück. Einmal ins Bild tippen oder klicken.', 5000);
            }, 1600);
        }
        master.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
      } else if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      soundLabel();
    },
    visible(v) {
      vis = v;
      if (!ctx) return;
      if (!v) ctx.suspend && ctx.suspend();
      else if (on) ctx.resume();
    },
    state() {
      return ctx ? ctx.state : 'none';
    },
    step,
    door,
    update,
    // feat/wetter: { birds: 0–1, wind: 0–1.5 } from the weather (wetter/wetter.js)
    weather(o) {
      if (o && Number.isFinite(o.birds)) wxBirds = Math.max(0, Math.min(1, o.birds));
      if (o && Number.isFinite(o.wind)) wxWind = Math.max(0, Math.min(1.5, o.wind));
    },
    setTime(m) {
      tod = m;
    },
    zeit: () => tod, // natur-klang
    vogelmass: () => wxBirds, // natur-klang: what others left of the birds
    at,
    voice,
    loopAt,
    moveLoop,
    stopLoop,
    loopVol,
    loopRate,
    hasLoop: name => !!posLoops[name],
    spatial,
    has: k => !!(ctx && has(k)),
    hasVoice: id => !!(ctx && (lager ? lager.kennt(id) : BUF['v:' + id])),
    voiceBuf,
    // the player's volumes 0–1: gesamt, stimmen, umgebung, effekte, musik (saved: pav-ton-v1)
    vol(k, v) {
      if (!(k in VOLS)) return;
      VOLS[k] = Math.max(0, Math.min(1, +v || 0));
      SAVE.set(KVOL, VOLS);
      applyVols();
    },
    vols: () => ({ ...VOLS }),
    platz, // V48
    // what a sound outside the graph (the browser's speech) should be multiplied by: everything × voices, 0 when the sound is off
    voiceLevel: () => (opt.sound ? VOLS.gesamt * VOLS.stimmen : 0),
    ctxTime: () => (ctx ? ctx.currentTime : 0),
    ready,
    tap() {
      if (!ctx) return null;
      const d = ctx.createMediaStreamDestination();
      comp.connect(d);
      return d.stream;
    },
    muffle,
    raw() {
      return ctx ? { ctx, sfx, amb, nat, natIn, master, wet: wetBus, vox, mus } : null; // natur-klang: nat, natIn
    },
    buf(k) {
      return ctx && has(k) ? pick(k) : null;
    },
    inside: () => insideNow(),
    lager: () => lager && lager.S, // V63
    loaded() {
      return Object.fromEntries(Object.entries(BUF).map(([k, v]) => [k, v.length]));
    },
  };
})();
LATE.audio = audio;
// the volume sliders in the menu (shell/menu.html #volbox)
for (const r of document.querySelectorAll('#volbox input[data-vol]')) {
  const k = r.dataset.vol,
    out = r.parentNode.querySelector('output');
  const show = () => out && (out.textContent = r.value + ' %');
  r.value = String(Math.round(audio.vols()[k] * 100));
  show();
  r.addEventListener('input', () => {
    audio.vol(k, +r.value / 100);
    show();
  });
}
