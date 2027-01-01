// ===================== planer: what a picture shows, seen on this device (IDAUGE) =====================
// The page's side of the small model (grund/lazy/ideen.js, a program beside the page): it is asked for when the first picture comes, never before. No service is asked, no picture
// leaves the browser; the model's file comes once from the planner's own address and stays in the browser's cache.
//   await IDAUGE.schau(canvas, { eng })   → { w: { concept: 0 … 1 } } or null: no eyes in this browser       eng: one look instead of six – the many pictures of a board
//   await IDAUGE.wo(canvas, [concepts])   → { orte: { concept: [x, y] (0 … 1) }, karten: { concept: 28 × 28 bytes } }: where they are; takes a few seconds more, done beside the rest
//   await IDAUGE.tipp(canvas, x, y)       → { b, h, m: bytes 0 … 255 }: the thing under this point (0 … 1), cut out
//   await IDAUGE.umrisse(canvas, name, { punkte: [[x, y], …], nicht, kasten: [x0, y0, x1, y1], um })   → [{ b, h, m, gut }, …] or null: the better scissors. Three outlines at these points from small
//                                         to large (a part of the thing, the thing, the whole it belongs to), each a mask of the whole picture, gut: how good the network thinks it is. nicht: points
//                                         that do not belong to it; kasten: the thing in this box; um: look at this part of the picture by itself, for thin and for small things. The first
//                                         question about a picture (or a part of it) takes its look, the next ones a few hundredths of a second; without points and box it only looks, ahead of a tap
//   await IDAUGE.ganz(canvas, name, [x, y])   → { b, h, m, gut, ganz, kasten } or null: the whole thing under this point, whatever part of it was tapped (id_ganz.js); ganz: how complete it seems,
//                                         kasten: its box. About thirty cuts and fifteen looks, so a few seconds
//   await IDAUGE.raum(canvas, name, points, scissors)   → { b, h, m }: its whole outline, found by how far away everything is, legs and posts too; m null: none there. Without points the
//                                         picture is only got ready. name: what this picture is called here                    20 MB come with the first of them, so it is asked for on purpose
//                                         a fifth argument true: without the closer look, to compare several points of one picture
//   await IDAUGE.koerper(name, { hoehe, hinten, form, tief })   → that thing as a body (grund/lazy/ideen.js op 'koerper'), or null      await IDAUGE.ansicht(name, angle, n)  → { b, h, px } of it
//   IDAUGE.hoer(fn): fn(0 … 1, which file) while one comes
//   await IDAUGE.duenn(part, n)           the same part of a 3D model with about n triangles (id_modell.js)
//   IDAUGE.da  null: not asked yet, true, false: cannot                 IDAUGE.fort(): lets go of the memory                 IDAUGE.vonVorn(): what is under way is given up, the next question
//                                         gets a program of its own, also after one that could not start (somebody tries once more)
import { GERAET } from '../../boot/geraet.js';
import { HAEPPCHEN } from '../../core/haeppchen.js';
import { BASE } from '../../core/head.js';
import { IDBILD } from './id_bild.js';
import { IDORT } from './id_ort.js';
export const IDAUGE = (() => {
  // (two of the same program: reckoning how far away everything is takes some seconds, and whoever taps meanwhile is served at once)
  const programm = () => ({ da: null, w: null, offen: new Map(), fehler: '', ms: 0, uhr: 0 }),
    S = { ...programm(), nr: 0, hoerer: [], raum: programm(), zwei: programm() },
    // (a third one for pictures whose name begins with z: a collection makes two bodies at once, where the device has the room for that)
    tiefe = bild => (bild[0] === 'z' ? S.zwei : S.raum),
    RUHE = 90e3; // so long without a question and the memory is given back
  function arbeiter(P) {
    if (P.w || P.da === false) return P.w;
    try {
      P.w = new Worker(new URL('lazy/ideen.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
    } catch (e) {
      return aus(P, e);
    }
    P.w.onerror = e => {
      if (e.preventDefault) e.preventDefault();
      aus(P, e.message || 'Arbeiter');
    };
    P.w.onmessage = ({ data }) => {
      if (data.art === 'laedt') return void S.hoerer.forEach(fn => fn(data.teil, data.was));
      const o = P.offen.get(data.nr);
      if (!o) return;
      P.offen.delete(data.nr);
      if (data.fehler) P.fehler = data.fehler;
      else P.da = true;
      if (data.ms) data.orte ? (P.msWo = data.ms) : (P.ms = data.ms);
      o(data.fehler ? null : data);
      clearTimeout(P.uhr);
      if (!P.offen.size) P.uhr = setTimeout(ruhe, RUHE, P);
    };
    const u = p => new URL(p, new URL(BASE, document.baseURI)).href;
    P.w.postMessage({ op: 'start', ort: u('piper/'), blick: IDORT.zu('blick/'), lager: IDORT.LAGER, still: GERAET.leicht }); // prettier-ignore
    return P.w;
  }
  function aus(P, e) {
    P.da = false;
    P.fehler = String((e && e.message) || e);
    if (P.w) P.w.terminate();
    P.w = null;
    for (const o of P.offen.values()) o(null);
    P.offen.clear();
    return null;
  }
  function frage(m, t, P = S) {
    const w = arbeiter(P);
    if (!w) return Promise.resolve(null);
    clearTimeout(P.uhr);
    // (somebody waits for the window: where the processor draws the garden behind it, that rests meanwhile)
    return HAEPPCHEN.arbeit(
      new Promise(gut => {
        const nr = ++S.nr;
        P.offen.set(nr, gut);
        w.postMessage({ ...m, nr }, t);
      }),
      true
    );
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
  // (the program keeps what it saw of the last pictures; the pixels travel only when it does not know this one)
  async function umrisse(c, bild, { punkte = [], nicht = [], kasten = null, um = null } = {}) {
    const q = { op: 'umrisse', bild, b: c.width, h: c.height, punkte, nicht, kasten, um },
      A = S.w && (await frage(q)),
      R = A && !A.leer ? A : await (() => { const px = IDBILD.px(c); return frage({ ...q, px: px.buffer }, [px.buffer]); })(); // prettier-ignore
    if (R) S.msUmriss = [R.ms, R.msHand];
    // (how long this device takes for a look: what is known already takes no time)
    if (R && R.ms > 50) S.msSehen = R.ms;
    return R && !R.leer ? R.U : null;
  }
  async function ganz(c, bild, punkt) {
    const px = IDBILD.px(c),
      R = await frage({ op: 'ganz', bild, px: px.buffer, b: c.width, h: c.height, punkt }, [px.buffer]);
    if (R) S.msGanz = R.ms;
    return R && R.m ? R : null;
  }
  // (what the last question about depth was: when the program rested meanwhile it is asked once more)
  function raum(c, bild, punkte = [], schere = null, grob = false) {
    const px = IDBILD.px(c);
    tiefe(bild).tief = { c, bild, punkte, schere };
    return frage({ op: 'raum', bild, px: px.buffer, b: c.width, h: c.height, punkte, grob, schere: schere && { b: schere.b, h: schere.h, m: schere.m, ganz: !!schere.ganz } }, [px.buffer], tiefe(bild)); // prettier-ignore
  }
  async function koerper(bild, q) {
    const P = tiefe(bild),
      tief = P.tief;
    if (!tief || tief.bild !== bild || !tief.punkte.length) return null;
    const tue = () => frage({ op: 'koerper', bild, ...q }, [], P),
      K = await tue();
    if (!K || !K.leer) return K;
    await raum(tief.c, tief.bild, tief.punkte, tief.schere);
    const N = await tue();
    return N && !N.leer ? N : null;
  }
  const ansicht = (bild, winkel, kante) => (tiefe(bild).w ? frage({ op: 'ansicht', bild, winkel, kante }, [], tiefe(bild)).then(B => (B && !B.leer ? B : null)) : Promise.resolve(null)); // prettier-ignore
  function duenn({ pos, nor, uv, far, idx }, ziel) {
    return frage({ op: 'duenn', pos, nor, uv, far, idx, ziel });
  }
  function ruhe(P) {
    if (P.offen.size || !P.w) return;
    P.w.terminate();
    P.w = null;
  }
  function vonVorn(P = S) {
    aus(P, '');
    P.da = null;
  }
  const fort = () => [S, S.raum, S.zwei].forEach(ruhe);
  return {
    S,
    schau,
    wo,
    tipp,
    umrisse,
    ganz,
    raum,
    koerper,
    ansicht,
    duenn,
    fort,
    vonVorn: () => vonVorn(),
    hoer: fn => void S.hoerer.push(fn),
    get da() {
      return S.da;
    },
  };
})();
