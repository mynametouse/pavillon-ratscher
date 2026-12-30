// ===================== v25-pflege 6: the tool „Pflege“ – how much work this garden is, and how it gets less (GGPFLEGE) =====================
// Falko, 23.12.2026: „… wie du den Garten möglichst auch so gestalten kannst, dass er sich selbst pflegt … Also wie kann das Ganze gepflegt werden, auch mit wenig
// menschlichem Aufwand.“ One tool in „Werkzeuge“, one panel in the library's place, a few quiet pages:
//   „Arbeit“       one large number, the twelve months, the five largest works; a work opened says what it comes from, ways to less of it (one click builds,
//                  one takes it back) and „Woher?“ the rates and their pages
//   „Unsere Zeit“  a slider: so much time we have – the cheapest bundle of ways that is enough, and honestly what stays
// The sums are pure (pflege/pf_aufwand.js, pf_wege.js); nothing is reckoned before the panel opens, afterwards a moment after the plan changed; ways are looked
// for in small steps, never longer than a few milliseconds at a time.
//   „Urlaub“, „Automatik“   gg/gg_pflege_seiten.js
//   GGPFLEGE.zeige(v?) · .seite(id) · .auf(id) opens a work · .tue(id) · .zurueck(id) · .stand → { R, E, L, T, ms } (tests)
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { DOORS } from '../core/geo.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
import { VSWETTER } from '../vs/vs_wetter.js';
import { PFPLAN } from '../pflege/pf_plan.js';
import { PFSPIEL } from '../pflege/pf_spiel.js';
import { PFAUF } from '../pflege/pf_aufwand.js';
import { PFWEGE } from '../pflege/pf_wege.js';
import { PFKIT } from '../pflege/pf_kit.js';
import { PFORT } from '../pflege/pf_ort.js';
import { GGPFBILD } from './gg_pflege_bild.js';
import { GGPFSEITEN } from './gg_pflege_seiten.js';
import { GGJAHREHEUTE } from './gg_jahre_heute.js';
import { GGORD } from './gg_ordnung.js';
export const GGPFLEGE = (() => {
  const KEY = SAVE.key('pav-pflege-v1', {
    owner: 'gg/gg_pflege',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && v.v === 1 && Array.isArray(v.gewohnt)),
  });
  const U = {
    an: false,
    el: null,
    seite: 'arbeit',
    R: null,
    E: null,
    K: null,
    L: null, // the ways, once they are found
    T: null, // … as a ladder, the cheapest hour first
    F: null, // what is enough for the time one has
    ziel: 2,
    gewohnt: [],
    getan: new Map(), // way → { ids, alt: the things as they were } of this visit
    arbeit: '',
    monat: -1,
    alle: false,
    t: 0,
    lauf: 0,
    html: '',
    ms: 0,
    msTeil: 0,
    V: null, // the holiday's reckoning
    mehr: new Map(), // ways asked for one by one
    N: null, // the supply's graph, asked for by the pages that need it
  };
  let G = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_pflege', e);
      return d;
    }
  };
  const BLATT =
      '<path d="M3 13C3 6.5 7 3 13.5 2.5 13.5 9.5 10 13 5.5 13 4.5 13 3.8 12.7 3.3 12.2"/><path d="M2.5 14.2C4 10.5 6.5 8 10 6"/>',
    ic = (g = 16) =>
      `<svg class="gg-ic" width="${g}" height="${g}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BLATT}</svg>`;
  // hours short: „25 Min.“, „4½ Std.“
  const std = h => {
    if (h < 0.92) return `${Math.max(5, Math.round((h * 60) / 5) * 5)} Min.`;
    if (h >= 10) return `${Math.round(h)} Std.`;
    const q = Math.round(h * 2) / 2,
      g = Math.floor(q);
    return `${g}${q > g ? '½' : ''} Std.`;
  };
  const zahl = v =>
    v >= 10
      ? String(Math.round(v))
      : String(Math.round(v * 2) / 2)
          .replace('.5', '½')
          .replace(/^0½/, '½');

  // ---------------- what stands: the draft and the garden of today ----------------
  // today's houses: the share of their walls that are painted boards, whether a gutter runs along (seen in the model; how much of it is assumed)
  const HAUS = {
    bungalow: [0.6, 1],
    holzhaus: [0.85, 1],
    washhouse: [0.85, 1],
    werkstatt: [0.35, 0],
    carport: [0.15, 1],
  };
  // several rectangles of one house touch: what is inside is no wall (a quarter less)
  function heute() {
    const Z = safe(() => GGJAHREHEUTE.zahlen(), null) || { gras: 0, obst: 0, hecke: 0, laub: 0 },
      S = GPLAN.site(),
      um = L =>
        L.reduce((s, p, i) => s + Math.hypot(L[(i + 1) % L.length][0] - p[0], L[(i + 1) % L.length][1] - p[1]), 0),
      H = Object.assign({ kante: 0, wand: 0, rinne: 0, glas: 0, glashaus: 0, moebel: 3 }, Z);
    if (!S || !S.boundary) return H;
    // the lawn as the grid sees it: without ways, houses, the bank of the brook and what is planned
    H.gras = safe(() => U.K.raster().gras, H.gras);
    H.kante = um(S.boundary) * 0.6; // (fences and hedges along the border; the brook's side is wild)
    const n = {};
    for (const b of S.buildings) n[b.key] = (n[b.key] || 0) + 1;
    for (const b of S.buildings) {
      if (!GBFORM.drin(S.boundary, ...GBFORM.mitte(b.foot))) continue;
      const u = um(b.foot) * (n[b.key] > 1 ? 0.62 : 1),
        h = HAUS[b.key];
      H.kante += u * 0.6;
      if (h) {
        H.wand += u * 2.2 * h[0];
        H.rinne += h[1] ? u * 0.3 : 0;
      }
      if (b.key === 'greenhouse') {
        H.glashaus++;
        H.glas += Math.abs(GBFORM.inhalt(b.foot)) * 0.55;
        // where a drip line would lie: along the longer side, half a metre in from the glass
        const [p, q, r] = b.foot,
          a = Math.hypot(q[0] - p[0], q[1] - p[1]),
          c = Math.hypot(r[0] - q[0], r[1] - q[1]),
          [e, f] = a >= c ? [p, q] : [q, r],
          [x, y] = GBFORM.mitte(b.foot);
        H.glasOrt = {
          x,
          y,
          az: ((Math.atan2(f[0] - e[0], f[1] - e[1]) * 180) / Math.PI + 360) % 360,
          w: Math.max(1, Math.max(a, c) - 0.6),
          d: Math.max(0.4, Math.min(a, c) - 0.6),
        };
      }
    }
    return H;
  }
  // today's fruit trees, the largest crown first
  const obstbaeume = () =>
    (GPLAN.site().trees || [])
      .filter(t => ['apple', 'cherry', 'birne', 'pflaume'].includes(t[4])) // (v27-arten: the last two)
      .sort((a, b) => b[2] - a[2])
      .map(t => [t[0], t[1]]);
  // what stands on the lawn: today's small things and the draft; ort: one goes there, short grass stays round it
  const SITZ = /^h:(tisch|bank|feuerstelle|liegestuhl|terrasse|pflanztisch|waesche)$/,
    HIN = /sitz|bank|tisch|feuer|platz|deck|matte|schaukel|grill|kueche|weg|kies|platten|tritt|steg|bruecke|tor/;
  function belegt() {
    const L = [];
    for (const d of safe(() => GBBEST.dinge(), []) || []) {
      if (d.weg || d.fehlt || !d.r) continue;
      L.push({
        P: GBFORM.welt({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [
          [-d.r.hx, -d.r.hy],
          [d.r.hx, -d.r.hy],
          [d.r.hx, d.r.hy],
          [-d.r.hx, d.r.hy],
        ]),
        rand: 0.6,
        ort: SITZ.test(d.key),
      });
    }
    for (const it of GBAU.state.items) {
      if (it.typ === 'leitung' || it.typ === 'vs-tropf') continue;
      const T = GBKAT.typ(it.typ),
        B = T && safe(() => GBAU.built(it), null);
      if (!B || !B.foot) continue;
      L.push({
        P: GBREGELN.grundriss(it, B),
        rand: 0.5,
        ort: T.kind === 'haus' || HIN.test(it.typ),
      });
    }
    return L;
  }
  const tueren = () =>
    Object.values(DOORS)
      .filter(d => d && Number.isFinite(d.hx) && (d.ph == null || d.ph <= (window.PHASE | 0)))
      .map(d => [d.hx + ((d.a && d.a[0]) || 0) * 0.4, d.hy + ((d.a && d.a[1]) || 0) * 0.4, 2]);
  function lies() {
    const h0 = GBPROJ.heute ? GBPROJ.heute() : 0,
      items = GBAU.state.items
        .filter(it => GBPROJ.standOf(it) !== 'idee' && GBKAT.typ(it.typ))
        .map(it =>
          PFKIT.eintrag(
            it,
            safe(() => GBAU.built(it), null)
          )
        ),
      plants = [];
    if (GPLAN.ready && GPLAN.state && GPLAN.data && GPLAN.data.db)
      for (const it of GPLAN.state.items || []) {
        const p = GPLAN.data.db.byId.get(it.id);
        if (p) plants.push({ p, x: it.x, y: it.y, seed: M.seedOf(it), ab: 0, alt: 0 });
      }
    return {
      items,
      plants,
      heute: heute(items),
      obst: obstbaeume(),
      wer: PFSPIEL.wer(),
      geraete: PFPLAN.team(PFSPIEL.geraete()),
      gewohnt: U.gewohnt.slice(),
      h0,
    };
  }
  function neuesK() {
    const S = GPLAN.site();
    return PFKIT.neu({
      S,
      belegt,
      orte: tueren,
      sonnig: (x, y) => !(S.trees || []).some(t => Math.hypot(t[0] - x, t[1] - y) < (t[2] || 2) + 0.5),
    });
  }
  function rechne() {
    const t0 = performance.now();
    U.K = neuesK();
    U.E = lies();
    U.R = PFAUF.rechne(U.E);
    U.L = U.T = U.F = U.V = U.N = null;
    U.mehr.clear();
    U.ms = performance.now() - t0;
    zeichne();
    // (a day of the holiday is being looked at: the garden shows it with what has changed)
    if (U.seite === 'urlaub' && U.ur.tag && !U.ur.spielt) safe(() => WEITER.zeigTag(U.ur.tag));
    suche();
    return U.R;
  }
  // work in slices: a few milliseconds, then the picture has its turn
  function haeppchen(L, fertig, lauf = ++U.lauf) {
    const teil = () => {
      if (lauf !== U.lauf || !U.an) return;
      const t0 = performance.now();
      let q;
      do {
        const t1 = performance.now();
        try {
          q = L.next();
        } catch (e) {
          console.warn('gg_pflege', e);
          q = { done: true };
        }
        U.msTeil = Math.max(U.msTeil, performance.now() - t1);
      } while (!q.done && performance.now() - t0 < 7);
      if (q.done) fertig(q.value);
      else setTimeout(teil, 0);
    };
    setTimeout(teil, 0);
  }
  // the ways to less of it, one after the other
  function suche() {
    const { E, R, K } = U;
    haeppchen(PFWEGE.suche(E, R, K), L => {
      U.L = L || [];
      zeichne();
      haeppchen(PFWEGE.leiterSchritte(E, R, K, U.L), T => {
        U.T = T || [];
        reicht();
        zeichne();
      });
    });
  }
  const reicht = () => (U.F = U.T ? safe(() => PFWEGE.fuer(U.T, U.E, U.R, U.K, U.ziel), null) : null);
  const spaeter = (ms = 160) => {
    clearTimeout(U.t);
    U.t = setTimeout(() => U.an && safe(rechne), ms);
  };

  // ---------------- the panel ----------------
  function kopfZahl(R) {
    const v = R.wocheVon,
      b = R.wocheBis,
      // what helpers and new habits take off already
      L = U.E.geraete || [],
      wer = [L.length ? 'Helfer' : '', U.gewohnt.length ? 'neuen Gewohnheiten' : ''].filter(Boolean).join(' und '),
      ohne = wer
        ? PFAUF.rechne(
            Object.assign({}, U.E, {
              geraete: [],
              gewohnt: [],
              items: U.E.items.filter(it => !L.some(e => e.id === it.id)),
            })
          ).h
        : 0;
    return (
      `<div class="gg-pf-z"><b>rund ${esc(PFAUF.wort(R.woche))}</b><span>in der Woche, Mai bis September</span>` +
      `<small>Je nach Sorgfalt ${zahl(v)} bis ${zahl(b)}. Im ganzen Jahr sind es etwa ${Math.round(R.h)} Stunden${ohne - R.h > 1 ? `, ohne eure ${wer} wären es ${Math.round(ohne)}` : ''}.</small></div>`
    );
  }
  function monate(R) {
    const top = Math.max(1, ...R.wochen),
      nun = PFPLAN.tag().m - 1; // (this month's letter stands out)
    return (
      '<div class="gg-pf-ms" role="group" aria-label="Stunden in der Woche, Monat für Monat">' +
      R.wochen
        .map(
          (v, m) =>
            `<button type="button" class="gg-pf-m${U.monat === m ? ' an' : ''}${m === nun ? ' nun' : ''}" data-monat="${m}" aria-pressed="${U.monat === m}" title="${VSWETTER.NAME[m]}: ${esc(PFAUF.wort(v))} in der Woche"><span><i style="height:${Math.max(4, (100 * v) / top).toFixed(0)}%"></i></span><em>${VSWETTER.KURZ[m][0]}</em></button>`
        )
        .join('') +
      '</div>'
    );
  }
  function monatsZeile(R) {
    const m = U.monat;
    if (m < 0) return '';
    const L = R.A.map(q => ({ n: q.name, h: q.mon[m] }))
      .filter(q => q.h > 0.08)
      .sort((a, b) => b.h - a.h);
    return `<div class="gg-pf-mz"><b>${VSWETTER.NAME[m]}: ${esc(PFAUF.wort(R.wochen[m]))} in der Woche</b><ul>${L.slice(
      0,
      5
    )
      .map(q => `<li><span>${esc(q.n)}</span><i>${std(q.h)}</i></li>`)
      .join(
        ''
      )}</ul>${L.length > 5 ? `<small>und ${L.length - 5} kleinere, zusammen ${std(L.slice(5).reduce((s, q) => s + q.h, 0))}</small>` : ''}</div>`;
  }
  function arbeit(q, top) {
    const auf = U.arbeit === q.id;
    return (
      `<li class="${auf ? 'auf' : ''}"><button type="button" class="gg-pf-k" data-arbeit="${q.id}" aria-expanded="${auf}"><b>${esc(q.name)}</b><i>${std(q.h)}</i><span><u style="width:${Math.max(2, (100 * q.h) / top).toFixed(0)}%"></u></span></button>` +
      (auf ? arbeitAuf(q) : '') +
      '</li>'
    );
  }
  function arbeitAuf(q) {
    const T = q.teile.slice(0, 5),
      rest = q.teile.length - T.length;
    return (
      `<div class="gg-pf-d">` +
      wegeHtml(q) +
      `<ul class="gg-pf-t2">${T.map(
        t =>
          `<li${t.id ? ` data-ding="${t.id}" role="button" tabindex="0"` : ''}><span>${esc(t.was)}${t.m2 ? `, rund ${PFAUF.zahl(Math.round(t.m2 / 10) * 10 || t.m2)} m²` : ''}</span><i>${std(t.h)}</i></li>`
      ).join('')}${rest > 0 ? `<li class="mehr">und ${rest} weitere</li>` : ''}</ul>` +
      `<details class="gg-pf-w"><summary>Woher?</summary><p>${esc(q.woher[0])}</p><p>${q.woher[1] ? 'Quelle: ' + esc(q.woher[1]) + '.' : 'Angenommen, keine Quelle.'} Für diesen Garten ${std(q.von)} bis ${std(q.bis)} im Jahr${q.ohne ? `, ohne die Helfer wären es ${std(q.ohne)}` : ''}.</p></details></div>`
    );
  }
  // ---------------- less of it ----------------
  const ART = {
      natur: [
        'Natur macht mit',
        '<path d="M8 14V7.5M8 9C5 9 3.5 7.5 3.5 4.5 6.5 4.5 8 6 8 9zM8 11c2.5 0 4-1.3 4.2-4C9.6 7 8 8.3 8 11z"/>',
      ],
      klein: [
        'Kluge Kleinigkeit',
        '<path d="M6 13h4M6.5 11.2c0-1.2-2.3-2-2.3-4.5a3.8 3.8 0 0 1 7.6 0c0 2.5-2.3 3.3-2.3 4.5z"/>',
      ],
      technik: ['Automatik', '<path d="M9 1.8 3.8 9h3.6l-.8 5.2 5.6-7.4H8.5z"/>'],
    },
    zeichen = a =>
      `<svg class="gg-pf-i" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${ART[a][0]}"><title>${ART[a][0]}</title>${ART[a][1]}</svg>`,
    euro = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.'),
    preisWort = ([a, b]) =>
      b < 1 ? 'kostet nichts' : a < 1 ? `bis ${euro(b)} €` : a === b ? `${euro(a)} €` : `${euro(a)} bis ${euro(b)} €`;
  const getan = w => {
    const g = U.getan.get(w);
    if (!g) return null;
    const da = id => GBAU.state.items.find(q => q.id === id);
    // (an option that was set: is it still? – „Rückgängig“ may have put it back)
    if (g.setz && g.setz.length)
      return g.setz.some(q => da(q.id) && GBKAT.opts(da(q.id).typ, da(q.id).o || {})[q.k] === q.v) ? g : null;
    return g.ids.some(da) ? g : null;
  };
  function weg(w) {
    const g = getan(w.id),
      s = g ? safe(() => WEITER.schaubar(g.ids), 0) : 0;
    if (w.an || g)
      return `<li class="an"><p>${zeichen(w.art)}<b>${esc(w.name)}</b></p><div class="gg-pf-r"><span>${w.tun && w.tun.gewohnt && !g ? 'So macht ihr es.' : 'Steht im Entwurf.'}</span>${s ? WEITER.schauKnopf(s) : ''}<button type="button" class="gg-btn sm" data-zurueck="${esc(w.id)}">Rückgängig</button></div></li>`;
    const mehr = [
      preisWort(w.preis),
      w.wh ? `${w.wh} Wh Strom am Tag` : '',
      w.liter ? `${w.liter} l Wasser am Tag` : '',
    ].filter(Boolean);
    return (
      `<li><p>${zeichen(w.art)}<b>${esc(w.name)}</b><i>−${std(w.h)}</i></p><p class="s">${esc(w.satz)}</p>` +
      (w.braucht ? `<p class="b">${esc(w.braucht)}</p>` : '') +
      `<div class="gg-pf-r"><span>${esc(mehr.join(' · '))}${w.stand === 'versuch' ? ' · Versuch' : w.stand === 'selbst bauen' ? ' · selbst bauen' : ''}</span><button type="button" class="gg-btn sm" data-weg="${esc(w.id)}">${w.tun.gewohnt && !w.tun.dazu && !w.tun.setz ? 'So machen wir es' : 'Einbauen'}</button></div></li>`
    );
  }
  function wegeHtml(q) {
    if (!U.L) return '<p class="gg-leise">Ich suche Wege zu weniger Arbeit …</p>';
    const L = U.L.filter(w => w.zu === q.id || w.auch.includes(q.id)),
      // what was set on this visit and is no longer offered: it can still be taken back here
      G = [...U.getan]
        .filter(([id, g]) => (g.zu === q.id || g.auch.includes(q.id)) && getan(id) && !L.some(w => w.id === id))
        .map(([id, g]) => ({ id, name: g.name, art: g.art, an: true }));
    if (!L.length && !G.length) return '';
    return `<h6>So wird es weniger</h6><ul class="gg-pf-wege">${L.slice(0, 5).concat(G).map(weg).join('')}</ul>`;
  }
  // what the garden still asks for, season by season
  const ZEITEN = [
    ['Frühling', [2, 3, 4]],
    ['Sommer', [5, 6, 7]],
    ['Herbst', [8, 9, 10]],
    ['Winter', [11, 0, 1]],
  ];
  function jahreszeiten(R) {
    const L = ZEITEN.map(([name, M]) => {
      const in3 = V => M.reduce((q, m) => q + V[m], 0),
        A = R.A.map(a => [a.name, in3(a.mon)])
          .filter(a => a[1] > 0.3)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(a => a[0]);
      return `<li><b>${name}</b><span>${esc(A.join(', ') || 'Ruhe')}</span><i>${std(in3(R.mon) / 13)}</i></li>`;
    });
    return `<section class="gg-pf-s"><h5 class="gg-mono">Was dann noch zu tun ist<i>in der Woche</i></h5><ul class="gg-pf-jz">${L.join('')}</ul></section><button type="button" class="gg-btn gg-pf-weiter" data-seite="urlaub">Und wenn ihr wegfahrt?</button>`;
  }
  // „Unsere Zeit“: the cheapest bundle that is enough for the time one has
  function zeitHtml() {
    const R = U.R,
      F = U.F,
      z = U.ziel;
    let h =
      `<div class="gg-pf-z"><b data-zielwort>${esc(PFAUF.wort(z))}</b><span>in der Woche haben wir für den Garten</span></div>` +
      `<div class="gg-pf-regler"><input type="range" min="0.5" max="8" step="0.5" value="${z}" data-ziel aria-label="Stunden in der Woche"><span>½</span><span>8 Stunden</span></div>`;
    h += `<div data-reicht>${F ? reichtHtml(R, F, z) : '<p class="gg-leise">Ich rechne die Wege durch …</p>'}</div>`;
    return h + schonHtml();
  }
  // what has been taken over so far, to take back
  function schonHtml() {
    const M = new Map((U.L || []).filter(w => w.an).map(w => [w.id, w]));
    for (const [id, g] of U.getan) if (getan(id)) M.set(id, g);
    if (!M.size) return '';
    return `<section class="gg-pf-s"><h6>Das macht ihr schon</h6><ul class="gg-pf-bund">${[...M]
      .map(
        ([id, w]) =>
          `<li>${zeichen(w.art)}<span>${esc(w.name)}</span><button type="button" class="gg-btn sm" data-zurueck="${esc(id)}">Rückgängig</button></li>`
      )
      .join('')}</ul></section>`;
  }
  function reichtHtml(R, F, z) {
    const bleibt = Z =>
      Z.A.slice()
        .map(q => ({ n: q.name, h: q.mon.slice(4, 9).reduce((s, v) => s + v, 0) }))
        .sort((a, b) => b.h - a.h)
        .slice(0, 3)
        .map(q => q.n);
    if (R.woche <= z + 0.02)
      return (
        `<p class="gg-note ok"><span>Das reicht schon. Der Garten braucht rund ${esc(PFAUF.wort(R.woche))}${z - R.woche > 0.6 ? `, es bleiben ${esc(PFAUF.wort(z - R.woche))} für die Hängematte` : ''}.</span></p>` +
        jahreszeiten(R)
      );
    const W = F.L,
      stark = W.length;
    let h = F.reicht
      ? `<p class="gg-pf-satz">Heute sind es rund ${esc(PFAUF.wort(R.woche))}. ${stark === 1 ? 'Eine Änderung reicht' : `${ZAHL[stark] || stark} Änderungen reichen`}, günstiger geht es nicht:</p>`
      : `<p class="gg-pf-satz">Weiter als auf ${esc(PFAUF.wort(F.woche))} kommt ihr nicht, auch nicht mit allem, was hilft:</p>`;
    h += `<ul class="gg-pf-bund">${W.map(w => `<li>${zeichen(w.art)}<span>${esc(w.name)}</span><i>${esc(preisWort(w.preis))}</i></li>`).join('')}</ul>`;
    h += `<div class="gg-pf-r"><b>${esc(preisWort(F.preis))}</b><button type="button" class="gg-btn acc" data-pf="buendel">Alles übernehmen</button></div>`;
    h += `<p class="gg-pf-satz gg-leise">Was bleibt: ${esc(bleibt(F.R || R).join(', '))}. ${F.reicht ? 'Zusammen' : 'Das sind'} rund ${esc(PFAUF.wort(F.woche))} in der Woche.</p>`;
    return h;
  }
  const ZAHL = ['', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht'];
  // ---------------- a click builds, a click takes back ----------------
  const merke = () => SAVE.set(KEY, { v: 1, gewohnt: U.gewohnt.slice(), ziel: U.ziel });
  // one way into the draft: one step of „Rückgängig“ → the ids of what is new
  function tueEins(w) {
    const O = w.tun;
    let ids = [];
    const alt = (O.weg || [])
      .map(id => GBAU.state.items.find(q => q.id === id))
      .filter(Boolean)
      .map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: JSON.parse(JSON.stringify(it.o || {})) }));
    if (O.ruf) {
      ids = (window.GGVS && window.GGVS.einbauen(O.ruf)) || [];
      // (the one the numbers were reckoned for: a large lawn needs the one that finds its own way)
      for (const s of O.schein || []) {
        const it = GBAU.state.items.find(q => ids.includes(q.id) && q.typ === s.typ);
        for (const [k, v] of Object.entries((it && s.o) || {}))
          if (GBKAT.opts(it.typ, it.o || {})[k] !== v) GBAU.setOpt(it.id, k, v);
      }
    } else if (O.dazu && O.dazu.length)
      ids = GBAU.ersetze(
        O.weg || [],
        O.dazu.map(d => ({ typ: d.typ, x: d.x, y: d.y, az: d.az, o: d.o || {} }))
      );
    // an option of something that stands
    const setz = (O.setz || [])
      .map(q => {
        const it = GBAU.state.items.find(e => e.id === q.id);
        return (
          it && { id: q.id, k: q.k, v: q.v, alt: GBKAT.opts(it.typ, it.o || {})[q.k], ok: GBAU.setOpt(q.id, q.k, q.v) }
        );
      })
      .filter(q => q && q.ok);
    if (setz.length) ids = ids.concat(setz.map(q => q.id));
    if (ids.length && !O.ruf) ids = ids.concat(safe(() => anschliessen(ids), []));
    if (O.gewohnt) gewohnheit(O.gewohnt, true);
    if (ids.length)
      U.getan.set(w.id, { ids, alt, setz, name: w.name, art: w.art, zu: w.zu, auch: w.auch, gewohnt: O.gewohnt });
    return ids;
  }
  // what a new device asks for reaches it, if something gives it: water from the pump or the tank, power from the store, the station or the house
  // (drip lines hang on the clock's hose; the mower brings its own lines, GGVS.einbauen)
  const GIBT = {
    kalt: ['druck', 'pumpe', 'regen', 'tank'],
    ac230: ['speicher', 'station', 'zentrale', 'haus'],
    dc12: ['station', 'zentrale', 'speicher', 'haus'],
    dc48: ['station', 'zentrale', 'speicher', 'haus'],
  };
  function anschliessen(ids) {
    const GV = window.GGVS,
      neu = [];
    if (!GV || !GV.verbinde || !GV.graph) return neu;
    for (const id of ids) {
      const it = GBAU.state.items.find(q => q.id === id);
      if (!it || it.typ === 'leitung' || it.typ === 'vs-tropf') continue;
      const k = GV.graph().knoten.get(id);
      if (!k || !k.anschl) continue;
      let strom = false;
      for (const a of k.anschl.filter(q => q.ein && GIBT[q.netz])) {
        const N = GV.graph(),
          da = N.kanten.some(
            e => (e.von && e.von[0] === id && e.von[1] === a.id) || (e.nach && e.nach[0] === id && e.nach[1] === a.id)
          );
        if (da || (a.netz !== 'kalt' && strom)) continue;
        const gibt = q =>
            q.id !== id &&
            ((q.haus && a.netz !== 'kalt' && N.wohnen && q.id === N.wohnen.id) ||
              (!q.haus && !(q.w && q.w.hand) && (q.anschl || []).some(s => s.netz === a.netz && !s.ein))),
          vom = GIBT[a.netz]
            .map(art => [...N.knoten.values()].find(q => (art === 'haus' ? q.haus : q.art === art) && gibt(q)))
            .find(Boolean);
        // today's garden pump has no connection in the graph: the line starts at the house beside it, as the supply does it
        let z = vom;
        if (!z && a.netz === 'kalt') {
          const P = [...N.knoten.values()].find(q => q.heute && q.art === 'pumpe' && !(q.w && q.w.hand)),
            weit = h => Math.hypot(h.p[0] - P.p[0], h.p[1] - P.p[1]);
          if (P) z = N.knoten.get(P.im) || N.haus.slice().sort((x, y) => weit(x) - weit(y))[0];
        }
        if (!z) continue;
        const l = GV.verbinde(id, a.id, z.id);
        if (l) {
          neu.push(l);
          if (a.netz !== 'kalt') strom = true;
        }
      }
    }
    if (neu.length) GBAU.select(0);
    return neu;
  }
  // the pressure a tap needs that opens by itself: a small station beside the pump's house, the tap on its outlet
  function druckstation(id) {
    const GV = window.GGVS,
      N = GV.graph(),
      k = N.knoten.get(id),
      P = [...N.knoten.values()].find(q => q.art === 'pumpe' && !(q.w && q.w.hand)),
      von = (P || k).p,
      e = PFORT.ecke(U.K.raster(), 1, 0.8, { nah: von });
    if (!k || !e) return [];
    const alt = GBAU.state.items
        .filter(
          q => q.typ === 'leitung' && q.o && q.o.netz === 'kalt' && [q.o.von, q.o.nach].some(s => s && s[0] === id)
        )
        .map(q => q.id),
      ids = GBAU.ersetze(alt, [{ typ: 'vs-druck', x: e.x, y: e.y, az: e.az, o: {} }]);
    if (!ids.length) return [];
    const neu = ids.concat(anschliessen(ids)),
      a = (k.anschl || []).find(q => q.ein && q.netz === 'kalt'),
      l = a && GV.verbinde(id, a.id, ids[0]);
    GBAU.select(0);
    return l ? neu.concat(l) : neu;
  }
  // „Leitung legen“, „Druckstation dazu“ on the page „Automatik“
  function fix(was, id) {
    const ids = einSchritt(was === 'druck' ? 'Druckstation' : 'Leitung legen', () =>
      was === 'druck' ? druckstation(id) : anschliessen([id])
    );
    if (!ids || !ids.length) toast('Hier ist kein Platz dafür. „Versorgung“ in „Werkzeuge“ hilft weiter.', 3000);
    else if (was === 'druck') zeigDinge(ids);
    rechne();
    return ids || [];
  }
  // a habit is no thing of the draft, but one step of „Rückgängig“ all the same
  function gewohnheit(g, an) {
    const setz = v => {
      U.gewohnt = U.gewohnt.filter(q => q !== g).concat(v ? [g] : []);
      merke();
      if (U.an) spaeter(20);
    };
    if (U.gewohnt.includes(g) === an) return;
    setz(an);
    if (G && G.verlauf) G.verlauf.schritt({ name: 'Pflege', zurueck: () => setz(!an), vor: () => setz(an) });
  }
  // everything fn changes is one step
  const einSchritt = (name, fn) => {
    let r;
    if (G && G.verlauf) G.verlauf.gruppe(name, () => (r = fn()));
    else r = fn();
    return r;
  };
  // (the holiday test also asks for one that saves hardly any hours and therefore stands in no list)
  function findeWeg(id, spaet) {
    const w = (U.L || []).find(q => q.id === id);
    if (w || !U.K || !U.R) return w || null;
    if (!U.mehr.has(id)) {
      const K = U.K,
        such = () => U.mehr.set(id, safe(() => PFWEGE.eins(id, U.E, U.R, U.K, true), null) || null);
      if (!spaet) such();
      // (its price is a model built once: that waits until the page is there)
      else if (U.L)
        setTimeout(() => {
          if (!U.an || U.K !== K || U.mehr.has(id)) return;
          such();
          zeichne();
        }, 60);
    }
    return U.mehr.get(id) || null;
  }
  function tue(id) {
    const w = findeWeg(id);
    if (!w || w.an) return [];
    const ids = einSchritt(w.name, () => tueEins(w)) || [];
    merke();
    const spart = w.h >= 0.4 ? `, das spart ${std(w.h)} im Jahr` : '';
    toast(
      ids.length
        ? `„${w.name}“ steht im Entwurf${spart}. „Rückgängig“ nimmt es wieder weg.`
        : `„${w.name}“${spart || ' ist notiert'}.`,
      3400
    );
    // (a habit alone moves nothing, the camera neither)
    if (ids.length) zeigDinge(ids);
    rechne();
    return ids;
  }
  // the whole bundle: every way as it stands in the ladder, so that later ones see what earlier ones changed
  function buendel() {
    const F = U.F;
    if (!F || !F.L.length) return 0;
    let n = 0;
    const L = F.L.map(w => w.id),
      neu = [],
      woche = F.woche;
    einSchritt('Weniger Arbeit', () => {
      for (const id of L) {
        // (reckoned anew: an id a way wants to change may have been replaced by the one before)
        U.E = lies();
        const R = PFAUF.rechne(U.E),
          w = PFWEGE.eins(id, U.E, R, U.K);
        if (!w) continue;
        neu.push(...tueEins(w));
        U.K = neuesK();
        n++;
      }
    });
    merke();
    toast(
      `${n} ${n === 1 ? 'Änderung' : 'Änderungen'} übernommen. Der Garten braucht jetzt rund ${PFAUF.wort(woche)} in der Woche.`,
      3600
    );
    zeigDinge(neu);
    rechne();
    return n;
  }
  function zurueck(id) {
    const g = getan(id);
    einSchritt('Zurücknehmen', () => {
      if (g) {
        const bleibt = new Set((g.setz || []).map(q => q.id));
        for (const q of g.setz || []) GBAU.setOpt(q.id, q.k, q.alt);
        const weg = g.ids.filter(i => !bleibt.has(i) && GBAU.state.items.some(q => q.id === i));
        if (weg.length || g.alt.length) GBAU.ersetze(weg, g.alt);
        U.getan.delete(id);
        if (g.gewohnt) gewohnheit(g.gewohnt, false);
      } else gewohnheit(id, false);
    });
    rechne();
    return true;
  }
  // where to look at a place from. The camera stands in the garden, as low as it can with a free line to as much of the place as possible. Branches reach
  // farther and lower than the list of trees says, and along the border grow bushes no list knows (taken as three metres high, two and a half deep): P points of it [[x, y]], r metres away, id: the thing itself (it does not stand in its own light)
  function blickAuf(P, r, id = 0) {
    const A = window.GGANSICHT;
    if (!A || !A.hindernisse || !P.length) return null;
    const R = A.rein,
      S = GPLAN.site(),
      H0 = A.hindernisse(id ? { art: 'bau', id } : null),
      H = {
        koerper: H0.koerper,
        kronen: H0.kronen.map(k => ({ x: k.x, y: k.y, z: k.z - k.rv * 0.3, rh: k.rh * 1.2, rv: k.rv * 1.3 })),
      },
      x = P.reduce((s, p) => s + p[0], 0) / P.length,
      y = P.reduce((s, p) => s + p[1], 0) / P.length,
      z = A.boden(x, y) + 0.5,
      W = stage.clientWidth || 1280,
      links = U.an && U.el ? U.el.offsetLeft + U.el.offsetWidth : 0,
      // (farther when a window covers a part of the picture, as the view itself does it)
      weg = r * Math.max(1, Math.min(1.7, W / Math.max(200, W - links))),
      Q = P.map(p => [p[0], p[1], A.boden(p[0], p[1]) + 0.35]),
      RAD = Math.PI / 180,
      // a point of a sight line low above the ground, close to the border
      busch = (c, q) => {
        for (let t = 0.1; t < 1; t += 0.1) {
          const a = q[0] + (c[0] - q[0]) * t,
            b = q[1] + (c[1] - q[1]) * t,
            h = q[2] + (c[2] - q[2]) * t - A.boden(a, b);
          if (h > 3) return false;
          // (the place itself is clear, two metres round it)
          if (Math.hypot(a - q[0], b - q[1]) < 2) continue;
          if (R.polyAbstand(a, b, S.boundary) < 2.5 || !R.inPoly(a, b, S.boundary)) return true;
        }
        return false;
      };
    let best = null;
    for (const el of [24, 34, 46, 60])
      for (let az = 0; az < 360; az += 18) {
        const c = [
          x + Math.sin(az * RAD) * Math.cos(el * RAD) * weg,
          y + Math.cos(az * RAD) * Math.cos(el * RAD) * weg,
          z + Math.sin(el * RAD) * weg,
        ];
        if (c[2] < A.boden(c[0], c[1]) + 1.2) continue;
        if (H.koerper.some(b => c[2] < b.z1 + 0.6 && R.inPoly(c[0], c[1], b.poly))) continue;
        // (not among the leaves either)
        if (
          H.kronen.some(
            k => ((c[0] - k.x) ** 2 + (c[1] - k.y) ** 2) / (k.rh + 1.2) ** 2 + ((c[2] - k.z) / (k.rv + 1.2)) ** 2 < 1
          )
        )
          continue;
        const frei = Q.filter(
          q =>
            !busch(c, q) && !H.kronen.some(k => R.durchKrone(c, q, k)) && !H.koerper.some(b => R.durchKoerper(c, q, b))
        ).length;
        // (all else being equal from the side one always looks from: there the sun is behind one)
        const quer = Math.abs(((az - (window.SITE.seite ?? R.AZ_GANZ) + 540) % 360) - 180) / 180,
          wert = frei / Q.length + (R.inPoly(c[0], c[1], S.boundary) ? 0.45 : 0) - (el - 24) * 0.008 - quer * 0.12;
        if (!best || wert > best.wert + 1e-9) best = { az, el, wert, frei: frei / Q.length };
      }
    return best && { x, y, h: 1, frei: best.frei, fest: { tgt: [x, y, z], r: weg, az: best.az, el: best.el } };
  }
  // the camera goes where something has changed, in the middle of the picture beside the window: a thing or a few close together from near, a piece of
  // ground from a little farther (a meadow in several pieces: the largest), things all over the garden the way one always looks at it. What is planted
  // grows in before one's eyes
  function zeigDinge(ids, neu = true) {
    if (!G || !G.on || !window.GGANSICHT || G.ansichtNow() === 'fuss') return;
    const L = (ids || [])
        .map(i => GBAU.state.items.find(q => q.id === i))
        .filter(q => q && q.typ !== 'leitung')
        .map(q => ({ q, B: safe(() => GBAU.built(q), null) }))
        .filter(e => e.B && e.B.foot)
        .map(e => Object.assign(e, { gr: 2 * Math.max(e.B.foot.hx || 1, e.B.foot.hy || 1) })),
      ganz = () => safe(() => G.ansicht('vogel', { fokus: null, ganz: true }));
    if (G.ansichtNow() === 'vogel') {
      const x = L.reduce((s, e) => s + e.q.x, 0) / (L.length || 1),
        y = L.reduce((s, e) => s + e.q.y, 0) / (L.length || 1),
        weit = Math.max(0, ...L.map(e => Math.hypot(e.q.x - x, e.q.y - y) + e.gr / 2)),
        gross = L.slice().sort((a, b) => b.gr - a.gr)[0],
        boden = gross && gross.gr >= 5 && /^(wiese|beet|hecke|rasen|stauden|gemuese)/.test(gross.q.typ),
        nah = L.length && weit < 7 ? L : boden ? [gross] : [];
      // (points all over them: corners or outline, no more than a dozen each)
      const P = nah.flatMap(e => {
          const F = safe(() => GBREGELN.grundriss(e.q, e.B), []) || [],
            n = Math.max(1, Math.ceil(F.length / 12));
          return F.filter((p, i) => i % n === 0).concat([[e.q.x, e.q.y]]);
        }),
        gr = nah === L ? 2 * weit : gross ? gross.gr : 0,
        F = P.length
          ? safe(
              () =>
                blickAuf(
                  P,
                  gr < 5 ? Math.max(5.5, gr * 2.2) : Math.min(22, 0.6 * gr + 6),
                  nah.length === 1 ? nah[0].q.id : 0
                ),
              null
            )
          : null;
      if (F) safe(() => G.ansicht('vogel', { fokus: F }));
      else ganz();
    }
    if (neu) safe(() => GGPFBILD.wachse(L.map(e => e.q.id)));
  }
  // … or to one point of the garden: where something is by now that has left its place
  function zeigOrt(p) {
    if (!G || !G.on || !window.GGANSICHT || G.ansichtNow() !== 'vogel') return;
    const F = safe(() => blickAuf([p], 7), null);
    if (F) safe(() => G.ansicht('vogel', { fokus: F }));
  }
  // ---------------- the pages ----------------
  const SEITEN = [
    ['arbeit', 'Arbeit'],
    ['zeit', 'Unsere Zeit'],
    ['urlaub', 'Urlaub'],
    ['automatik', 'Automatik'],
  ];
  function arbeitHtml() {
    const R = U.R,
      top = R.A.length ? R.A[0].h : 1,
      n = U.alle ? R.A.length : 5,
      klein = R.A.slice(5);
    if (!R.A.length) return '<p class="gg-leise">Hier gibt es noch nichts zu pflegen.</p>';
    return (
      kopfZahl(R) +
      monate(R) +
      monatsZeile(R) +
      `<section class="gg-pf-s"><h5 class="gg-mono">Das macht die meiste Arbeit <i>im Jahr</i></h5><ul class="gg-pf-a">${R.A.slice(
        0,
        n
      )
        .map(q => arbeit(q, top))
        .join('')}</ul>` +
      (klein.length
        ? `<button type="button" class="gg-pf-mehr" data-pf="alle" aria-expanded="${U.alle}">${U.alle ? 'Nur die fünf größten' : `${klein.length} kleinere, zusammen ${std(klein.reduce((s, q) => s + q.h, 0))}`}</button>`
        : '') +
      '</section>' +
      (R.erst > 1.5
        ? `<p class="gg-note"><span>Im ersten Sommer kommen etwa ${Math.round(R.erst)} Stunden Gießen dazu, bis alles angewachsen ist.</span></p>`
        : '')
    );
  }
  const WEITER = GGPFSEITEN.neu({
    U,
    esc,
    std,
    zeichen,
    preisWort,
    weg,
    getan,
    fix,
    finde: findeWeg,
    blickAuf,
    zeig: ids => zeigDinge(ids, false),
    zeigOrt,
    druckPreis: () => Math.round((PFKIT.preis('vs-druck', {}) + 90) / 10) * 10,
    neu: () => {
      U.html = '';
      zeichne();
    },
  });
  const SEITE = { arbeit: arbeitHtml, zeit: zeitHtml, urlaub: WEITER.urlaub, automatik: WEITER.automatik };
  function html() {
    if (!U.R) return '<p class="gg-leise">Ich sehe mir den Garten an …</p>';
    return (SEITE[U.seite] || arbeitHtml)();
  }
  function zeichne() {
    if (!U.an || !U.el) return;
    const b = U.el.querySelector('.gg-pf-b'),
      h = safe(html, U.html);
    if (h === U.html) return;
    const s = b.scrollTop,
      offen = [...b.querySelectorAll('details[open]>summary')].map(q => q.textContent),
      // (whoever goes through it with the keyboard stays where he is)
      akt = document.activeElement,
      wo =
        akt && b.contains(akt)
          ? [...akt.attributes]
              .filter(q => q.name.startsWith('data-'))
              .map(q => `[${q.name}="${CSS.escape(q.value)}"]`)
              .join('')
          : '';
    U.html = h;
    b.innerHTML = h;
    b.scrollTop = s;
    for (const q of b.querySelectorAll('details>summary')) if (offen.includes(q.textContent)) q.parentNode.open = true;
    const da = wo && b.querySelector(wo);
    if (da) da.focus({ preventScroll: true });
  }
  function seite(id) {
    if (!SEITE[id]) return U.seite;
    if (id !== U.seite) WEITER.aus();
    U.seite = id;
    for (const b of U.el ? U.el.querySelectorAll('.gg-pf-n [data-seite]') : [])
      b.setAttribute('aria-selected', String(b.dataset.seite === id));
    U.html = '';
    zeichne();
    if (U.el) U.el.querySelector('.gg-pf-b').scrollTop = 0;
    return id;
  }
  function klick(e) {
    const t = e.target,
      hat = k => t.closest(`[data-${k}]`);
    let b;
    if ((b = hat('seite'))) return void seite(b.dataset.seite);
    if ((b = hat('pf'))) {
      if (b.dataset.pf === 'zu') return void zeige(false);
      if (b.dataset.pf === 'buendel') return void safe(buendel);
      if (b.dataset.pf === 'spiel') return void safe(() => WEITER.spiele());
      if (b.dataset.pf === 'alle') U.alle = !U.alle;
      return zeichne();
    }
    if (WEITER.klick(hat)) return;
    if ((b = hat('weg'))) return void safe(() => tue(b.dataset.weg));
    if ((b = hat('zurueck'))) return void safe(() => zurueck(b.dataset.zurueck));
    if ((b = hat('monat'))) {
      U.monat = U.monat === +b.dataset.monat ? -1 : +b.dataset.monat;
      return zeichne();
    }
    if ((b = hat('ding'))) {
      const id = +b.dataset.ding;
      if (GBAU.state.items.some(q => q.id === id)) GBAU.select(id);
      return;
    }
    if ((b = hat('arbeit'))) {
      U.arbeit = U.arbeit === b.dataset.arbeit ? '' : b.dataset.arbeit;
      zeichne();
      const li = U.arbeit && U.el.querySelector('.gg-pf-a li.auf');
      if (li) li.scrollIntoView({ block: 'nearest' });
    }
  }
  // the slider in the hand: the words follow, the slider stays the same element
  function eingabe(e) {
    const t = e.target;
    if (t.dataset && t.dataset.tag !== undefined) return void safe(() => WEITER.tag(+t.value));
    if (!t.dataset || t.dataset.ziel === undefined) return;
    U.ziel = Math.max(0.5, Math.min(8, +t.value || 2));
    const w = U.el.querySelector('[data-zielwort]'),
      r = U.el.querySelector('[data-reicht]');
    if (w) w.textContent = PFAUF.wort(U.ziel);
    reicht();
    if (r && U.F) r.innerHTML = reichtHtml(U.R, U.F, U.ziel);
    if (e.type === 'change') {
      merke();
      U.html = '';
      zeichne();
    }
  }
  function panel() {
    if (U.el) return;
    const el = document.createElement('aside');
    el.id = 'ggpflege';
    el.className = 'gg-fenster';
    el.dataset.platz = 'links';
    el.setAttribute('aria-label', 'Pflege: wie viel Arbeit dieser Garten macht');
    el.innerHTML = `${GGORD.kopf('pflege', 'data-pf="zu"')}<div class="gg-pf-n" role="tablist">${SEITEN.map(([id, n]) => `<button type="button" role="tab" data-seite="${id}" aria-selected="${id === U.seite}">${n}</button>`).join('')}</div><div class="gg-pf-b gg-inhalt"></div>`;
    (G && G.el && G.el.bib ? G.el.bib : stage.lastChild).after(el);
    U.el = el;
    el.addEventListener('click', klick);
    for (const k of ['input', 'change']) el.addEventListener(k, eingabe);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => {
      const b = e.detail > 0 && e.target.closest('button,summary');
      if (b && document.activeElement === b) b.blur();
    });
  }
  function zeige(v = !U.an) {
    if (!!v === U.an) return U.an;
    if (v) {
      // (one panel in the library's place at a time)
      if (window.GGVS && window.GGVS.an) safe(() => window.GGVS.zu());
      if (window.GGASSI && window.GGASSI.ende) safe(() => window.GGASSI.ende());
      panel();
      U.an = true;
      U.html = '';
      U.el.hidden = false;
      document.body.dataset.ggpflege = '1';
      if (G) {
        G.arm(null);
        G.waehle(null);
        G.neu();
      }
      zeichne();
      const L = safe(() => PFORT.vorbereiten(GPLAN.site()), null);
      if (L) haeppchen(L, () => safe(rechne));
      else safe(rechne);
    } else {
      WEITER.aus();
      U.an = false;
      clearTimeout(U.t);
      U.el.hidden = true;
      document.body.dataset.ggpflege = '';
      if (G) G.neu();
    }
    return U.an;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    G = GG;
    if (GG.werkzeug) GG.werkzeug({ id: 'pflege', name: 'Pflege', order: 24, an: () => U.an, schalte: v => zeige(v) });
    // natur-menue: its place, Esc, „Nur der Garten“ and stepping back while something is dragged come from the frame; without it our own Esc
    if (GG.melde)
      GG.melde({
        id: 'ggpflege',
        name: 'Pflege',
        platz: 'links',
        el: () => U.el,
        offen: () => U.an,
        zu: () => zeige(false),
      });
    else if (GG.taste) GG.taste('escape', () => (zeige(false), true), { wenn: () => U.an });
    if (GG.hilfe)
      GG.hilfe.zeile({
        id: 'pflege',
        order: 8,
        was: 'Pflege',
        wie: 'Oben „Werkzeuge“, darin „Pflege und Technik“: wie viel Arbeit der Garten macht und wie es weniger wird.',
      });
    KERN.on('gg:modus', d => {
      if (d && !d.on) zeige(false);
    });
    for (const k of ['gbau:geaendert', 'gbau:entwurf', 'gplan:geaendert', 'gplan:daten', 'phase'])
      KERN.on(k, () => U.an && spaeter());
  });
  // what was said on an earlier visit
  safe(() => {
    const v = SAVE.get(KEY);
    if (v) {
      U.gewohnt = v.gewohnt.filter(g => typeof g === 'string').slice(0, 20);
      if (v.ziel >= 0.5 && v.ziel <= 8) U.ziel = v.ziel;
    }
  });
  return {
    zeige,
    rechne,
    seite,
    tue,
    zurueck,
    buendel,
    // the holiday test from outside: { m, wochen, trocken, wer }
    urlaub(o) {
      Object.assign(U.ur, o || {});
      U.V = null;
      U.html = '';
      zeichne();
      return WEITER.probe();
    },
    zeigTag: WEITER.zeigTag,
    hin: WEITER.hin,
    spiele: WEITER.spiele,
    ziel(z) {
      U.ziel = z;
      reicht();
      U.html = '';
      zeichne();
      return U.F;
    },
    auf(id) {
      U.arbeit = id;
      zeichne();
    },
    get an() {
      return U.an;
    },
    get stand() {
      return {
        R: U.R,
        E: U.E,
        L: U.L,
        T: U.T,
        F: U.F,
        ms: U.ms,
        msTeil: U.msTeil,
        gewohnt: U.gewohnt.slice(),
        seite: U.seite,
        K: U.K,
        V: U.V,
        ur: Object.assign({}, U.ur, { spielt: !!U.ur.spielt }),
      };
    },
  };
})();
window.GGPFLEGE = GGPFLEGE;
