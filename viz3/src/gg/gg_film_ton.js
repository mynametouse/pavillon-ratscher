// ===================== natur-film 2: voice, music and the garden's sounds for the walk and for its film (GGFILMTON) =====================
// gg/gg_film_ton_rein.js says what is heard when. Here it is played while one walks (the voice only, over the guitar that is there anyway) and, for a film
// one keeps (gg/gg_film.js), worked out in one go, much faster than it lasts, and handed to the browser's own AAC encoder. Nothing is sent anywhere, nothing
// costs anything: the sentences were recorded once (tools/film/rundgang_ton.py). The files are loaded only when they are needed first: 3 MB.
//   GGFILMTON.kann()            can this browser write sound into a film (AAC)?  → Promise<bool>
//   GGFILMTON.mische(film, o)   → Promise<AudioBuffer>      o: { stimme, name, viel }: with the voice or music alone
//   GGFILMTON.kodiere(buffer)   → Promise<{ conf, rate, kanaele, stuecke, bps }> for GGFILMREIN.mp4
//   GGFILMTON.sprich(film, i, t, o)  while one walks: picture i has lasted t seconds: what is to be said now is said    .ruhe()  it falls silent
//   GGFILMTON.dank(stimme)      whom the music and the voice come from
import { BASE } from '../core/head.js';
import { audio } from '../audio/audio.js';
import { GGFILMTONREIN as RN } from './gg_film_ton_rein.js';
export const GGFILMTON = (() => {
  const ORT = BASE + 'film/ton/',
    RATE = 48000,
    BPS = 128000,
    // how far what stands beside the voice goes down while it speaks (dB)
    RUNTER = { musik: 15, garten: 17 },
    LAUT = { musik: 1, garten: 1 },
    // … and how much louder it may be in a film without a voice
    ALLEIN = { musik: 1.9, garten: 1.6 };
  const S = { L: null, A: {}, war: new Set(), quelle: null, film: null, plan: null, fehler: '' };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_film_ton', e);
      return d;
    }
  };
  // ---- the files, each once ----
  const HOLT = {};
  function hol(name) {
    return (HOLT[name] =
      HOLT[name] ||
      (async () => {
        const r = await fetch(ORT + name + '.mp3');
        if (!r.ok) throw new Error(name + ': ' + r.status);
        const b = await r.arrayBuffer(),
          C = new OfflineAudioContext(1, 1, RATE);
        return (S.A[name] = await C.decodeAudioData(b));
      })().catch(e => {
        delete HOLT[name];
        throw e;
      }));
  }
  let saetze = null;
  const holSaetze = () =>
    (saetze =
      saetze ||
      fetch(ORT + 'stimme.json')
        .then(r => (r.ok ? r.json() : Promise.reject(new Error('stimme.json ' + r.status))))
        .then(L => (S.L = L))
        .catch(e => {
          saetze = null;
          throw e;
        }));
  // ---- a film's sound in one piece ----
  async function mische(film, o = {}) {
    const ganz = film.reduce((s, q) => s + q.t, 0),
      K = RN.klaenge(film),
      Z = o.stimme ? RN.regie(film, await holSaetze(), o) : [],
      N = ['musik', ...new Set(K.map(k => k.id)), ...(Z.length ? ['stimme'] : [])];
    await Promise.all(N.map(hol));
    const C = new OfflineAudioContext(2, Math.ceil(ganz * RATE), RATE),
      H = RN.huelle(Z, ganz),
      // two gains one behind the other: what goes on by itself, and the room for the voice
      bahn = art => {
        const g = C.createGain(),
          mal = LAUT[art] * (Z.length ? 1 : ALLEIN[art]),
          wert = k => mal * Math.pow(10, (-RUNTER[art] * k) / 20);
        H.forEach(([t, k], i) =>
          i ? g.gain.exponentialRampToValueAtTime(wert(k), t) : g.gain.setValueAtTime(wert(k), t)
        );
        g.connect(C.destination);
        return g;
      },
      spiel = (name, ziel, von, bis, laut, ein, aus, ab = 0) => {
        const s = C.createBufferSource(),
          g = C.createGain();
        s.buffer = S.A[name];
        s.loop = true;
        g.gain.setValueAtTime(0.0001, von);
        g.gain.linearRampToValueAtTime(laut, von + ein);
        g.gain.setValueAtTime(laut, Math.max(von + ein, bis - aus));
        g.gain.linearRampToValueAtTime(0.0001, bis);
        s.connect(g).connect(ziel);
        s.start(von, ab);
        s.stop(bis);
      },
      musik = bahn('musik'),
      garten = bahn('garten');
    spiel('musik', musik, 0, ganz, 1, 0.8, Math.min(4.5, ganz / 4));
    // (they come in and go a little over the edge of their picture, as the pictures dissolve)
    K.forEach((k, i) =>
      spiel(k.id, garten, Math.max(0, k.von - 0.4), Math.min(ganz, k.bis + 0.8), k.laut, 0.9, 1.1, (i * 3.7) % 9)
    );
    // (o.unter: what lies under the voice alone, for the test)
    for (const q of o.unter ? [] : Z) {
      const s = C.createBufferSource();
      s.buffer = S.A.stimme;
      s.connect(C.destination);
      s.start(q.t, S.L[q.id][0], q.d);
    }
    const B = await C.startRendering();
    // never over the edge
    let m = 0;
    for (let c = 0; c < 2; c++) for (const v of B.getChannelData(c)) if (v > m || -v > m) m = Math.abs(v);
    if (m > 0.97) for (let c = 0; c < 2; c++) B.getChannelData(c).forEach((v, i, a) => (a[i] = (v * 0.97) / m));
    B.plan = Z;
    return B;
  }
  const wie = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: BPS };
  let kanns = null;
  const kann = () =>
    (kanns =
      kanns ||
      (typeof AudioEncoder === 'function' && typeof OfflineAudioContext === 'function'
        ? AudioEncoder.isConfigSupported(wie).then(
            r => !!r.supported,
            () => false
          )
        : Promise.resolve(false)));
  async function kodiere(B) {
    const stuecke = [];
    // (what 48 kHz, two channels, AAC-LC is called – should the encoder say nothing of itself)
    let conf = Uint8Array.from([0x11, 0x90]),
      fehler = null;
    const enc = new AudioEncoder({
      output: (k, meta) => {
        const d = meta && meta.decoderConfig && meta.decoderConfig.description;
        if (d)
          conf = new Uint8Array(
            ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)
          );
        const x = new Uint8Array(k.byteLength);
        k.copyTo(x);
        stuecke.push(x);
      },
      error: e => (fehler = e),
    });
    enc.configure(wie);
    const l = B.getChannelData(0),
      r = B.getChannelData(1),
      JE = 9600;
    for (let i = 0; i < B.length && !fehler; i += JE) {
      const k = Math.min(JE, B.length - i),
        d = new Float32Array(k * 2);
      d.set(l.subarray(i, i + k), 0);
      d.set(r.subarray(i, i + k), k);
      const a = new AudioData({
        format: 'f32-planar',
        sampleRate: RATE,
        numberOfFrames: k,
        numberOfChannels: 2,
        timestamp: Math.round((i / RATE) * 1e6),
        data: d,
      });
      enc.encode(a);
      a.close();
      if (enc.encodeQueueSize > 20) await new Promise(j => setTimeout(j, 4));
    }
    await enc.flush();
    enc.close();
    if (fehler || !stuecke.length) throw fehler || new Error('no sound came out');
    return { conf, rate: RATE, kanaele: 2, stuecke, bps: BPS };
  }
  // ---- while one walks: the voice alone, over what plays there ----
  function planLive(film, o) {
    if (S.film === film) return;
    S.film = film;
    S.plan = null;
    S.war.clear();
    Promise.all([holSaetze(), hol('stimme')]).then(
      ([L]) => {
        if (S.film === film) S.plan = RN.regie(film, L, o);
      },
      e => (S.fehler = String(e))
    );
  }
  // → is somebody speaking? (the music makes room)
  function sprich(film, i, t, o = {}) {
    planLive(film, o);
    const A = audio && safe(() => audio.raw(), null);
    if (!S.plan || !A) return false;
    let ab = 0;
    for (let k = 0; k < i; k++) ab += film[k].t;
    // (a little late is fine, as long as it is over with the picture)
    const q = S.plan.find(
      q => q.i === i && !S.war.has(q.id) && ab + t >= q.t && ab + t < q.t + 2.4 && (film[i].tag || t + q.d < film[i].t)
    );
    if (q) {
      ruhe(0.05);
      S.war.add(q.id);
      const s = A.ctx.createBufferSource(),
        g = A.ctx.createGain();
      s.buffer = S.A.stimme;
      g.gain.value = 1.5;
      s.connect(g).connect(A.vox);
      s.start(0, S.L[q.id][0], q.d);
      const W = (S.quelle = { s, g, bis: A.ctx.currentTime + q.d });
      s.onended = () => S.quelle === W && (S.quelle = null);
    }
    return !!S.quelle;
  }
  function ruhe(s = 0.2) {
    const W = S.quelle,
      A = audio && safe(() => audio.raw(), null);
    if (!W || !A) return;
    S.quelle = null;
    safe(() => {
      W.g.gain.setTargetAtTime(0, A.ctx.currentTime, s / 3);
      W.s.stop(A.ctx.currentTime + s * 2);
    });
  }
  // the walk begins anew: everything may be said again
  const vonVorn = () => {
    ruhe();
    S.film = S.plan = null;
    S.war.clear();
  };
  const dank = stimme =>
    'Musik: „Fresh Air“ von Kevin MacLeod (incompetech.com), CC BY 4.0' + (stimme ? '  ·  Stimme: elevenlabs.io' : '');
  // the walk is being worked out: the voice comes meanwhile
  const bereit = () => Promise.all([holSaetze(), hol('stimme')]).catch(e => (S.fehler = String(e)));
  return { S, kann, mische, kodiere, sprich, ruhe, vonVorn, bereit, dank };
})();
window.GGFILMTON = GGFILMTON;
