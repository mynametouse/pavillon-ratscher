// ===================== planer: a thing built after a plan (IDBAU) =====================
// Somebody who understands pictures – a service, a program, the chat a visitor has anyway – says in a plan what a thing is made of, its back too (bau_plan.js; docs/planer/ideen.md, „Die
// Bauanleitung“). Here the planner builds it: boards, posts, turned pots, cushions, with surfaces of its own. Nothing of the photograph is in it, so it may go along in links and files.
//   IDBAU.kennt(text)                    does such a plan stick in this text?
//   await IDBAU.baue(text or plan, { c, M })   → K: { plan, text, hinweise, L, B, mass, farbe, geraten … } or { fehler }          worked out beside the page (grund/lazy/bauen.js)
//                                        c, M: the picture (canvas) and what was cut out of it. Then it is laid over that, K.passt says how it lies there, K.foto is that piece of the picture,
//                                        to be laid over the stage
//   await IDBAU.muster({ c, M })         → K without anybody who understands pictures, or null: that one of our own patterns (bau_muster.js: benches, pergolas, sheds …) that looks like it and
//                                        covers it, in the measures and colours of the picture; K.muster: which one, K.sicher: 2 it is such a thing, 1 it may be one; K.fraglich: near enough to ask somebody; K.luftig: how much of it one sees through (0 … 1). Two or three seconds
//                                        a second argument: the K somebody sees already, from a poorer cut: it stays that thing, null: as it is (bau_wahl.js vorher)
//                                        K.p, K.gegen: how likely the eye says this kind of thing, and the likeliest of another kind
//   IDBAU.hat(concept)                   are there patterns of its own for it? (known once the book was asked)
//   await IDBAU.buehne(K, view)          → a canvas on which it turns (bau_buehne.js)      view: { turn, tilt }, from where the picture shows it
//   await IDBAU.waechst(text, K0, gilt)  → K with K.el, that canvas: what stands so far in a plan that is still being written, or null. K0: the one before it, which goes; gilt(): is it still wanted
//   await IDBAU.stueck(K, { was, name, hoehe, url, view })   → what IDEIGEN.dazu keeps of it: the plan, and a small picture
//   IDBAU.weg(K)                         gives back what it took of the graphics card
//   IDBAU.seite(K)                       the side the picture shows, in degrees from its front, as the garden counts them
//   IDBAU.S.wer = async ({ bild, umriss, was, name, sprache, halb }) → a text with the plan in it, or null    who understands pictures, if somebody does: two canvases of the same
//                                        size (the piece with a little around it; white where the thing is). halb(text): what is written of it so far, and one sees it grow. As long as
//                                        there is nobody, „Gebaut“ is there only with a plan at hand
import { BASE } from '../../core/head.js';
import { SAVE } from '../../core/save.js';
import { GGDATEI } from '../../gg/gg_datei.js';
import { BAUBUEHNE } from './bau_buehne.js';
import { BAUMIT } from './bau_mit.js';
import { BAUPASST } from './bau_passt.js';
import { BAUSCHAU } from './bau_schau.js';
import { BAUSTOFF } from './bau_stoff.js';
import { IDAUGE } from './id_auge.js';
import { IDBILD } from './id_bild.js';
import { IDEIGEN } from './id_eigen.js';
import { IDORT } from './id_ort.js';
import { IDPREIS } from './id_preis.js';
export const IDBAU = (() => {
  const S = { w: null, nr: 0, offen: new Map(), fehler: '', ms: 0, gebaut: 0, wer: null, nah: null, hat: new Set() };
  function arbeite(q) {
    if (!S.w) {
      S.w = new Worker(new URL('lazy/bauen.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      S.w.onmessage = ({ data: { nr, ...d } }) => {
        const o = S.offen.get(nr);
        S.offen.delete(nr);
        if (o) o(d);
      };
      S.w.onerror = e => {
        S.fehler = e.message || 'Arbeiter';
        for (const o of S.offen.values()) o({ fehler: S.fehler });
        S.offen.clear();
        S.w = null;
      };
    }
    return new Promise(gut => {
      const nr = ++S.nr;
      S.offen.set(nr, gut);
      S.w.postMessage({ ...q, nr });
    });
  }
  // (a chat may put a fence of words round it, and curly quotes)
  const kennt = t => typeof t === 'string' && t.length > 60 && /["“”„]parts["“”„]\s*:\s*\[/.test(t) && /["“”„]is["“”„]\s*:/.test(t); // prettier-ignore
  const baue = (plan, da = null) => frag({ op: 'baue', plan }, da);
  async function frag(q, da) {
    const K = await arbeite({ ...q, foto: da && ausschnitt(da) });
    if (K.fehler || K.keins) return K;
    ((S.ms = K.ms), S.gebaut++);
    if (K.passt) {
      K.passt.R = rahmen(da, BAUPASST.umfang(K.mass, K.passt));
      K.foto = gegenbild(da, K.passt.R);
    }
    return K;
  }

  // ---------------- out of our own pattern book ----------------
  // (how near it is to a pattern is said by the eye: once with a little around it, once by itself on plain ground. Both are needed: a bench before a hedge is called a hedge otherwise)
  async function naehe({ c, M }) {
    const [x0, y0, b, h] = [M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height],
      l = Math.max(b, h),
      r = 0.08 * l,
      [u, o] = [Math.max(0, x0 - r), Math.max(0, y0 - r)],
      mit = IDBILD.flaeche(Math.min(c.width, x0 + b + r) - u, Math.min(c.height, y0 + h + r) - o),
      frei = IDBILD.flaeche(l + 2 * r, l + 2 * r),
      g = frei.getContext('2d'),
      k = IDBILD.flaeche(b, h),
      q = k.getContext('2d'),
      m = IDBILD.flaeche(M.b, M.h),
      d = new ImageData(M.b, M.h);
    mit.getContext('2d').drawImage(c, -u, -o);
    for (let i = 0; i < M.a.length; i++) d.data[i * 4 + 3] = M.a[i];
    m.getContext('2d').putImageData(d, 0, 0);
    q.drawImage(m, 0, 0, k.width, k.height);
    q.globalCompositeOperation = 'source-in';
    q.drawImage(c, -x0, -y0);
    g.fillStyle = 'rgb(236,236,232)';
    g.fillRect(0, 0, frei.width, frei.height);
    g.drawImage(k, (frei.width - k.width) / 2, (frei.height - k.height) / 2);
    const [A, B] = await Promise.all([mit, frei].map(e => IDAUGE.schau(e, { eng: true })));
    if (!A || !B || !A.nah || !B.nah) return null;
    return { nah: Object.fromEntries(Object.entries(A.nah).map(([id, z]) => [id, (z + 0.5 * B.nah[id]) / 1.5])), wort: A.w }; // prettier-ignore
  }
  // (the eye and the outline have to agree, and nothing we have no pattern of may be as near: bau_sicher.js. Of 117 outlines out of photographs 38 are shown at once by this, all of them
  // right, and 65 are offered, 57 of them right; a rule of limits on each number by itself showed 42, and 36 were right)
  // (between 0.35 and that about two of three are right: enough for a question, „such a bench?“)
  const sicher = ({ einig, deckt }) => (einig > 0.8 && deckt > 0.6 ? 2 : einig > 0.5 && deckt > 0.5 ? 1 : 0);
  async function muster(da, K0 = null) {
    const N = (S.nah = await naehe(da));
    if (!N) return null;
    const vorher = K0 && K0.muster ? { id: K0.muster, wahl: K0.auswahl, deckt: K0.deckt } : null,
      K = await frag({ op: 'waehle', buch: IDORT.zu('blick/muster.json'), ...N, vorher }, da);
    if (K.hat) S.hat = new Set(K.hat);
    if (K.fehler) console.warn('ideen/id_bau', K.fehler);
    if (K.fehler || K.keins) return null;
    K.sicher = Math.max(sicher(K), K.bleibt ? K0.sicher : 0);
    K.fraglich = K.einig > 0.35;
    K.luftig = luftig(da.M);
    return K;
  }
  // (between its posts, under its seat: what has something of it above, to the left and to the right)
  function luftig({ b, h, a }) {
    const oben = new Uint8Array(b);
    let [n, z] = [0, 0];
    for (let j = 0; j < h; j++) {
      let l = 0,
        r = b - 1;
      while (l < b && a[j * b + l] < 128) l++;
      while (r > l && a[j * b + r] < 128) r--;
      for (let i = 0; i < b; i++) {
        if (a[j * b + i] >= 128) (n++, (oben[i] = 1));
        else if (oben[i] && i > l && i < r) z++;
      }
    }
    return z / Math.max(1, n + z);
  }
  // what is cut out of the picture, as the program beside the page wants it
  function ausschnitt({ c, M }) {
    const k = IDBILD.flaeche(M.b, M.h);
    k.getContext('2d', { willReadFrequently: true }).drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h); // prettier-ignore
    const { b, h, a, x0, y0, x1, y1 } = M;
    return { breit: c.width, hoch: c.height, M: { b, h, a, x0, y0, x1, y1 }, px: IDBILD.px(k) };
  }
  // the piece of the picture that fills the stage: the thing with a little around it (the long side of the picture is 1, its middle 0), and all that was built (U), even where the cut missed
  // its foot or its frame
  function rahmen({ c, M }, U) {
    const l = Math.max(c.width, c.height),
      [w, h] = [c.width / l, c.height / l],
      [x0, y0, x1, y1] = [(M.x0 - 0.5) * w, (M.y0 - 0.5) * h, (M.x1 - 0.5) * w, (M.y1 - 0.5) * h],
      // (no further than half its size beyond)
      r = 0.5 * Math.max(x1 - x0, y1 - y0),
      A = [Math.max(x0 - r, Math.min(x0, U[0])), Math.max(y0 - r, Math.min(y0, U[1])), Math.min(x1 + r, Math.max(x1, U[2])), Math.min(y1 + r, Math.max(y1, U[3]))], // prettier-ignore
      V = BAUBUEHNE.VERH,
      weit = 1.1 * Math.max(A[2] - A[0], (A[3] - A[1]) * V);
    return { x: (A[0] + A[2] - weit) / 2, y: (A[1] + A[3] - weit / V) / 2, b: weit, h: weit / V };
  }
  function gegenbild({ c }, R) {
    const k = IDBILD.flaeche(BAUBUEHNE.B * 2, (BAUBUEHNE.B * 2) / BAUBUEHNE.VERH),
      g = k.getContext('2d'),
      l = Math.max(c.width, c.height),
      f = k.width / R.b;
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, (-c.width / l / 2 - R.x) * f, (-c.height / l / 2 - R.y) * f, (c.width / l) * f, (c.height / l) * f);
    k.className = 'foto';
    return k;
  }
  const netze = K => (K.netze = K.netze || BAUSTOFF.netze(K, BAUBUEHNE.stoff)),
    blick = (K, view) => view || K.passt || K.view || K.plan.view;
  const buehne = async (K, view) => BAUBUEHNE.zeige(await netze(K), K.mass, blick(K, view));
  async function waechst(plan, vor, gilt) {
    const da = (vor && vor.B) || {},
      K = await arbeite({ op: 'baue', plan, halb: Object.keys(da) });
    if (K.fehler) return null;
    K.B = { ...da, ...K.B };
    const G = await netze(K);
    if (!gilt()) return void weg(K);
    K.el = BAUBUEHNE.zeige(G, K.mass, K.plan.view, true);
    weg(vor);
    return K;
  }
  // (gives back what it took of the graphics card)
  const weg = async K => K && (await K.netze).traverse(n => n.isMesh && (n.geometry.dispose(), n.material.dispose()));
  // (a picture of it from any side: { turn, tilt }, without one from where the photograph was taken; schatten: false: nothing on the ground beside it)
  const bild = async (K, n, view) => BAUBUEHNE.bild(await netze(K), K.mass, blick(K, view), n);
  // (the garden counts the other way round: gg/gg_szenen.js dorthin)
  const seite = K => Math.round(-blick(K).turn);
  async function stueck(K, { was = '', name = '', hoehe = 0, url = '' } = {}) {
    const b = await bild(K, 256);
    return {
      art: 'bau',
      plan: K.text,
      ...(K.muster ? { muster: K.muster } : {}),
      mass: K.mass,
      hoehe: hoehe || K.mass[1],
      was: (K.muster && was) || IDPREIS.art(K.plan),
      name: name || K.plan.name,
      url,
      farbe: K.farbe,
      view: { turn: blick(K).turn, tilt: blick(K).tilt },
      bild: b && (await IDBILD.blob(b, 'image/png')),
    };
  }
  // in the garden: built again after its plan, and the plan goes along with the garden (bau_mit.js)
  IDEIGEN.S.bau = async R => {
    const K = await baue(R.plan);
    if (K.fehler) return null;
    R.mass = R.mass || K.mass;
    BAUSCHAU.merke(R.nr, K);
    BAUMIT.leg(R.nr, { plan: K.plan, name: R.name, view: R.view });
    const G = await BAUSTOFF.netze(K);
    IDEIGEN.orte(R.nr, K.orte, G);
    return G;
  };
  // … of somebody else's garden: no picture, no record here, but the plan came with it
  IDEIGEN.S.mit = nr => {
    const q = BAUMIT.von(nr);
    return q && { nr, art: 'bau', fremd: true, ...q };
  };
  // … and out of a file or a link (V75)
  GGDATEI.MIT.von = BAUMIT;
  // (what stands in none of its drafts any more stays behind; a garden that is opened first puts its things back)
  const plan = SAVE.keys().find(k => /-gbau-v1$/.test(k.key)),
    stehen = plan && SAVE.get(plan.key);
  if (stehen && Object.keys(SAVE.get(BAUMIT.K)).length) BAUMIT.raeum(JSON.stringify(stehen));
  const hat = c => S.hat.has(c);
  return { S, kennt, baue, muster, hat, buehne, waechst, weg, bild, seite, stueck };
})();
