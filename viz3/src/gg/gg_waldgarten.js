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
    neuT: 0,
    frisch: '',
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
  // something to set, whatever it is: its name and picture ('bau:laubhaufen', 'bau:ding:vogeltraenke', 'apfel-topaz')
  function sache(id) {
    if (!id) return null;
    const t = String(id).split(':');
    if (t[0] === 'bau') {
      const T = GBKAT.typ(t[1]),
        dg = t[2] && window.GGDATEN && window.GGDATEN.byId ? window.GGDATEN.byId.get(t[2]) : null;
      return T || dg
        ? { id, bau: true, typ: t[1], ding: t[2] || '', name: dg ? dg.name : T.name, bild: B.bau(t[2] || t[1]) }
        : null;
    }
    const p = art(id);
    return p ? { id, p, name: p.name, bild: B.pflanze(id) } : null;
  }
  // ---------------- the pages ----------------
  const knopfSetzen = q =>
    `<button type="button" class="gg-btn acc sm" data-setz="${esc(q.id)}" title="${esc(q.name)} an einen guten Platz setzen">Setzen</button>`;
  // a gap: what is missing, the first thing that fills it – a click on the line shows the others
  function luecke(L, satz) {
    const F = (L.fuellt || []).map(f => Object.assign({ warum: f.warum }, sache(f.id))).filter(q => q.id);
    if (!F.length)
      return `<li class="gg-wald-z fehlt"><span class="gg-wald-bb">${kreis('', ' leer')}</span><p>${esc(satz || L.satz)}</p></li>`;
    const auf = U.offen === L.id && F.length > 1;
    let h = `<li class="gg-wald-z fehlt${auf ? ' auf' : ''}" data-luecke="${esc(L.id)}"><span class="gg-wald-bb">${kreis(F[0].bild, ' leer')}</span><p>${esc(satz || L.satz)}${F.length > 1 && !auf ? `<button type="button" class="gg-wald-mehr" data-mehr="${esc(L.id)}">${esc(F[0].name)} oder ${F.length === 2 ? esc(F[1].name) : 'anderes'}</button>` : `<small>${esc(F[0].name)}</small>`}</p>${auf ? '' : knopfSetzen(F[0])}</li>`;
    if (auf)
      h += `<li class="gg-wald-w"><ul>${F.slice(0, 3)
        .map(
          q =>
            `<li>${kreis(q.bild)}<div><b>${esc(q.name)}</b><small>${esc(q.warum || '')}</small></div>${knopfSetzen(q)}</li>`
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
            ? luecke(L, s.satz)
            : `<li class="gg-wald-z fehlt" data-keys="${esc((s.keys || []).join(' '))}" tabindex="0">${paarBild(s.keys)}<p>${esc(s.satz)}</p></li>`;
        })
        .join('')}</ul>`;
    const n = R.linien(D.paare).length;
    h += `<p class="gg-wald-tipp">${n ? 'Klick im Bild auf eine Pflanze, dann siehst du, wer ihr hilft. <i class="gut"></i> gibt etwas, <i class="schlecht"></i> nimmt etwas weg.' : 'Sobald Pflanzen beieinanderstehen, siehst du hier und im Bild, wer wem hilft.'}</p>`;
    return h;
  }
  // the chosen one: how it is, who helps it, whom it helps, who takes something away
  function einer(k) {
    const D = U.D,
      o = U.orte.get(k),
      J = (D.je && D.je[k]) || {},
      G = R.gruppen(D.paare, k),
      name = o.p && o.p.sorte ? `${o.name} ‚${o.p.sorte}‘` : o.name;
    let h = `<div class="gg-wald-kopf">${kreis(bildVon(o), ' gross')}<div><b>${esc(name)}</b>${(J.saetze || [])
      .slice(0, 2)
      .map(s => `<p>${esc(s)}</p>`)
      .join('')}</div></div>`;
    const teil = (titel, L, klasse) => {
      if (!L.length) return '';
      return `<h5 class="${klasse}">${titel}</h5><ul class="gg-wald-l">${L.slice(0, 6)
        .map(p => {
          const z = p.a === k ? p.b : p.a;
          return `<li class="gg-wald-z ${klasse}" data-paar="${esc(p.a)} ${esc(p.b)} ${p.wirkung}" data-zu="${esc(z)}" tabindex="0">${kreis(bildVon(U.orte.get(z)))}<p>${esc(p.satz)}${p.beleg === 'umstritten' ? '<small>Umstritten: Versuche zeigen das nicht sicher.</small>' : p.beleg === 'erfahrung' ? '<small>Erfahrung aus vielen Gärten.</small>' : ''}</p></li>`;
        })
        .join('')}</ul>`;
    };
    const t =
      teil('Hilft ihm', G.bekommt, 'gut') +
      teil('Nimmt ihm etwas weg', G.leidet, 'schlecht') +
      teil('Das gibt er weiter', G.gibt, 'gut') +
      teil('Darunter leiden andere', G.stoert, 'schlecht');
    h += t || '<p class="gg-wald-tipp">In seiner Nähe steht noch nichts, was ihm hilft oder ihn stört.</p>';
    return h + '<button type="button" class="gg-btn sm gg-wald-alle" data-wald="alle">Der ganze Garten</button>';
  }
  function essenSeite() {
    const E = U.D.essen;
    if (!E) return '<p class="gg-wald-tipp">Dazu ist noch nichts gerechnet.</p>';
    const a = E.anteil || {},
      balken = (n, v) =>
        `<div><b>${R.anteil(v)}</b><span>${n}</span><i style="--v:${Math.round(R.klemm(v || 0, 0, 1) * 1000) / 10}%"></i></div>`;
    let h = `<p class="gg-wald-satz">${R.jahre(U.jahr)} ${E.kg >= 1 ? `etwa ${R.kilo(E.kg)} im Jahr.` : 'gibt der Garten noch nichts her.'}</p>`;
    h += `<p class="gg-wald-klein">So viel ist das von dem, was zwei Menschen brauchen:</p><div class="gg-wald-anteil">${balken('Energie', a.energie)}${balken('Eiweiß', a.eiweiss)}${balken('Vitamin C', a.vitc)}</div>`;
    const jetzt = U.mon || new Date(GPLAN.gday() * 864e5).getUTCMonth() + 1;
    h += `<div class="gg-wald-teller">${(E.monate || [])
      .map((m, i) => {
        const L = R.belegt(m)
          .map(q => Object.assign({ matt: !q.frisch }, B.ernte(art(q.id))))
          .filter(q => q.bild);
        return `<button type="button" data-mon="${i + 1}" aria-pressed="${jetzt === i + 1}" title="${esc(R.monatSatz(m, i))}">${R.teller(L, { anteil: m.anteil || 0, id: 'ggwt' + i })}<span>${R.KURZ[i]}</span></button>`;
      })
      .join('')}</div>`;
    const m = (E.monate || [])[jetzt - 1];
    if (m) h += `<p class="gg-wald-monat">${esc(R.monatSatz(m, jetzt - 1))}</p>`;
    const mehr = (E.mehr || []).slice(0, 2);
    if (mehr.length)
      h += `<h5>Das brächte am meisten</h5><ul class="gg-wald-l">${mehr
        .map(q => {
          const s = sache(q.id);
          return `<li class="gg-wald-z">${kreis(s ? s.bild : '')}<p>${esc(q.satz)}</p>${s ? knopfSetzen(s) : ''}</li>`;
        })
        .join('')}</ul>`;
    return (
      h +
      '<p class="gg-wald-tipp">Der grüne Rand zeigt, wie weit der Teller zwei Menschen satt macht. Was gerade reif ist, steht in <button type="button" class="gg-wald-link" data-tue="ernte">Gartenjahr: Ernte</button>.</p>'
    );
  }
  function tiereSeite() {
    const T = U.D.tiere || [],
      da = T.filter(t => t.stand === 'wohnt'),
      kommt = T.filter(t => t.stand === 'kommt'),
      fehlt = T.filter(t => t.stand !== 'wohnt' && (t.fehlt || []).length).slice(0, 4);
    let h = '';
    const reihe = L =>
      `<div class="gg-wald-tiere">${L.map(t => `<figure title="${esc(t.satz || '')}">${B.tier(t.id, t.name)}<figcaption>${esc(t.name)}</figcaption></figure>`).join('')}</div>`;
    if (da.length) h += `<h5>Wohnen hier</h5>${reihe(da.slice(0, 12))}`;
    if (kommt.length) h += `<h5>Kommen zu Besuch</h5>${reihe(kommt.slice(0, 8))}`;
    if (!da.length && !kommt.length)
      h += '<p class="gg-wald-tipp">Noch wohnt hier kaum jemand. Fang mit etwas an, das blüht oder Schutz gibt.</p>';
    if (fehlt.length)
      h += `<h5>Denen fehlt etwas</h5><ul class="gg-wald-l">${fehlt
        .map(t => {
          const f = t.fehlt[0],
            s = sache(f.id);
          return `<li class="gg-wald-z fehlt">${B.tier(t.id, t.name)}<p>${esc(f.satz)}</p>${s ? knopfSetzen(s) : ''}</li>`;
        })
        .join('')}</ul>`;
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
      leer = S.filter(s => s.stand !== 'da');
    let h = SCHNITT.bild({ dinge: schnittDinge(), schichten: S, wahl: wahl() });
    const L = leer
      .map(s => [s, ((U.D.luecken || []).filter(l => l.stockwerk === s.id || String(l.id).endsWith(s.id)) || [])[0]])
      .filter(q => q[1] || q[0].satz);
    if (L.length)
      h += `<h5>${leer.length > 1 ? 'Diese Stockwerke' : 'Dieses Stockwerk'} hätte${leer.length > 1 ? 'n' : ''} noch Platz</h5><ul class="gg-wald-l">${L.slice(
        0,
        4
      )
        .map(([s, l]) =>
          l
            ? luecke(l, s.satz || l.satz)
            : `<li class="gg-wald-z"><span class="gg-wald-bb">${kreis('', ' leer')}</span><p>${esc(s.satz)}</p></li>`
        )
        .join('')}</ul>`;
    else h += '<p class="gg-wald-tipp">Von der Krone bis zur Wurzel ist jedes Stockwerk bewohnt.</p>';
    const b = U.D.boden && U.D.boden.satz,
      a = U.D.arbeit && U.D.arbeit.satz;
    if (b || a)
      h += `<p class="gg-wald-klein">${esc([b, a].filter(Boolean).join(' '))}${a ? ' <button type="button" class="gg-wald-link" data-tue="pflege">Mehr in Pflege</button>' : ''}</p>`;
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
    NETZ.zeig({ linien: R.linien(U.D.paare, w), orte: U.orte, wahl: w, hell: [], zeige: vomBild, klick: waehle });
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
  function platzFuer(q) {
    if (!q.bau) {
      const W = window.GPWALD && window.GPWALD.platz ? safe(() => window.GPWALD.platz(U.ein, q.id), null) : null;
      if (W) return { punkte: [[W.x, W.y]], x: W.x, y: W.y, grund: W.satz || '' };
      return safe(() => GGBLUETE.platzFuer(q.p), null);
    }
    // a thing: a free place as wide as it is, in the half shade – as the kitchen garden looks for its own (gg/gg_ernte.js)
    const T = GBKAT.typ(q.typ) || {},
      o = GBKAT.opts(q.typ, {}),
      breit = Math.max(0.8, Math.hypot(o.w || T.w || 1, o.d || T.d || 1));
    return safe(
      () =>
        GGBLUETE.platzFuer({ id: 'waldgarten-' + q.typ, name: q.name, form: 'staude', schicht: 'kraut', licht: ['halbschatten', 'sonne'], boden: { feuchte: ['frisch'], staunaesse: 'nein' }, hoehe_m: [0.5, 0.6], breite_m: [breit, breit + 0.1], pflanzhoehe_m: 0.2, wuchs_jahre: 1, abstand_m: breit, einzeln: true }), // prettier-ignore
      null
    );
  }
  function setze(id) {
    const q = sache(id),
      G = rahmen();
    if (!q) return null;
    const W = platzFuer(q);
    if (!W) {
      toast(`Für ${q.name} ist gerade kein guter Platz frei.`, 3400);
      return null;
    }
    let nr = -1;
    const tu = () => {
      if (q.bau) nr = GBAU.add(q.typ, W.x, W.y, q.ding ? { o: { moebel: [{ d: q.ding }] } } : {});
      else {
        W.punkte.forEach(([x, y], i) => {
          const j = GPLAN.add(q.id, x, y, i ? { quiet: true } : {});
          if (!i) nr = j;
        });
        if (W.punkte.length > 1) GPLAN.changed();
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
    if (U.seite === 'miteinander' && U.orte.has(key)) waehle(key);
    else if (G) G.waehle(null);
    const o = U.orte.get(key);
    blick(W.x, W.y, o && o.h > 3 ? 20 : 13);
    toast(
      `${W.punkte && W.punkte.length > 1 ? W.punkte.length + ' × ' : ''}${q.name}${W.grund ? ' – ' + W.grund.replace(/\.$/, '') : ''}.`,
      4200
    );
    render();
    KERN.emit('ggwald:gesetzt', { id, x: W.x, y: W.y });
    return W;
  }
  function klick(e) {
    const t = e.target,
      s = t.closest('[data-setz]');
    if (s) return void setze(s.dataset.setz);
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
