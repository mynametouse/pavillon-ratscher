// v25-haerte: every type of the catalogue with everything one can choose, without a page – built, priced, judged, planned, saved and loaded. A find is an
// error, a word like „undefined“ or „NaN“ in what a person reads, a number that is none, a choice that is another one after saving.
//   node viz3/test/nachbau/rein.mjs grenzen            the type as it comes, the smallest, the largest, long and narrow
//   node viz3/test/nachbau/rein.mjs wahl 1/3           every single choice of every type once
//   node viz3/test/nachbau/rein.mjs zufall 7           any choices together, sizes beyond the limits, drawn outlines, windows, furniture; beginning 7
// MINUTEN (14) · TIEF 1 … 4: also the building plan, the crew, the styles (2), the booklet (3), the budget (4) · NUR=laube,kubus only these types
import fs from 'node:fs';
const [phase = 'grenzen', wahl = '1/1'] = process.argv.slice(2),
  TIEF = +(process.env.TIEF || (phase === 'zufall' ? 4 : 3)),
  ENDE = Date.now() + +(process.env.MINUTEN || 14) * 60000,
  hol = p => import('../../src/' + p),
  SITE = JSON.parse(fs.readFileSync(new URL('../unit/fixtures/garten_site_echt.json', import.meta.url), 'utf8'));
const SAGT = [];
for (const k of ['error', 'warn'])
  console[k] = (...a) =>
    SAGT.push(
      k +
        ' ' +
        a
          .map(x => (x && x.stack) || String(x))
          .join(' ')
          .slice(0, 400)
    );
const { GBKAT } = await hol('gbau/gb_katalog.js'),
  { GBBAU } = await hol('gbau/gb_bau.js'),
  { GBLISTE } = await hol('gbau/gb_liste.js'),
  { GBBUDGET } = await hol('gbau/gb_budget.js'),
  { GBBDAT } = await hol('gbau/gb_budget_daten.js'),
  { GBREGELN } = await hol('gbau/gb_regeln.js'),
  { GBWERK } = await hol('gbau/gb_werk.js'),
  { GBLAST } = await hol('gbau/gb_last.js'),
  { GBLASTHILF } = await hol('gbau/gb_last_hilf.js'),
  { GBAUFBAU } = await hol('gbau/gb_aufbau.js'),
  { GBSTILE } = await hol('gbau/gb_stile.js'),
  { GBOEFFREIN } = await hol('gbau/gb_oeffnung_rein.js'),
  { GBTRUPP } = await hol('gbau/gb_trupp.js'),
  { GBHEFTSEITEN } = await hol('gbau/gb_heft_seiten.js'),
  { GBPROJ } = await hol('gbau/gb_projekte.js'),
  { GBINNEN } = await hol('gbau/gb_innen.js'),
  { GBMASSE } = await hol('gbau/gb_masse.js'),
  { GGDATEN } = await hol('gg/gg_dinge_daten.js');
await hol('gg/gg_szenen_dinge.js');
// ---- chance, the same every time
let a = (+String(wahl).replace(/\D/g, '') || 1) * 7919;
const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  aus = L => L[Math.floor(f() * L.length)],
  zw = (x, y) => x + (y - x) * f(),
  ids = L => L.map(e => e.id);
// ---- finds
const FUNDE = new Map(),
  fund = (art, typ, o, was) => {
    const k =
      art +
      ' · ' +
      String(was)
        .replace(/-?\d+([.,]\d+)?(e-?\d+)?/g, '#')
        .slice(0, 170);
    const e = FUNDE.get(k) || {
      n: 0,
      typen: new Set(),
      o: JSON.stringify(o).slice(0, 500),
      typ,
      was: String(was).slice(0, 900),
    };
    e.n++;
    e.typen.add(typ);
    FUNDE.set(k, e);
  },
  tu = (art, typ, o, fn) => {
    const n = SAGT.length;
    try {
      const r = fn();
      if (SAGT.length > n) fund('Konsole bei ' + art, typ, o, SAGT[n]);
      return r;
    } catch (e) {
      fund(
        'Absturz bei ' + art,
        typ,
        o,
        String((e && e.stack) || e)
          .split('\n')
          .slice(0, 5)
          .join(' < ')
      );
      return null;
    }
  };
