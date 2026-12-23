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
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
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
    dat: null, // … as the reckoning keeps them
    ein: null, // what goes into the reckoning
    D: null, // what came out
    orte: new Map(), // key → { x, y, z, name, id, art }
    jahr: 5,
    mon: 0, // the month kept on „Essen“
    offen: '', // the gap that shows all it could be filled with
    stock: '', // the storey pointed at
    alter0: null, // the age the planner showed before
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
    for (let i = 0; i < 480; i++) {
      const b = GBBEST.baum(i);
      if (!b) {
        if (i >= GBBEST.N0 + 60) break;
        continue;
      }
      if (b.weg || b.fehlt || !drin(b.x, b.y)) continue;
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
  function rechne() {
    if (U.st !== 'da') return false;
    const t0 = performance.now();
    U.ein = sammle();
    U.D = U.ein ? safe(() => window.GPWALD.rechne(U.ein), null) : null;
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
    if (!o) return void G.waehle(null);
    G.waehle(o.art === 'pflanze' ? 'pflanze' : o.art === 'baum' ? 'baum' : 'bau', o.nr);
  }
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
  function sache(e) {
    if (!e) return null;
    const { id, o = null, n = 0, warum = '' } = typeof e === 'string' ? { id: e } : e,
      t = String(id || '').split(':');
    if (t[0] === 'bau') {
      const T = GBKAT.typ(t[1]),
        dg = t[2] && window.GGDATEN && window.GGDATEN.byId ? window.GGDATEN.byId.get(t[2]) : null,
        h = (o && o.hecke) || '';
      if (!T && !dg) return null;
      return {
        id,
        o,
        n: 1,
        warum,
        bau: true,
        typ: t[1],
        ding: t[2] || '',
        name: HECKE[h] || (dg ? dg.name : T.name),
        bild: (h && B.bau(t[1] + '-' + h)) || B.bau(t[2] || t[1]),
        tu: TU.find(q => q[0].test(t[1] + ' ' + h))[1],
      };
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
  const erster = t => (/^(.+?[^\d\s][.!?])\s+(?=[A-ZÄÖÜ„])/.exec(t || '') || [, t || ''])[1];
  // what fills a gap – where blossoms are missing rather a kind that is not here yet
  function fuellt(L) {
    const F = ((L && L.fuellt) || []).map(sache).filter(Boolean),
      da = new Set([...U.orte.values()].map(o => o.id));
    return /^bluete:/.test((L && L.id) || '') ? F.sort((x, y) => da.has(x.id) - da.has(y.id)) : F;
  }
  // a gap: what is missing, the first thing that fills it – „oder anderes“ shows the others and says why
  function luecke(L) {
    const F = fuellt(L),
      auf = U.offen === L.id,
      mehr = F.length > 1 ? `${F[0].name} oder ${F.length === 2 ? F[1].name : 'anderes'}` : F.length ? F[0].name : '';
    let h = `<li class="gg-wald-z fehlt${auf ? ' auf' : ''}" data-luecke="${esc(L.id)}"><span class="gg-wald-bb">${kreis(F.length ? F[0].bild : '', ' leer')}</span><p>${L.titel ? `<b>${esc(L.titel)}</b>` : ''}${esc(auf ? L.satz : erster(L.satz))}${mehr ? `<button type="button" class="gg-wald-mehr" data-mehr="${esc(L.id)}" aria-expanded="${auf}">${auf ? 'Weniger' : esc(mehr)}</button>` : ''}</p>${auf || !F.length ? '' : knopfSetzen(F[0])}</li>`;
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
      fehlt = ((D.saetze && D.saetze.fehlt) || []).slice(0, 3);
    if (gut.length)
      h += `<h5>Das läuft gut</h5><ul class="gg-wald-l">${gut.map(s => `<li class="gg-wald-z gut" data-keys="${esc((s.keys || []).join(' '))}" tabindex="0">${paarBild(s.keys)}<p>${esc(s.satz)}</p></li>`).join('')}</ul>`;
    if (fehlt.length)
      h += `<h5>Das fehlt noch</h5><ul class="gg-wald-l">${fehlt
        .map(s => {
          const L = lueckeVon(s.luecke);
          return L
            ? luecke(L)
            : `<li class="gg-wald-z fehlt" data-keys="${esc((s.keys || []).join(' '))}" tabindex="0">${paarBild(s.keys)}<p>${esc(s.satz)}</p></li>`;
        })
        .join('')}</ul>`;
    const n = R.linien(D.paare, '', 22, sorte).length;
    h += `<p class="gg-wald-tipp">${n ? 'Klick im Bild auf eine Pflanze, dann siehst du, wer ihr hilft. <i class="gut"></i> gibt etwas, <i class="schlecht"></i> nimmt etwas weg.' : 'Sobald Pflanzen beieinanderstehen, siehst du hier und im Bild, wer wem hilft.'}</p>`;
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
      .join('')}</div></div>`;
    const teil = (titel, L, klasse) =>
      L.length
        ? `<h5 class="${klasse}">${titel}</h5><ul class="gg-wald-l">${L.slice(0, 6)
            .map(p => {
              const z = p.a === k ? p.b : p.a;
              return `<li class="gg-wald-z ${klasse}" data-paar="${esc(p.a)} ${esc(p.b)} ${p.wirkung}" data-zu="${esc(z)}" tabindex="0">${kreis(bildVon(U.orte.get(z)))}<p>${esc(p.satz)}</p></li>`;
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
      h += `<p class="gg-wald-klein">${R.satt(E.tage)}${E.uebrig > 5 && E.uebrig > E.kg * 0.12 ? ` Etwa ${R.kilo(E.uebrig)} kommen auf einmal, das ist mehr, als zwei essen können.` : ''} So viel ist das von dem, was beide im Jahr brauchen:</p><div class="gg-wald-anteil">${balken('Energie', a.energie)}${balken('Eiweiß', a.eiweiss)}${balken('Vitamin C', a.vitc)}</div>`;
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
    const mehr = (E.mehr || []).slice(0, 3);
    if (mehr.length)
      h += `<h5>Das brächte am meisten</h5><ul class="gg-wald-l">${mehr
        .map(q => {
          const s = sache(q);
          return `<li class="gg-wald-z">${kreis(s ? s.bild : '')}<p>${esc(q.satz)}</p>${s ? knopfSetzen(s) : ''}</li>`;
        })
        .join('')}</ul>`;
    return (
      h +
      '<p class="gg-wald-tipp">Der grüne Rand zeigt, wie weit der Teller zwei Menschen satt macht. Was gerade reif ist, steht in <button type="button" class="gg-wald-link" data-tue="ernte">Gartenjahr: Ernte</button>.</p>'
    );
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
      kommt = T.filter(t => t.stand === 'kommt'),
      W = wuensche(T.filter(t => t.stand !== 'wohnt')).slice(0, 5);
    let h = '';
    const reihe = L =>
      `<div class="gg-wald-tiere">${L.map(t => `<figure title="${esc([t.satz, t.nuetzt ? t.name + ' ' + t.nuetzt + '.' : ''].filter(Boolean).join(' '))}">${B.tier(t.id, t.name)}<figcaption>${esc(t.name)}</figcaption></figure>`).join('')}</div>`;
    if (da.length) h += `<h5>Wohnen hier</h5>${reihe(da)}`;
    if (kommt.length) h += `<h5>Kommen nur zum Fressen</h5>${reihe(kommt)}`;
    if (!da.length && !kommt.length)
      h += '<p class="gg-wald-tipp">Noch wohnt hier kaum jemand. Fang mit etwas an, das blüht oder Schutz gibt.</p>';
    if (W.length)
      h += `<h5>Damit mehr bleiben</h5><ul class="gg-wald-l">${W.map(
        ({ satz, s, wer }) =>
          `<li class="gg-wald-z fehlt"><span class="gg-wald-bb">${kreis(s ? s.bild : '', ' leer')}</span><p>${esc(satz)}<small>${esc(R.liste(wer.slice(0, 4).map(t => t.name)))}</small></p>${s ? knopfSetzen(s) : ''}</li>`
      ).join('')}</ul>`;
    return h;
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
  function schnittDinge() {
    const D = U.D,
      q = laenge(U.ein.site),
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
    return L;
  }
  function aufbauSeite() {
    const S = U.D.schichten || [],
      von = s => (U.D.luecken || []).find(l => l.id === s.id || l.id === 'schicht:' + s.id || l.stockwerk === s.id);
    let h = SCHNITT.bild({ dinge: schnittDinge(), schichten: S, wahl: wahl() });
    // the storeys one can do something about first
    const L = S.map(s => [s, von(s)])
      .filter(([s, l]) => l || s.stand !== 'da')
      .sort((x, y) => !!y[1] - !!x[1]);
    h += L.length
      ? `<h5>Hier ist noch Platz</h5><ul class="gg-wald-l">${L.slice(0, 5)
          .map(([s, l]) =>
            l
              ? luecke(l)
              : `<li class="gg-wald-z"><span class="gg-wald-bb">${kreis('', ' leer')}</span><p><b>${esc(s.name || '')}</b>${esc(s.satz || '')}</p></li>`
          )
          .join('')}</ul>`
      : '<p class="gg-wald-tipp">Von der Krone bis zur Wurzel ist jedes Stockwerk bewohnt.</p>';
    const a = U.D.arbeit && U.D.arbeit.std_jahr > 0 && U.D.arbeit.satz;
    if (a)
      h += `<p class="gg-wald-tipp">${esc(erster(a))} <button type="button" class="gg-wald-link" data-tue="pflege">Mehr in Pflege und Technik</button></p>`;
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
    const zeigt = e => zeile(e.target.closest ? e.target.closest('[data-paar],[data-keys],[data-s]') : null);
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
    if (!U.an || U.seite !== 'miteinander' || !U.D) return NETZ.zeig(null);
    const w = wahl();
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
    const k = z ? z.dataset.paar || z.dataset.keys || 's' + (z.dataset.s || '') : '';
    if (k === zeileK) return;
    zeileK = k;
    if (z && z.dataset.s) return void (U.el.dataset.stock = z.dataset.s);
    delete U.el.dataset.stock;
    if (U.seite !== 'miteinander' || !U.D) return;
    let H = [];
    if (z && z.dataset.paar) {
      const [a, b, w] = z.dataset.paar.split(' ');
      H = NETZ.S.a
        ? NETZ.S.a.linien
            .filter(l => l.gut === (w === 'hilft') && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))
            .map(l => l.k)
        : [];
    } else if (z && z.dataset.keys) {
      const K = new Set(z.dataset.keys.split(' '));
      H = NETZ.S.a ? NETZ.S.a.linien.filter(l => K.has(l.a) && K.has(l.b)).map(l => l.k) : [];
    }
    NETZ.hell(H);
  }
  function neu(gleich) {
    if (!U.an) return;
    clearTimeout(U.neuT);
    const f = () => {
      if (!U.an) return;
      if (U.st === 'da') rechne();
      render();
    };
    if (gleich) f();
    else U.neuT = setTimeout(f, 180);
  }
  // ---------------- one click: at a good place ----------------
  function blick(x, y, r) {
    const G = rahmen();
    if (!G || P.mode !== 'orbit') return;
    const H = Math.max(1, stage.clientHeight),
      [l, re] = (window.GGFENSTER && window.GGFENSTER.frei) || [444, 12],
      px = (l + stage.clientWidth - re) / 2 - stage.clientWidth / 2,
      s = (px / H) * 2 * r * 0.414,
      a = (P.az * Math.PI) / 180;
    G.schau(x + Math.cos(a) * s, y - Math.sin(a) * s, 0.6, r, 34);
  }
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
      P2 = (F.form && F.form.P) || (o.f && o.f.p) || null,
      weit = P2 ? 2 * Math.max(...P2.map(p => Math.hypot(p[0], p[1]))) : Math.hypot(F.w || 1, F.d || 1);
    return { o, weit: R.klemm(weit, 0.8, 9) };
  }
  function platzFuer(q) {
    const W = window.GPWALD && window.GPWALD.platz;
    if (q.bau) {
      const m = maass(q),
        p = safe(
          () =>
            GGBLUETE.platzFuer({ id: 'waldgarten-' + q.typ, name: q.name, form: 'staude', schicht: 'kraut', licht: LICHT.find(l => l[0].test(q.typ))[1], boden: { feuchte: ['frisch'], staunaesse: 'nein' }, hoehe_m: [0.5, 0.6], breite_m: [m.weit, m.weit + 0.1], pflanzhoehe_m: 0.2, wuchs_jahre: 1, abstand_m: m.weit, einzeln: true }, { wet: 10 }), // prettier-ignore
          null
        );
      return p && { x: p.x, y: p.y, o: m.o, grund: p.grund || '' };
    }
    if (W) {
      // several of one kind: each at its own best place, near the first; woody ones know of each other
      const L = [],
        holz = M.isTree(q.p) || q.p.schicht === 'strauch';
      for (let i = 0; i < Math.min(24, q.n || 1); i++) {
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
        if (q.bau) nr = GBAU.add(q.typ, W.x, W.y, { o: W.o });
        else {
          W.punkte.forEach(([x, y], i) => {
            const j = GPLAN.add(q.id, x, y, i ? { quiet: true } : {});
            if (!i) nr = j;
          });
          if (n > 1) GPLAN.changed();
        }
      };
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(q.name, tu);
    else tu();
    U.gesetzt = true;
    U.n.gesetzt++;
    U.offen = '';
    rechne();
    // on the first page the new one is chosen: its lines are there at once
    const key = (q.bau ? 'g:' : 'p:') + nr;
    if (U.seite === 'miteinander' && !q.bau && U.orte.has(key)) waehle(key);
    else if (G) G.waehle(null);
    const v =
      vorher && U.D && window.GPWALD.vergleiche ? safe(() => window.GPWALD.vergleiche(vorher, U.D), null) : null;
    U.wirkt = {
      key,
      name: (n > 1 ? n + ' × ' : '') + q.name,
      satz: [traegt(q, n), v && v.teile && v.teile.length ? v.satz : ''].filter(Boolean).join(' '),
    };
    const o = U.orte.get(key);
    blick(W.x, W.y, o && o.h > 3 ? 20 : n > 6 ? 16 : 13);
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
    const mo = t.closest('[data-mon]');
    if (mo) {
      U.mon = U.mon === +mo.dataset.mon ? 0 : +mo.dataset.mon;
      return inhalt();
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
    U.an = true;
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
    zeileK = '';
    // (a click on the next tab closes and opens in one breath: the garden keeps its year then)
    setTimeout(() => {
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
