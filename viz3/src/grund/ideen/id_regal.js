// ===================== planer: what was built after pictures stands in the library, for everybody (IDREGAL) =====================
// Falko, 1.1.2027, 19:22: „alle Objekte, die in 3D nachgebaut werden, sollen in einer extra Datenbank gespeichert werden, damit sie zukünftig auch in der Standardbibliothek einfach von Anfang an
// zur Verfügung stehen, natürlich unter der richtigen Kategorie … und übernehme das auch in Zukunft.“
// Two ways, both by themselves. Up: whatever is built after a plan in this browser – by Claude at once (id_direkt.js), by somebody's own AI as soon as it stands in the garden, and what was built
// here before there was this shelf – goes up once, as far as the door is open (a tester's number, or Falko's for his own garden). Only the plan goes, with a name, its size, one colour and its
// place on the shelf: never the picture, never whose it is (regal_rein.js, regal_ort.js; planer/erprobung/dienst/dinge.js). Down: when somebody looks into the library its list is fetched,
// without the plans, and the things stand among the others of their kind. A plan comes when a card is to be seen – its picture is made from it, here – or its thing is set into the garden; from
// then on it goes along with that garden like any other (bau_mit.js). List, plans and pictures are kept in this browser, so the shelf is there without a connection, too.
//   IDREGAL.L                  the things, the newest first: { nr, id ('eigen-…', as in a garden), name, kat, was, mass, farbe, view, preis, sprache, kenn }
//   await IDREGAL.hole(true)   the list, asked for anew          IDREGAL.plan(nr) → Promise<{ plan, view } | null>
//   await IDREGAL.hinauf({ plan, name, was, mass, farbe, view }, statt?) → what it is there, or null       IDREGAL.nachholen()   what was built here before
//   IDREGAL.gleiche(was) → cards of this kind (art 'moebel'), for whoever offers something instead of building it once more
// The shelf itself has no name of its own: its cards go to „Bauten“, „Wege“, „Dinge“ and „Technik“ (gg/gg_ordnung.js SPEIST.nachgebaut, e.stelle).
import { whenLoaded } from '../../core/assets.js';
import { GGDATEN } from '../../gg/gg_dinge_daten.js';
import { T } from '../grund_text.js';
import { IDBAU } from './id_bau.js';
import { IDBILD } from './id_bild.js';
import { IDDIREKT } from './id_direkt.js';
import { IDEIGEN } from './id_eigen.js';
import { IDFORM } from './id_form.js';
import { IDPREIS } from './id_preis.js';
import { IDWORTE } from './id_worte.js';
import { REGALORT } from './regal_ort.js';
import { REGALREIN } from './regal_rein.js';
export const IDREGAL = (() => {
  const LISTE = 'gp-regal', // { t: when it came, L: its lines }
    HIN = 'gp-regal-hin', // { sign of a plan: [its number there, the key for a better one] }
    FRISCH = 6e5,
    ORT = 'https://gartenprobe.pages.dev',
    AUF_EINMAL = 12;
  const S = { L: [], K: new Map(), t: 0, holt: null, grund: '', hin: null, voll: false, bilder: 0, ms: 0 };
  const lies = (k, sonst) => {
      try {
        return JSON.parse(localStorage.getItem(k)) || sonst;
      } catch {
        return sonst;
      }
    },
    merke = (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
    };

  // ---------------- where it is ----------------
  // the door (id_direkt.js): who has a number may lay something down. To look is free: on the test website it is the page's own service, from GitHub that of the test website. null: nowhere
  const tuer = () => (IDBILD.TUER.von && IDBILD.TUER.von()) || '';
  function dienst() {
    const a = tuer();
    if (a) return a.slice(0, a.indexOf('/api/'));
    if (typeof window.PLANER_NACHBAU === 'function') return '';
    return window.PLANER_REGAL || (/(^|\.)github\.io$/.test(location.hostname) ? ORT : null);
  }

  // ---------------- the list ----------------
  function eintrag(z) {
    const e = REGALREIN.aus(z);
    return e && { ...e, id: IDFORM.kurz({ art: 'bau', mass: e.mass, farbe: e.farbe, nr: e.nr }) };
  }
  function setz(L) {
    S.L = L.map(eintrag).filter(Boolean);
    S.K = new Map(S.L.map(e => [e.nr, e]));
  }
  {
    const da = lies(LISTE, null);
    if (da && Array.isArray(da.L)) (setz(da.L), (S.t = +da.t || 0));
  }
  const zeichne = () => window.GG && window.GG.on && window.GG.neu && window.GG.neu();
  function hole(neu = false) {
    if (S.holt) return S.holt;
    const wo = dienst(),
      alt = Date.now() - S.t;
    if (wo === null || (!neu && alt >= 0 && alt < FRISCH)) return Promise.resolve(S.L);
    S.t = Date.now(); // (silent: not asked again with every look into the library)
    return (S.holt = (async () => {
      try {
        const j = await fetch(wo + '/api/dinge').then(r => r.json());
        S.grund = j && j.ok ? '' : (j && j.grund) || 'weg';
        if (j && j.ok && Array.isArray(j.L)) {
          const war = JSON.stringify(S.L);
          setz(j.L);
          merke(LISTE, { t: S.t, L: j.L });
          raeum();
          if (JSON.stringify(S.L) !== war) zeichne();
        }
      } catch {
        S.grund = 'weg';
      }
      S.holt = null;
      return S.L;
    })());
  }

  // ---------------- the browser's own store: plans and pictures, each under the number and the sign of its plan ----------------
  const KISTE = 'gp-regal',
    dort = k => 'https://regal.gartenplaner.example/' + k,
    kiste = () => (window.caches ? caches.open(KISTE).catch(() => null) : Promise.resolve(null));
  const aus = async k => {
      try {
        const r = await (await kiste()).match(dort(k));
        return r || null;
      } catch {
        return null;
      }
    },
    hinein = async (k, v) => {
      try {
        await (await kiste()).put(dort(k), new Response(v));
      } catch {}
    };
  // (what has become another thing or has gone)
  async function raeum() {
    try {
      const c = await kiste(),
        da = new Set(S.L.flatMap(e => ['.json', '.jpg'].map(x => dort(e.nr + e.kenn + x))));
      for (const q of await c.keys()) if (!da.has(q.url)) await c.delete(q);
    } catch {}
  }

  // ---------------- plans: those asked for within a moment go in one question ----------------
  const PLAENE = new Map();
  let warte = [],
    uhr = 0;
  function plan(nr) {
    const e = S.K.get(nr),
      k = nr + ((e && e.kenn) || '');
    if (!PLAENE.has(k))
      PLAENE.set(
        k,
        aus(k + '.json')
          .then(r => (r ? r.json() : new Promise(gut => (warte.push([nr, gut]), (uhr = uhr || setTimeout(frage, 30))))))
          .catch(() => null)
          .then(P => {
            if (P && typeof P.plan === 'string') return P;
            PLAENE.delete(k); // (next time)
            return null;
          })
      );
    return PLAENE.get(k);
  }
  async function frage() {
    uhr = 0;
    while (warte.length) {
      const L = warte.splice(0, AUF_EINMAL),
        wo = dienst(),
        j = wo === null ? null : await fetch(`${wo}/api/dinge?nr=${L.map(q => q[0]).join()}`).then(r => r.json()).catch(() => null); // prettier-ignore
      for (const [nr, gut] of L) {
        const P = (j && j.ok && j.P && j.P[nr]) || null,
          e = S.K.get(nr);
        if (P && e) hinein(nr + e.kenn + '.json', JSON.stringify(P));
        gut(P);
      }
    }
  }
  // what stands on the shelf is a thing like one's own (id_eigen.js): its name and price are known at once, its body comes with its plan
  const heisst = e => (e.sprache !== T.sprache && IDWORTE.von(e.was) ? T(IDWORTE.von(e.was).name) : e.name);
  IDEIGEN.S.kopf = nr => {
    const e = S.K.get(nr);
    return e ? { nr, art: 'bau', fremd: true, name: heisst(e), was: e.was, mass: e.mass, plan: e.preis ? { price: e.preis, size: e.mass } : null } : null; // prettier-ignore
  };
  IDEIGEN.S.holt = async nr => {
    if (dienst() === null) return null;
    const P = await plan(nr),
      e = S.K.get(nr);
    return P && { nr, art: 'bau', fremd: true, plan: P.plan, view: P.view, name: e ? heisst(e) : '', was: e ? e.was : '', mass: e ? e.mass : null, farbe: e ? e.farbe : '' }; // prettier-ignore
  };

  // ---------------- pictures: made from the plan, one after the other, of the cards that are to be seen ----------------
  const BILD = new Map(), // number and sign → address, '' : there is none
    LEER =
      '<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity=".55" data-regal="{n}"><path d="M32 10l13 6.5v13L32 36l-13-6.5v-13zM19 16.5L32 23l13-6.5M32 23v13"/></svg>';
  const bild = e => BILD.get(e.nr + e.kenn) || LEER.replace('{n}', e.nr);
  // (the ground the library's own pictures have: grass, a light sky)
  function aufGrund(c) {
    const k = IDBILD.flaeche(320, 240),
      g = k.getContext('2d'),
      v = g.createLinearGradient(0, 0, 0, 240);
    for (const [p, f] of [[0, '#dfe6e4'], [0.52, '#d3ddc9'], [0.56, '#b3c295'], [1, '#93a872']]) v.addColorStop(p, f); // prettier-ignore
    g.fillStyle = v;
    g.fillRect(0, 0, 320, 240);
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, 40, 2, 240, 240);
    return k;
  }
  async function male(e) {
    const k = e.nr + e.kenn,
      r = await aus(k + '.jpg');
    let b = r && (await r.blob().catch(() => null));
    if (!b) {
      const P = await plan(e.nr),
        t = performance.now(),
        K = P && (await IDBAU.baue(P.plan));
      if (K && !K.fehler) {
        const c = await IDBAU.bild(K, 320, P.view || e.view);
        b = c && (await IDBILD.blob(aufGrund(c), 'image/jpeg', 0.86));
        IDBAU.weg(K);
        S.ms = Math.round(performance.now() - t);
        S.bilder++;
      }
      if (b) hinein(k + '.jpg', b);
    }
    BILD.set(k, b ? URL.createObjectURL(b) : '');
  }
  const SICHT = '#ggbib .gg-liste [data-regal]';
  function sichtbar() {
    const l = document.querySelector('#ggbib:not(.zu) .gg-liste');
    if (!l) return null;
    const a = l.getBoundingClientRect();
    for (const n of document.querySelectorAll(SICHT)) {
      const q = n.getBoundingClientRect(),
        e = S.K.get(n.dataset.regal);
      if (e && q.height && q.bottom > a.top - 160 && q.top < a.bottom + 160 && !BILD.has(e.nr + e.kenn)) return e;
    }
    return null;
  }
  const ruhe = () => new Promise(g => (window.requestIdleCallback ? requestIdleCallback(g, { timeout: 500 }) : setTimeout(g, 50))); // prettier-ignore
  let dran = false,
    bald = 0;
  async function arbeite() {
    if (dran) return;
    dran = true;
    try {
      for (let e; (e = sichtbar());) {
        await male(e).catch(er => {
          console.warn('ideen/id_regal', er);
          BILD.set(e.nr + e.kenn, '');
        });
        zeichne();
        await ruhe();
      }
    } finally {
      dran = false;
    }
  }
  const spaeter = () => (clearTimeout(bald), (bald = setTimeout(arbeite, 140)));
  addEventListener('scroll', e => e.target.matches && e.target.matches('#ggbib .gg-liste') && spaeter(), { capture: true, passive: true }); // prettier-ignore

  // ---------------- the cards ----------------
  const karte = e => ({
    id: e.id,
    art: 'moebel',
    name: heisst(e),
    stelle: e.kat,
    zeichen: `<i class="gg-da">${T('nachgebaut')}</i>`,
    bild: bild(e),
    zeile: GGDATEN.zeile({ mass: e.mass, preis: (GGDATEN.byId.get(e.id) || {}).preis || 0 }),
    text: T('Nach einem Bild nachgebaut. Der Preis ist geschätzt.'),
    such: [e.name, ...((IDWORTE.von(e.was) || {}).wort || []), 'nachgebaut nachbau bild foto', T('nachgebaut')].join(' '), // prettier-ignore
  });
  (window.GGQ = window.GGQ || []).push(G =>
    G.bibliothek.regal({
      id: 'nachgebaut',
      name: 'Nachgebaut',
      order: 70,
      art: 'moebel',
      eintraege() {
        hole();
        spaeter();
        return S.L.map(karte);
      },
    })
  );

  // ---------------- up to the others ----------------
  const schonHin = () => (S.hin = S.hin || lies(HIN, {})),
    kennVon = text => {
      const P = REGALREIN.plan(text);
      return P ? REGALREIN.kenn(P.text) : '';
    };
  let reihe = Promise.resolve();
  // (one after the other: what is built and set at once would go up twice)
  const hinauf = (q, statt = null) => (reihe = reihe.then(() => leg(q, statt)).catch(() => null));
  async function leg(q, statt) {
    const P = REGALREIN.plan(q.plan),
      k = P && REGALREIN.kenn(P.text),
      an = tuer();
    if (!P || !an || S.voll) return null;
    if (schonHin()[k]) return S.K.get(schonHin()[k][0]) || null;
    const was = q.was || IDPREIS.art({ name: q.name }),
      e = IDWORTE.von(was),
      name = REGALREIN.name(q.name) || (e ? T(e.name) : ''),
      mass = (q.mass || []).map(v => Math.round(v * 100) / 100),
      kat = REGALORT.wohin({ was, name, mass }),
      r = await fetch(an.replace('/api/holebild?', '/api/ding?'), { method: 'POST', body: JSON.stringify({ plan: P.text, name, kat, was, mass, farbe: q.farbe, view: REGALREIN.blick(q.view), sprache: T.sprache, ...(statt ? { statt } : {}) }) }).then(a => a.json()).catch(() => null); // prettier-ignore
    // (what is no thing for a shelf is not offered again; enough for today, or nobody there: another time)
    if (!r || (!r.ok && r.grund !== 'plan')) {
      S.voll = true;
      return null;
    }
    schonHin()[k] = [r.nr || '', r.key || ''];
    merke(HIN, Object.fromEntries(Object.entries(schonHin()).slice(-400)));
    const da = r.z && eintrag(r.z);
    if (!da) return null;
    const L = [r.z, ...S.L.filter(x => x.nr !== da.nr).map(REGALREIN.zeile)];
    setz(L);
    merke(LISTE, { t: S.t, L });
    hinein(da.nr + da.kenn + '.json', JSON.stringify({ plan: P.text, view: da.view }));
    zeichne();
    return da;
  }
  const blick = K => K.passt || K.view || (K.plan && K.plan.view),
    // (a thing that is kept: what its plan calls it, not what its owner does)
    vonR = R => {
      let p = null;
      try {
        p = JSON.parse(R.plan);
      } catch {}
      return p && !p.kind && { plan: R.plan, name: p.name || '', was: IDPREIS.art(p), mass: R.mass, farbe: R.farbe, view: R.view }; // prettier-ignore
    },
    gehoert = R => R && R.art === 'bau' && R.plan && !R.muster && !R.fremd;
  // Claude has built it just now; alt: what he has improved with it
  IDDIREKT.fertig = async (K, alt) => {
    const war = alt && schonHin()[kennVon(alt.text)],
      e = await hinauf({ plan: K.text, name: K.plan.name, was: IDPREIS.art(K.plan), mass: K.mass, farbe: K.farbe, view: blick(K) }, war && war[1] ? war : null); // prettier-ignore
    return e ? REGALREIN.PLATZ[e.kat] : '';
  };
  // anybody else's plan, as soon as its thing stands in the garden
  IDEIGEN.S.neu = R => {
    const q = gehoert(R) && vonR(R);
    if (q) hinauf(q);
  };
  async function nachholen() {
    if (!tuer()) return 0;
    S.voll = false;
    let n = 0;
    for (const R of (await IDEIGEN.lade()).filter(gehoert)) {
      const q = vonR(R),
        k = q && kennVon(q.plan);
      if (!k || schonHin()[k]) continue;
      if (await hinauf(q)) n++;
      if (S.voll) break;
      await new Promise(g => setTimeout(g, 400));
    }
    return n;
  }
  whenLoaded(() => setTimeout(nachholen, 15000));
  // (the door has just been opened in another window)
  IDDIREKT.beiTuer(() => nachholen());
  return {
    S,
    get L() {
      return S.L;
    },
    hole,
    plan,
    hinauf,
    nachholen,
    gleiche: was => S.L.filter(e => was && e.was === was).map(karte),
  };
})();
window.IDREGAL = IDREGAL;
