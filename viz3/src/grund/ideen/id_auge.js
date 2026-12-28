// ===================== planer: what a picture shows, seen on this device (IDAUGE) =====================
// The page's side of the small model (grund/lazy/ideen.js, a program beside the page): it is asked for when the first picture comes, never before. No service is asked, no picture
// leaves the browser; the model's file comes once from the planner's own address and stays in the browser's cache.
//   await IDAUGE.schau(canvas, { eng })   → { w: { concept: 0 … 1 } } or null: no eyes in this browser       eng: one look instead of six – the many pictures of a board
//   await IDAUGE.wo(canvas, [concepts])   → { orte: { concept: [x, y] (0 … 1) }, karten: { concept: 28 × 28 bytes } }: where they are; takes a few seconds more, done beside the rest
//   await IDAUGE.tipp(canvas, x, y)       → { b, h, m: bytes 0 … 255 }: the thing under this point (0 … 1), cut out            IDAUGE.hoer(fn): fn(0 … 1) while the file comes
//   await IDAUGE.duenn(part, n)           the same part of a 3D model with about n triangles (id_modell.js)
//   IDAUGE.da  null: not asked yet, true, false: cannot                 IDAUGE.fort(): lets go of the memory
import { BASE } from '../../core/head.js';
import { SAVE } from '../../core/save.js';
import { IDBILD } from './id_bild.js';
export const IDAUGE = (() => {
  const S = { da: null, w: null, nr: 0, offen: new Map(), hoerer: null, fehler: '', ms: 0 },
    RUHE = 90e3; // so long without a question and the memory is given back
  let uhr = 0;
  function arbeiter() {
    if (S.w || S.da === false) return S.w;
    try {
      S.w = new Worker(new URL('lazy/ideen.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
    } catch (e) {
      return aus(e);
    }
    S.w.onerror = e => {
      if (e.preventDefault) e.preventDefault();
      aus(e.message || 'Arbeiter');
    };
    S.w.onmessage = ({ data }) => {
      if (data.art === 'laedt') return void (S.hoerer && S.hoerer(data.teil));
      const o = S.offen.get(data.nr);
      if (!o) return;
      S.offen.delete(data.nr);
      if (data.fehler) S.fehler = data.fehler;
      else S.da = true;
      if (data.ms) (data.orte ? (S.msWo = data.ms) : (S.ms = data.ms));
      o(data.fehler ? null : data);
      clearTimeout(uhr);
      if (!S.offen.size) uhr = setTimeout(fort, RUHE);
    };
    const u = p => new URL(p, new URL(BASE, document.baseURI)).href;
    S.w.postMessage({ op: 'start', ort: u('piper/'), blick: new URL('blick/', document.baseURI).href, lager: SAVE.raum ? 'gp-blick' : 'pav-blick' }); // prettier-ignore
    return S.w;
  }
  function aus(e) {
    S.da = false;
    S.fehler = String((e && e.message) || e);
    if (S.w) S.w.terminate();
    S.w = null;
    for (const o of S.offen.values()) o(null);
    S.offen.clear();
    return null;
  }
  function frage(m, t) {
    const w = arbeiter();
    if (!w) return Promise.resolve(null);
    clearTimeout(uhr);
    return new Promise(gut => {
      const nr = ++S.nr;
      S.offen.set(nr, gut);
      w.postMessage({ ...m, nr }, t);
    });
  }
  function schau(c, { eng = false } = {}) {
    const px = IDBILD.px(c);
    return frage({ op: 'blick', px: px.buffer, b: c.width, h: c.height, eng }, [px.buffer]);
  }
  function wo(c, ids) {
    const px = IDBILD.px(c);
    return frage({ op: 'wo', px: px.buffer, b: c.width, h: c.height, ids }, [px.buffer]);
  }
  function tipp(c, x, y) {
    const px = IDBILD.px(c);
    return frage({ op: 'tipp', px: px.buffer, b: c.width, h: c.height, x, y }, [px.buffer]);
  }
  function duenn({ pos, nor, uv, far, idx }, ziel) {
    return frage({ op: 'duenn', pos, nor, uv, far, idx, ziel });
  }
  function fort() {
    if (S.offen.size || !S.w) return;
    S.w.terminate();
    S.w = null;
  }
  return {
    S,
    schau,
    wo,
    tipp,
    duenn,
    fort,
    hoer: fn => void (S.hoerer = fn),
    get da() {
      return S.da;
    },
  };
})();
