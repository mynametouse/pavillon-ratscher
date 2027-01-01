// ===================== planer: one thing out of a picture (IDDING) =====================
// The picture large over the garden; what somebody taps in it is cut out on this device and the rest steps back. The window beside it (ideen.js) says what it is and offers it twice:
// this very thing as a body, in three dimensions (id_raum.js) or simpler (id_form.js, id_eigen.js), or what the library has of its kind, in the colours of the picture. One button, and
// it is in the hand.
//   IDDING.auf(I)                         the picture large                IDDING.zu(): away with it
//   await IDDING.tippe(I, x, y, was)      the thing at this point (0 … 1); was: the concept, when a find was clicked
//   IDDING.zeig(R)                        one that was made before, or came as a file (id_modell.js): no picture behind it, everything else the same
//   IDDING.ersetze(R)                     a model of this very thing with all its sides takes the place of the body made here
//   await IDDING.plan(text)               a building plan of it (bau_plan.js), from whoever understands pictures: the planner builds it. Without a picture at hand it is a thing by itself
//   await IDDING.denke(wer)                somebody who understands pictures is asked for its plan (as IDBAU.S.wer; id_direkt.js names itself at a click), and one sees it grow
//   IDDING.feld({ el, knopf, platz })     the window's part about it       IDDING.klick(what, button) → true when the click was one of its own
//   IDDING.S  { I, M, was, name, wahl, art, hoehe, karten, fertig … }      IDDING.hoer(fn): something changed
//      gesagt: its kind is not guessed: somebody tapped its dot, or wrote a name      benannt: they wrote it. Only that goes along to somebody else, and stays when a plan brings a name of its own
//      muster: '' | 'sucht' (is it one of our own patterns? IDBAU.muster) | 'da' | 'nichts'      then it is built at once, without anybody who understands pictures (B.muster)
//      U: the outlines at the last tap, from a part to the whole: „Nur dieses Teil“ takes the next smaller one      lang: cutting it out takes longer than it should; tipp: that tap, mal: how often it was tried again (with the smaller scissors, and a program of its own)
//      genommen: somebody has it in the hand, or put it down: from then on nothing about it changes by itself
//      bau: '' | 'denkt' (somebody who understands pictures looks at it; denkt: what comes of it, halb: what stands of it so far) | 'baut' | 'da' | 'nichts' (no plan one can build after)      B: what was built
//      raum: '' | 'fragt' (its network has to come first, 20 MB, on a telephone that is asked) | 'rechnet' | 'da' | 'nichts' (none could be made of it)      K: that body
// A building is never „exactly this one“ out of a bare photograph: that shows two walls of it at most, and what came of it was a torn, bulging shell (the person's garden sauna, 1.1.2027).
// It is the clean cut until somebody, or the pattern book, has built it; its front alone is there for whoever asks for it, and is called so.
// What a picture does not show of a thing is said, not hidden. Plants and paving are better taken from the library, and are offered first from there.
import { $, stage } from '../../core/head.js';
import { GPLAN } from '../../gplan/gplan.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { T } from '../grund_text.js';
import { IDALTGLAS } from './id_altglas_bau.js';
import { BAUBUEHNE } from './bau_buehne.js';
import { IDBAU } from './id_bau.js';
import { IDDIREKT } from './id_direkt.js';
import { IDWORTE } from './id_worte.js';
import { IDBILD } from './id_bild.js';
import { IDAUGE } from './id_auge.js';
import { IDFARBE } from './id_farbe.js';
import { IDFORM } from './id_form.js';
import { IDECKE } from './id_ecke.js';
import { IDEIGEN } from './id_eigen.js';
import { IDKI } from './id_ki.js';
import { IDPREIS } from './id_preis.js';
import { IDRAUM } from './id_raum.js';
import { IDWERK } from './id_werk.js';
import { RAUMART } from './raum_art.js';
export const IDDING = (() => {
  const LEER = { I: null, punkte: [], maske: null, M: null, was: '', name: '', wahl: 'form', art: '', hoehe: 0, karten: [], toene: {}, laeuft: false, leer: '', sicher: true, gesagt: false, benannt: false, gewaehlt: false, dazu: false, fertig: false, R: null, Z: null, raum: '', K: null, dort: null, darf: false, teil: 0, eilt: false, R3: null, el: null, kennt: [], bau: '', B: null, RB: null, elB: null, vor: '', foto: false, muster: '', such: null, form: false, genommen: false, denkt: null, halb: null, lang: false, tipp: null, mal: 0, U: [], elF: null }; // prettier-ignore
  const S = { ...LEER, v: 0 },
    // what one had better take from the library than have flat or turned out of a picture: things one looks through, plants, buildings
    REGAL = new Set(['sitzen', 'bau', 'pflanze', 'boden']),
    KEINS = new Set(['stil', 'zeit', 'stoff']);
  let neu = () => {},
    G = null; // the large picture
  const setze = q => Object.assign(S, q);

  // ---------------- what it is ----------------
  // the piece with a little around it, looked at once more; what the whole picture showed at this place counts too
  async function wasIst(c, M, x, y, blick) {
    const w = M.x1 - M.x0,
      h = M.y1 - M.y0,
      r = 0.12,
      x0 = Math.max(0, M.x0 - w * r),
      y0 = Math.max(0, M.y0 - h * r),
      b = Math.min(1, M.x1 + w * r) - x0,
      g = Math.min(1, M.y1 + h * r) - y0,
      k = IDBILD.flaeche(b * c.width, g * c.height);
    k.getContext('2d').drawImage(c, x0 * c.width, y0 * c.height, b * c.width, g * c.height, 0, 0, k.width, k.height);
    const q = await IDAUGE.schau(k, { eng: true }),
      P = {};
    for (const [id, v] of Object.entries((q && q.w) || {})) P[id] = v;
    if (blick)
      for (const [id, K] of Object.entries(blick.karten || {})) {
        const n = Math.round(Math.sqrt(K.length)),
          hier = K[Math.min(n - 1, (y * n) | 0) * n + Math.min(n - 1, (x * n) | 0)] / 255;
        P[id] = (P[id] || 0) + 0.45 * hier * (blick.w[id] || 0);
      }
    // (a fire in its dark opening looks like a lit screen: one thing of a picture is hardly ever a cinema)
    if (P.kino) P.kino *= 0.4;
    const L = Object.entries(P)
      .filter(([id]) => IDWORTE.von(id) && !KEINS.has(IDWORTE.von(id).g))
      .sort((p, s) => s[1] - p[1]);
    // (what it can be, the likeliest first: as soon as its body is there its measures have a say, raum_art.js)
    const kennt = L.slice(0, 9).map(([id, v]) => [id, IDWORTE.von(id).g, v]),
      steht = ((M.y1 - M.y0) * c.height) / ((M.x1 - M.x0) * c.width);
    // (paving lies, whatever stands as high as this on it is something else)
    if (steht > 0.6 && L.length > 1 && kennt[0][1] === 'boden') {
      const k = L.findIndex(([id]) => IDWORTE.von(id).g !== 'boden');
      if (k > 0 && L[k][1] > 0.25 * L[0][1]) L.splice(0, k);
    }
    if (!L.length || L[0][1] <= 0.3) return { id: '', sicher: false, kennt };
    // (sure enough to say what its back is like? Not when something that is closed differently behind is almost as likely)
    const wie = id => RAUMART.von(id).hinten,
      anders = L.find(([id]) => wie(id) !== wie(L[0][0]));
    return { id: L[0][0], sicher: L[0][1] > 0.45 && !(anders && anders[1] > 0.85 * L[0][1]), kennt };
  }
  // (one of them, and no more said than one can see: the concepts speak of pictures of whole gardens)
  const EINZELN = { holzsessel: 'Gartensessel', laterne: 'Laterne', kerze: 'Kerze', fackel: 'Fackel', leuchtkugel: 'Leuchtkugel', wegleuchte: 'Wegleuchte', brunnen: 'Gartenbrunnen', kuebel: 'Pflanzkübel', ampel: 'Blumenampel', blumenkasten: 'Blumenkasten', findling: 'Findling', lounge: 'Gartensofa', esstisch: 'Gartentisch', kissen: 'Kissen', kamin: 'Kamin', tier: 'Tierfigur' }; // prettier-ignore
  // its name, its cards, how tall such things are and what is offered first
  function heisst(was, gleich) {
    const e = IDWORTE.von(was),
      karten = regal(was, e && e.name),
      genau = gleich && RAUMART.zuerst(was, e && e.g);
    return {
      was,
      karten,
      name: e && was !== 'ding' ? T(EINZELN[was] || e.name) : '',
      hoehe: IDFORM.hoehe(was),
      wahl: !genau && karten.length && e && REGAL.has(e.g) ? karten[0].id : 'form',
      leer: was === 'mensch' ? 'mensch' : '',
    };
  }
  // how much of the picture it takes
  const gross = M => (M.a.reduce((n, v) => n + (v > 127 ? 1 : 0), 0) / M.a.length) * (M.x1 - M.x0) * (M.y1 - M.y0);
  // what the library has of this kind
  function regal(was, name) {
    const w = (IDWORTE.von(was) || {}).was || {},
      db = GPLAN.data && GPLAN.data.db,
      I = window.GBINNEN,
      url = (art, id) => (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '',
      L = [];
    // (the one of old windows first where that is what is seen; beside every other greenhouse it is offered too)
    const alt = {
      art: 'moebel',
      id: IDALTGLAS.id(S.I ? IDALTGLAS.aus(S.I) : {}),
      name: IDALTGLAS.NAME,
      bild: IDALTGLAS.BILD,
    };
    if (w.haus) L.push(alt);
    for (const d of w.ding || [])
      if (I && I.ding(d)) L.push({ art: 'moebel', id: d, name: I.ding(d).name, bild: url('moebel', d) });
    for (const b of [w.bau, w.grenze].flat().filter(Boolean)) {
      const t = window.GBKAT && window.GBKAT.typ(b);
      if (t) L.push({ art: 'bau', id: b, name: t.name, bild: url('bau', b) });
    }
    if (was === 'gewaechshaus') L.push(alt);
    if (db) for (const p of (w.pflanze || []).filter(q => db.byId.get(q)).slice(0, 3)) L.push({ art: 'pflanze', id: p, name: GPLAN.M.fullName(db.byId.get(p)), bild: url('pflanze', p) }); // prettier-ignore
    return L.slice(0, name ? 3 : 0);
  }
  function farben(c, M) {
    const k = IDBILD.flaeche(M.b, M.h);
    k.getContext('2d', { willReadFrequently: true }).drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h); // prettier-ignore
    const P = IDFARBE.palette(IDBILD.px(k), M.b, M.h, {
        maske: Float32Array.from(M.a, v => (v > 200 ? v / 255 : 0)),
        n: 7,
      }),
      teil = fn => P.filter(fn).reduce((s, e) => s + e.teil, 0),
      // (cut out exactly, so what is mostly white or mostly black is so itself, and not its surroundings)
      an = { weiss: teil(e => e.lab[0] > 0.8 && IDFARBE.satt(e.lab) < 0.04) > 0.45, dunkel: teil(e => e.lab[0] < 0.34) > 0.5 }; // prettier-ignore
    return { ...IDFARBE.toene(P, an), holz: (IDFARBE.holz(P, an) || {}).farbe || '' };
  }

  // ---------------- a building ----------------
  // (said, or seen: also when the small model is not sure which kind of building it is)
  const haus = () => RAUMART.bau(S.was) || (!S.gesagt && RAUMART.istBau(S.kennt || []));

  // ---------------- nothing can be cut out there ----------------
  // A lounger of bright tubes on a bright terrace: the scissors find no edge. Somebody who understands pictures needs none, the whole photograph goes with a ring where it was tapped
  // (id_ki.js foto). So a round spot stands for the outline, and whatever would make something of the outline itself leaves it alone
  const frei = () => !!(S.M && S.M.frei);
  function fleck(c, x, y) {
    const n = 96,
      l = 0.2 * Math.max(c.width, c.height),
      [u, v] = [Math.min(0.5, l / c.width), Math.min(0.5, l / c.height)],
      [x0, y0] = [Math.max(0, Math.min(1 - 2 * u, x - u)), Math.max(0, Math.min(1 - 2 * v, y - v))],
      a = Uint8Array.from({ length: n * n }, (_, i) => {
        const r = Math.hypot(((i % n) + 0.5) / n - 0.5, (((i / n) | 0) + 0.5) / n - 0.5);
        return 255 * Math.max(0, Math.min(1, (0.49 - r) / 0.06));
      });
    return { b: n, h: n, a, x0, y0, x1: x0 + 2 * u, y1: y0 + 2 * v, frei: true };
  }

  // ---------------- a tap ----------------
  // the outline of what lies there, in bytes of the whole picture. The better scissors give a part, the thing and the whole this point belongs to: the whole is shown at once (zeigt), and a
  // few seconds later it is known which of many more outlines is the complete thing (id_auge.js ganz). Somebody who adds a missing part means what is about as large as the rest at most.
  // The small scissors take over where those do not come, and at once when they have been stuck before
  async function schnitt(c, bild, p, { mal, alt, zeigt }) {
    if (!mal) {
      const U = (await IDAUGE.umrisse(c, bild, { punkte: [p] })) || [],
        viele = r => ({ ...r, teile: 0.08 });
      if (alt && U.length) return viele(U.filter(u => u.n / u.m.length <= 2.5 * alt).pop() || U[0]);
      if (U.length) {
        zeigt(viele(U[U.length - 1]), U);
        // (a device that took long for its one look would need half a minute for the fifteen that are to come)
        return viele(((IDAUGE.S.msSehen || 0) < 6000 && (await IDAUGE.ganz(c, bild, p))) || U[U.length - 1]);
      }
    }
    return IDAUGE.tipp(c, ...p);
  }
  // (two outlines of one picture need not be of the same size)
  const vereint = (A, B) => ({
    ...A,
    m: A.m.map((q, i) => {
      const x = Math.min(B.b - 1, Math.floor((((i % A.b) + 0.5) * B.b) / A.b)),
        y = Math.min(B.h - 1, Math.floor(((Math.floor(i / A.b) + 0.5) * B.h) / A.h));
      return Math.max(q, B.m[y * B.b + x]);
    }),
  });
  // nothing may say „cutting it out …“ for ever: no sign of life for some seconds, and one is told and can try again
  const GEDULD = 9e3;
  let uhr = 0;
  function wache() {
    clearTimeout(uhr);
    const { v } = S;
    uhr = setTimeout(() => S.v === v && S.laeuft && (setze({ lang: true }), male(), neu()), GEDULD);
  }
  function nochmal() {
    if (!S.tipp) return;
    const [I, x, y, was] = S.tipp;
    IDAUGE.vonVorn();
    return tippe(I, x, y, was, { mal: S.mal + 1 });
  }
  // the door without its house: the next smaller outline at the same point, and once more the next
  const kleiner = () => (S.M ? S.U.filter(u => u.n / u.m.length < 0.7 * gross(S.M)).pop() : null);
  function nurTeil() {
    const r = kleiner();
    if (!r) return;
    const [I, x, y] = S.tipp;
    return tippe(I, x, y, '', { fest: { ...r, teile: 0.08 } });
  }
  async function tippe(I, x, y, was = '', { mal = 0, fest = null } = {}) {
    const c = (IDWERK.lauf(I).bild || {}).c,
      dazu = S.dazu && S.I === I && S.M && !frei() && !was,
      v = S.v + 1;
    if (!c) return;
    if (!dazu) setze({ ...LEER, I, was, gesagt: !!was, U: fest ? S.U : [] });
    setze({ v, laeuft: true, lang: false, tipp: [I, x, y, was], mal, teil: 0, leer: '', R: null, raum: '', K: null, dort: null, R3: null, el: null, eilt: false, bau: '', B: null, RB: null, elB: null, muster: '', such: null, genommen: false, denkt: null, halb: null, elF: null }); // prettier-ignore
    auf(I);
    wache();
    neu();
    const hakt = e => (console.warn('ideen/id_ding', e), null);
    if (RAUMART.zuerst(was, (IDWORTE.von(was) || {}).g) && !RAUMART.bau(was) && !IDDIREKT.bietet())
      IDRAUM.bereit(c, I.id);
    const nimm = r => {
        const punkte = [...S.punkte, [x, y]],
          maske = dazu && S.maske ? vereint(r, S.maske) : r,
          M = IDFORM.schneide(maske, punkte, c.width, c.height, 360, r.teile);
        return M && { punkte, maske, M };
      },
      zeigt = (r, U) => {
        const q = S.v === v && nimm(r);
        if (q) ((S.M = q.M), (S.U = U), wache(), male());
      },
      alt = dazu ? gross(S.M) + 0.01 : 0,
      r = fest || (await schnitt(c, I.id, [x, y], { mal, alt, zeigt }).catch(hakt));
    if (S.v !== v) return;
    // (once more by itself with the smaller ones; then it is said, with a button)
    if (!r && !mal) return nochmal();
    const nichts = leer => void (setze({ laeuft: false, leer, maske: null, punkte: [[x, y]], M: fleck(c, x, y) }), male(), neu()); // prettier-ignore
    if (!r && !dazu) return nichts('auge');
    if (!r) return void (setze({ laeuft: false, leer: 'auge' }), male(), neu());
    const q = nimm(r),
      M = q && q.M;
    if (!M && !dazu) return nichts('nichts');
    if (!M) return void (setze({ laeuft: false, dazu: false }), male(), neu());
    setze(q);
    male();
    wache();
    if (!S.was) {
      const w = await wasIst(c, M, x, y, IDWERK.lauf(I).blick).catch(hakt);
      if (S.v !== v) return;
      if (w) setze({ was: w.id, sicher: w.sicher, kennt: w.kennt || [] });
    }
    const gleich = await IDRAUM.gleich(),
      H = heisst(S.was, gleich);
    if (S.v !== v) return;
    let toene = {};
    try {
      toene = farben(c, M);
    } catch (e) {
      hakt(e);
    }
    setze({
      ...H,
      hoehe: S.hoehe || H.hoehe,
      toene,
      art: gleich ? 'raum' : haus() ? 'flach' : IDFORM.art(M, S.was),
      laeuft: false,
      dazu: false,
    });
    male();
    neu();
    vonAllein();
  }
  // what happens without another click. Where Claude can be asked (id_direkt.js) nothing is made out of the bare picture: a garden house came out as a torn shell with its terrace on it
  // (Falko, 1.1.2027: „sehr sehr schlecht“). He is asked at once by whoever has agreed to that, else there is the piece itself and one button
  function vonAllein(geht = true) {
    const ding = S.M && !S.leer && !/^(pflanze|boden)$/.test((IDWORTE.von(S.was) || {}).g);
    if (geht && ding && IDDIREKT.vonSelbst()) return void IDDIREKT.los(true);
    if (ding && IDDIREKT.bietet()) return nachMuster(true);
    nachMuster();
    // (a building is not bulged out of its photograph by itself: the clean cut stands there until it is built)
    if (S.wahl === 'form' && S.art === 'raum' && !haus()) raeumlich();
  }

  // ---------------- a bench, a pergola, a shed: out of our own pattern book (id_bau.js) ----------------
  // (what somebody said, chose or set by hand stays, and so does what was built after a plan; where somebody is who understands pictures, they are asked. Asked again with a better cut,
  // what is shown already stays that thing and gets its measures from there: bau_wahl.js. leise: whatever it finds is only a question, „such a bench?“, beside the button that asks Claude)
  function nachMuster(leise = false) {
    if ((S.B && !S.B.muster) || IDBAU.S.wer || S.genommen || S.denkt || frei()) return;
    const { v, I, M } = S,
      war = S.art === 'bau' ? S.B : null,
      c = IDWERK.lauf(I).bild.c,
      gilt = () => S.v === v && S.such === such && !(S.B && !S.B.muster),
      such = (S.such = (async () => {
        const K = await IDBAU.muster({ c, M }, war).catch(e => (console.warn('ideen/id_bau', e), null)),
          da = K && K.sicher;
        if (!gilt()) return;
        const art = S.art;
        if (!da && war) return void (setze({ such: null, muster: 'da' }), neu());
        if (!da && !(K && K.fraglich)) {
          setze({ such: null, muster: 'nichts', bau: '', B: null, RB: null, elB: null, elF: null });
          if (art === 'bau') S.art = S.vor || (S.K || S.raum === 'rechnet' ? 'raum' : IDFORM.art(S.M, S.was));
          return void neu();
        }
        const elF = await IDBAU.bild(K, 320),
          elB = await IDBAU.buehne(K);
        // (there is one stage for all of them: what was taken meanwhile has it back)
        if (!gilt()) return void (S.v === v && S.B && IDBAU.buehne(S.B));
        // (or the body out of the picture was: then this one is only offered beside it)
        if (S.genommen) return void (setze({ such: null, muster: 'da', bau: 'da', B: K, RB: null, elB }), neu());
        // (where one sees through it a body out of one photograph is ragged: there even what it only may be is the better start. The greenhouse of old windows is drawn by the planner itself)
        const gut = !leise && (da > 1 || (da && K.luftig > 0.25)) && !(S.was === 'altglas' && S.wahl === (S.karten[0] || {}).id),
          zeigen = art === 'bau' || (gut && !S.gewaehlt && !S.form),
          q = { ...(zeigen || (da > 1 && !leise) ? wie(K, da > 1, war) : {}), ...(zeigen ? { vor: art === 'bau' ? S.vor : art, art: 'bau', wahl: 'form' } : {}) }; // prettier-ignore
        setze({ ...q, such: null, muster: 'da', bau: 'da', B: K, RB: null, elB, elF });
        neu();
      })());
    S.muster = 'sucht';
    neu();
  }
  // (sure: our sentences for single things know better what it is than the concepts for whole pictures, and its plan how it is called. As tall as the picture shows it, where nobody set that)
  function wie(K, sicher, war) {
    const was = sicher && !S.gesagt && !K.bleibt && !(S.was in K.kinds) ? Object.keys(K.kinds)[0] : S.was,
      hoehe = S.hoehe === IDFORM.hoehe(S.was) || (war && S.hoehe === war.mass[1]) ? K.mass[1] : S.hoehe;
    return { ...(was !== S.was ? heisst(was, true) : {}), wahl: S.wahl, ...(sicher && !S.gesagt && K.plan.name ? { name: T(K.plan.name) } : {}), hoehe }; // prettier-ignore
  }
  // „such a bench?“ – „yes“
  function ja() {
    if (!S.B || !S.elF) return;
    // (now it is sure: somebody has said so)
    S.B.sicher = 2;
    setze({ ...wie(S.B, true), vor: S.art, art: 'bau', wahl: 'form', form: true });
    umgestellt();
  }
  // (as good as the same outline?)
  function gleicht(A, B) {
    const n = 72,
      [x0, y0, x1, y1] = [Math.min(A.x0, B.x0), Math.min(A.y0, B.y0), Math.max(A.x1, B.x1), Math.max(A.y1, B.y1)],
      da = (M, x, y) => {
        const i = Math.floor(((x - M.x0) / (M.x1 - M.x0)) * M.b),
          j = Math.floor(((y - M.y0) / (M.y1 - M.y0)) * M.h);
        return i >= 0 && j >= 0 && i < M.b && j < M.h && M.a[j * M.b + i] > 127;
      };
    let [u, v] = [0, 0];
    for (let k = 0; k < n * n; k++) {
      const x = x0 + (((k % n) + 0.5) / n) * (x1 - x0),
        y = y0 + ((Math.floor(k / n) + 0.5) / n) * (y1 - y0),
        [a, b] = [da(A, x, y), da(B, x, y)];
      if (a && b) u++;
      if (a || b) v++;
    }
    return u > 0.88 * v;
  }

  // ---------------- in three dimensions (id_raum.js) ----------------
  function raeumlich() {
    if (S.dort || frei()) return S.dort || Promise.resolve(null);
    const v = S.v,
      c = IDWERK.lauf(S.I).bild.c,
      { I, punkte, maske, was, hoehe, sicher } = S;
    return (S.dort = (async () => {
      if (!S.darf && !(await IDRAUM.gleich())) {
        if (S.v === v) (setze({ raum: 'fragt', dort: null }), neu());
        return null;
      }
      setze({ raum: 'rechnet', teil: 0 });
      neu();
      const K = await IDRAUM.mache(
        { c, bild: I.id, punkte, maske, was: sicher ? was : '', hoehe, M: maske && maske.ganz ? S.M : null },
        async M => {
          // (what somebody has taken stays as it was)
          if (S.v !== v || S.genommen) return null;
          const klein = gross(S.M),
            neuer = !gleicht(M, S.M);
          setze({ M, toene: farben(c, M) });
          male();
          neu();
          // (a piece of what is built already, and surely, says nothing new about it)
          if (neuer && !(S.art === 'bau' && S.B && S.B.sicher > 1 && gross(M) < 0.7 * klein)) nachMuster();
          // (the first cut was a part of it, one pot in the greenhouse: what the whole is, is asked once more. What somebody said, chose or set by hand stays)
          if (S.gesagt || Math.abs(Math.log(gross(M) / klein)) < 0.3) return null;
          const w = await wasIst(c, M, ...punkte[punkte.length - 1], IDWERK.lauf(I).blick);
          if (S.v !== v || S.genommen || !w.id) return null;
          // (… and what is built already keeps its name and its height)
          if (w.id !== was && S.art !== 'bau') {
            const H = heisst(w.id, true);
            if (S.hoehe !== hoehe) H.hoehe = S.hoehe;
            if (S.gewaehlt) H.wahl = S.wahl === 'form' || H.karten.some(k => k.id === S.wahl) ? S.wahl : 'form'; // prettier-ignore
            setze(H);
          }
          S.sicher = w.sicher;
          S.kennt = w.kennt || [];
          neu();
          return { was: w.sicher ? w.id : '', hoehe: S.hoehe };
        }
      ).catch(e => (console.warn('ideen/id_raum', e), null));
      if (S.v !== v) return null;
      if (K) {
        setze({ raum: 'da', K, el: IDRAUM.buehne(K) });
        // (how broad and how deep it is says what it cannot be)
        const w = S.gesagt ? S.was : RAUMART.name(S.kennt, K.mass),
          wie = S.hoehe === IDFORM.hoehe(S.was) ? {} : { hoehe: S.hoehe };
        if (w && w !== S.was && !S.genommen && !(S.B && (S.B.sicher > 1 || S.art === 'bau')))
          setze({ ...heisst(w, true), ...wie, wahl: S.wahl });
      } else {
        // (then as it was before: turned, rounded or flat, or what the library has)
        const e = IDWORTE.von(S.was);
        setze({ raum: 'nichts' });
        if (S.art === 'raum') S.art = IDFORM.art(S.M, S.was);
        if (S.art !== 'bau' && !S.gewaehlt && !S.form && S.wahl === 'form' && S.karten.length && e && REGAL.has(e.g)) S.wahl = S.karten[0].id; // prettier-ignore
      }
      neu();
      return K;
    })());
  }
  IDAUGE.hoer((t, was) => {
    if (S.laeuft) wache();
    if (was === 'tiefe' ? S.raum !== 'rechnet' : !S.laeuft) return;
    S.teil = t;
    neu();
  });

  function zeig(R) {
    zu();
    setze({ ...LEER, v: S.v + 1, R, fertig: true, was: R.was || '', name: R.name || '', art: R.art, hoehe: R.hoehe });
    neu();
    if (R.plan) gebaut(R.plan, S.v);
  }

  // ---------------- built after a plan (id_bau.js) ----------------
  async function gebaut(text, v) {
    setze({ bau: 'baut' });
    neu();
    const K = await IDBAU.baue(
        text,
        S.I && S.M && !S.fertig && !frei() ? { c: IDWERK.lauf(S.I).bild.c, M: S.M } : null
      ),
      // (nothing was cut out: then its small picture is the one of what was built)
      elF = !K.fehler && frei() ? await IDBAU.bild(K, 320) : null,
      elB = K.fehler ? null : await IDBAU.buehne(K);
    if (S.v !== v) return null;
    if (K.fehler) console.warn('ideen/id_bau', K.fehler);
    setze(K.fehler ? { bau: 'nichts' } : { bau: 'da', B: K, elB, elF, leer: '' });
    neu();
    male();
    return K.fehler ? null : K;
  }
  // (it is called what its plan calls it, unless somebody has given it a name)
  const nach = K => ({ RB: null, art: 'bau', wahl: 'form', hoehe: K.mass[1], ...(S.benannt || !K.plan.name ? {} : { name: K.plan.name }) }); // prettier-ignore
  async function plan(text) {
    // (with a thing of a picture at hand it is the plan of that thing)
    if (S.I && S.M && !S.fertig) {
      const art = S.art,
        K = await gebaut(text, S.v);
      if (!K) return null;
      setze(nach(K));
      neu();
      if (art !== 'bau' || hand()) anders();
      return K;
    }
    zu();
    const v = S.v + 1;
    setze({ ...LEER, v, fertig: true, art: 'bau' });
    const K = await gebaut(text, v);
    if (!K) return null;
    const R = await IDEIGEN.dazu(await IDBAU.stueck(K));
    if (S.v !== v) return K;
    setze({ R, was: R.was, name: R.name, hoehe: R.hoehe });
    neu();
    return K;
  }

  // the piece with a little around it, and where in it the thing is (white), for somebody who understands pictures
  // (c: the same picture, larger than the one kept here; rand: so much around it on every side, measured by its longer one: a tap often leaves out a frame, legs, a roof)
  function gezeigt(n = 1024, c = IDWERK.lauf(S.I).bild.c, rand = 0) {
    const { M } = S,
      r = rand * Math.max((M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height),
      rx = Math.max((M.x1 - M.x0) * 0.1, r / c.width),
      ry = Math.max((M.y1 - M.y0) * 0.1, r / c.height),
      x0 = Math.max(0, M.x0 - rx) * c.width,
      y0 = Math.max(0, M.y0 - ry) * c.height,
      b = Math.min(1, M.x1 + rx) * c.width - x0,
      h = Math.min(1, M.y1 + ry) * c.height - y0,
      f = Math.min(1, n / Math.max(b, h)),
      male = (fn, voll) => {
        const k = IDBILD.flaeche(b * f, h * f),
          g = k.getContext('2d');
        if (voll) ((g.fillStyle = voll), g.fillRect(0, 0, k.width, k.height));
        g.imageSmoothingQuality = 'high';
        g.scale(f, f);
        g.translate(-x0, -y0);
        fn(g);
        return k;
      };
    return {
      bild: male(g => g.drawImage(c, 0, 0)),
      umriss: male(g => g.drawImage(maskenbild(M), M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height), '#000'), // prettier-ignore
    };
  }
  // ---------------- somebody who understands pictures is asked for its plan ----------------
  // (meanwhile nothing else gets in between: no pattern, no better cut. When nothing comes of it, what stood there before is back)
  function denke(wer = IDBAU.S.wer) {
    if (S.denkt || !wer || S.bau === 'baut') return S.denkt || Promise.resolve(null);
    const { v, art, wahl, B, RB, vor, muster, leer } = S;
    setze({ bau: 'denkt', such: null, halb: null, art: 'bau', wahl: 'form', leer: '', vor: art === 'bau' ? vor : art });
    S.denkt = (async () => {
      const text = await Promise.resolve()
          .then(() =>
            wer({
              ...gezeigt(),
              was: S.was,
              name: S.name,
              sprache: document.documentElement.lang || 'de',
              halb: waechst,
            })
          )
          .catch(e => (console.warn('ideen/id_ding', e), null)),
        K = S.v === v && text ? await plan(text) : null;
      if (S.v !== v) return null;
      const war = art === 'bau' && !B ? vor : art,
        elB = !K && B ? await IDBAU.buehne(B) : S.elB;
      IDBAU.weg(S.halb);
      setze({ denkt: null, halb: null });
      // (nothing was cut out there, and nothing came of this either: what it said before stands there again)
      if (!K && frei() && !B) setze({ wahl, art, vor, bau: '', leer });
      else if (!K) {
        setze({ wahl, B, RB, elB, vor, bau: B ? 'da' : text ? 'nichts' : '', muster: muster === 'sucht' ? '' : muster, art: war && !(war === 'raum' && S.raum === 'nichts') ? war : S.K ? 'raum' : IDFORM.art(S.M, S.was) }); // prettier-ignore
        if (muster === 'sucht') nachMuster();
        // (nothing came of it, and nothing else was made meanwhile: then what the planner can do alone)
        else if (!B && !S.K && !S.raum) vonAllein(false);
      }
      neu();
      return K;
    })();
    neu();
    return S.denkt;
  }
  // what is written of it so far stands there already, and grows: one sees what is being made, and that it goes on. One step after the other, and no more than a third of the time; what came in
  // during a step is the next one
  let schritt = false,
    neuestes = '';
  async function waechst(text) {
    neuestes = text;
    if (schritt) return;
    schritt = true;
    while (neuestes) {
      const { denkt } = S,
        gilt = () => !!denkt && S.denkt === denkt && S.bau === 'denkt' && (!S.B || S.B.muster),
        ab = performance.now(),
        t = neuestes;
      neuestes = '';
      if (!gilt()) continue;
      const K = await IDBAU.waechst(t, S.halb, gilt).catch(e => console.warn('ideen/id_ding', e));
      if (K && K.el) {
        const erst = !S.halb;
        S.halb = K;
        if (erst) neu();
      }
      await new Promise(r => setTimeout(r, Math.max(700, 2 * (performance.now() - ab))));
    }
    schritt = false;
  }
  // a plan for a thing that is not at hand any more: it lies among the ones made before
  async function behalte(text, da, q) {
    const K = await IDBAU.baue(text, da && da.M && !da.M.frei ? da : null);
    return K.fehler ? null : IDEIGEN.dazu(await IDBAU.stueck(K, q));
  }
  // one of two that were built
  async function nimm(K) {
    const { v } = S,
      elB = await IDBAU.buehne(K);
    if (S.v !== v) return;
    setze({ ...nach(K), B: K, elB, bau: 'da' });
    neu();
    anders();
  }

  // ---------------- the picture large ----------------
  const D = (art, k, ...L) => {
    const e = document.createElement(art);
    if (k) e.className = k;
    e.append(...L);
    return e;
  };
  function auf(I) {
    const R = IDWERK.lauf(I);
    if (!R.bild) return;
    if (G && G.I === I) return;
    zu(); // (the post one took it from goes)
    const c = IDBILD.klein(R.bild.c, 768),
      k = D('canvas', 'k'),
      f = D('div', 'f', c, k),
      x = D('button', 'zu', '×'),
      teil = D('button', 'teil', T('Nur dieses Teil')),
      wink = D('span', ''),
      e = D('div', '', f, x, D('div', 'wink', wink, teil));
    e.id = 'gpideengross';
    c.className = 'b';
    x.type = 'button';
    x.setAttribute('aria-label', T('Bild schließen'));
    x.addEventListener('click', () => (zu(), neu()));
    teil.type = 'button';
    teil.addEventListener('click', nurTeil);
    for (const t of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart']) e.addEventListener(t, ev => ev.stopPropagation(), { passive: true }); // prettier-ignore
    f.addEventListener('click', ev => {
      const r = c.getBoundingClientRect();
      tippe(I, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
    });
    e.addEventListener('click', ev => ev.target === e && (zu(), neu()));
    G = { I, e, c, k, wink, teil };
    ($('p-3d') || stage).append(e);
    groesse();
    male();
  }
  // a page of somebody else at the same place (a post of Instagram): only shown
  function seite(url, name) {
    zu();
    const f = document.createElement('iframe'),
      x = D('button', 'zu', '×'),
      e = D('div', 'fremd', f, x);
    e.id = 'gpideengross';
    for (const [k, v] of [['sandbox', 'allow-scripts allow-same-origin allow-popups'], ['referrerpolicy', 'no-referrer'], ['title', name], ['src', url]]) f.setAttribute(k, v); // prettier-ignore
    x.type = 'button';
    x.setAttribute('aria-label', T('Schließen'));
    x.addEventListener('click', zu);
    G = { I: null, e, fremd: true };
    ($('p-3d') || stage).append(e);
  }
  function groesse() {
    if (!G || G.fremd) return;
    // (as large as it fits between the edges, the window „Ideen“ stays beside it)
    const r = G.e.getBoundingClientRect(),
      f = Math.min((r.width - 40) / G.c.width, (r.height - 84) / G.c.height, 1.6);
    G.e.style.setProperty('--b', Math.round(G.c.width * f) + 'px');
    G.e.style.setProperty('--h', Math.round(G.c.height * f) + 'px');
  }
  function zu() {
    if (!G) return;
    G.e.remove();
    G = null;
  }
  const maskenbild = M => {
    const c = IDBILD.flaeche(M.b, M.h),
      g = c.getContext('2d'),
      d = g.createImageData(M.b, M.h);
    for (let i = 0; i < M.a.length; i++) d.data.set([255, 255, 255, M.a[i]], i * 4);
    g.putImageData(d, 0, 0);
    return c;
  };
  // the piece alone, long side n (halved step by step: one large step makes its edge ragged)
  function ausgeschnitten(c, M, n) {
    let k = IDBILD.flaeche(M.b, M.h);
    const g = k.getContext('2d');
    g.drawImage(maskenbild(M), 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    while (Math.max(k.width, k.height) > n) {
      const f = Math.max(0.5, n / Math.max(k.width, k.height)),
        t = IDBILD.flaeche(k.width * f, k.height * f),
        q = t.getContext('2d');
      q.imageSmoothingQuality = 'high';
      q.drawImage(k, 0, 0, t.width, t.height);
      if (t.width === k.width) break;
      k = t;
    }
    return k;
  }
  // the rest of the picture steps back, a light line runs round the thing
  function male() {
    if (!G || G.fremd) return;
    const { k, c } = G,
      n = Math.min(2, window.devicePixelRatio || 1),
      r = c.getBoundingClientRect(),
      M = S.I === G.I ? S.M : null;
    k.width = Math.max(1, Math.round(r.width * n));
    k.height = Math.max(1, Math.round(r.height * n));
    const g = k.getContext('2d');
    G.e.classList.toggle('sucht', S.laeuft);
    G.teil.hidden = !M || M.frei || S.laeuft || S.dazu || !kleiner();
    G.wink.textContent = S.laeuft ? T(S.lang ? 'Das dauert länger als sonst.' : 'Schneidet es aus …') : S.dazu ? T('Tippe an, was noch dazugehört.') : M && (!M.frei || S.bau === 'da') ? T('Tippe etwas anderes an, oder nimm dieses.') : T('Tippe an, was du haben möchtest.'); // prettier-ignore
    if (!M) return;
    // (no outline: a ring where it was tapped, as it goes along with the photograph)
    if (M.frei) {
      const [x, y] = S.punkte[0];
      for (const [b, f] of [
        [5, 'rgba(20,18,14,.55)'],
        [2.5, '#fff'],
      ]) {
        g.beginPath();
        g.arc(x * k.width, y * k.height, 15 * n, 0, 7);
        g.lineWidth = b * n;
        g.strokeStyle = f;
        g.stroke();
      }
      return;
    }
    const B = maskenbild(M),
      ort = [M.x0 * k.width, M.y0 * k.height, (M.x1 - M.x0) * k.width, (M.y1 - M.y0) * k.height],
      t = IDBILD.flaeche(k.width, k.height),
      q = t.getContext('2d');
    q.shadowColor = '#fff';
    q.shadowBlur = 5 * n;
    for (let i = 0; i < 3; i++) q.drawImage(B, ...ort);
    q.shadowBlur = 0;
    q.globalCompositeOperation = 'destination-out';
    q.drawImage(B, ...ort);
    g.fillStyle = 'rgba(20,18,14,.66)';
    g.fillRect(0, 0, k.width, k.height);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(B, ...ort);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(t, 0, 0);
  }
  addEventListener('resize', () => G && (groesse(), male()));
  // (whoever takes hold of the built thing wants to see that, not the photograph over it)
  addEventListener('genommen', e => {
    const k = e.target.parentNode;
    if (!S.foto || !k) return;
    S.foto = false;
    k.classList.remove('zeigt');
    for (const b of k.querySelectorAll('[data-id=dfoto]')) b.setAttribute('aria-pressed', 'false');
  });

  // ---------------- into the garden ----------------
  const hand = () => (S.Z && GGSZENEN.faengt() && GGSZENEN.S.id === S.Z.id ? 'hand' : S.Z && !GGSZENEN.faengt() && GGSZENEN.frisch() && GGSZENEN.S.letzte.id === S.Z.id ? 'steht' : ''); // prettier-ignore
  // it has been set down, in the form one sees, and stands there still
  const seins = () =>
      S.wahl !== 'form' ? null : S.art === 'raum' ? S.R3 : S.art === 'bau' && !(S.R && S.R.plan) ? S.RB : S.R,
    steht = () => !!seins() && IDEIGEN.steht(seins().nr),
    // (F20: … and the moment after is over, somebody has pulled at it: from now on the height in the window is the one in the garden, in both directions)
    imGarten = () => {
      const it = !hand() && seins() && IDEIGEN.dort(seins().nr);
      return it && GBAU.eigenMass(it) ? it : null;
    };
  let nr = 0;
  async function rezept() {
    const q = { id: `idee-ding-${S.I ? S.I.id : S.R.nr}-${++nr}`, name: S.name || T('Ding aus einem Bild') };
    if (S.wahl === 'form' && S.art === 'raum') {
      const R = (S.R3 = S.R3 || (await IDEIGEN.dazu(await IDRAUM.stueck(S.K, { was: S.was, name: q.name, hoehe: S.hoehe, farbe: farbe(), url: S.I.url || S.I.adr || '' })))); // prettier-ignore
      R.hoehe = S.hoehe;
      IDEIGEN.merke(R);
      // (one looks at it first from where the picture does: that side is the picture, the others are guessed)
      return GBSZENEN.dazu(IDECKE.einzeln({ ...q, ding: IDEIGEN.id(R), seite: S.K ? IDRAUM.seite(S.K) : undefined }));
    }
    if (S.wahl === 'form' && S.art === 'bau' && S.B) {
      const R = (S.R && S.R.plan ? S.R : (S.RB = S.RB || (await IDEIGEN.dazu(await IDBAU.stueck(S.B, { was: S.was, name: q.name, hoehe: S.hoehe, url: S.I ? S.I.url || S.I.adr || '' : '' }))))); // prettier-ignore
      R.hoehe = S.hoehe;
      IDEIGEN.merke(R);
      return GBSZENEN.dazu(IDECKE.einzeln({ ...q, ding: IDEIGEN.id(R), seite: IDBAU.seite(S.B) }));
    }
    if (S.wahl === 'form') {
      const R = (S.R = S.R || (await IDEIGEN.neu({ c: IDWERK.lauf(S.I).bild.c, M: S.M, was: S.was, name: S.name, url: S.I.url || S.I.adr || '' }))); // prettier-ignore
      [R.art, R.hoehe] = [S.art, S.hoehe];
      IDEIGEN.merke(R);
      return GBSZENEN.dazu(IDECKE.einzeln({ ...q, ding: IDEIGEN.id(R) }));
    }
    const k = S.karten.find(e => e.id === S.wahl),
      { ts, ta, th, holz } = S.toene;
    return GBSZENEN.dazu(
      IDECKE.einzeln({
        ...q,
        name: k.name,
        ...(k.art === 'bau' ? { bau: k.id, o: { ...(holz ? { farbe: holz } : {}), ...(th ? { th } : {}) } } : { ding: k.id, o: Object.fromEntries(Object.entries({ ts, ta, th }).filter(e => e[1])) }), // prettier-ignore
      })
    );
  }
  // the colour of it all together: what a garden that is shared shows of it
  function farbe() {
    const { M } = S,
      c = IDWERK.lauf(S.I).bild.c,
      g = IDBILD.flaeche(M.b, M.h).getContext('2d', { willReadFrequently: true });
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    return IDFORM.farbe(M, g.getImageData(0, 0, M.b, M.h).data);
  }
  async function hin() {
    // (what one sees is what one gets: a second look still under way has no say any more)
    const sieht = S.art === 'bau' ? S.B : S.art === 'raum' && S.K;
    if (S.such && sieht && sieht === S.B) setze({ such: null, muster: 'da' });
    // (whoever is quicker than the pattern book gets what it finds)
    if (S.such && !sieht && !S.gewaehlt && !S.form && !hand()) {
      const { v } = S;
      if (S.eilt) return;
      setze({ eilt: true });
      neu();
      while (S.v === v && S.such) await S.such;
      if (S.v !== v) return;
      S.eilt = false;
    }
    if (fehlt()) {
      // (whoever is quicker than the body has it in the hand as soon as it is there)
      const v = S.v;
      if (S.eilt) return;
      setze({ eilt: true, darf: true });
      neu();
      const da = await mache();
      if (S.v !== v) return;
      S.eilt = false;
      if (!da) return void neu();
    }
    const k = S.karten.find(e => e.id === S.wahl);
    if (k && k.art === 'pflanze') {
      zu();
      window.GG.arm('pflanze', k.id);
      return;
    }
    if (hand() === 'hand') return void GGSZENEN.setze();
    S.genommen = true;
    S.Z = await rezept();
    zu();
    GGSZENEN.waehle(S.Z.id);
    GGSZENEN.dorthin();
    neu();
  }
  // another form, another card. In three dimensions it may have to be made first: in the garden it changes when it is there
  const fehlt = () => S.wahl === 'form' && !!S.I && ((S.art === 'raum' && !S.K) || (S.art === 'bau' && !S.B)),
    mache = () => (S.art === 'bau' ? denke() : raeumlich());
  async function umgestellt() {
    neu();
    const { v, art, wahl } = S;
    if (fehlt() && !(await mache())) return;
    if (S.v === v && S.art === art && S.wahl === wahl) anders();
  }
  // form or height changed while it is in the hand or stands since a moment ago
  async function anders() {
    if (fehlt()) return;
    const it = imGarten();
    if (it) IDEIGEN.wird(it, seins(), S.art, S.hoehe);
    if (!hand()) return;
    S.Z = await rezept();
    GGSZENEN.anders(S.Z.id);
    neu();
  }

  // ---------------- its part of the window ----------------
  const GEBAUT = ['bau', 'Gebaut', 'Teil für Teil nachgebaut, auch die Rückseite'],
    FORMEN = [['raum', 'Räumlich', 'Genau dieses Ding, so tief, wie es im Bild aussieht'], ['rund', 'Rund', 'Ein Topf, eine Laterne, eine Kugel: rundum gleich'], ['figur', 'Gewölbt', 'Eine Figur, ein Tier, ein Stein: vorn gewölbt, hinten glatt'], ['flach', 'Flach', 'Ein Tor, ein Gitter, ein Schild: was offen ist, bleibt offen']], // prettier-ignore
    mass = h =>
      h < 1
        ? Math.round(h * 100) + ' cm'
        : (Math.round(h * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' m',
    // the slider runs evenly from 10 cm to 5 m in steps that feel alike
    zuS = h => Math.round((1000 * Math.log(h / 0.1)) / Math.log(50)),
    vonS = s => {
      const h = 0.1 * 50 ** (s / 1000);
      return h < 1 ? Math.round(h * 50) / 50 : Math.round(h * 20) / 20;
    };
  const VORN = ['raum', 'Vorderseite', 'Nur die Vorderseite, so tief, wie sie im Bild aussieht'];
  const SAGT = {
    auge: 'Ausschneiden geht in diesem Browser nicht.',
    nichts: 'Hier lässt sich nichts ausschneiden. Tippe mitten auf das Ding, oder lass es nachbauen.',
    mensch: 'Das ist jemand. Menschen kommen nicht als Ding in den Garten, tippe etwas anderes an.',
  };
  // the ones made before: their picture, kept as long as the page is open
  const VOR = new WeakMap();
  function vorschau(R) {
    if (!VOR.has(R)) {
      VOR.set(R, null);
      IDEIGEN.bild(R, 420).then(c => c && (VOR.set(R, c), neu()));
    }
    return VOR.get(R);
  }
  // the same thing with all its sides, from elsewhere: a record of id_modell.js takes the place of the body made here, in the window and in the garden
  function ersetze(R) {
    Object.assign(R, { name: S.name || R.name, was: S.was || R.was, hoehe: S.hoehe });
    IDEIGEN.merke(R);
    setze({ R3: R, K: S.K || { fremd: true }, raum: 'da', art: 'raum', wahl: 'form' });
    umgestellt();
  }
  // it turns; until then the piece itself and what is going on
  function raumfeld({ el, knopf }) {
    // (a model out of a file has a picture of its own)
    if (S.R3 && !S.R3.raum) return el('div', { class: 'gp-id-stueck' }, vorschau(S.R3) || el('span', { class: 'leer' }, '…')); // prettier-ignore
    if (S.K) return el('div', { class: 'gp-id-stueck' }, S.el);
    const stueck = ausgeschnitten(IDWERK.lauf(S.I).bild.c, S.M, 360);
    return el(
      'div',
      { class: 'gp-id-stueck wird' },
      stueck,
      S.raum === 'fragt' && !S.such
        ? knopf('dladen', { class: 'gg-btn pri' }, T('Räumlich machen, lädt einmal 20 MB'))
        : el('div', { class: 'gp-id-warte laeuft', role: 'status' }, S.teil > 0 && S.teil < 1 ? T('Lernt einmal räumlich sehen … {p} %', { p: Math.round(S.teil * 100) }) : T('Macht es räumlich …')) // prettier-ignore
    );
  }
  // what was built turns; what was concluded about its other sides is said
  // (and while somebody writes its plan: what stands of it so far, or what was built before)
  const direkt = () => !!S.denkt && IDDIREKT.laeuft(), // (then it is said below, with how far it is)
    entsteht = () => (S.halb ? S.halb.el : S.denkt && S.B && !S.B.muster ? S.elB : null);
  // (Claude can be asked, and was not yet: nothing has been made of it)
  // (… and a building is the clean cut until somebody asks for more)
  const nochNichts = () => S.art === 'raum' && !S.K && !S.R3 && !S.raum && (haus() || IDDIREKT.bietet());
  // „exactly this“ is a building only once it was built after its own plan
  const heisstForm = () =>
      !haus()
        ? 'Genau dieses'
        : S.art !== 'bau'
          ? 'Nur die Vorderseite'
          : S.B && !S.B.muster
            ? 'Genau dieses'
            : 'Nachgebaut',
    formen = () => {
      if (frei()) return [];
      const L = haus()
        ? FORMEN.filter(([id]) => id === 'raum' || id === 'flach' || (id === 'rund' && RAUMART.von(S.was).form === 'rund')).map(f => (f[0] === 'raum' ? VORN : f)) // prettier-ignore
        : FORMEN;
      return S.B || IDBAU.S.wer ? [GEBAUT, ...L] : L;
    };
  const baufeld = ({ el, knopf }) =>
    entsteht() ? el('div', { class: 'gp-id-stueck gebaut' }, entsteht())
    : S.bau === 'da'
      ? el('div', { class: 'gp-id-stueck gebaut' + (S.foto ? ' zeigt' : '') }, S.elB || (S.R && vorschau(S.R)), S.B.foto, S.B.foto && knopf('dfoto', { class: 'gg-chip', 'aria-pressed': String(S.foto), title: T('Foto und Nachbau liegen genau übereinander') }, T('Foto'))) // prettier-ignore
      : el('div', { class: 'gp-id-stueck wird' }, S.I && S.M ? ausgeschnitten(IDWERK.lauf(S.I).bild.c, S.M, 360) : S.R && vorschau(S.R), !direkt() && el('div', { class: 'gp-id-warte laeuft', role: 'status' }, S.bau === 'denkt' ? T('Sieht es sich genau an …') : T('Baut es …'))); // prettier-ignore
  // What the book has is near it, and not sure enough to stand there as if it were the thing: then it is a question, with its picture
  const SIE =
      /(bank|laube|pergola|schaukel|sauna|dusche|küche|treppe|pumpe|karre|gruppe|insel|uhr|leuchte|laterne|brücke|stelle|schale|matte|liege|vase|tränke)( |$)/i,
    so = n => {
      const k = /^\S+(er|es) /.test(n) ? n[0].toLowerCase() + n.slice(1) : n;
      return SIE.test(n.split(' ').slice(0, k === n ? 1 : 9).join(' ')) ? T('So eine {name}?', { name: T(n) }) : T('So ein {name}?', { name: T.sprache === 'en' ? T(n) : k }); // prettier-ignore
    },
    frage = ({ el, knopf }) =>
      S.B && S.B.muster && S.elF && S.art !== 'bau' && !S.denkt && !hand()
        ? el('div', { class: 'gp-id-frage' }, S.elF, el('b', {}, so(S.B.plan.name || '')), el('span', {}, T('Ähnlich nachgebaut, sofort und ohne KI.')), knopf('dja', { class: 'gg-btn' }, T('Ja, nehmen'))) // prettier-ignore
        : null;
  const sagtBau = ({ el }) =>
    el('p', { class: 'leise' }, S.B && S.B.muster ? T(S.B.sicher > 1 ? 'Ähnlich nachgebaut, in Maßen und Farben vom Bild. Ganz genau wird es mit deiner KI.' : haus() ? 'Am ehesten ist es so etwas. Passt es nicht, lass es genau nachbauen.' : 'Am ehesten ist es so etwas. Passt es nicht, nimm „Räumlich“.') : S.B && S.B.plan.guess ? S.B.plan.guess : T('Teil für Teil nachgebaut. Was das Bild nicht zeigt, ist ergänzt, wie man so etwas baut.'), kostet({ el })); // prettier-ignore
  // what such a thing costs, estimated after its kind and as large as it is now
  const preis = () => {
      const m = S.art === 'bau' && S.B ? S.B.mass : S.art === 'raum' && S.K && S.K.mass ? S.K.mass : S.R && S.R.mass ? S.R.mass : S.M ? [S.M.b / S.M.h, 1, (0.6 * S.M.b) / S.M.h] : null, // prettier-ignore
        t =
          m &&
          IDPREIS.satz(
            // (after a plan it is what was built; what was tapped may have been a part of it, or the thing beside it)
            S.art === 'bau' && S.B && !S.B.muster ? IDPREIS.art(S.B.plan) : S.was || (S.B && S.B.plan.kind) || '',
            m.map(v => (v / m[1]) * S.hoehe),
            S.art === 'bau' && S.B && !S.B.muster ? S.B.plan : null
          );
      return t ? ' ' + t : '';
    },
    kostet = ({ el }) => el('span', { 'data-dpreis': '' }, preis());
  function feld({ el, knopf, platz }) {
    const da = imGarten();
    if (da && performance.now() - zieht > 1500) S.hoehe = GBAU.eigenMass(da)[1];
    if (S.fertig) return fertiges({ el, knopf, platz });
    if (!S.I) return [];
    const leer = S.leer && el('p', { class: 'leise' }, T(SAGT[S.leer]));
    if (S.laeuft || S.leer || !S.M) {
      const teil = S.laeuft && S.teil > 0 && S.teil < 1,
        lang = S.laeuft && S.lang,
        ki = !S.laeuft && frei() && IDKI.feld({ el, knopf });
      if (ki && (IDKI.offen() || IDDIREKT.offen())) return [ki];
      return [
        el('div', { class: 'gp-id-name' }, el('h3', {}, teil ? T('Lernt einmal ausschneiden … {p} %', { p: Math.round(S.teil * 100) }) : S.laeuft ? T('Schneidet es aus …') : T('Tippe ein Ding an')), leer), // prettier-ignore
        lang && el('p', { class: 'leise', role: 'status' }, T('Das dauert länger als sonst.')),
        (lang || S.leer === 'auge') && el('div', { class: 'gp-id-tu' }, knopf('dnochmal', { class: 'gg-btn' }, T('Noch einmal versuchen'))), // prettier-ignore
        ki && IDDIREKT.sagt({ el, knopf }),
        ki,
      ];
    }
    const form = S.wahl === 'form',
      raum = form && S.art === 'raum',
      bau = form && S.art === 'bau',
      selbst = bau && S.bau === 'da' && !!(S.B && S.B.muster),
      wo = hand(),
      fertig = wo === 'steht' || (!wo && steht()),
      nichts = T('Räumlich wurde dieses Ding nicht gut, es hebt sich im Bild zu wenig ab.') + ' ',
      stueck = frei() && S.elF ? S.elF : ausgeschnitten(IDWERK.lauf(S.I).bild.c, S.M, 150);
    const karte = (id, name, bild) =>
      el('li', {}, knopf('dwahl', { 'data-w': id, class: S.wahl === id ? 'on' : '', 'aria-pressed': String(S.wahl === id), title: name }, bild, el('span', {}, name))); // prettier-ignore
    const regler = el('input', { type: 'range', min: '0', max: '1000', step: '5', value: String(zuS(S.hoehe)), 'data-dhoehe': '', 'aria-label': T('Höhe') }); // prettier-ignore
    const kopf = el('div', { class: 'gp-id-name' }, el('input', { type: 'text', 'data-dname': '', value: S.name, placeholder: T('Wie heißt es?'), 'aria-label': T('Name'), maxlength: '60', autocomplete: 'off', spellcheck: 'false' })); // prettier-ignore
    // (whatever is built of boards, tubes and cloth; plants and paving are better taken from the library)
    // (while it is being made, nothing but that)
    if (direkt()) return [kopf, baufeld({ el, knopf }), IDDIREKT.feld({ el, knopf })];
    const ki =
      wo !== 'hand' &&
      (form || !/^(pflanze|boden)$/.test((IDWORTE.von(S.was) || {}).g)) &&
      (!bau || S.bau === 'da') &&
      IDKI.feld({ el, knopf });
    if (ki && (IDKI.offen() || IDDIREKT.offen())) return [kopf, ki];
    return [
      kopf,
      raum && (nochNichts() ? el('div', { class: 'gp-id-stueck' + (haus() ? '' : ' wird') }, ausgeschnitten(IDWERK.lauf(S.I).bild.c, S.M, 360), S.such && el('div', { class: 'gp-id-warte laeuft', role: 'status' }, T('Sucht einen passenden Bauplan …'))) : raumfeld({ el, knopf })), // prettier-ignore
      bau && baufeld({ el, knopf }),
      IDDIREKT.sagt({ el, knopf }),
      // (what understands the picture makes exactly this thing: right below what the planner could make of it alone. Where Claude can be asked at once he comes first, else what is there already)
      !IDDIREKT.bietet() && frage({ el, knopf }),
      (raum || selbst) && !wo && ki,
      IDDIREKT.bietet() && frage({ el, knopf }),
      el(
        'ul',
        { class: 'gp-id-wahl' },
        karte('form', T(heisstForm()), stueck),
        S.karten.map(k => karte(k.id, T(k.name), k.bild ? el('img', { src: k.bild, alt: '' }) : el('i', {}))),
        el('li', {}, knopf('dmehr', { class: 'mehr' }, el('i', {}, '…'), el('span', {}, T('Mehr davon'))))
      ),
      // (on a telephone this is as far as one sees without scrolling)
      !raum && !bau && ki,
      form &&
        el(
          'div',
          { class: 'gp-id-form' },
          !frei() && el('div', { class: 'gp-id-gr', role: 'group', 'aria-label': T('Form') }, formen().map(([id, name, sagt]) => knopf('dart', { 'data-w': id, class: S.art === id ? 'on' : '', 'aria-pressed': String(S.art === id), title: T(sagt) }, T(name)))), // prettier-ignore
          el('label', {}, T('Höhe'), regler, el('output', {}, mass(S.hoehe)))
        ),
      bau
        ? sagtBau({ el })
        : form
          ? el('p', { class: 'leise' }, S.raum === 'nichts' ? nichts : '', haus() ? T('Aus dem Bild allein wird nur die Vorderseite. Ganz, mit Wänden, Dach und Rückseite, wird es beim Nachbauen.') : raum ? T('Das Bild zeigt nur eine Seite. Was dahinter liegt, hat der Planer geraten.') : T('Das Bild zeigt nur eine Seite. Die anderen ergänzt der Planer in denselben Farben.'), kostet({ el })) // prettier-ignore
          : el(
              'p',
              { class: 'leise' },
              S.raum === 'nichts' ? nichts : '',
              T('Aus der Bibliothek, gleich in den Farben vom Bild.')
            ),
      ((bau && !(selbst && !wo)) || (raum && wo)) && ki,
      wo && platz(wo === 'hand'),
      el(
        'div',
        { class: 'gp-id-tu' },
        // (F20: it stands – the next picture, or something else out of this one)
        fertig
          ? [knopf('neubild', { class: 'gg-btn pri' }, T('Nächstes Bild')), knopf('ganz', { class: 'gg-btn' }, T('Noch etwas aus diesem Bild'))]
          : knopf('dhin', { class: 'gg-btn pri', 'aria-busy': String(S.eilt) }, wo ? T('Hier hinstellen') : S.eilt ? T('Kommt gleich in die Hand …') : T('In meinen Garten')), // prettier-ignore
        !wo && !fertig && form && !frei() && knopf('ddazu', { class: 'gg-btn' + (S.dazu ? ' on' : ''), 'aria-pressed': String(S.dazu), title: T('Es fehlt ein Stück? Tippe es im Bild an.') }, T('Teil dazu')), // prettier-ignore
        wo === 'hand' && knopf('leg', { class: 'gg-btn' }, T('Weglegen'))
      ),
    ];
  }
  function fertiges({ el, knopf, platz }) {
    // (a plan that is being built, or that was none)
    if (!S.R) return [el('div', { class: 'gp-id-name' }, el('h3', {}, S.bau === 'nichts' ? T('Daraus lässt sich nichts bauen') : T('Baut es …'))), S.bau === 'nichts' && el('p', { class: 'leise' }, T('Die Bauanleitung ist nicht vollständig. Kopiere die ganze Antwort und füge sie noch einmal ein.'))]; // prettier-ignore
    const R = S.R,
      wo = hand(),
      bau = S.art === 'bau',
      datei = bau || R.art === 'modell',
      regler = el('input', { type: 'range', min: '0', max: '1000', step: '5', value: String(zuS(S.hoehe)), 'data-dhoehe': '', 'aria-label': T('Höhe') }); // prettier-ignore
    return [
      bau
        ? baufeld({ el, knopf })
        : el('div', { class: 'gp-id-stueck' }, vorschau(R) || el('span', { class: 'leer' }, '…')),
      el('div', { class: 'gp-id-name' }, el('input', { type: 'text', 'data-dname': '', value: S.name, placeholder: T('Wie heißt es?'), 'aria-label': T('Name'), maxlength: '60', autocomplete: 'off', spellcheck: 'false' })), // prettier-ignore
      el(
        'div',
        { class: 'gp-id-form' },
        !datei && el('div', { class: 'gp-id-gr', role: 'group', 'aria-label': T('Form') }, FORMEN.slice(1).map(([id, name, sagt]) => knopf('dart', { 'data-w': id, class: S.art === id ? 'on' : '', 'aria-pressed': String(S.art === id), title: T(sagt) }, T(name)))), // prettier-ignore
        datei && el('span', {}, T('Höhe')),
        el('label', {}, regler, el('output', {}, mass(S.hoehe)))
      ),
      bau ? sagtBau({ el }) : el('p', { class: 'leise' }, datei && !R.raum ? T('Aus deiner Datei. Sie bleibt in diesem Browser, in geteilten Gärten steht an ihrer Stelle eine schlichte Form.') : T('Aus einem Bild gemacht. Es bleibt in diesem Browser.')), // prettier-ignore
      wo && platz(wo === 'hand'),
      el(
        'div',
        { class: 'gp-id-tu' },
        wo !== 'hand' && steht() && knopf('neubild', { class: 'gg-btn pri' }, T('Nächstes Bild')),
        wo === 'steht' ? '' : knopf('dhin', { class: 'gg-btn' + (steht() ? '' : ' pri') }, wo ? T('Hier hinstellen') : steht() ? T('Noch einmal hinstellen') : T('In meinen Garten')), // prettier-ignore
        wo === 'hand' && knopf('leg', { class: 'gg-btn' }, T('Weglegen'))
      ),
    ];
  }
  IDKI.haenge({ S, neu: () => neu(), gezeigt, plan, denke, behalte, nimm });
  function klick(w, b) {
    const v = b.dataset.w;
    if (IDKI.klick(w)) return true;
    if (w === 'dwahl') ((S.wahl = v), (S.gewaehlt = true), umgestellt());
    else if (w === 'dart') {
      if (v === 'bau' && S.art !== 'bau') S.vor = S.art;
      [S.art, S.form] = [v, true];
      umgestellt();
      // (whoever chooses a form wants to see it: in a low window it stands above what is in sight. It is drawn in the next frame)
      requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#gpideen .gp-id-stueck')?.scrollIntoView({ block: 'nearest' }))); // prettier-ignore
    } else if (w === 'dbau') denke();
    else if (w === 'dja') ja();
    else if (w === 'dfoto') {
      S.foto = !S.foto;
      b.setAttribute('aria-pressed', String(S.foto));
      b.parentNode.classList.toggle('zeigt', S.foto);
      BAUBUEHNE.zurueck();
    } else if (w === 'dnochmal') nochmal();
    else if (w === 'dladen') ((S.darf = true), umgestellt());
    else if (w === 'dhin') hin();
    else if (w === 'ddazu') ((S.dazu = !S.dazu), auf(S.I), male(), neu());
    else if (w === 'dmehr') {
      const e = IDWORTE.von(S.was),
        L = window.GG && window.GG.bibliothek;
      zu();
      if (L && L.suche) L.suche(e ? T(e.suche || e.name) : '');
    } else if (w === 'ganz') weg();
    else return false;
    return true;
  }
  let zieht = 0; // (when somebody moved the height last: until they let go it is theirs)
  function regle(e, fertig) {
    zieht = fertig ? 0 : performance.now();
    S.hoehe = vonS(+e.value);
    const o = e.parentNode.querySelector('output');
    if (o) o.textContent = mass(S.hoehe);
    const p = document.querySelector('#gpideen [data-dpreis]');
    if (p) p.textContent = preis();
    if (fertig) anders();
  }
  function nenne(name) {
    S.name = name.trim();
    S.gesagt = S.benannt = true;
    for (const R of [S.R, S.R3, S.RB]) if (R) ((R.name = S.name), IDEIGEN.merke(R));
  }
  function weg() {
    zu();
    setze({ ...LEER, v: S.v + 1 });
    neu();
  }
  return {
    S,
    auf,
    seite,
    zu,
    tippe,
    zeig,
    ersetze,
    plan,
    denke,
    feld,
    klick,
    regle,
    nenne,
    weg,
    hand,
    steht,
    hin,
    hoer: fn => void (neu = fn),
    offen: () => !!G,
    einzeln: was => T(EINZELN[was] || IDWORTE.von(was).name), // what one of this kind is called
  };
})();
