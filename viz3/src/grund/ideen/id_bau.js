// ===================== planer: a thing built after a plan (IDBAU) =====================
// Somebody who understands pictures – a service, a program, the chat a visitor has anyway – says in a plan what a thing is made of, its back too (bau_plan.js; docs/planer/ideen.md, „Die
// Bauanleitung“). Here the planner builds it: boards, posts, turned pots, cushions, with surfaces of its own. Nothing of the photograph is in it, so it may go along in links and files.
//   IDBAU.kennt(text)                    does such a plan stick in this text?
//   await IDBAU.baue(text or plan)       → K: { plan, text, hinweise, L, B, mass, farbe, geraten … } or { fehler }          worked out beside the page (grund/lazy/bauen.js)
//   await IDBAU.buehne(K, view)          → a canvas on which it turns (bau_buehne.js)      view: { turn, tilt }, from where the picture shows it
//   await IDBAU.stueck(K, { was, name, hoehe, url, view })   → what IDEIGEN.dazu keeps of it: the plan, and a small picture
//   IDBAU.seite(K)                       the side the picture shows, in degrees from its front, as the garden counts them
//   IDBAU.S.wer = async ({ bild, umriss, was, name, sprache }) → a text with the plan in it, or null          who understands pictures, if somebody does: two canvases of the same
//                                        size (the piece with a little around it; white where the thing is). As long as there is nobody, „Gebaut“ is there only with a plan at hand
import { BASE } from '../../core/head.js';
import { SAVE } from '../../core/save.js';
import { BAUBUEHNE } from './bau_buehne.js';
import { BAUMIT } from './bau_mit.js';
import { BAUSTOFF } from './bau_stoff.js';
import { IDBILD } from './id_bild.js';
import { IDEIGEN } from './id_eigen.js';
export const IDBAU = (() => {
  const S = { w: null, nr: 0, offen: new Map(), fehler: '', ms: 0, gebaut: 0, wer: null };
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
  async function baue(plan) {
    const K = await arbeite({ op: 'baue', plan });
    if (!K.fehler) ((S.ms = K.ms), S.gebaut++);
    return K;
  }
  const netze = K => (K.netze = K.netze || BAUSTOFF.netze(K, BAUBUEHNE.stoff)),
    blick = (K, view) => view || K.view || K.plan.view;
  const buehne = async (K, view) => BAUBUEHNE.zeige(await netze(K), K.mass, blick(K, view));
  // (the garden counts the other way round: gg/gg_szenen.js dorthin)
  const seite = K => Math.round(-blick(K).turn);
  async function stueck(K, { was = '', name = '', hoehe = 0, url = '' } = {}) {
    const b = BAUBUEHNE.bild(await netze(K), K.mass, blick(K), 256);
    return {
      art: 'bau',
      plan: K.text,
      mass: K.mass,
      hoehe: hoehe || K.mass[1],
      was: was || K.plan.kind,
      name: name || K.plan.name,
      url,
      farbe: K.farbe,
      view: blick(K),
      bild: b && (await IDBILD.blob(b, 'image/png')),
    };
  }
  // in the garden: built again after its plan, and the plan goes along with the garden (bau_mit.js)
  IDEIGEN.S.bau = async R => {
    const K = await baue(R.plan);
    if (K.fehler) return null;
    R.mass = R.mass || K.mass;
    BAUMIT.leg(R.nr, { plan: K.plan, name: R.name, view: R.view });
    return BAUSTOFF.netze(K);
  };
  // … of somebody else's garden: no picture, no record here, but the plan came with it
  IDEIGEN.S.mit = nr => {
    const q = BAUMIT.von(nr);
    return q && { nr, art: 'bau', fremd: true, ...q };
  };
  // (what stands in none of its drafts any more stays behind; a garden that is opened first puts its things back)
  const plan = SAVE.keys().find(k => /-gbau-v1$/.test(k.key)),
    stehen = plan && SAVE.get(plan.key);
  if (stehen && Object.keys(SAVE.get(BAUMIT.K)).length) BAUMIT.raeum(JSON.stringify(stehen));
  return { S, kennt, baue, buehne, seite, stueck };
})();
