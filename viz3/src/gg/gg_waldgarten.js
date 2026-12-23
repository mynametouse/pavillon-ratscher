// ===================== v27-fenster: the window „Waldgarten“ (GGWALD) =====================
// Falko, 23.12.2026: „dass du nochmal aus Waldgartenperspektive drüber schaust und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren … sich
// gegenseitig fördern, auch was zum Beispiel Insekten angeht und sonstige Tiere … essbar … Also ich möchte mich auch von dem Garten ernähren können“.
// One window at the left with four pages – every page a part of the tool „Waldgarten“ (gg/gg_ordnung.js REITER), so the tabs, the last tab and the search are the
// frame's own:
//   miteinander   lines from plant to plant in the picture (gg_waldgarten_netz.js), here the sentences: of what is chosen, or what goes well and what is missing
//   essen         twelve plates, the honest share of what two people need, what would bring the most
//   tiere         who lives here, who lacks something – and one click that puts it there
//   aufbau        the storeys as a section through the garden (gg_waldgarten_schnitt.js), what is missing in them
// Below them one slider for all four: the garden in 1 to 20 years; the picture goes along.
// The reckoning is GPWALD (gplan/gp_waldgarten*.js): it gets the plants, beds and trees with a key each and hands back pairs, gaps, food, animals, sentences.
// Whatever is set here goes through the adviser (GPWALD.platz looks for the place) and is one step of „Rückgängig“. Nothing is fetched or worked out before the
// window is opened for the first time.
//   GGWALD.zeige(page | false) · .waehle(key) · .setze(id) · .zustand() (tests)
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPRULES } from '../gplan/gplan_rules.js';
import { GPEDAT } from '../gplan/gp_ernte_daten.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBSZENEN } from '../gbau/gb_szenen.js';
import { GGSZBILD } from './gg_szenen_bild.js';
import { GGSZENEN } from './gg_szenen.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGBLUETE } from './gg_bluete.js';
import { GGORD } from './gg_ordnung.js';
import { GGWALDREIN as R } from './gg_waldgarten_rein.js';
import { GGWALDSCHNITT as SCHNITT } from './gg_waldgarten_schnitt.js';
import { GGWALDBILD as B } from './gg_waldgarten_bild.js';
import { GGWALDNETZ as NETZ } from './gg_waldgarten_netz.js';
export const GGWALD = (() => {
  const SEITEN = ['miteinander', 'essen', 'tiere', 'aufbau'];
  const U = {
    an: false,
    seite: 'miteinander',
    el: null,
    html: '',
    st: '', // the data: '' not asked for, 'laedt', 'da', 'fehlt'
    wald: null, // … what waldgarten.json says
    dat: null, // … as the reckoning keeps them
    ein: null, // what goes into the reckoning
    D: null, // what came out
    orte: new Map(), // key → { x, y, z, name, id, art }
    jahr: 5,
    mon: 0, // the month kept on „Essen“
    offen: '', // the gap that shows all it could be filled with
    stock: '', // the storey pointed at
    tier: '', // the animal one wants to know more about
    alle: false, // all gaps, not only the first two
    alleT: false, // all animals, not only two rows of them
    alter0: null, // the age the planner showed before
    an0: false, // it was open a moment ago (another tab)
    hin: false, // the picture still has to go there
    gesetzt: false,
    wirkt: null, // what was set last and what it changes, in words
    neuT: 0,
    n: { gerechnet: 0, ms: 0, gesetzt: 0 },
  };
  const esc = B.esc,
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.error('GGWALD', e);
        return d;
      }
    },
    rahmen = () => (window.GG && window.GG.on ? window.GG : null),
    db = () => (GPLAN.ready ? GPLAN.data.db : null),
    boden = (x, y) => {
      const z = KERN.ground ? KERN.ground(x, y) : 0;
      return Number.isFinite(z) ? z : 0;
    };
  // ---------------- the data, once, when the window opens for the first time ----------------
  function lade() {
    if (U.st) return;
    U.st = 'laedt';
    const hol = f =>
      fetch((window.ASSET_BASE || '') + f)
        .then(r => (r && r.ok ? r.json() : null))
        .catch(() => null);
    Promise.all([
      Promise.resolve(GPLAN.loadData()).then(() => GPLAN.data.roh || {}),
      hol('gartenplaner/waldgarten.json'),
    ]).then(([roh, wald]) => {
      const W = window.GPWALD;
      U.wald = wald;
      U.st = W && roh.pflanzen ? 'da' : 'fehlt';
      if (U.st === 'da' && W.daten)
        U.dat = safe(() => W.daten({ pflanzen: roh.pflanzen, regeln: roh.regeln, gilden: roh.gilden, wald }), null);
      neu(true);
    });
  }
  // ---------------- what stands in the garden, each with its key ----------------
  // a tree of today as a plant of the list, as far as one knows its kind (site.js names four, gbau/gb_bestand_rein.js the ones put right)
  const HEUTE = { apple: 'apfel-rebella', cherry: 'vogelkirsche', willow: 'salweide', alder: 'schwarzerle' };
  function baeume() {
    const S = window.SITE && window.SITE.trees,
      G = safe(() => GPLAN.site(), null),
      L = [];
    if (!S || !G) return L;
    const drin = (x, y) => GPLAN.RULES.inPoly(x, y, G.boundary) || GPLAN.RULES.edgeDist(x, y, G.boundary) < 8;
    for (let i = 0; i < Math.max(S.length, GBBEST.N0); i++) {
      const b = GBBEST.baum(i);
      if (!b || b.weg || b.fehlt || !drin(b.x, b.y)) continue;
      const art = b.art || (S[i] && S[i][4]) || '',
        A = window.GBBESTREIN && window.GBBESTREIN.ARTEN && window.GBBESTREIN.ARTEN[art];
      L.push({
        key: 'b:' + i,
        id: (A && A.pflanze) || HEUTE[art] || '',
        art,
        x: b.x,
        y: b.y,
        h: b.h,
        r: b.r,
        name: b.name,
      });
    }
    return L;
  }
  function sammle() {
    const d = db(),
      S = safe(() => GPLAN.site(), null);
    if (!d || !S) return null;
    const O = new Map(),
      pflanzen = [],
      bauten = [];
    for (const e of GPLAN.entries()) {
      const key = 'p:' + e.i,
        g = M.sizeAt(e.p, Math.max(U.jahr, e.age || 0), e.seed);
      pflanzen.push({
        key,
        id: e.p.id,
        x: e.x,
        y: e.y,
        alter: e.planted ? safe(() => M.itemAge(e.it, GPLAN.gday(), 0, GPLAN.year()), 0) || 0 : 0,
        jahr: e.it.jahr,
      });
      O.set(key, {
        x: e.x,
        y: e.y,
        z: boden(e.x, e.y) + g.h * (M.isTree(e.p) ? 0.62 : 0.8),
        h: g.h,
        r: g.w / 2,
        name: e.p.name,
        id: e.p.id,
        p: e.p,
        art: 'pflanze',
        nr: e.i,
      });
    }
    const bestand = baeume();
    for (const b of bestand)
      O.set(b.key, {
        x: b.x,
        y: b.y,
        z: boden(b.x, b.y) + b.h * 0.55,
        h: b.h,
        r: b.r,
        name: b.name,
        id: b.id,
        p: d.byId.get(b.id) || null,
        art: 'baum',
        nr: +b.key.slice(2),
      });
    for (const it of (GBAU.state && GBAU.state.items) || []) {
      const G = safe(() => GBAU.built(it), null);
      if (!G) continue;
      const key = 'g:' + it.id,
        arten = GGBLUETE.arten ? GGBLUETE.arten(G) : {},
        P2 = safe(
          () => (G.foot.form ? GBFORM.welt(it, G.foot.form) : GBREGELN.corners(it, GBREGELN.wallRect(G))),
          null
        );
      bauten.push({
        key,
        typ: it.typ,
        name: G.facts.name,
        x: it.x,
        y: it.y,
        az: it.az,
        o: GBKAT.opts(it.typ, it.o),
        arten,
        flaeche: G.facts.grund,
        P: P2,
      });
      O.set(key, {
        x: it.x,
        y: it.y,
        z: boden(it.x, it.y) + 0.4,
        h: 0.8,
        r: 1,
        name: G.facts.name,
        id: it.typ,
        p: null,
        art: 'bau',
        nr: it.id,
        arten,
      });
    }
    U.orte = O;
    return { daten: U.dat, pflanzen, bestand, bauten, site: S, jahr: U.jahr };
  }
  // A bed is one thing with many herbs in it, and the calculator knows single plants. So that the comfrey and the strawberries in the bed at the foot of an apple
  // tree count as well, up to four kinds of a bed are shown to it as plants, at the place in the bed nearest to the tree; what it says of them is said of the bed.
  const IM_BEET = {
    erdbeere: 'walderdbeere',
    kuechensalbei: 'salbei',
    beinwell: 'beinwell-bocking-14',
    t_minze: 'minze',
  };
  function beetPaare(ein) {
    const d = db(),
      holz = [...U.orte].filter(([, o]) => o.art === 'baum' || (o.p && (M.isTree(o.p) || o.p.schicht === 'strauch'))),
      fern = (o, P2) => (GPRULES.inPoly(o.x, o.y, P2) ? 0 : GPRULES.edgeDist(o.x, o.y, P2)),
      L = [];
    for (const b of ein.bauten) {
      const P2 = b.P,
        n = Object.keys(b.arten || {}).length;
      if (!n || !P2 || P2.length < 3 || !/beet|huegel/.test(b.typ)) continue;
      const o = holz
        .map(q => [fern(q[1], P2), q[1]])
        .filter(q => q[0] < Math.min(3, q[1].r) + 1)
        .sort((x, y) => x[0] - y[0])[0];
      if (!o) continue;
      // the corners of the bed drawn in a little, and its middle: the one nearest to the trunk that is not in it
      const m = [0, 1].map(k => P2.reduce((s, p) => s + p[k], 0) / P2.length),
        [x, y] =
          P2.map(p => [p[0] * 0.75 + m[0] * 0.25, p[1] * 0.75 + m[1] * 0.25])
            .concat([m])
            .filter(p => Math.hypot(p[0] - o[1].x, p[1] - o[1].y) > 0.7)
            .sort((p, q) => Math.hypot(p[0] - o[1].x, p[1] - o[1].y) - Math.hypot(q[0] - o[1].x, q[1] - o[1].y))[0] ||
          m,
        wert = ([p, z]) => {
          const f = p.funktionen || [];
          return (f.some(k => /stickstoff|mulch|bodendecker/.test(k)) ? 2 : 0) + (f.includes('insekten') ? 1 : 0) + Math.log(z) / 4; // prettier-ignore
        },
        da = new Set();
      Object.entries(b.arten)
        .map(([k, z]) => [d.byId.get(((b.o || {}).pflanzung === 'gemuese' ? GPEDAT.BEET[k] : IM_BEET[k]) || k), z])
        .filter(([p]) => p && !da.has(p.id) && da.add(p.id))
        .sort((p, q) => wert(q) - wert(p))
        .slice(0, 4)
        .forEach(([p], i) => L.push({ key: b.key + '/' + p.id, id: p.id, x: x + (i % 2) * 0.4 - 0.2, y: y + (i >> 1) * 0.4 - 0.2, alter: 2 })); // prettier-ignore
    }
    if (!L.length) return [];
    // (they stand in the darkest corner of their bed, nearest to the tree: what they say of their light would be unfair)
    const zahl = new Map();
    return window.GPWALD.rechne(Object.assign({}, ein, { pflanzen: ein.pflanzen.concat(L.slice(0, 40)) }))
      .paare.filter(p => p.a.includes('/') !== p.b.includes('/') && !p.klein && p.wodurch !== 'licht')
      .map(p => Object.assign({}, p, { a: p.a.split('/')[0], b: p.b.split('/')[0] }))
      .filter(p => {
        const k = p.a + p.b;
        zahl.set(k, (zahl.get(k) || 0) + 1);
        return zahl.get(k) <= 2;
      });
  }
  function rechne() {
    if (U.st !== 'da') return false;
    const t0 = performance.now();
    U.ein = sammle();
    U.D = U.ein ? safe(() => window.GPWALD.rechne(U.ein), null) : null;
    if (U.D && U.seite === 'miteinander')
      U.D = Object.assign({}, U.D, { paare: (U.D.paare || []).concat(safe(() => beetPaare(U.ein), [])) });
    U.n.gerechnet++;
    U.n.ms = performance.now() - t0;
    return !!U.D;
  }
  // ---------------- who is chosen ----------------
  const schluessel = s =>
    !s ? '' : s.art === 'pflanze' ? 'p:' + s.id : s.art === 'baum' ? 'b:' + s.id : s.art === 'bau' ? 'g:' + s.id : '';
  function wahl() {
    const G = rahmen(),
      k = G ? schluessel(G.sel) : '';
    return k && U.orte.has(k) ? k : '';
  }
  function waehle(key) {
    const G = rahmen(),
      o = U.orte.get(key);
    if (!G) return;
    if (!o) G.waehle(null);
    else G.waehle(o.art === 'pflanze' ? 'pflanze' : o.art === 'baum' ? 'baum' : 'bau', o.nr);
    if (U.an && U.D) nah(key);
  }
  // what one has to know before eating it (waldgarten.json, warnungen)
  const WARN = [
    [/baerlauch/, 'Bärlauch'],
    [/narziss/, 'Narzissen'],
    [/farn/, 'Farne'],
    [/suessdolde|kuemmel|giersch/, 'Doldenblütler'],
    [/bohne/, 'Bohnen'],
    [/pilz|seitling|shiitake|schwaemmchen/, 'Pilze'],
    [/eibe|goldregen|efeu|pfaffenh|liguster/, 'Eibe'],
  ];
  const warnung = id => {
    const w = WARN.find(q => q[0].test(id || '')),
      e = w && ((U.wald && U.wald.warnungen) || []).find(q => String(q.was).startsWith(w[1]));
    return e ? e.satz : '';
  };
  const acht = (t, was) => (t ? `<p class="gg-wald-acht"><b>${was || 'Vorsicht:'}</b> ${esc(t)}</p>` : '');
  // what kind something is: two Beinwell are one kind, a tree of today and a planned one of the same name as well
  const sorte = k => {
    const o = U.orte.get(k);
    return o ? o.id || o.name || k : k;
  };
  // ---------------- pictures ----------------
  const bildVon = o =>
      o
        ? o.art === 'bau'
          ? B.bau(o.id) || (Object.keys(o.arten || {}).length ? B.bau('beet-frei-stauden') : '')
          : B.pflanze(o.id)
        : '',
    kreis = (u, k = '') =>
      `<span class="gg-wald-b${k}">${u ? `<img alt="" loading="lazy" src="${u}">` : B.insekt('blatt')}</span>`,
    paarBild = K => {
      const L = [...new Set(K || [])].map(k => U.orte.get(k)).filter(Boolean);
      // (two of one kind are one picture)
      const da = new Set(),
        Z = L.filter(o => !da.has(o.id) && da.add(o.id)).slice(0, 2);
      return `<span class="gg-wald-bb${Z.length > 1 ? ' zwei' : ''}">${Z.length ? Z.map(o => kreis(bildVon(o))).join('') : kreis('')}</span>`;
    };
  const tiere = L => {
    const Z = L.slice(0, 2);
    return Z.length
      ? `<span class="gg-wald-bb${Z.length > 1 ? ' zwei' : ''}">${Z.map(t => `<span class="gg-wald-b tier">${B.tier(t.id, t.name)}</span>`).join('')}</span>`
      : '';
  };
  const art = id => {
    const d = db();
    return d ? d.byId.get(id) : null;
  };
  // something to set, whatever it is: { id, o?, n?, name?, warum? } or only its id – 'apfel-topaz', 'bau:laubhaufen', 'bau:hecke-frei' with { hecke: 'benjes' }
  const HECKE = { benjes: 'Totholzhecke', wild: 'Wildhecke' },
    TU = [
      [/teich|wiese|beet/, 'Anlegen'],
      [/nistkasten/, 'Aufhängen'],
      [/haufen|benjes/, 'Hinlegen'],
      [/hecke/, 'Pflanzen'],
      [/./, 'Aufstellen'],
    ];
  const inseln = () => GBSZENEN.LISTE.filter(z => z.gruppe === 'insel'),
    // its photo – else that of the tree or the first plant in it
    inselBild = id => {
      const L = safe(() => GBSZENEN.baue(id, { g: 1, k: 0 }), null),
        P2 = (L && L.pflanzen) || [],
        p = P2.find(q => q.baum) || P2[0];
      return GGSZBILD.url(id, 'tag') || (p ? B.pflanze(p.id) : '');
    };
  function sache(e) {
    if (!e) return null;
    const { id, o = null, n = 0, warum = '' } = typeof e === 'string' ? { id: e } : e,
      t = String(id || '').replace(/^ding:/, 'bau:ding:').split(':'); // prettier-ignore
    if (t[0] === 'bau') {
      const T = GBKAT.typ(t[1]),
        dg = (t[2] && GGDATEN.byId.get(t[2])) || null,
        h = (o && o.hecke) || '';
      if (!T || (t[1] === 'ding' && !dg)) return null; // (a thing the library does not have yet)
      return {
        id,
        o,
        n: 1,
        warum,
        bau: true,
        typ: t[1],
        ding: t[2] || '',
        name: HECKE[h] || (dg || T).name,
        bild: (h && B.bau(t[1] + '-' + h)) || B.bau(t[2] || t[1]),
        tu: TU.find(q => q[0].test(t[1] + ' ' + h))[1],
      };
    }
    // an island of plants drawn as a corner, with its beds, a way in and a seat (gbau/gb_szenen_inseln.js)
    if (t[0] === 'szene') {
      const Z = inseln().find(z => z.id === t[1]);
      return Z
        ? { id, o, n: 1, szene: Z.id, name: Z.name, bild: inselBild(Z.id), tu: 'Setzen', warum: warum || Z.gut } // prettier-ignore
        : null;
    }
    // … or put together for each other round a tree (gilden.json)
    if (t[0] === 'gilde') {
      const g = db() && db().guilds.find(q => q.id === t[1]),
        L = g ? M.guildPlace(g, db(), 0, 0) : [],
        N = [...new Set(L.map(q => (art(q.id) || {}).name).filter(Boolean))];
      return L.length
        ? { id, o, n: 1, gilde: g.id, name: g.name, bild: B.gilde(g.id), tu: 'Setzen', weit: 1 + 2 * Math.max(...L.map(q => Math.hypot(q.x, q.y))), warum: warum || `${R.liste(N.slice(0, 5))}: ${L.length} Pflanzen, die einander helfen.` } // prettier-ignore
        : null;
    }
    const p = art(id);
    // (a tree is one, herbs come as a small group, roots as a small bed)
    return p
      ? { id, o, n: n || { kraut: 5, boden: 6, wurzel: 10 }[p.schicht] || 1, warum, p, name: M.fullName(p), bild: B.pflanze(id), tu: 'Setzen' } // prettier-ignore
      : null;
  }
  const mal = q => (q.n > 1 ? q.n + ' × ' : '') + q.name;
  // ---------------- the pages ----------------
  const knopfSetzen = q =>
    `<button type="button" class="gg-btn acc sm" data-setz="${esc(q.id)}" data-n="${q.n}"${q.o ? ` data-o="${esc(JSON.stringify(q.o))}"` : ''} title="${esc(mal(q))} an einen guten Platz">${q.tu}</button>`;
  // the first sentence says what is the matter, the others come when one asks
  const erster = R.erster;
  // what fills a gap – where blossoms are missing rather a kind that is not here yet
  function fuellt(L) {
    const F = ((L && L.fuellt) || []).map(sache).filter(Boolean),
      da = new Set([...U.orte.values()].map(o => o.id));
    // nothing begins a forest garden better than a fruit tree with those that belong to it (rather an island without poisonous bulbs between the herbs)
    if (L && L.id === 'anfang') {
      const G = ((db() && db().guilds) || []).filter(g => (p => p && M.isTree(p) && (p.funktionen || []).includes('ertrag'))(art(g.mitte))), // prettier-ignore
        gift = g => (g.ringe || []).some(r => (r.pflanzen || []).some(q => /narzisse/.test(q.id))),
        I = inseln().map(z => 'szene:' + z.id),
        E = I.length ? I : G.sort((a, b) => gift(a) - gift(b)).map(g => 'gilde:' + g.id);
      return [...E.slice(0, 2).map(sache), ...F].filter(Boolean);
    }
    return /^bluete:/.test((L && L.id) || '') ? F.sort((x, y) => da.has(x.id) - da.has(y.id)) : F;
  }
  // a gap: what is missing, the first thing that fills it – „oder anderes“ shows the others and says why
  function luecke(L) {
    const F = fuellt(L),
      auf = U.offen === L.id,
      mehr = F.length > 1 ? `${F[0].name} oder ${F.length === 2 ? F[1].name : 'anderes'}` : F.length ? F[0].name : '';
    let h = `<li class="gg-wald-z fehlt${auf ? ' auf' : ''}" data-luecke="${esc(L.id)}"><span class="gg-wald-bb">${kreis(F.length ? F[0].bild : '', ' leer')}</span><p>${L.titel ? `<b>${esc(L.titel)}</b>` : ''}${auf ? esc(L.satz) : `<span title="${esc(L.satz)}">${esc(R.kurzSatz(L.satz))}</span>`}${mehr ? `<button type="button" class="gg-wald-mehr" data-mehr="${esc(L.id)}" aria-expanded="${auf}">${auf ? 'Weniger' : esc(mehr)}</button>` : ''}</p>${auf || !F.length ? '' : knopfSetzen(F[0])}</li>`;
    if (auf)
      h += `<li class="gg-wald-w"><ul>${F.slice(0, 3)
        .map(
          q =>
            `<li>${kreis(q.bild)}<div><b>${esc(mal(q))}</b><small>${esc(q.warum)}</small></div>${knopfSetzen(q)}</li>`
        )
        .join('')}</ul></li>`;
    return h;
  }
  const lueckeVon = id => ((U.D && U.D.luecken) || []).find(l => l.id === id);
  function netzSeite() {
    const D = U.D,
      w = wahl();
    if (w) return einer(w);
    let h = '';
    const gut = ((D.saetze && D.saetze.gut) || []).slice(0, 3),
      alle = D.luecken || [],
      fehlt = ((D.saetze && D.saetze.fehlt) || []).slice(0, U.alle ? 3 : 2),
      rest = alle.filter(l => !fehlt.some(s => s.luecke === l.id));
    if (gut.length)
      h += `<h5>Das läuft gut</h5><ul class="gg-wald-l">${gut.map(s => `<li class="gg-wald-z gut" data-keys="${esc((s.keys || []).join(' '))}" tabindex="0">${(s.keys || []).length ? paarBild(s.keys) : tiere((D.tiere || []).filter(t => s.satz.includes(t.name))) || paarBild()}<p>${esc(s.satz)}</p></li>`).join('')}</ul>`;
    if (fehlt.length)
      h += `<h5>Das fehlt noch</h5><ul class="gg-wald-l">${fehlt
        .map(s => {
          const L = lueckeVon(s.luecke);
          return L
            ? luecke(L)
            : `<li class="gg-wald-z fehlt" data-keys="${esc((s.keys || []).join(' '))}" tabindex="0">${paarBild(s.keys)}<p>${esc(s.satz)}</p></li>`;
        })
        .join(
          ''
        )}${U.alle ? rest.map(luecke).join('') : ''}</ul>${rest.length ? `<button type="button" class="gg-wald-mehr weiter" data-alle="1" aria-expanded="${!!U.alle}">${U.alle ? 'Nur das Wichtigste' : rest.length === 1 ? '… und noch etwas' : `… und ${R.zahl(rest.length)} weitere Dinge`}</button>` : ''}`;
    if (inseln().length)
      h += '<button type="button" class="gg-wald-mehr weiter" data-insel="1">Eine ganze Pflanzinsel aussuchen</button>';
    if (R.linien(D.paare, '', 22, sorte).length)
      h +=
        '<p class="gg-wald-tipp"><i class="gut"></i> hilft <i class="schlecht"></i> stört. Klick im Bild auf eine Pflanze zeigt ihre Linien.</p>';
    return h;
  }
  // the chosen one: how it is, who helps it, whom it helps, who takes something away
  function einer(k) {
    const D = U.D,
      o = U.orte.get(k),
      J = (D.je && D.je[k]) || {},
      G = R.gruppen(D.paare, k, sorte),
      drin = new Set([...G.bekommt, ...G.leidet, ...G.gibt, ...G.stoert].map(p => p.satz)),
      name = o.p && o.art === 'pflanze' ? M.fullName(o.p) : o.name;
    // (what a line below says is not said twice)
    let h = `<div class="gg-wald-kopf">${kreis(bildVon(o), ' gross')}<div><b>${esc(name)}</b>${(J.saetze || [])
      .filter(s => !drin.has(s))
      .slice(0, 2)
      .map(s => `<p>${esc(s)}</p>`)
      .join('')}</div></div>${o.art === 'bau' ? '' : acht(warnung(o.id))}`;
    const teil = (titel, L, klasse) =>
      L.length
        ? `<h5 class="${klasse}">${titel}</h5><ul class="gg-wald-l">${R.gebuendelt(L)
            .slice(0, 6)
            .map(([p, ...mehr]) => {
              const z = p.a === k ? p.b : p.a,
                N = [...new Set(mehr.map(q => (U.orte.get(q.a === k ? q.b : q.a) || {}).name).filter(Boolean))];
              return `<li class="gg-wald-z ${klasse}" data-paar="${esc(p.a)} ${esc(p.b)} ${p.wirkung}" data-zu="${esc(z)}" tabindex="0">${kreis(bildVon(U.orte.get(z)))}<p>${esc(p.satz)}${N.length ? `<small>Ebenso: ${esc(R.liste(N.slice(0, 4)))}</small>` : ''}</p></li>`;
            })
            .join('')}</ul>`
        : '';
    const t =
      teil('Das hilft', G.bekommt, 'gut') +
      teil('Das stört', G.leidet, 'schlecht') +
      teil('Hilft anderen', G.gibt, 'gut') +
      teil('Stört andere', G.stoert, 'schlecht');
    h += t || '<p class="gg-wald-tipp">In der Nähe steht noch nichts, was hilft oder stört.</p>';
    return h + '<button type="button" class="gg-btn sm gg-wald-alle" data-wald="alle">Der ganze Garten</button>';
  }
  function essenSeite() {
    const E = U.D.essen;
    if (!E) return '<p class="gg-wald-tipp">Dazu ist noch nichts gerechnet.</p>';
    const a = E.anteil || {},
      balken = (n, v) =>
        `<div><b>${R.anteil(v)}</b><span>${n}</span><i style="--v:${Math.round(R.klemm(v || 0, 0, 1) * 1000) / 10}%"></i></div>`;
    let h = `<p class="gg-wald-satz">${R.jahre(U.jahr)} ${E.kg >= 1 ? `etwa ${R.kilo(E.kg)} im Jahr.` : 'gibt der Garten noch nichts her.'}</p>`;
    if (E.kg >= 1)
      h += `<p class="gg-wald-klein">${R.satt(E.tage)} Vom Jahresbedarf:</p><div class="gg-wald-anteil">${balken('Energie', a.energie)}${balken('Eiweiß', a.eiweiss)}${balken('Vitamin C', a.vitc)}</div>`;
    const jetzt = U.mon || new Date(GPLAN.gday() * 864e5).getUTCMonth() + 1;
    h += `<div class="gg-wald-teller">${(E.monate || [])
      .map((m, i) => {
        const L = R.belegt(m)
          .map(q => Object.assign({ matt: !q.frisch }, B.ernte(q.id === 'ei' ? 'ei' : art(q.id))))
          .filter(q => q.bild);
        return `<button type="button" data-mon="${i + 1}" aria-pressed="${jetzt === i + 1}" title="${esc(R.monatSatz(m, i))}">${R.teller(L, { anteil: R.satz1(m.anteil), id: 'ggwt' + i })}<span>${R.KURZ[i]}</span></button>`;
      })
      .join('')}</div>`;
    const m = (E.monate || [])[jetzt - 1];
    if (m) h += `<p class="gg-wald-monat">${esc(R.monatSatz(m, jetzt - 1, true))}</p>`;
    const mehr = (E.mehr || []).map(q => [q, sache(Object.assign({}, q, { n: q.n || menge(q) }))]).filter(q => q[1]).slice(0, 3); // prettier-ignore
    if (mehr.length)
      h += `<h5>So wird mehr daraus</h5><ul class="gg-wald-l eng">${mehr
        .map(
          ([q, s]) =>
            `<li class="gg-wald-z">${kreis(s.bild)}<p title="${esc(q.satz)}">${esc(R.knapp(q.satz))}</p>${knopfSetzen(s)}</li>`
        )
        .join('')}</ul>`;
    // what grows here and can be mistaken, or is poisonous
    const V = E.vorsicht || [];
    if (V.length)
      h += `<h5>Vor dem Essen</h5>${V.map(v => {
        const a = erster(v.satz),
          rest = v.satz.slice(a.length).trim();
        return rest
          ? `<details class="gg-wald-acht"><summary><b>${esc(v.was)}:</b> ${esc(a)}</summary>${esc(rest)}</details>`
          : acht(a, esc(v.was) + ':');
      }).join('')}`;
    return (
      h +
      `<p class="gg-wald-tipp">Der grüne Rand zeigt, wie weit der Teller zwei Menschen satt macht.${E.uebrig > 5 && E.uebrig > E.kg * 0.12 ? ` Etwa ${R.kilo(E.uebrig)} kommen auf einmal, das ist mehr, als zwei essen können.` : ''} Was gerade reif ist, steht in <button type="button" class="gg-wald-link" data-tue="ernte">Gartenjahr: Ernte</button>.</p>`
    );
  }
  // as many as the sentence speaks of: „10 m² Kartoffeln“, „Drei Pflanzen Haselnuss“
  function menge(q) {
    const p = art(q.id);
    if (!p) return 0;
    if (/^10 m²/.test(q.satz)) return Math.min(60, Math.round(10 / Math.max(0.1, (Math.PI * ((p.breite_m[0] + p.breite_m[1]) / 2) ** 2) / 4))); // prettier-ignore
    return /^Drei /.test(q.satz) ? 3 : 0;
  }
  // what is missing for whom: one line for each thing, with the animals it would help ('bluete:4' is the gap of that name: its first plant fills it)
  function wuensche(T) {
    const Z = new Map();
    for (const t of T)
      for (const f of (t.fehlt || []).slice(0, 2)) {
        const bl = /^bluete:/.test(f.id || ''),
          L = bl && (lueckeVon(f.id) || (U.D.luecken || []).find(l => /^bluete:/.test(l.id))),
          s = bl ? fuellt(L)[0] : sache(f),
          k = s ? s.id + JSON.stringify(s.o || 0) : f.satz;
        const z = Z.get(k) || { satz: String(f.satz || '').replace(/^(Eine?n? [^,]+, (?:der|die|das) [^,]+?) (fehl(?:t|en)\.)$/, '$1, $2'), s, wer: [] }; // prettier-ignore
        if (!z.wer.includes(t)) z.wer.push(t);
        Z.set(k, z);
      }
    // (what one can do something about first, and what helps most of them)
    return [...Z.values()].sort((x, y) => !!y.s - !!x.s || y.wer.length - x.wer.length);
  }
  function tiereSeite() {
    const T = U.D.tiere || [],
      da = T.filter(t => t.stand === 'wohnt'),
      // (those that come already are nearer to staying than those that never did)
      W = wuensche(T.filter(t => t.stand !== 'wohnt').sort((a, b) => (b.stand === 'kommt') - (a.stand === 'kommt'))),
      satz = t => [t.satz, t.nuetzt].filter(Boolean).map(q => q.replace(/([^.!?])$/, '$1.')).join(' '); // prettier-ignore
    let h = '';
    if (da.length) {
      // two rows, a bird beside a bee; the others when one asks – what is still missing for somebody has to be seen without rolling
      const gross = da.filter(t => B.KOERPER[B.wer(t.id, t.name)]),
        klein = da.filter(t => !gross.includes(t)),
        bunt = Array.from({ length: da.length }, (_, i) => [gross[i], klein[i]])
          .flat()
          .filter(Boolean),
        L = U.alleT || da.length <= 10 ? bunt : bunt.slice(0, 10),
        w = da.find(t => t.id === U.tier);
      h += `<h5>Wohnen hier</h5><div class="gg-wald-tiere">${L.map(t => `<button type="button" data-tier="${esc(t.id)}" aria-pressed="${t === w}" title="${esc(satz(t))}">${B.tier(t.id, t.name)}<span>${esc(t.name)}</span></button>`).join('')}</div>`;
      if (da.length > 10)
        h += `<button type="button" class="gg-wald-mehr weiter" data-alletiere="1" aria-expanded="${U.alleT}">${U.alleT ? 'Weniger' : da.length === 11 ? '… und noch eines' : `… und ${R.zahl(da.length - 10)} weitere`}</button>`;
      if (w) h += `<p class="gg-wald-monat"><b>${esc(w.name)}.</b> ${esc(satz(w))}</p>`;
    } else
      h += '<p class="gg-wald-tipp">Noch wohnt hier kaum jemand. Fang mit etwas an, das blüht oder Schutz gibt.</p>';
    if (W.length)
      h += `<h5>Diese kämen oder blieben</h5><ul class="gg-wald-l">${W.slice(0, 5)
        .map(({ satz: q, s, wer }) => {
          const N = wer.map(t => t.name);
          return `<li class="gg-wald-z fehlt">${tiere(wer)}<p>${esc(q)}<small>${esc(N.length > 4 ? N.slice(0, 3).join(', ') + ` und ${R.zahl(N.length - 3)} weitere` : R.liste(N))}</small></p>${s ? knopfSetzen(s) : ''}</li>`;
        })
        .join('')}</ul>`;
    return (
      h +
      '<p class="gg-wald-tipp">Was in welchem Monat blüht, steht in <button type="button" class="gg-wald-link" data-tue="bluete">Gartenjahr: Blüte</button>.</p>'
    );
  }
  // the garden along its length: 0 at one end, 1 at the other
  function laenge(S) {
    let a = S.boundary[0],
      b = a,
      w = 0;
    for (const p of S.boundary)
      for (const q of S.boundary) {
        const l = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (l > w) [a, b, w] = [p, q, l];
      }
    if (a[1] < b[1]) [a, b] = [b, a]; // (the north is at the left)
    const u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
    return (x, y) => R.klemm(((x - a[0]) * u[0] + (y - a[1]) * u[1]) / w, 0, 1);
  }
  const VON = {
    baum: 'krone',
    kleinbaum: 'unterkrone',
    strauch: 'strauch',
    kraut: 'staude',
    boden: 'boden',
    wurzel: 'wurzel',
    kletter: 'kletter',
    pilz: 'pilz',
  };
  const gepflanzt = o => o.art === 'pflanze' || (o.art === 'bau' && Object.keys(o.arten || {}).length > 0);
  function schnittDinge() {
    const D = U.D,
      ganz = laenge(U.ein.site),
      // where something is planned: from there to there (the whole garden, when nothing is)
      Q = [...U.orte.values()].filter(gepflanzt).map(o => ganz(o.x, o.y)), // prettier-ignore
      m = (Math.min(...Q) + Math.max(...Q)) / 2,
      h = Math.max(0.13, (Math.max(...Q) - Math.min(...Q)) / 2 + 0.03),
      q = Q.length ? (x, y) => (ganz(x, y) - m + h) / (2 * h) : ganz,
      L = [];
    for (const [key, o] of U.orte) {
      const J = (D.je && D.je[key]) || {};
      if (o.art === 'bau') {
        // a bed: a few of its herbs, side by side
        const n = Object.keys(o.arten).length;
        for (let i = 0; i < Math.min(3, n); i++)
          L.push({
            key: key + '/' + i,
            schicht: 'staude',
            q: R.klemm(q(o.x, o.y) + (i - 1) * 0.014, 0, 1),
            h: 0.6 + 0.12 * i,
            r: 0.4,
            bluete: ['#d98ab8', '#e2b93a', '#8f82c9'][i],
          });
        continue;
      }
      const p = o.p,
        d = (p && p.darstellung) || {};
      L.push({
        key,
        schicht: J.stockwerk || (o.art === 'baum' ? (o.h > 7 ? 'krone' : 'unterkrone') : VON[p.schicht]) || 'staude',
        q: q(o.x, o.y),
        h: o.h,
        r: o.r,
        laub: d.laub,
        bluete: d.bluete,
        frucht: p && (p.funktionen || []).includes('ertrag') ? d.frucht : '',
        form:
          p && /kiefer|laerche|fichte|tanne|eibe|lebensbaum/.test(p.id)
            ? 'nadel'
            : p && /kartoffel|topinambur|zwiebel|knoblauch|narzisse/.test(p.id)
              ? 'knolle'
              : '',
        heute: o.art === 'baum',
      });
    }
    return R.verteilt(R.wenige(L.filter(o => o.q >= -0.02 && o.q <= 1.02)));
  }
  function aufbauSeite() {
    const S = U.D.schichten || [],
      von = s => (U.D.luecken || []).find(l => l.id === s.id || l.id === 'schicht:' + s.id || l.stockwerk === s.id);
    let h = SCHNITT.bild({ dinge: schnittDinge(), schichten: S, wahl: wahl() });
    // how much work all this is: „mit wenig Aufwand“ was one of the wishes
    const a = [...U.orte.values()].some(gepflanzt) && U.D.arbeit && U.D.arbeit.satz;
    if (a)
      h += `<p class="gg-wald-klein">${esc(erster(a).split(';')[0].replace(/[.]?$/, '.'))} Wofür, steht in <button type="button" class="gg-wald-link" data-tue="pflege">Pflege und Technik</button>.</p>`;
    // (what is missing is drawn; a line only for what one can do something about)
    let L = S.map(von).filter(Boolean);
    if (!L.length) L = (U.D.luecken || []).filter(l => l.id === 'anfang');
    if (L.length) h += `<h5>Hier ist noch Platz</h5><ul class="gg-wald-l">${L.slice(0, 5).map(luecke).join('')}</ul>`;
    else if (S.every(s => s.stand === 'da'))
      h += '<p class="gg-wald-tipp">Von der Krone bis zur Wurzel ist jedes Stockwerk bewohnt.</p>';
    return h;
  }
  // ---------------- the window ----------------
  function mache() {
    if (U.el) return U.el;
    const el = document.createElement('div');
    el.id = 'ggwaldgarten';
    el.className = 'gg-fenster gg-wald';
    el.dataset.platz = 'links';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', klick);
    el.addEventListener('keydown', e => {
      const z = e.key === 'Enter' && e.target.closest('[data-zu],[data-keys]');
      if (z && e.target === z) klick(e);
    });
    const zeigt = e =>
      zeile(e.target.closest ? e.target.closest('[data-paar],[data-keys],[data-s],[data-luecke]') : null);
    el.addEventListener('pointerover', zeigt);
    el.addEventListener('focusin', zeigt);
    el.addEventListener('pointerleave', () => zeile(null));
    el.addEventListener('input', e => {
      if (e.target.name !== 'jahr') return;
      U.jahr = +e.target.value;
      jahrText();
      // (the plates follow the hand; everything else when it rests)
      if (U.seite === 'essen' && U.D && window.GPWALD.essen) {
        const E = safe(() => window.GPWALD.essen(U.ein, U.jahr), null);
        if (E) U.D.essen = E;
        inhalt();
      }
      clearTimeout(U.jahrT);
      U.jahrT = setTimeout(imJahr, 220);
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    return (U.el = el);
  }
  const jahrText = () => {
    const b = U.el && U.el.querySelector('.gg-wald-jahr b');
    if (b) b.textContent = U.jahr === 1 ? 'nächstes Jahr' : `in ${U.jahr} Jahren`;
  };
  // the picture and the reckoning in the year of the slider
  function imJahr() {
    if (!U.an) return;
    if (GPLAN.state && !document.body.dataset.ggJahr) {
      if (U.alter0 === null) U.alter0 = GPLAN.state.age;
      if (GPLAN.state.age !== U.jahr) {
        GPLAN.state.age = U.jahr;
        safe(() => GPLAN.view3d());
        markDirty(true);
      }
    }
    neu(true);
  }
  function inhalt() {
    const I = U.el && U.el.querySelector('.gg-inhalt');
    if (!I) return;
    let h;
    if (U.st !== 'da' || !U.D)
      h = `<p class="gg-wald-tipp">${U.st === 'fehlt' ? 'Die Daten dazu ließen sich nicht laden.' : 'Einen Augenblick …'}</p>`;
    else
      h = safe(
        () => ({ miteinander: netzSeite, essen: essenSeite, tiere: tiereSeite, aufbau: aufbauSeite })[U.seite](),
        ''
      );
    // (what was taken back has changed nothing)
    if (U.wirkt && !U.orte.has(U.wirkt.key)) U.wirkt = null;
    if (U.wirkt)
      h =
        `<p class="gg-wald-neu"><b>${esc(U.wirkt.name)}</b> ${U.wirkt.satz ? 'im Garten. ' + esc(U.wirkt.satz) : 'steht im Garten.'}</p>` +
        (U.wirkt.acht && !wahl() ? acht(U.wirkt.acht) : '') +
        h;
    if (h === U.html) return;
    U.html = h;
    const y = I.scrollTop;
    I.innerHTML = h;
    I.scrollTop = y;
  }
  function render() {
    if (!U.an || !U.el) return;
    if (U.el.dataset.seite !== U.seite) {
      U.el.dataset.seite = U.seite;
      U.el.setAttribute('aria-label', GGORD.werkzeug(U.seite).voll);
      U.el.innerHTML =
        GGORD.kopf(U.seite, 'data-wald="zu"') +
        `<div class="gg-inhalt"></div><footer class="gg-wald-jahr"><label>Der Garten <b></b><input type="range" name="jahr" min="1" max="20" step="1" value="${U.jahr}" aria-label="In wie vielen Jahren"></label></footer>`;
      U.html = '';
      jahrText();
    }
    inhalt();
    linien();
  }
  // the lines in the picture belong to the first page
  function linien() {
    const da = U.an && U.seite === 'miteinander' && !!U.D,
      w = da ? wahl() : '';
    document.body.dataset.ggwald = w ? 'wahl' : da ? 'alle' : '';
    if (!da) return NETZ.zeig(null);
    NETZ.zeig({
      linien: R.linien(U.D.paare, w, 22, sorte),
      orte: U.orte,
      wahl: w,
      hell: [],
      zeige: vomBild,
      klick: waehle,
    });
  }
  // the mouse is on a line in the picture: its sentence here is marked as well
  function vomBild(l) {
    if (!U.el) return;
    for (const z of U.el.querySelectorAll('.gg-wald-z.an')) z.classList.remove('an');
    if (!l) return;
    for (const p of l.paare) {
      const z = U.el.querySelector(`[data-paar="${p.a} ${p.b} ${p.wirkung}"]`);
      if (z) z.classList.add('an');
    }
  }
  // … and the other way round: a sentence under the mouse lights its lines, a storey its plants
  let zeileK = '';
  function zeile(z) {
    const k = z ? z.dataset.paar || z.dataset.keys || z.dataset.luecke || 's' + (z.dataset.s || '') : '';
    if (k === zeileK) return;
    zeileK = k;
    if (z && z.dataset.s) return void (U.el.dataset.stock = z.dataset.s);
    delete U.el.dataset.stock;
    if (U.seite !== 'miteinander' || !U.D) return;
    let H = [],
      M2 = null;
    if (z && z.dataset.luecke) M2 = { keys: (lueckeVon(z.dataset.luecke) || {}).keys || [], gut: false };
    else if (z && z.dataset.paar) {
      const [a, b, w] = z.dataset.paar.split(' ');
      H = NETZ.S.a
        ? NETZ.S.a.linien
            .filter(l => l.gut === (w === 'hilft') && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))
            .map(l => l.k)
        : [];
    } else if (z && z.dataset.keys) {
      const K = new Set(z.dataset.keys.split(' '));
      H = NETZ.S.a ? NETZ.S.a.linien.filter(l => K.has(l.a) && K.has(l.b)).map(l => l.k) : [];
      M2 = { keys: [...K].filter(Boolean), gut: true };
    }
    NETZ.hell(H, M2);
  }
  function neu(gleich) {
    if (!U.an) return;
    clearTimeout(U.neuT);
    const f = () => {
      if (!U.an) return;
      if (U.st === 'da') rechne();
      render();
      if (U.hin && U.D) {
        U.hin = false;
        if (U.seite === 'miteinander') nah(wahl());
      }
    };
    if (gleich) f();
    else U.neuT = setTimeout(f, 180);
  }
  // ---------------- the Vogelblick goes along ----------------
  // a short flight that ends with (x, y) in the middle of the picture beside the window, r metres away, from the side one looks from now (or from az)
  function blick(x, y, r, el = 34, az = P.az) {
    const G = rahmen();
    if (!G || P.mode !== 'orbit') return;
    const H = Math.max(1, stage.clientHeight),
      [l, re] = (window.GGFENSTER && window.GGFENSTER.frei) || [444, 12],
      px = (l + stage.clientWidth - re) / 2 - stage.clientWidth / 2,
      s = (px / H) * 2 * r * 0.414,
      a = (az * Math.PI) / 180,
      tgt = [x + Math.cos(a) * s, y - Math.sin(a) * s, boden(x, y) + 0.6];
    if (window.GGANSICHT && window.GGANSICHT.S && window.GGANSICHT.S.on)
      window.GGANSICHT.geh('vogel', { fokus: { x, y, gr: 1, h: 1, fest: { tgt, r, az, el } } });
    else G.schau(...tgt, r, el, az);
  }
  // … so near that these points fill it; nothing moves when it is about right already
  function rahme(L, mitte) {
    if (!L.length || P.mode !== 'orbit') return;
    const m = k => (mitte ? mitte[k] : (Math.min(...L.map(o => o[k])) + Math.max(...L.map(o => o[k]))) / 2),
      x = m('x'),
      y = m('y'),
      weit = Math.max(...L.map(o => Math.hypot(o.x - x, o.y - y) + Math.min(2, o.r || 0))) + 1,
      W = stage.clientWidth,
      H = Math.max(1, stage.clientHeight),
      [l, re] = (window.GGFENSTER && window.GGFENSTER.frei) || [444, 12],
      EL = 46,
      r = R.klemm((weit * 1.08) / (0.414 * Math.min((W - l - re) / H, (H - 150) / H / Math.sin((EL * Math.PI) / 180))), 13, 60); // prettier-ignore
    if (Math.abs(Math.log(P.r / r)) < 0.3 && Math.hypot(P.tgt[0] - x, P.tgt[1] - y) < r * 0.45) return;
    blick(x, y, r, EL);
  }
  // the planned plants – or the chosen one with those around it that have to do with it
  function nah(k) {
    const o = k && U.orte.get(k);
    if (!o) return rahme([...U.orte.values()].filter(gepflanzt));
    const L = R.linien(U.D.paare, k)
      .map(q => U.orte.get(q.a === k ? q.b : q.a))
      .filter(q => q && Math.hypot(q.x - o.x, q.y - o.y) < 11);
    rahme([o, ...L], o);
  }
  // ---------------- one click: at a good place ----------------
  // from when on something bears, and how much when it is grown – the first years of a tree show nothing of it
  const ORD = ['', 'ersten', 'zweiten', 'dritten', 'vierten', 'fünften', 'sechsten'];
  function traegt(q, n) {
    const p = q.p;
    if (
      !p ||
      !p.ernte ||
      !(p.funktionen || []).includes('ertrag') ||
      !(M.isTree(p) || /strauch|kletter/.test(p.schicht))
    )
      return '';
    const kg = safe(() => M.kgFull(p), 0) * n,
      ab = safe(() => M.bearingAge(p), 0);
    return kg >= 0.5 && ORD[ab]
      ? `${n > 1 ? 'Tragen' : 'Trägt'} ab dem ${ORD[ab]} Jahr, ausgewachsen rund ${R.kilo(kg)} im Jahr.`
      : '';
  }
  // a free place as wide as a thing is, in the sun or in the shade – as the kitchen garden looks for its own (gg/gg_ernte.js); never on the strip along the
  // brook, ten metres wide, where nothing may lie that high water carries away
  const LICHT = [
    [/stein|insekten|teich|wiese|huehner/, ['sonne']],
    [/laub|igel|kompost|hecke/, ['halbschatten', 'schatten']],
    [/./, ['halbschatten', 'sonne']],
  ];
  // things that are drawn free-hand come smaller than from the shelf: a puddle, a heap of wood, a strip of meadow
  const KLEIN = { 'teich-frei': 0.52, 'wiese-frei': 0.8, 'hecke-frei': 0.42 };
  function maass(q) {
    const o = Object.assign({}, q.o || {}, q.ding ? { moebel: [{ d: q.ding }] } : {}),
      k = KLEIN[q.typ],
      f = k && (safe(() => GBKAT.opts(q.typ, o), {}) || {}).f;
    if (f && f.p) o.f = Object.assign({}, f, { p: f.p.map(([x, y]) => [x * k, y * k].map(v => Math.round(v * 100) / 100)) }); // prettier-ignore
    const G = safe(() => GBAU.built({ typ: q.typ, x: 0, y: 0, az: 0, o }), null),
      F = (G && G.foot) || {},
      O = (G && G.o) || {},
      P2 = (F.form && F.form.P) || (o.f && o.f.p) || null,
      weit = P2 ? 2 * Math.max(...P2.map(p => Math.hypot(p[0], p[1]))) : Math.hypot(O.w || 1, O.d || 1);
    return { o, weit: R.klemm(weit, 0.8, 9) };
  }
  // a free circle as wide as that, wet: how far from the brook
  const frei = (q, weit, licht, wet) =>
    safe(
      () =>
        GGBLUETE.platzFuer({ id: 'waldgarten-' + (q.typ || q.id), name: q.name, form: 'staude', schicht: 'kraut', licht, boden: { feuchte: ['frisch'], staunaesse: 'nein' }, hoehe_m: [0.5, 0.6], breite_m: [weit, weit + 0.1], pflanzhoehe_m: 0.2, wuchs_jahre: 1, abstand_m: weit, einzeln: true }, { wet }), // prettier-ignore
      null
    );
  function platzFuer(q) {
    if (q.szene) {
      const o = safe(() => GGSZENEN.orte(q.szene), [])[0];
      return o ? { x: o.x, y: o.y } : null;
    }
    const W = window.GPWALD && window.GPWALD.platz;
    if (q.bau || q.gilde) {
      const m = q.bau ? maass(q) : { o: null, weit: R.klemm(q.weit, 3, 12) },
        p = frei(q, m.weit, LICHT.find(l => l[0].test((q.typ || 'wiese') + ' ' + (q.ding || '')))[1], 10);
      return p && { x: p.x, y: p.y, o: m.o, grund: p.grund || '' };
    }
    // what climbs wants a wall: a hand's breadth before it, as narrow as it is tied up there
    if (q.p.schicht === 'kletter') {
      const p = safe(
        () => GGBLUETE.platzFuer(Object.assign({}, q.p, { breite_m: [0.5, 0.6], unvertraeglich: [] })),
        null
      );
      if (p) return { punkte: [[p.x, p.y]], x: p.x, y: p.y, grund: p.grund || '' };
    }
    // a small vegetable bed: in rows, a hand's breadth apart from plant to plant when they are grown
    if (q.n >= 8 && (q.p.form === 'einjaehrig' || q.p.schicht === 'wurzel')) {
      const a = Math.max(0.28, (q.p.breite_m[0] + q.p.breite_m[1]) / 2) * 0.92,
        je = Math.ceil(Math.sqrt(q.n * 1.4)),
        B2 = Array.from({ length: q.n }, (_, i) => [
          ((i % je) - (Math.min(je, q.n) - 1) / 2) * a,
          (Math.floor(i / je) - (Math.ceil(q.n / je) - 1) / 2) * a,
        ]),
        p = frei(q, 0.4 + 2 * Math.max(...B2.map(v => Math.hypot(v[0], v[1]))), ['sonne'], 7);
      if (p) return { punkte: B2.map(([x, y]) => [p.x + x, p.y + y].map(v => Math.round(v * 100) / 100)), x: p.x, y: p.y, grund: p.grund || '' }; // prettier-ignore
    }
    if (W) {
      // several of one kind: what covers the ground spreads where the ground is open; woody ones stand near each other and know of each other
      let L = [];
      const n = Math.min(24, q.n || 1),
        holz = M.isTree(q.p) || q.p.schicht === 'strauch';
      if (n > 3 && !holz && window.GPWALD.plaetze) L = safe(() => window.GPWALD.plaetze(U.ein, q.id, n), null) || [];
      for (let i = L.length; i < (L.length ? 0 : n); i++) {
        const ein = holz && i ? Object.assign({}, U.ein, { pflanzen: U.ein.pflanzen.concat(L.map((w, j) => ({ key: 'neu:' + j, id: q.id, x: w.x, y: w.y, alter: 0 }))) }) : U.ein, // prettier-ignore
          w = safe(() => W(ein, q.id, { ohne: L.map(z => [z.x, z.y]), nahe: L[0] ? [L[0].x, L[0].y] : null }), null);
        if (!w) break;
        L.push(w);
      }
      if (L.length) {
        const mitte = k => L.reduce((s, w) => s + w[k], 0) / L.length;
        return { punkte: L.map(w => [w.x, w.y]), x: mitte('x'), y: mitte('y'), grund: L[0].satz || '' };
      }
    }
    return safe(() => GGBLUETE.platzFuer(q.p), null);
  }
  function setze(was) {
    const q = sache(was),
      G = rahmen();
    if (!q) return null;
    if (!U.ein) U.ein = sammle();
    const vorher = U.D,
      W = platzFuer(q);
    if (!W) {
      toast(`Für ${q.name} ist gerade kein guter Platz frei.`, 3400);
      return null;
    }
    let nr = -1;
    const n = (W.punkte || []).length || 1,
      tu = () => {
        if (q.gilde) {
          nr = GPLAN.state.items.length;
          GPLAN.placeGuild(q.gilde, W.x, W.y);
        } else if (q.bau) nr = GBAU.add(q.typ, W.x, W.y, { o: W.o });
        else {
          W.punkte.forEach(([x, y], i) => {
            const j = GPLAN.add(q.id, x, y, i ? { quiet: true } : {});
            if (!i) nr = j;
          });
          if (n > 1) GPLAN.changed();
        }
      };
    if (q.szene) {
      // (the corner's own way to be set: it is one step of „Rückgängig“ by itself)
      const Z = GGSZENEN,
        n0 = GPLAN.state.items.length;
      Z.waehle(q.szene);
      Z.lege(W.x, W.y);
      if (!Z.setze()) return (Z.ende(), null);
      nr = GPLAN.state.items.findIndex((it, i) => i >= n0 && M.isTree(art(it.id) || {}));
      if (nr < 0) nr = n0;
    } else if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(q.name, tu);
    else tu();
    U.gesetzt = true;
    U.n.gesetzt++;
    U.offen = '';
    rechne();
    // on the first page the new one is chosen: its lines are there at once
    const key = (q.bau ? 'g:' : 'p:') + nr;
    const zuerst = U.seite === 'miteinander' && !q.bau && U.orte.has(key),
      q0 = q.bau ? 'bau' : 'pflanze';
    if (zuerst) waehle(key);
    else if (G) G.waehle(null);
    const v =
      vorher && U.D && window.GPWALD.vergleiche ? safe(() => window.GPWALD.vergleiche(vorher, U.D), null) : null;
    U.wirkt = {
      key,
      name: (n > 1 ? n + ' × ' : '') + q.name,
      satz: [traegt(q, n), v && v.teile && v.teile.length ? v.satz : ''].filter(Boolean).join(' '),
      acht: q.p ? warnung(q.id) : '',
    };
    // what has just been set has to be seen: from the side where no crown and no wall is in the way, nearer when it stands under a tree
    if (!zuerst) {
      const weit = n > 6 ? 18 : 13,
        sicht = r => {
          const q = window.GGANSICHT && safe(() => window.GGANSICHT.richtung({ art: q0, id: nr }, r), null);
          return q ? { r, az: q.az, el: q.el, frei: q.frei } : { r, az: P.az, el: 34, frei: 0.5 };
        },
        a = sicht(weit),
        b = a.frei < 0.7 ? sicht(7.5) : a,
        q = b.frei > a.frei ? b : a;
      blick(W.x, W.y, q.r, q.el, q.az);
    }
    render();
    KERN.emit('ggwald:gesetzt', { id: q.id, n, x: W.x, y: W.y });
    return Object.assign(W, { n, name: U.wirkt.name, satz: U.wirkt.satz });
  }
  function klick(e) {
    const t = e.target,
      s = t.closest('[data-setz]');
    if (s)
      return void setze({ id: s.dataset.setz, n: +s.dataset.n || 1, o: s.dataset.o ? JSON.parse(s.dataset.o) : null });
    U.wirkt = null;
    const m = t.closest('[data-mehr]');
    if (m) {
      U.offen = U.offen === m.dataset.mehr ? '' : m.dataset.mehr;
      return inhalt();
    }
    const w = t.closest('[data-wald]');
    if (w) return void (w.dataset.wald === 'zu' ? zu() : waehle(''));
    if (t.closest('[data-alle]')) {
      U.alle = !U.alle;
      return inhalt();
    }
    // the islands stand among the corners of the library
    if (t.closest('[data-insel]')) {
      const G = rahmen();
      zu();
      return void (G && G.bibliothek.zeige('ecken', new Map(GBSZENEN.GRUPPEN).get('insel')));
    }
    const mo = t.closest('[data-mon]');
    if (mo) {
      U.mon = U.mon === +mo.dataset.mon ? 0 : +mo.dataset.mon;
      return inhalt();
    }
    if (t.closest('[data-alletiere]')) {
      U.alleT = !U.alleT;
      return inhalt();
    }
    const ti = t.closest('[data-tier]');
    if (ti) {
      U.tier = U.tier === ti.dataset.tier ? '' : ti.dataset.tier;
      return inhalt();
    }
    // a storey in the section that is missing: what could stand there
    const st = t.closest('[data-s]');
    if (st) {
      const l = lueckeVon('schicht:' + st.dataset.s) || lueckeVon(st.dataset.s);
      if (!l) return;
      U.offen = l.id;
      inhalt();
      const z = U.el.querySelector(`[data-luecke="${l.id}"]`);
      return void (z && z.scrollIntoView && z.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    }
    const g = t.closest('[data-tue]');
    if (g && window.GG) return void window.GG.tue(g.dataset.tue);
    const z = t.closest('[data-zu]');
    if (z) return waehle(z.dataset.zu);
    const k = t.closest('[data-k]');
    if (k) return waehle(k.dataset.k.split('/')[0]);
    const l = t.closest('[data-keys]');
    if (l && l.dataset.keys) return waehle(l.dataset.keys.split(' ')[0]);
  }
  // ---------------- open, closed ----------------
  function zeige(seite) {
    if (seite === false) return zu();
    mache();
    if (SEITEN.includes(seite)) U.seite = seite;
    const G = rahmen();
    U.hin = !U.an0; // (only when it opens – not from tab to tab)
    U.an = U.an0 = true;
    U.wirkt = null;
    U.el.hidden = false;
    U.el.dataset.seite = '';
    lade();
    imJahr();
    render();
    if (G && G.neu) G.neu();
    return true;
  }
  function zu() {
    if (!U.an) return false;
    U.an = false;
    if (U.el) U.el.hidden = true;
    NETZ.zeig(null);
    document.body.dataset.ggwald = '';
    zeileK = '';
    // (a click on the next tab closes and opens in one breath: the garden keeps its year then)
    setTimeout(() => {
      if (!U.an) U.an0 = false;
      if (U.an || U.alter0 === null || !GPLAN.state) return;
      GPLAN.state.age = U.alter0;
      U.alter0 = null;
      safe(() => (U.gesetzt ? GPLAN.changed() : GPLAN.view3d()));
      U.gesetzt = false;
      markDirty(true);
    }, 0);
    const G = rahmen();
    if (G && G.neu) G.neu();
    return true;
  }
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gplan:daten', 'gbau:entwurf', 'phase', 'gbbild:bereit'])
    KERN.on(k, () => neu());
  KERN.on('gg:auswahl', () => {
    if (!U.an) return;
    const w = wahl();
    if (U.wirkt && w && w !== U.wirkt.key) U.wirkt = null;
    if (U.seite === 'miteinander' || U.seite === 'aufbau') render();
  });
  KERN.on('gg:modus', d => {
    if (!d || !d.on) zu();
  });
  // a page left while another year is shown must not keep it
  window.addEventListener('pagehide', () => {
    if (U.alter0 !== null && GPLAN.state) GPLAN.state.age = U.alter0;
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    SEITEN.forEach((id, i) => {
      if (GG.werkzeug)
        GG.werkzeug({
          id,
          name: GGORD.REITER[id].name,
          order: 60 + i,
          an: () => U.an && U.seite === id,
          schalte: v => (v ? zeige(id) : U.seite === id && zu()),
        });
    });
    if (GG.melde)
      GG.melde({
        id: 'ggwaldgarten',
        name: 'Waldgarten',
        platz: 'links',
        el: () => U.el,
        offen: () => U.an,
        zu,
        spricht: () => U.an && U.seite === 'miteinander',
      });
    if (GG.taste)
      GG.taste('escape', () => (U.seite === 'miteinander' && wahl() ? (waehle(''), true) : zu()), {
        wenn: () => U.an,
        fenster: 'ggwaldgarten',
      });
  });
  return {
    U,
    zeige,
    zu,
    waehle,
    setze,
    sammle,
    neu,
    jahr: n => {
      U.jahr = R.klemm(Math.round(n), 1, 20);
      const r = U.el && U.el.querySelector('input[name=jahr]');
      if (r) r.value = U.jahr;
      jahrText();
      imJahr();
      return U.jahr;
    },
    get an() {
      return U.an;
    },
    zustand: () => ({
      an: U.an,
      seite: U.seite,
      st: U.st,
      jahr: U.jahr,
      wahl: wahl(),
      paare: U.D ? (U.D.paare || []).length : 0,
      linien: NETZ.S.a ? NETZ.S.a.linien.length : 0,
      n: U.n,
    }),
  };
})();
window.GGWALD = GGWALD;
