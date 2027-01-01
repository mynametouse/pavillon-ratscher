// ===================== planer: from what somebody brings to a corner in their garden (IDWERK) =====================
// The steps between the window (ideen.js) and the pure parts: a picture is fetched, looked at, its words read → an idea; what of it is on becomes a recipe the ready-made corners
// understand (id_ecke.js → gbau/gb_szenen.js) → it lies in the hand, is set, is set anew when somebody changes their mind.
//   IDWERK.neu(art, { url, adr, titel … })     an idea with nothing in it yet      IDWERK.lauf(I): what is known of it only while the page is open { bild, blick, P, Z, … }
//   await IDWERK.lade(I, blob?)                its picture: a file, or its address      → true / false
//   await IDWERK.schau(I, { text, brett })     looks at it; I.b, I.farben, I.stil are filled      await IDWERK.wieder(I): the points of an idea of an earlier visit
//   IDWERK.marken(I)  IDWERK.name(I)           the chips, what it is called
//   IDWERK.ecke(I)                             → the recipe, handed to GBSZENEN             IDWERK.hin(I): in the hand, at its best place       IDWERK.neuGelegt(I): after a change
import { KERN } from '../../core/kern.js';
import { GPLAN } from '../../gplan/gplan.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { STANDORT } from '../klima/standort.js';
import { T } from '../grund_text.js';
import { IDWORTE } from './id_worte.js';
import { IDTEXT } from './id_text.js';
import { IDFARBE } from './id_farbe.js';
import { IDPFLANZEN } from './id_pflanzen.js';
import { IDECKE } from './id_ecke.js';
import { IDSICHT } from './id_sicht.js';
import { IDBILD } from './id_bild.js';
import { IDALTGLAS } from './id_altglas_bau.js';
import { IDAUGE } from './id_auge.js';
import { IDLAGER } from './id_lager.js';
export const IDWERK = (() => {
  const LAUF = new Map();
  const lauf = I => LAUF.get(I.id) || LAUF.set(I.id, { v: 0 }).get(I.id);
  const neu = (art, q = {}) => ({
    id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    art, // 'eigen' (a file, a screenshot) | 'netz' (the address of a picture) | 'worte' (described) | 'brett' (what a whole board has in common)
    url: '', // the page it comes from
    adr: '', // where its picture lies
    titel: '',
    b: {},
    farben: [],
    stil: '',
    wille: {},
    ton: true, // wood and cloth in the colours of the picture
    zeit: Date.now(),
    ...q,
  });
  async function lade(I, datei) {
    const R = lauf(I);
    if (R.bild && !datei) return true;
    // (the file itself stays at hand as long as the page is open: somebody who understands pictures sees more in it, id_ki.js)
    if (datei) ((R.roh = datei), (R.bild = await IDBILD.datei(datei)));
    if (!R.bild && I.adr) R.bild = await IDBILD.netz(I.adr);
    if (!R.bild && I.art === 'eigen') R.bild = await IDBILD.datei(await IDLAGER.bild(I.id));
    return !!R.bild;
  }
  const rund = v => Math.round(v * 100) / 100;
  // what the picture says of its timber: painted white, or dark (w: how sure of each concept, 0 … 1)
  const anstrich = w => ({
    weiss: (w.weiss || 0) >= 0.5 && w.weiss > Math.max(w.holzhell || 0, w.holzdunkel || 0),
    dunkel: (w.holzdunkel || 0) >= 0.5,
  });
  // the colours of each thing where it is in the picture: its own cloth, its own timber
  const FARBIG = new Set(['bau', 'sitzen', 'grenze']);
  function toene(k, blick, P) {
    const T = {},
      px = IDBILD.px(k),
      b = k.width,
      h = k.height,
      w = id => blick.w[id] || 0,
      an = anstrich(blick.w);
    T[''] = IDFARBE.toene(P, an);
    for (const [id, K] of Object.entries(blick.karten || {})) {
      const c = IDWORTE.von(id);
      if (!c || !FARBIG.has(c.g) || w(id) < 0.3) continue;
      const G = Math.round(Math.sqrt(K.length)),
        maske = new Float32Array(b * h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < b; x++) maske[y * b + x] = K[Math.min(G - 1, ((y / h) * G) | 0) * G + Math.min(G - 1, ((x / b) * G) | 0)] / 255; // prettier-ignore
      T[id] = IDFARBE.toene(IDFARBE.palette(px, b, h, { maske, n: 7 }), an);
    }
    return T;
  }
  const OHNE = new Set(['stil', 'zeit', 'stoff', 'sonst']);
  async function woher(I, R, k) {
    const B = R.blick,
      ids = Object.keys(B.w)
        .filter(c => B.w[c] >= 0.3 && IDWORTE.von(c) && !OHNE.has(IDWORTE.von(c).g))
        .sort((p, q) => B.w[q] - B.w[p])
        .slice(0, 14),
      q = ids.length ? await IDAUGE.wo(R.bild.c, ids) : null;
    if (!q || R.blick !== B) return false;
    Object.assign(B, { orte: q.orte, karten: q.karten });
    I.toene = toene(k, B, R.P);
    return true;
  }
  function palette(R) {
    const k = IDBILD.klein(R.bild.c, 224);
    R.P = IDFARBE.palette(IDBILD.px(k), k.width, k.height, { n: 8 });
    return k;
  }
  // an idea of an earlier visit: what is in it is known, where it is gets looked up again
  async function wieder(I) {
    const R = lauf(I);
    if (R.blick || R.wo || !R.bild || !R.bild.lesbar || !Object.keys(I.b).length) return false;
    const k = palette(R);
    R.blick = { w: Object.fromEntries(Object.entries(I.b).filter(([c]) => !I.hier || I.hier.includes(c))) };
    return (R.wo = woher(I, R, k));
  }
  async function schau(I, { text = '', brett = '', eng = false } = {}) {
    const R = lauf(I),
      les = R.bild && R.bild.lesbar;
    if (les) {
      const k = palette(R);
      I.farben = R.P.map(({ hex, teil, art, name }) => ({ hex, teil, art, name }));
      R.blick = await IDAUGE.schau(R.bild.c, { eng });
      I.toene = R.blick && !eng ? toene(k, R.blick, R.P) : {};
      // where everything is comes a few seconds later (R.wo): the points in the picture, and each thing's own colours
      if (R.blick && !eng) R.wo = woher(I, R, k);
    }
    const s = IDSICHT.zusammen({
      worte: IDTEXT.finde(text),
      brett: brett ? IDTEXT.finde(brett) : null,
      blick: R.blick ? R.blick.w : null,
    });
    // (a colour somebody names counts where the picture could not be read)
    if (!les) I.farben = IDTEXT.farben(text).map(n => ({ hex: IDFARBE.hex(IDFARBE.BLUETEN[n] || [0.8, 0, 0]), teil: 0.1, art: n === 'weiss' ? 'weiss' : 'bunt', name: n })); // prettier-ignore
    I.b = Object.fromEntries(
      Object.entries(s.b)
        .filter(([, v]) => v >= 0.1)
        .map(([k, v]) => [k, rund(v)])
    );
    I.stil = s.stil;
    R.kein = s.garten < 0.5 ? s.statt : '';
    return I;
  }
  const marken = I => IDSICHT.marken(I.b, I.wille);
  const wahl = I => IDSICHT.wahl(marken(I), I.b, I.stil);
  const name = I => I.name || IDECKE.name(wahl(I));
  function ecke(I) {
    const R = lauf(I),
      W = wahl(I),
      P = I.farben.map(f => ({ ...f, lab: IDFARBE.vonHex(f.hex) })),
      db = GPLAN.data && GPLAN.data.db,
      pflanzen = db
        ? IDPFLANZEN.waehle({
            b: W,
            bunt: P.filter(f => f.art === 'bunt' || (f.art === 'weiss' && f.teil < 0.3)),
            stil: I.stil,
            arten: db.list,
            urteil: p => STANDORT.urteil(p),
            n: 6,
          })
        : [],
      holz = I.ton ? IDFARBE.holz(P, anstrich(I.b)) : null,
      stoff = I.ton ? IDFARBE.stoff(P) : null;
    const s = JSON.stringify([W, I.stil, I.ton, I.eigen, pflanzen.map(p => p.id)]);
    if (R.Z && R.s === s) return R.Z;
    R.s = s;
    R.pflanzen = pflanzen;
    R.Z = IDECKE.rezept({
      id: `idee-${I.id}-${++R.v}`,
      name: I.name || '',
      b: W,
      farbe: (holz && holz.farbe) || '',
      ts: stoff ? stoff.hex.slice(1) : '',
      th: holz ? holz.hex.slice(1) : '',
      toene: (I.ton && I.toene) || {},
      pflanzen,
      eigen: I.eigen || [],
      haus: q => IDALTGLAS.id({ ...IDALTGLAS.aus(I), ...q }),
    });
    return GBSZENEN.dazu(R.Z);
  }
  // the idea whose corner is in the hand or was set last, unchanged since
  const vonEcke = id => (/^idee-(i[a-z0-9]+)-\d+$/.exec(id || '') || [])[1] || '';
  const inHand = () => (GGSZENEN.faengt() ? vonEcke(GGSZENEN.S.id) : ''),
    steht = () => (!GGSZENEN.faengt() && GGSZENEN.frisch() ? vonEcke(GGSZENEN.S.letzte.id) : '');
  function hin(I) {
    const Z = ecke(I);
    if (inHand() !== I.id) GGSZENEN.waehle(Z.id);
    GGSZENEN.dorthin();
    return GGSZENEN.S.ziel;
  }
  // it stands: shown as it will have grown, like every whole garden of the shelf (the switch „heute“ of the planner turns it back)
  KERN.on('gg:gesetzt', d => {
    if (d && d.art === 'szene' && vonEcke(d.id) && GPLAN.setAge && GPLAN.state.age !== 10) GPLAN.setAge(10);
  });
  // what was in the hand or stands since a moment ago follows what somebody switches on or off
  function neuGelegt(I) {
    if (inHand() !== I.id && steht() !== I.id) return false;
    const war = lauf(I).Z,
      Z = ecke(I);
    if (war !== Z) GGSZENEN.anders(Z.id);
    return true;
  }
  // ---- a single thing of it: what stands for this concept, as the library would hand it out ----
  function einzeln(id) {
    const w = (IDWORTE.von(id) || {}).was || {},
      db = GPLAN.data && GPLAN.data.db,
      da = (w.ding || []).find(d => window.GBINNEN && window.GBINNEN.ding(d));
    if (da) return ['ding', da];
    if (w.pflanze && db) {
      const p = w.pflanze.find(q => db.byId.get(q));
      if (p) return ['pflanze', p];
    }
    if (w.bau) return ['bau', w.bau];
    if (w.grenze) return ['bau', w.grenze];
    if (w.belag) return ['bau', 'platz-frei:' + w.belag];
    if (w.beet) return ['bau', 'beet-frei:' + w.beet];
    if (w.wiese) return ['bau', 'wiese-frei:' + w.wiese];
    if (w.weg) return ['bau', 'weg-frei:' + w.weg];
    return null;
  }
  return { neu, lauf, lade, schau, wieder, marken, wahl, name, ecke, hin, neuGelegt, inHand, steht, einzeln, T };
})();