const text = v => JSON.parse(JSON.stringify(v)),
  sort = v =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map(k => [k, sort(v[k])])
          )
        : v,
  gleich = (x, y) => JSON.stringify(sort(text(x))) === JSON.stringify(sort(text(y))),
  anders = (x, y) =>
    [...new Set([...Object.keys(x), ...Object.keys(y)])]
      .filter(k => JSON.stringify(sort(x[k])) !== JSON.stringify(sort(y[k])))
      .map(k => `${k}: ${JSON.stringify(x[k])?.slice(0, 80)} → ${JSON.stringify(y[k])?.slice(0, 80)}`)
      .join('; '),
  sparsam = (typ, full) => {
    const def = GBKAT.typ(typ).def,
      r = {};
    for (const k of Object.keys(full)) if (full[k] !== def[k]) r[k] = full[k];
    return r;
  };
// numbers that are none, anywhere in what a function hands back
function zahlen(v, pfad = '', L = [], tief = 0) {
  if (L.length > 2 || tief > 9) return L;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) L.push(pfad + ' = ' + v);
  } else if (ArrayBuffer.isView(v)) {
    const i = v.findIndex ? v.findIndex(q => !Number.isFinite(q)) : -1;
    if (i >= 0) L.push(`${pfad}[${i}] = ${v[i]}`);
  } else if (Array.isArray(v)) v.forEach((e, i) => zahlen(e, `${pfad}[${i}]`, L, tief + 1));
  else if (v && typeof v === 'object' && !(v instanceof Map) && !(v instanceof Set))
    for (const k of Object.keys(v)) if (typeof v[k] !== 'function') zahlen(v[k], pfad + '.' + k, L, tief + 1);
  return L;
}
const loch = t => (/(.{0,50})(\bNaN\b|undefined|\[object |Infinity)(.{0,50})/.exec(String(t)) || [''])[0];
// ---- what one can choose
function wahlen(T) {
  const fest = new Set(T.fest || []),
    haus = T.kind === 'haus' || T.id === 'sitzpavillon',
    L = {},
    nimm = (k, W, ja = true) => {
      if (ja && !fest.has(k)) L[k] = W;
    };
  nimm('dach', ids(GBKAT.DACH), haus);
  nimm('first', ['giebel', 'traufe'], haus);
  nimm('neig', [0, 5, 10, 15, 22, 30, 45, 60]);
  nimm('deck', ids(GBKAT.DECKUNG));
  nimm('wand', ids(GBKAT.WAENDE));
  nimm('farbe', ids(GBKAT.FARBEN));
  nimm('tuer', ids(GBKAT.TUEREN));
  nimm('tuerpos', ['links', 'mitte', 'rechts']);
  nimm('fenster', ids(GBKAT.FENSTER));
  nimm('veranda', [0, 0.4, 1, 1.2, 1.8, 2.4, 3]);
  nimm('fund', ids(GBKAT.FUNDAMENTE));
  nimm('regen', [true, false]);
  nimm('innen', ['leer', T.def.innen]);
  if (haus || T.kind === 'offen') L.alter = ['neu', 'grau', 'moos'];
  if (T.kind === 'haus' || T.kind === 'offen') for (const k of GBBDAT.KEYS) L[k] = ids(GBBDAT.OPT[k] || []);
  if (T.id === 'anbau-wintergarten') for (const [k, W] of Object.entries(GBKAT.WG)) L[k] = ids(W);
  Object.assign(L, { ueb: [0.05, 0.15, 0.3, 0.6], jahr: [2026, 2030], stand: ['idee', 'geplant', 'gebaut'] });
  for (const e of T.wahl || []) L[e.k] = ids(e.opt);
  return L;
}
const DINGE = ids(GGDATEN.DINGE);
function irgendwas(T) {
  const L = wahlen(T),
    o = {},
    dichte = f();
  for (const k of ['w', 'd', 'h']) {
    const [x, y] = T.lim[k];
    if (f() < 0.65) o[k] = aus([x, y, x - 1, y + 7, zw(x, y), zw(x, y), zw(x, y)]);
  }
  for (const k of Object.keys(L)) if (f() < dichte) o[k] = aus(L[k]);
  if (T.frei) {
    // a stroke of the hand: anywhere, crossing itself now and then
    const zu = T.frei === 'flaeche',
      P = [[zw(-5, 5), zw(-5, 5)]];
    let w = zw(0, 6.3);
    for (let i = 0; i < 2 + Math.floor(f() * 7) + (zu ? 2 : 0); i++) {
      w += zw(-1.5, 1.5);
      const l = zw(0.1, 5),
        p = P[P.length - 1];
      P.push([p[0] + Math.sin(w) * l, p[1] + Math.cos(w) * l, ...(f() < 0.2 ? [1] : [])]);
    }
    o.f = zu ? { p: P, zu: true } : { p: P, b: zw(0.1, 5) };
  }
  if (GBOEFFREIN.kann(T) && f() < 0.35) {
    const q = GBKAT.opts(T.id, o);
    let O = GBOEFFREIN.liste(q, T);
    for (let i = 0; i < 5; i++) {
      const r = GBOEFFREIN.dazu(
        O,
        q,
        T,
        aus(Object.keys(GBOEFFREIN.ARTEN)),
        aus(GBOEFFREIN.WAENDE),
        zw(-3, 3),
        zw(0.4, 3.2)
      );
      if (Array.isArray(r)) O = r;
      else if (r && Array.isArray(r.list)) O = r.list;
    }
    Object.assign(o, { oeff: O, oeffv: GBOEFFREIN.stand(q) });
  }
  if (T.kind === 'haus' && f() < 0.3)
    o.moebel = Array.from({ length: 1 + Math.floor(f() * 9) }, () => ({
      d: aus(DINGE),
      x: zw(-3, 3),
      y: zw(-3, 3),
      az: Math.round(zw(-30, 400)),
    }));
  return o;
}
// ---- one thing, everything that is ever done with it
let N = 0;
function pruefe(typ, o, tief) {
  N++;
  const T = GBKAT.typ(typ),
    full = tu('Wahl', typ, o, () => GBKAT.opts(typ, o));
  if (!full) return;
  const sp = sparsam(typ, full);
  if (!gleich(GBKAT.opts(typ, full), full))
    fund('zweimal ergänzt ist es ein anderes', typ, o, anders(full, GBKAT.opts(typ, full)));
  if (!gleich(GBKAT.opts(typ, text(sp)), full))
    fund('gespeichert und geladen ist es ein anderes', typ, o, anders(full, GBKAT.opts(typ, text(sp))));
  const B = tu('Bauen', typ, o, () => GBBAU.build(typ, o));
  if (!B) return;
  const zahl = (wo, v) => {
      const L = zahlen(v);
      if (L.length) fund('keine Zahl: ' + wo, typ, o, L.join(' · '));
    },
    wort = (wo, t) => {
      const l = loch(t);
      if (l) fund('Loch im Text: ' + wo, typ, o, l);
    };
  zahl('Bau', { parts: B.parts, facts: B.facts, foot: B.foot, list: B.list, top: B.top });
  const S = tu('Preis', typ, o, () => GBLISTE.summe(B));
  if (S) {
    zahl('Preis', S);
    if (S.alles < 0 || S.eigen < 0 || S.eigen > S.alles + 1)
      fund('Preis unsinnig', typ, o, JSON.stringify([S.alles, S.eigen]));
  }
  tu('Liste', typ, o, () => wort('Liste', GBLISTE.text([{ B }], { datum: '1.1.2027' })));
  const it = { id: 1, typ, x: 2, y: -20, az: 270, o: sp, B };
  tu('Berater', typ, o, () => {
    for (const w of GBREGELN.check([it], SITE, { plants: [], dinge: [], last: true }))
      wort('Berater', (w.text || 'undefined') + ' ' + (w.grund || ''));
  });
  tu('Umriss', typ, o, () => zahl('Umriss', [GBREGELN.grundriss(it, B), GBMASSE.ecken(it, B)]));
  if (B.innen)
    tu('Innen', typ, o, () => {
      GBINNEN.pruefeR(B.innen.raum, B.innen.liste);
      zahl('Innen', [GBINNEN.nutzenR(B.innen.raum, B.innen.liste), GBINNEN.kosten(B.innen.liste)]);
    });
  if (tief < 2) return;
  const P = tu('Bauplan', typ, o, () => GBWERK.planVon(B));
  if (P) {
    wort('Bauplan', JSON.stringify(P.schritte));
    zahl(
      'Bauplan',
      P.teile.map(e => [e.p, e.mass, e.kg])
    );
    tu('Helfer', typ, o, () => {
      for (const n of [1, 3, 6]) zahl('Helfer', GBTRUPP.plan(P, { n }));
    });
  }
  tu('Aufbau', typ, o, () => {
    GBAUFBAU.phasenVon(B);
    wort('Aufbau', GBAUFBAU.textVon(B));
  });
  tu('Schnee und Sturm', typ, o, () => {
    const R = GBLAST.von(B);
    if (!R) return;
    zahl('Schnee und Sturm', R);
    wort('Schnee und Sturm', JSON.stringify(GBLASTHILF.satz(R, B.facts.name)));
  });
  tu('Arbeit', typ, o, () => zahl('Arbeit', GBPROJ.arbeit(B)));
  for (const St of tu('Stile', typ, o, () => GBSTILE.fuer(typ)) || [])
    tu('Stil ' + St.id, typ, o, () => GBBAU.build(typ, Object.assign({}, sp, GBSTILE.anwenden({ typ, o: sp }, St))));
  if (tief < 3) return;
  if (P)
    tu('Bauheft', typ, o, () => {
      const H = GBHEFTSEITEN.plane(B, P, { datum: '1.1.2027' }),
        h = GBHEFTSEITEN.html(H, new Map((H.bilder || []).map(b => [b.key, '<svg></svg>'])));
      wort('Bauheft', h.replace(/<style[\s\S]*?<\/style>/g, ''));
    });
  if (tief < 4 || !GBBUDGET.geht(typ)) return;
  tu('Budget', typ, o, () => {
    for (const s of GBBUDGET.stufen(typ, sp)) {
      zahl('Budgetstufe', s);
      if (!s.o) continue;
      const q = GBKAT.opts(typ, s.o);
      if (!gleich(GBKAT.opts(typ, text(sparsam(typ, q))), q))
        fund('Budgetstufe: geladen ist es ein anderes', typ, o, s.id);
      GBBAU.build(typ, s.o);
    }
    for (const e of [150, 1500, 9000, 60000]) {
      const r = GBBUDGET.fuer(typ, sp, e);
      zahl('Budget ' + e, r);
      if (r && r.o) GBBAU.build(typ, r.o);
    }
    wort(
      'Budget',
      [GBBUDGET.satz(typ, sp), JSON.stringify(GBBUDGET.toepfe(typ, sp)), JSON.stringify(GBBUDGET.wie(typ, sp))].join(
        ' '
      )
    );
  });
  // a building in „Solide“ gets another size, roof, door: what was chosen stays chosen
  tu('Solide', typ, o, () => {
    const so = GBBUDGET.solide(typ, sp),
      L = wahlen(T);
    for (const k of ['w', 'h', 'dach', 'tuer', 'fenster', 'deck']) {
      if (!L[k] && !T.lim[k]) continue;
      const q = sparsam(typ, GBKAT.opts(typ, Object.assign({}, so, { [k]: L[k] ? aus(L[k]) : zw(...T.lim[k]) }))),
        r = GBBUDGET.bleibt(typ, q, [k]),
        v = GBKAT.opts(typ, q)[k],
        w = GBKAT.opts(typ, r)[k];
      if (JSON.stringify(v) !== JSON.stringify(w))
        fund('„Solide“ ändert, was gewählt wurde', typ, q, `${k}: ${v} → ${w}`);
      GBBAU.build(typ, r);
    }
  });
}
const NUR = process.env.NUR ? new Set(process.env.NUR.split(',')) : null,
  ALLE = [...ids(GBKAT.TYPEN), 'ding', 'frei'].filter(id => GBKAT.typ(id) && (!NUR || NUR.has(id))),
  reicht = () => Date.now() < ENDE,
  t0 = Date.now();
let bis = '';
if (phase === 'grenzen') {
  for (const id of ALLE) {
    if (!reicht()) break;
    const { w, d, h } = GBKAT.typ(id).lim;
    for (const o of [
      {},
      { w: w[0], d: d[0], h: h[0] },
      { w: w[1], d: d[1], h: h[1] },
      { w: w[0], d: d[1], h: h[0] },
      { w: w[1], d: d[0], h: h[1] },
    ])
      pruefe(id, o, TIEF);
    bis = id;
  }
} else if (phase === 'wahl') {
  const [i, n] = wahl.split('/').map(Number);
  for (const id of ALLE.filter((q, k) => k % n === i - 1)) {
    if (!reicht()) break;
    const L = wahlen(GBKAT.typ(id));
    for (const k of Object.keys(L)) for (const v of L[k]) pruefe(id, { [k]: v }, Math.min(2, TIEF));
    bis = id;
  }
} else
  for (let i = 0; reicht(); i++) {
    const id = ALLE[i % ALLE.length];
    pruefe(id, irgendwas(GBKAT.typ(id)), i % 5 ? 2 : TIEF);
    bis = `Runde ${Math.floor(i / ALLE.length) + 1}, ${id}`;
  }
const zeile = t => process.stdout.write(t + '\n');
zeile(`${phase} ${wahl}: ${N} Dinge in ${Math.round((Date.now() - t0) / 1000)} s, bis ${bis}, ${FUNDE.size} Funde`);
for (const [k, e] of [...FUNDE].sort((x, y) => y[1].n - x[1].n))
  zeile(
    `\nFUND ${k.split(' · ')[0]} (${e.n}×; ${[...e.typen].slice(0, 12).join(' ')}${e.typen.size > 12 ? ' … ' + e.typen.size : ''}): ${e.was}\n     ${e.typ} ${e.o}`
  );
zeile('ENDE ' + JSON.stringify({ teil: phase, n: N, funde: FUNDE.size }));
process.exit(FUNDE.size ? 1 : 0);
