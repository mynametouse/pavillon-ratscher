// ===================== natur-erleben 7: „Als Film sichern“ – the walk as a file one can send (GGFILM) =====================
// At the end of the walk (gg/gg_rundgang.js) one click plays it once more, slowly and as finely as the machine can draw, and writes every picture into an MP4 file:
// a minute of one's own garden for whoever has no computer to walk through it on. Everything happens in this browser, nothing is sent anywhere.
//   GGFILM.kann()    can this browser do it (WebCodecs)?    GGFILM.start('stimme' | 'musik' | 'stumm')    .halt()    stops and forgets it
//   GGFILM.an        is it writing?                          GGFILM.bild()    the page's loop calls it after each picture drawn (game/game.js)
//   GGFILM.anteil    0 … 1                                    GGFILM.letzter   { name, mb, s, codec, blob } the last one written
// The film's own time runs while it writes: a thirtieth of a second a picture, whatever the picture took (game/game.js asks GGFILM.an for that).
import { cv } from '../game/input.js';
import { KERN } from '../core/kern.js';
import { PROGRAMME } from '../render/programme.js';
import { GGFILMREIN } from './gg_film_rein.js';
import { GGFILMTON } from './gg_film_ton.js';
import { GGRUNDGANG } from './gg_rundgang.js';
export const GGFILM = (() => {
  const JE = 30, // pictures in a second
    // V48: sixteen to nine, what YouTube, WhatsApp and every television show without bars – the middle of what the window shows
    BREIT = 1280,
    HOCH = 720;
  const S = { an: false, n: 0, letzter: null };
  const G = GGRUNDGANG.S;
  // (V48: seen through on Falko's laptop on 26.12.2026 – 62 seconds in two minutes, 32 MB, H.264 – and switched on since. It had been off after V25b, because the
  // browser of the tests, which draws without a graphics card, was never done in seven minutes.)
  const kann = () => typeof VideoEncoder === 'function' && typeof VideoFrame === 'function';
  // the numbers of ITU-T H.273 for what the encoder names
  const FARBE = { bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13, bt2020: 9, 'bt2020-ncl': 9 };
  const sst = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  let enc = null, // the encoder
    A = null; // what is being written: { w, h, conf, art, bilder, wann: [s], ganz: s, ab: [start of each picture of the walk], roh, alt, ende }
  async function art(w, h) {
    // (H.264 plays everywhere; VP9 for a browser without it)
    for (const codec of [...GGFILMREIN.stufe(w, h, JE), 'vp09.00.40.08']) {
      const c = { codec, width: w, height: h, bitrate: 4.2e6, framerate: JE, latencyMode: 'quality' };
      if (codec.startsWith('avc1')) c.avc = { format: 'avc' };
      try {
        if ((await VideoEncoder.isConfigSupported(c)).supported) return c;
      } catch (e) {}
    }
    return null;
  }
  const flaeche = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  // ton: 'stimme' (voice, music, garden), 'musik' (without the voice), 'stumm'
  async function start(ton = 'stimme') {
    if (S.an || !kann() || !GGRUNDGANG.an || !G.film.length) return false;
    const w = BREIT,
      h = HOCH,
      c = await art(w, h);
    if (!c || !GGRUNDGANG.an) return false;
    const ab = [];
    let t = 0;
    for (const q of G.film) {
      ab.push(t);
      t += q.t;
    }
    A = {
      w,
      h,
      art: c.codec.startsWith('avc1') ? 'avc1' : 'vp09',
      codec: c.codec,
      conf: null,
      bilder: [],
      wann: [],
      ganz: t,
      ab,
      roh: flaeche(w, h),
      alt: flaeche(w, h),
      fertig: flaeche(w, h),
      i: 0,
      letzt: -1,
      schluss: false,
      schrift: getComputedStyle(document.body).getPropertyValue('--f-display').trim() || 'serif',
      klein: getComputedStyle(document.body).getPropertyValue('--f-body').trim() || 'sans-serif',
      name: GGRUNDGANG.name(),
      ton,
      klang: null,
      dank: '',
    };
    const M = A;
    // the sound is worked out beside the pictures: it needs no picture, only the plan
    if (ton !== 'stumm')
      M.klang = GGFILMTON.kann()
        .then(ja =>
          ja ? GGFILMTON.mische(G.film, Object.assign({ stimme: ton === 'stimme' }, GGRUNDGANG.woran())) : null
        )
        .then(B => (B && M === A ? ((M.dank = GGFILMTON.dank(ton === 'stimme')), GGFILMTON.kodiere(B)) : null))
        .catch(e => (console.warn('gg/gg_film: sound', e), null));
    enc = new VideoEncoder({
      output: (k, meta) => {
        if (M !== A) return;
        const C = meta && meta.decoderConfig;
        if (C && C.description) {
          const d = C.description;
          M.conf = new Uint8Array(
            ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d
          );
        }
        if (C && C.colorSpace) {
          const f = C.colorSpace;
          M.farbe = [
            FARBE[f.primaries] || 1,
            FARBE[f.transfer] || 1,
            f.matrix === 'rgb' ? 1 : FARBE[f.matrix] || 1,
            f.fullRange ? 1 : 0,
          ];
        }
        const x = new Uint8Array(k.byteLength);
        k.copyTo(x);
        M.bilder.push({ daten: x, ganz: k.type === 'key', t: k.timestamp });
      },
      error: e => {
        console.warn('film', e);
        if (M === A) halt('Der Film ist nicht gelungen – bitte noch einmal versuchen.');
      },
    });
    enc.configure(c);
    S.an = true;
    S.n++;
    GGRUNDGANG.filmen(true);
    KERN.emit('ggfilm', { an: true });
    return true;
  }
  // too much waits for the encoder, or the picture just drawn went without something whose shader program is still being made: the walk stands still for a moment
  const staut = () => S.an && !!enc && (enc.encodeQueueSize > 5 || PROGRAMME.S.offen > 0);
  // the picture just drawn: the walk's own (without the page over it), the one before it still dissolving, what is written in it
  function bild() {
    if (!S.an || A.schluss) return;
    if (!GGRUNDGANG.an) return halt();
    if (G.halt || G.plan) return;
    const q = G.film[G.i];
    if (!q) return;
    const t = Math.min(A.ganz, A.ab[G.i] + Math.min(q.t, G.t));
    if (G.i !== A.i) {
      // (a new place: the last picture of the old one stays under it until it has dissolved)
      A.alt.getContext('2d').drawImage(A.roh, 0, 0);
      A.i = G.i;
    }
    if (t - A.letzt < 1 / JE - 2e-3 && !G.schluss) return;
    if (staut()) return;
    A.letzt = t;
    const { w, h } = A,
      r = A.roh.getContext('2d');
    r.globalAlpha = 1;
    const sw = Math.min(cv.width, (cv.height * w) / h),
      sh = Math.min(cv.height, (cv.width * h) / w);
    r.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, w, h);
    const lang = q.tag || q.steht ? 1.5 : 1.1;
    if (G.i > 0 && G.t < lang) {
      r.globalAlpha = 1 - sst(0, lang, G.t);
      r.drawImage(A.alt, 0, 0);
      r.globalAlpha = 1;
    }
    const f = A.fertig.getContext('2d');
    f.drawImage(A.roh, 0, 0);
    schreibe(f, q, t);
    // out of the dark, into the dark
    const dunkel = Math.max(1 - sst(0, 0.9, t), sst(A.ganz - 1.1, A.ganz - 0.1, t));
    if (dunkel > 0) {
      f.fillStyle = `rgba(0,0,0,${dunkel.toFixed(3)})`;
      f.fillRect(0, 0, w, h);
    }
    const v = new VideoFrame(A.fertig, { timestamp: Math.round(t * 1e6) });
    enc.encode(v, { keyFrame: A.wann.length % (2 * JE) === 0 });
    v.close();
    A.wann.push(t);
    GGRUNDGANG.filmStand(t / A.ganz);
    if (G.schluss) fertig();
  }
  // the garden's name over the first picture, then where one is and when
  function schreibe(f, q, t) {
    const { w, h } = A,
      zeile = (txt, x, y, px, art, k, mitte) => {
        if (!txt || k <= 0) return;
        f.globalAlpha = k;
        f.font = `500 ${Math.round(px)}px ${art}`;
        f.textAlign = mitte ? 'center' : 'left';
        f.textBaseline = 'alphabetic';
        f.shadowColor = 'rgba(0,0,0,.55)';
        f.shadowBlur = px * 0.5;
        f.fillStyle = '#fbf4e4';
        f.fillText(txt, x, y);
        f.shadowBlur = 0;
        f.globalAlpha = 1;
      };
    const titel = G.i === 0 ? sst(0.7, 1.5, t) * (1 - sst(3.6, 4.5, t)) : 0;
    zeile(A.name, w / 2, h * 0.52, h * 0.115, A.schrift, titel, true);
    const auf = G.i === 0 ? 4.7 : q.tag ? 0.3 : 0.6,
      zu = Math.max(auf + 1, Math.min(auf + 5, q.t - 1.2)),
      k = sst(auf, auf + 0.8, G.t) * (1 - sst(zu, zu + 0.9, G.t)),
      m = q.tag || q.vorher || q.steht || q.ohneUhr ? '' : GGRUNDGANG.uhr(q.min);
    zeile(q.name, w * 0.034, h * (m ? 0.905 : 0.935), h * 0.056, A.schrift, k);
    zeile(q.name ? m : '', w * 0.034, h * 0.945, h * 0.026, A.klein, k * 0.9);
    // whom the music and the voice come from, under the last picture
    if (A.dank) zeile(A.dank, w / 2, h * 0.972, h * 0.021, A.klein, 0.85 * sst(A.ganz - 5.4, A.ganz - 4.6, t), true);
  }
  async function fertig() {
    const M = A;
    M.schluss = true;
    try {
      await enc.flush();
    } catch (e) {
      return void halt('Der Film ist nicht gelungen – bitte noch einmal versuchen.');
    }
    const klang = await M.klang;
    if (M !== A) return;
    const B = M.bilder.sort((a, b) => a.t - b.t);
    // how long each stands: until the next one (the last as long as the one before it)
    B.forEach((b, i) => (b.ms = (i + 1 < B.length ? B[i + 1].t - b.t : 1e6 / JE) / 1000));
    const blob = new Blob(
        GGFILMREIN.mp4({
          w: M.w,
          h: M.h,
          art: M.art,
          conf: M.art === 'avc1' ? M.conf : [0, 40, 8],
          farbe: M.farbe,
          bilder: B,
          ton: klang,
        }),
        { type: 'video/mp4' }
      ),
      name = (M.name + (G.film[0].tag ? ' – ein Jahr' : '')).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.mp4';
    S.letzter = {
      name,
      mb: +(blob.size / 1e6).toFixed(1),
      s: +M.ganz.toFixed(1),
      codec: M.codec,
      bilder: B.length,
      ton: klang ? klang.stuecke.length : 0,
      blob,
    };
    weg();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // (it lies in the downloads now: the page forgets its thirty megabytes)
    const L = S.letzter;
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      L.blob = null;
    }, 180e3);
    GGRUNDGANG.filmen(
      false,
      `Gesichert: „${name}“, ${Math.max(1, Math.round(blob.size / 1e6))} MB. Du findest ihn bei deinen Downloads.` +
        (M.ton !== 'stumm' && !klang ? ' Er ist stumm: Dieser Browser kann keinen Ton schreiben.' : '')
    );
    KERN.emit('ggfilm', { an: false, name });
  }
  function weg() {
    S.an = false;
    A = null;
    try {
      if (enc && enc.state !== 'closed') enc.close();
    } catch (e) {}
    enc = null;
  }
  function halt(warum) {
    if (!S.an) return;
    weg();
    if (GGRUNDGANG.an) GGRUNDGANG.filmen(false, warum || '');
    KERN.emit('ggfilm', { an: false });
  }
  return {
    S,
    kann,
    start,
    halt,
    bild,
    staut,
    get an() {
      return S.an;
    },
    get anteil() {
      return A ? Math.max(0, A.letzt) / A.ganz : 0;
    },
    get letzter() {
      return S.letzter;
    },
  };
})();
window.GGFILM = GGFILM;
