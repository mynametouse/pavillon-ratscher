// ===================== natur versorgung: the garden's supply as one graph (VSKERN, pure) =====================
// Falko, 22.12.2026: „… wie bekommen die Gebäude Energie, Strom, Wärme, Wasser? … Wärme, Strom, Wasser, sauberes Wasser, Trinkwasser, Duschwasser, all
// das muss gut ineinander greifen und funktionieren“. Devices and lines are things of the planner (GBAU items); from them and the buildings of today
// comes a graph, from the graph and the weather (vs_wetter.js) a year hour by hour, from both the plain answers of the tool.
//   netz(items, site, x)        N: { knoten: Map id → K, kanten: [E], heute, inseln(netze), bedarf(K), je(netz) }
//       x: { heute: what stands there today (HEUTE), wahr(deg): a heading of the plan as a true compass heading, dazu: [{ typ, o, im }] devices only thought of }
//       K: { id, it, T, name, gewerk, art, w, o, p: [x, y], anschl, im: id of the building it stands in, heute, haus, suedAz }
//          a building: haus: true, foot, flaeche, umfang, wandH, key (of today) | typ (planned) – ids: 7 (item) · 'b:bungalow' · 'h:station'
//       E: { id, it, netz, von: [id, connection], nach: […], q, weg, tief, laenge, art }
//   jahr(N, nutzung)            { monat: [{ strom, wasser, waerme } × 12], engpass: [{ gewerk, m, text }], antwort: { strom, wasser, waerme } }
//   tag(N, nutzung, m, art)     the hours of one typical day in the middle of such days: [{ h, W, strom, wasser, waerme, da } × 24]
//   pruefe(N)                   [{ lv: 1 | 2, wo, text, warum }]      1 a hint, 2 so it does not work or is dangerous
//   lege(N, netz, von, nach)    { P: [[x, y] …], laenge, weg, tief, q } a sensible way · leitung(N, netz, von, nach) the same as a thing { typ, x, y, az, o }
//   folge(items, site)          { weg: [ids] } – lines follow their devices (items are changed in place), those without an end are named
//   bedarf(it | K)              the needs of a thing or a building (format: vs_nutzung.js)
//   ort(N, [id, connection], ziel)   the point of a connection on the site, [x, y, z]
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBSAUNA } from '../gbau/gb_sauna.js'; // planer
import { VERSORGUNG } from '../gbau/gb_mehr_versorgung.js';
import { VSWETTER } from './vs_wetter.js';
import { VSNUTZ } from './vs_nutzung.js';
import { VSTROM } from './vs_strom.js';
import { VSWASSER } from './vs_wasser.js';
import { VSWAERME } from './vs_waerme.js';
export const VSKERN = (() => {
  const { NETZ } = VERSORGUNG,
    STROM = ['pv', 'dc12', 'dc48', 'ac230'];
  const ab = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // ---------------- what stands there today ----------------
  // (Falko: a garden pump on the ground water, a small table filter, two solar modules and a power station, the stove in the bungalow; the sizes are
  // assumptions until he sets them in the tool)
  const HEUTE = { module: 2, wp: 300, akku: 1, pumpe: 'strom', filter: true, ofen: true };
  const heuteOk = h => {
    const q = Object.assign({}, HEUTE, h && typeof h === 'object' ? h : {}),
      zahl = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
    return {
      module: Math.round(zahl(q.module, 0, 8, 2)),
      wp: Math.round(zahl(q.wp, 50, 600, 300)),
      akku: zahl(q.akku, 0, 10, 1),
      pumpe: ['strom', 'hand', 'keine'].includes(q.pumpe) ? q.pumpe : 'strom',
      filter: q.filter !== false,
      ofen: q.ofen !== false,
    };
  };
  function heutige(h, haus) {
    const L = [],
      dahin = k => haus.find(q => q.key === k) || haus.find(q => q.key === 'bungalow') || haus[0] || null,
      setz = (id, name, gewerk, art, w, key, dx = 0, dy = 0) => {
        const b = dahin(key),
          p = b ? [b.p[0] + dx, b.p[1] + dy] : [0, 0];
        L.push({ id, name, gewerk, art, w, p, anschl: [], im: b && !dx && !dy ? b.id : null, heute: true, o: {} });
      };
    if (h.module && h.wp)
      setz(
        'h:module',
        `${h.module} Solarmodule von heute`,
        'strom',
        'modul',
        { wp: h.module * h.wp, neig: 20 },
        'holzhaus',
        -2.8,
        -0.6
      );
    if (h.akku)
      setz(
        'h:station',
        'Powerstation von heute',
        'strom',
        'station',
        { kwh: h.akku, dod: 0.9, eta: 0.85, pv: 500, ac: 1800, spitze: 2700, tragbar: true, leer: 8 },
        'holzhaus'
      );
    if (h.pumpe !== 'keine')
      setz(
        'h:pumpe',
        h.pumpe === 'hand' ? 'Handpumpe von heute' : 'Gartenpumpe von heute',
        'wasser',
        'pumpe',
        h.pumpe === 'hand' ? { hand: true, lh: 900, W: 0 } : { lh: 2400, W: 700, anlauf: 2100 },
        'washhouse',
        2.5,
        0
      );
    if (h.filter)
      setz('h:filter', 'Tischwasserfilter von heute', 'wasser', 'filter', { lTag: 10, tisch: true }, 'bungalow');
    if (h.ofen) setz('h:ofen', 'Ofen im Bungalow', 'waerme', 'ofen', { kw: 5, eta: 0.7 }, 'bungalow');
    return L;
  }

  // ---------------- needs ----------------
  const LICHT = (W, wh) => ({ id: 'licht', name: 'Licht', netz: 'ac230', W, wh, wann: 'abend' });
  const HAUS = {
    bungalow: [
      LICHT(35, 120),
      { id: 'kuehl', name: 'Kühlschrank', netz: 'ac230', W: 60, wh: 350, wann: 'steht', ab: 'wochenende', anlauf: 500 },
    ],
    holzhaus: [LICHT(15, 45)],
    werkstatt: [
      LICHT(40, 40),
      { id: 'maschinen', name: 'Säge und Maschinen', netz: 'ac230', W: 1600, wh: 300, wann: 'tag', anlauf: 4800 },
    ],
    washhouse: [LICHT(10, 15)],
    pavillon: [LICHT(30, 100)],
  };
  // planned things by their type or what they are furnished with
  function bedarfTyp(T, o) {
    if (T.vs && T.vs.bedarf) return typeof T.vs.bedarf === 'function' ? T.vs.bedarf(o) : T.vs.bedarf;
    if (T.id === 'quellstein' || T.kind === 'klein') return [];
    // (its stove burns wood. planer: one that runs on current takes its power for an hour, then half of it for an hour and a half, on Saturdays as in vs_waerme.js; three-phase)
    if (GBSAUNA.ist(o)) {
      const kw = GBSAUNA.kw(o);
      return [
        LICHT(15, 40),
        { id: 'saunaofen', name: 'Saunaofen', netz: 'ac230', W: kw * 1000, wh: kw * 1750, wann: 'abend', samstag: true, drei: true, anlauf: kw * 1000 }, // prettier-ignore
      ];
    }
    if (o.innen === 'sauna' || T.gruppe === 'Sauna') return [LICHT(15, 40)];
    if (T.kind === 'haus') return [LICHT(20, 60)];
    return [];
  }
  function bedarf(k) {
    if (!k) return [];
    if (k.haus && k.key) return HAUS[k.key] || [];
    const T = k.T || GBKAT.typ(k.typ);
    return T ? bedarfTyp(T, k.haus || k.gewerk ? k.o : GBKAT.opts(k.typ, k.o)) : [];
  }

  // ---------------- the graph ----------------
  const mitte = P => P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]);
  const ecken = (it, o) =>
    GBFORM.welt(it, [
      [-o.w / 2, -o.d / 2],
      [o.w / 2, -o.d / 2],
      [o.w / 2, o.d / 2],
      [-o.w / 2, o.d / 2],
    ]);
  const flaecheOk = P => Math.abs(GBFORM.inhalt(P));
  function hausK(id, name, foot, x) {
    return Object.assign(
      {
        id,
        name,
        haus: true,
        foot,
        p: mitte(foot),
        flaeche: flaecheOk(foot),
        umfang: GBFORM.laenge(foot, true),
        wandH: 2.2,
        anschl: [],
        w: {},
        o: {},
        im: null,
      },
      x
    );
  }
  function netz(items, site, x = {}) {
    const knoten = new Map(),
      kanten = [],
      haus = [],
      wahr = x.wahr || (a => a);
    for (const b of (site && site.buildings) || []) {
      const id = 'b:' + b.key;
      if (knoten.has(id)) {
        // a building of two rectangles: the larger one stands for the place, the areas add up
        const k = knoten.get(id),
          a = flaecheOk(b.foot);
        if (a > flaecheOk(k.foot)) [k.foot, k.p] = [b.foot, mitte(b.foot)];
        k.flaeche += a;
        k.umfang += GBFORM.laenge(b.foot, true) * 0.6;
        k.teile.push(b.foot);
        continue;
      }
      if (b.key === 'pavillon' && x.ohnePavillon) continue;
      const k = hausK(id, b.name, b.foot, {
        key: b.key,
        wandH: Math.max(1.9, Math.min(5.2, b.h - 0.6)),
        wohnen: b.key === 'bungalow',
        teile: [b.foot],
      });
      knoten.set(id, k);
      haus.push(k);
    }
    const linien = [];
    for (const it of items || []) {
      const T = GBKAT.typ(it.typ);
      if (!T) continue;
      if (it.typ === 'leitung') {
        linien.push(it);
        continue;
      }
      const o = GBKAT.opts(it.typ, it.o);
      if (T.kind === 'haus') {
        const foot = ecken(it, o),
          k = hausK(it.id, T.name, foot, { it, T, typ: it.typ, o, wandH: o.h, teile: [foot] });
        knoten.set(it.id, k);
        haus.push(k);
      } else {
        const vs = T.vs || null;
        if (!vs && !bedarfTyp(T, o).length) continue;
        knoten.set(it.id, {
          id: it.id,
          it,
          T,
          typ: it.typ,
          o,
          name: T.name,
          gewerk: vs ? vs.gewerk : '',
          art: vs ? vs.art : '',
          w: vs ? (typeof vs.w === 'function' ? vs.w(o) : vs.w) || {} : {},
          p: [it.x, it.y],
          anschl: vs ? (typeof vs.anschl === 'function' ? vs.anschl(o) : vs.anschl) || [] : [],
          suedAz: wahr((((it.az - 90) % 360) + 360) % 360),
          im: null,
        });
      }
    }
    const heute = heuteOk(x.heute);
    for (const k of heutige(heute, haus)) knoten.set(k.id, k);
    (x.dazu || []).forEach((q, i) => {
      const T = GBKAT.typ(q.typ);
      if (!T || !T.vs) return;
      const o = GBKAT.opts(q.typ, q.o || {});
      knoten.set('d:' + i, {
        id: 'd:' + i,
        gedacht: true,
        T,
        typ: q.typ,
        o,
        name: T.name,
        gewerk: T.vs.gewerk,
        art: T.vs.art,
        w: (typeof T.vs.w === 'function' ? T.vs.w(o) : T.vs.w) || {},
        p: q.p || (knoten.get(q.im) || { p: [0, 0] }).p,
        anschl: [],
        suedAz: 180,
        im: q.im || null,
      });
    });
    // which building does a device stand in (or at: within 40 cm of its wall)
    for (const k of knoten.values())
      if (!k.haus && !k.im && !k.heute) {
        let best = null;
        for (const h of haus)
          for (const f of h.teile) {
            const d = GBFORM.drin(f, k.p[0], k.p[1]) ? 0 : -GBFORM.abstand(f, k.p[0], k.p[1]);
            if (d < 0.4 && (!best || d < best.d)) best = { d, id: h.id };
          }
        if (best) k.im = best.id;
      }
    // insulation standing in a building changes its walls (w.u: { wand, dach, boden, fenster, luft }, W/m²K and air changes an hour)
    for (const k of knoten.values())
      if (k.art === 'daemmung' && k.im && k.w.u && !knoten.get(k.im).u) knoten.get(k.im).u = k.w.u;
    const N = { knoten, kanten, haus, heute, items: items || [], site: site || {}, mangel: [] };
    for (const it of linien) {
      const o = GBKAT.opts('leitung', it.o),
        da = v => !!v && knoten.has(v[0]);
      const e = {
        id: it.id,
        it,
        o,
        netz: o.netz,
        art: NETZ[o.netz].art,
        von: o.von || null,
        nach: o.nach || null,
        q: o.q,
        weg: o.weg,
        tief: o.tief,
        laenge: GBFORM.laenge(o.f.p) + (o.weg === 'erde' ? 2 * o.tief : 0),
      };
      if (da(e.von) && da(e.nach)) kanten.push(e);
      else
        N.mangel.push({
          lv: 1,
          wo: it.id,
          text: 'Diese Leitung endet im Leeren.',
          warum: 'Beide Enden brauchen ein Gerät oder ein Gebäude.',
        });
    }
    N.bedarf = bedarf;
    N.je = n => kanten.filter(e => e.netz === n);
    N.inseln = (netze, o) => inseln(N, netze, o);
    N.wohnen = haus.find(h => h.key === 'bungalow') || haus.find(h => !h.key) || haus[0] || null;
    return N;
  }
  // groups of what is joined by lines of these kinds. What stands in the same building can be plugged together (o.haus false: not); a portable station
  // serves by hand what has no line of its own (o.tragbar false: not)
  function inseln(N, netze, o = {}) {
    const P = new Map([...N.knoten.keys()].map(k => [k, k])),
      wurzel = a => {
        while (P.get(a) !== a) a = P.get(a);
        return a;
      },
      eins = (a, b) => {
        if (P.has(a) && P.has(b)) P.set(wurzel(a), wurzel(b));
      },
      drin = new Set(netze),
      strom = netze.some(n => STROM.includes(n));
    for (const e of N.kanten) if (drin.has(e.netz)) eins(e.von[0], e.nach[0]);
    const mit = k => k.haus || !k.gewerk || (strom ? k.gewerk === 'strom' || (k.w && (k.w.W || k.w.wh)) : true);
    if (o.haus !== false)
      for (const k of N.knoten.values())
        if (k.im && mit(k) && !(strom && k.art === 'modul' && !k.heute && !k.gedacht)) eins(k.id, k.im);
    if (strom) {
      // today's modules are plugged into today's station; what is only thought of joins the largest station
      eins('h:module', 'h:station');
      const st = [...N.knoten.values()]
        .filter(k => k.gewerk === 'strom' && k.w && k.w.kwh)
        .sort((a, b) => b.w.kwh - a.w.kwh)[0];
      if (st) for (const k of N.knoten.values()) if (k.gedacht && k.gewerk === 'strom') eins(k.id, st.id);
      if (o.tragbar !== false) {
        const trag = [...N.knoten.values()].filter(k => k.w && k.w.tragbar && k.w.kwh);
        for (const t of trag.slice(0, 1))
          for (const k of N.knoten.values()) {
            if (k.id === t.id || (k.gewerk === 'strom' && !k.haus)) continue;
            const r = wurzel(k.id),
              hat = [...N.knoten.values()].some(q => q.w && q.w.kwh && q.gewerk === 'strom' && wurzel(q.id) === r);
            if (!hat) eins(k.id, t.id);
          }
      }
    }
    const by = new Map();
    for (const k of N.knoten.values()) {
      const r = wurzel(k.id);
      if (!by.has(r)) by.set(r, []);
      by.get(r).push(k);
    }
    return [...by.values()].map(L => ({
      knoten: L,
      kanten: N.kanten.filter(e => drin.has(e.netz) && L.some(k => k.id === e.von[0])),
    }));
  }

  // ---------------- the year ----------------
  // every need with the place where it arises
  function lastenListe(N, nu) {
    const L = [];
    for (const k of N.knoten.values()) for (const e of bedarf(k)) L.push({ ort: k.id, e });
    const w = N.wohnen;
    if (w) for (const e of VSNUTZ.menschen(nu)) L.push({ ort: w.id, e });
    return L;
  }
  const leer = () => ({
    strom: { ernte: 0, moeglich: 0, bedarf: 0, gedeckt: 0, akkuMin: 1 },
    wasser: { bedarf: 0, gedeckt: 0, trink: 0, trinkDa: 0, warm: 0, warmDa: 0 },
    waerme: { kWh: 0, gedeckt: 0, holzRm: 0 },
  });
  // (natur-strom: x for „Was wäre, wenn …“ – folge(m): the kinds of the 30 days, last(m, d, h): needs that come on top, vor(m, d, h, Z): something fails)
  function lauf(N, nu, was, m0 = 0, n = 12, x_ = {}) {
    const LL = lastenListe(N, nu),
      Z = { s: VSTROM.start(N, nu), w: VSWASSER.start(N, nu), h: VSWAERME.start(N, nu) };
    let stromDa = true;
    for (let i = 0; i < n; i++) {
      const m = (m0 + i) % 12,
        F = (x_.folge && x_.folge(m, i)) || VSWETTER.folge(m);
      for (let d = 0; d < 30; d++)
        for (let h = 0; h < 24; h++) {
          if (x_.vor) x_.vor(i, d, h, Z);
          const W = VSWETTER.stunde(m, F[d], h),
            da = VSNUTZ.da(nu, m, d, h),
            elt = [],
            nass = [],
            warm = [];
          for (const q of LL) {
            const a = VSNUTZ.anteil(q.e, nu, m, d, h);
            if (!a) continue;
            if (q.e.wh) elt.push({ ort: q.ort, e: q.e, wh: q.e.wh * a });
            if (q.e.l) nass.push({ ort: q.ort, e: q.e, l: q.e.l * a });
            if (q.e.kwh) warm.push({ ort: q.ort, e: q.e, kwh: q.e.kwh * a });
          }
          if (x_.last) for (const q of x_.last(i, d, h) || []) elt.push(q);
          const x = { N, nutz: nu, m, d, h, art: F[d], da, monat: VSWETTER.M[m], stromDa, lasten: nass, extra: [] };
          const rh = VSWAERME.rechne(Z.h, W, Object.assign({}, x, { lasten: warm }));
          const rw = VSWASSER.rechne(Z.w, W, Object.assign({}, x, { waerme: rh }));
          const rs = VSTROM.rechne(
            Z.s,
            W,
            Object.assign({}, x, { lasten: elt, extra: (rh.strom || []).concat(rw.strom || []) })
          );
          stromDa = rs.voll > 0.03 || rs.moeglich > 0.15;
          was(m, d, h, { W, da, strom: rs, wasser: rw, waerme: rh });
        }
    }
  }
  const FREI = { deckung: 1 };
  function jahr(N, nutzung) {
    const nu = VSNUTZ.ok(nutzung),
      M = VSWETTER.M.map(leer);
    // (two months ahead, so that January begins with the battery and the tank as December leaves them)
    let vor = 60 * 24;
    lauf(
      N,
      nu,
      (m, d, h, r) => {
        if (vor-- > 0) return;
        const e = M[m];
        for (const k of ['ernte', 'moeglich', 'bedarf', 'gedeckt']) e.strom[k] += r.strom[k] || 0;
        e.strom.akkuMin = Math.min(e.strom.akkuMin, r.strom.voll);
        for (const k of ['bedarf', 'gedeckt', 'trink', 'trinkDa', 'warm', 'warmDa']) e.wasser[k] += r.wasser[k] || 0;
        e.waerme.kWh += r.waerme.kwh || 0;
        e.waerme.gedeckt += r.waerme.gedeckt || 0;
        e.waerme.holzRm += r.waerme.holz || 0;
      },
      10,
      14
    );
    M.forEach((e, m) => {
      const f = VSWETTER.M[m].tage / 30; // 30 days are run, the month has its own length
      const teil = (a, b) => (b > 1e-6 ? Math.min(1, a / b) : null);
      e.strom.deckung = teil(e.strom.gedeckt, e.strom.bedarf) ?? FREI.deckung;
      e.wasser.deckung = teil(e.wasser.gedeckt, e.wasser.bedarf) ?? FREI.deckung;
      e.wasser.trinkDeckung = teil(e.wasser.trinkDa, e.wasser.trink) ?? 1;
      e.wasser.warmDeckung = teil(e.wasser.warmDa, e.wasser.warm) ?? 1;
      e.waerme.deckung = teil(e.waerme.gedeckt, e.waerme.kWh) ?? FREI.deckung;
      for (const k of ['ernte', 'moeglich', 'bedarf', 'gedeckt']) e.strom[k] *= f;
      for (const k of ['bedarf', 'gedeckt', 'trink', 'trinkDa', 'warm', 'warmDa']) e.wasser[k] *= f;
      e.waerme.kWh *= f;
      e.waerme.gedeckt *= f;
      e.waerme.holzRm *= f;
    });
    const J = { monat: M, nutzung: nu };
    J.antwort = { strom: antwort(M, 'strom', N), wasser: antwort(M, 'wasser', N), waerme: antwort(M, 'waerme', N) };
    J.engpass = [];
    for (const g of ['strom', 'wasser', 'waerme'])
      M.forEach((e, m) => {
        if (e[g].deckung < 0.97)
          J.engpass.push({ gewerk: g, m, text: `${VSWETTER.NAME[m]}: ${Math.round(e[g].deckung * 100)} % gedeckt` });
      });
    return J;
  }
  // the plain word for a line: { lv: 'gut' | 'teil' | 'fehlt', wort, monate: [short ones] }
  const DURCH = [10, 11, 0, 1, 2]; // November to March
  function spanne(L) {
    // the longest run of months as „Nov–Feb“, the others by name
    const set = new Set(L);
    let best = [];
    for (const a of L) {
      const R = [a];
      while (R.length < 12 && set.has((R[R.length - 1] + 1) % 12)) R.push((R[R.length - 1] + 1) % 12);
      if (R.length > best.length) best = R;
    }
    const K = VSWETTER.KURZ,
      rest = L.filter(m => !best.includes(m));
    return [
      best.length === 12
        ? 'das ganze Jahr'
        : best.length > 1
          ? `${K[best[0]]}–${K[best[best.length - 1]]}`
          : K[best[0]],
      ...rest.map(m => K[m]),
    ].join(', ');
  }
  function antwort(M, g) {
    const knapp = M.map((e, m) => (e[g].deckung < 0.97 ? m : -1)).filter(m => m >= 0),
      schnitt = M.reduce((s, e) => s + e[g].deckung, 0) / 12;
    if (!knapp.length) return { lv: 'gut', wort: 'reicht', knapp };
    if (Math.min(...M.map(e => e[g].deckung)) >= 0.9) return { lv: 'gut', wort: 'reicht fast immer', knapp };
    if (schnitt < 0.25) return { lv: 'fehlt', wort: 'fehlt', knapp };
    if (knapp.every(m => DURCH.includes(m)))
      return { lv: 'teil', wort: 'reicht im Winter nicht', knapp, wann: spanne(knapp) };
    if (knapp.every(m => m >= 3 && m <= 9))
      return { lv: 'teil', wort: 'reicht im Sommer nicht', knapp, wann: spanne(knapp) };
    return {
      lv: schnitt < 0.6 ? 'fehlt' : 'teil',
      wort: knapp.length > 9 ? 'reicht nicht' : 'reicht nicht immer',
      knapp,
      wann: spanne(knapp),
    };
  }
  // the hours of one day of a kind, late in a run of such days and with somebody there
  function tag(N, nutzung, m, art = 'trueb') {
    const nu = VSNUTZ.ok(nutzung),
      F = VSWETTER.folge(m),
      naehe = d =>
        (F[d] === art ? 0 : 50) +
        (VSNUTZ.tagArt(nu, m, d) === 2 ? 0 : VSNUTZ.tagArt(nu, m, d) ? 5 : 20) -
        (F[d - 1] === art ? 2 : 0) -
        (F[d - 2] === art ? 1 : 0);
    let best = 0;
    for (let d = 1; d < 30; d++) if (naehe(d) < naehe(best)) best = d;
    const out = [];
    lauf(
      N,
      nu,
      (mm, d, h, r) => {
        if (mm === m && d === best) out.push(Object.assign({ h }, r));
      },
      (m + 11) % 12,
      2
    );
    return { m, art: F[best], d: best, stunden: out.slice(-24) };
  }

  // ---------------- the check ----------------
  function pruefe(N) {
    const L = N.mangel.slice(),
      S = [];
    for (const e of N.kanten) {
      const a = anschlussVon(N, e.von),
        b = anschlussVon(N, e.nach);
      for (const [s, wer] of [
        [a, e.von],
        [b, e.nach],
      ])
        if (s && s.netz && s.netz !== e.netz)
          L.push({
            lv: 2,
            wo: e.id,
            text: `${NETZ[e.netz].name} passt nicht an ${N.knoten.get(wer[0]).name} (${NETZ[s.netz].name}).`,
            warum: 'Jede Leitung verbindet nur gleiche Anschlüsse. Dazwischen gehört ein Gerät, das umwandelt.',
          });
      if (a && b && a.netz && b.netz && a.ein != null && a.ein === b.ein && STROM.includes(e.netz) && e.netz !== 'pv')
        L.push({
          lv: 2,
          wo: e.id,
          text: a.ein ? 'Hier hängen zwei Eingänge aneinander.' : 'Hier hängen zwei Ausgänge aneinander.',
          warum: 'Strom fließt von einem Ausgang zu einem Eingang. Zwei Ausgänge gegeneinander zerstören die Geräte.',
        });
      if (['kalt', 'trink', 'warm'].includes(e.netz) && (e.weg !== 'erde' || e.tief < 0.8))
        S.push({
          lv: 1,
          wo: e.id,
          text: `${NETZ[e.netz].name}: liegt nicht frostfrei.`,
          warum:
            'Der Boden friert hier in harten Wintern bis etwa 80 cm tief. Tiefer legen oder die Leitung vor dem ersten Frost leer laufen lassen.',
        });
    }
    if (N.kanten.some(e => e.netz === 'ac230' && e.weg !== 'luft'))
      S.push({
        lv: 1,
        wo: null,
        text: 'Fest verlegte 230 Volt gehören in die Hand eines Elektrikers.',
        warum:
          'Graben, Sandbett und Leerrohr kannst du selbst machen. Anschließen, absichern und messen muss eine Elektrofachkraft (DIN VDE 0100). Was mit Stecker an der Powerstation hängt, darf jeder anstecken.',
      });
    for (const [g, V] of [
      ['strom', VSTROM],
      ['wasser', VSWASSER],
      ['waerme', VSWAERME],
    ])
      for (const w of V.pruefe(N) || []) L.push(Object.assign({ gewerk: g }, w));
    return L.concat(S).sort((a, b) => b.lv - a.lv);
  }
  const anschlussVon = (N, v) => {
    const k = v && N.knoten.get(v[0]);
    return k ? k.anschl.find(a => a.id === v[1]) || null : null;
  };

  // ---------------- places and ways ----------------
  function ort(N, v, ziel) {
    const k = v && N.knoten.get(v[0]);
    if (!k) return null;
    if (k.haus) {
      // where the line leaves the building: the point of its wall nearest to the other end
      const z = ziel || [k.p[0], k.p[1] - 5];
      let best = null;
      const f = k.foot; // (its main part: a workshop's yard has no wall)
      for (let i = 0; i < f.length; i++) {
        const q = GBFORM.fuss(z, f[i], f[(i + 1) % f.length]);
        if (!best || q.d < best.d) best = q;
      }
      return best ? [best.p[0], best.p[1], 0.3] : [...k.p, 0.3];
    }
    const a = k.anschl.find(q => q.id === v[1]) || k.anschl[0];
    if (!a || !k.it) return [k.p[0], k.p[1], 0.3];
    const o = a.p,
      q = GBFORM.welt(k.it, [[o[0], o[1]]])[0];
    return [q[0], q[1], o[2] || 0];
  }
  const ZELLE = 0.5;
  function feld(N, a, b) {
    const rand = 9,
      x0 = Math.min(a[0], b[0]) - rand,
      y0 = Math.min(a[1], b[1]) - rand,
      nx = Math.min(240, Math.ceil((Math.abs(a[0] - b[0]) + 2 * rand) / ZELLE)),
      ny = Math.min(240, Math.ceil((Math.abs(a[1] - b[1]) + 2 * rand) / ZELLE)),
      C = new Float32Array(nx * ny).fill(1.4),
      S = N.site;
    const jede = (P, r, f) => {
      const K = GBFORM.kasten(P);
      for (
        let j = Math.max(0, Math.floor((K[2] - r - y0) / ZELLE));
        j < Math.min(ny, Math.ceil((K[3] + r - y0) / ZELLE));
        j++
      )
        for (
          let i = Math.max(0, Math.floor((K[0] - r - x0) / ZELLE));
          i < Math.min(nx, Math.ceil((K[1] + r - x0) / ZELLE));
          i++
        )
          C[j * nx + i] = f(C[j * nx + i], x0 + (i + 0.5) * ZELLE, y0 + (j + 0.5) * ZELLE);
    };
    // outside the garden nobody digs
    if (S.boundary && S.boundary.length > 2)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = x0 + (i + 0.5) * ZELLE,
            y = y0 + (j + 0.5) * ZELLE;
          if (!GBFORM.drin(S.boundary, x, y)) C[j * nx + i] = 60;
          else if (S.brook && S.brook(x, y) < (S.ditch || 2)) C[j * nx + i] = 30;
        }
    // along the edge of a path it digs well and is found again
    for (const w of S.paths || [])
      if (w.length > 1)
        jede(w, 1, (c, x, y) => {
          let d = 9;
          for (let i = 0; i < w.length - 1; i++) d = Math.min(d, GBFORM.fuss([x, y], w[i], w[i + 1]).d);
          return d < 0.9 && c < 9 ? Math.min(c, 0.95) : c;
        });
    for (const h of N.haus)
      for (const f of h.teile)
        jede(f, 1.6, (c, x, y) => {
          const d = GBFORM.abstand(f, x, y);
          return d > -0.25 ? 14 : d > -0.5 ? 2 : d > -1.5 && c < 9 ? Math.min(c, 1) : c;
        });
    // roots, beds, water, what else stands on the ground
    for (const t of S.trees || [])
      jede([[t[0], t[1]]], 1.6, (c, x, y) => (Math.hypot(x - t[0], y - t[1]) < 1.5 ? Math.max(c, 9) : c));
    for (const it of N.items) {
      const T = GBKAT.typ(it.typ);
      if (!T || it.typ === 'leitung' || T.kind === 'haus' || T.vs) continue;
      const o = GBKAT.opts(it.typ, it.o),
        weg = /weg|kies|splitt|rasen/.test(it.typ),
        P = o.f ? GBFORM.welt(it, GBFORM.umriss(o.f)) : ecken(it, o),
        k = weg ? 1 : T.gruppe === 'Hecken und Zäune' ? 3 : /teich|wasser|bach/.test(it.typ) ? 25 : 6;
      jede(P, 0, (c, x, y) => (GBFORM.drin(P, x, y) ? (weg ? Math.min(c, k) : Math.max(c, k)) : c));
    }
    // a trench that is there already is shared
    for (const e of N.kanten) {
      if (e.weg !== 'erde') continue;
      const L = GBFORM.welt(e.it, e.o.f.p);
      jede(L, 0.5, (c, x, y) => {
        for (let i = 0; i < L.length - 1; i++) if (GBFORM.fuss([x, y], L[i], L[i + 1]).d < 0.4) return 0.4;
        return c;
      });
    }
    const ij = p => [
      Math.max(0, Math.min(nx - 1, Math.floor((p[0] - x0) / ZELLE))),
      Math.max(0, Math.min(ny - 1, Math.floor((p[1] - y0) / ZELLE))),
    ];
    return {
      C,
      nx,
      ny,
      x0,
      y0,
      ij,
      c: (x, y) => {
        const [i, j] = ij([x, y]);
        return C[j * nx + i];
      },
    };
  }
  // the cheapest way over the field (A*, eight neighbours), then as few corners as it bears
  function weg(N, a, b) {
    const F = feld(N, a, b),
      { C, nx, ny } = F,
      [ai, aj] = F.ij(a),
      [bi, bj] = F.ij(b),
      A = aj * nx + ai,
      B = bj * nx + bi,
      g = new Float32Array(nx * ny).fill(1e9),
      von = new Int32Array(nx * ny).fill(-1),
      H = [[0, A]]; // a binary heap
    const rein = (f, i) => {
        H.push([f, i]);
        let k = H.length - 1;
        while (k) {
          const p = (k - 1) >> 1;
          if (H[p][0] <= H[k][0]) break;
          [H[p], H[k]] = [H[k], H[p]];
          k = p;
        }
      },
      raus = () => {
        const t = H[0],
          l = H.pop();
        if (H.length) {
          H[0] = l;
          for (let k = 0; ;) {
            let c = 2 * k + 1;
            if (c >= H.length) break;
            if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++;
            if (H[k][0] <= H[c][0]) break;
            [H[c], H[k]] = [H[k], H[c]];
            k = c;
          }
        }
        return t;
      };
    g[A] = 0;
    while (H.length) {
      const [f, i] = raus();
      if (i === B) break;
      const x = i % nx,
        y = (i / nx) | 0;
      if (f > g[i] + Math.hypot(x - bi, y - bj) * 0.4 + 1e-3) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const u = x + dx,
            v = y + dy;
          if ((!dx && !dy) || u < 0 || v < 0 || u >= nx || v >= ny) continue;
          const j = v * nx + u,
            n = g[i] + ((C[i] + C[j]) / 2) * (dx && dy ? 1.414 : 1);
          if (n < g[j] - 1e-3) {
            // (the field is single precision: without the margin a rounded value would be improved for ever)
            g[j] = n;
            von[j] = i;
            rein(n + Math.hypot(u - bi, v - bj) * 0.4, j);
          }
        }
    }
    const L = [];
    for (let i = B; i >= 0; i = von[i])
      L.push([F.x0 + ((i % nx) + 0.5) * ZELLE, F.y0 + (((i / nx) | 0) + 0.5) * ZELLE]);
    L.reverse();
    L[0] = [a[0], a[1]];
    if (L.length < 2) L.push([b[0], b[1]]);
    else L[L.length - 1] = [b[0], b[1]];
    // a straight piece may stand for a bent one when it costs hardly more
    const kosten = (p, q) => {
      const d = ab(p, q),
        n = Math.max(1, Math.ceil(d / 0.25));
      let s = 0;
      for (let i = 0; i < n; i++)
        s += F.c(p[0] + ((q[0] - p[0]) * (i + 0.5)) / n, p[1] + ((q[1] - p[1]) * (i + 0.5)) / n);
      return (s / n) * d;
    };
    const K = [0];
    for (let i = 1; i < L.length; i++) K.push(K[i - 1] + kosten(L[i - 1], L[i]));
    const P = [L[0]];
    for (let i = 0; i < L.length - 1;) {
      let j = L.length - 1;
      while (j > i + 1 && kosten(L[i], L[j]) > (K[j] - K[i]) * 1.06 + 0.15) j--;
      P.push(L[j]);
      i = j;
    }
    return P;
  }
  // which size a line needs: the trades know (VSTROM.quer, VSWASSER.dn), else the usual one
  function groesse(N, n, von, nach, laenge) {
    const f = NETZ[n].art === 'kabel' ? VSTROM.quer : VSWASSER.dn;
    try {
      const q = f && f(N, n, von, nach, laenge);
      if (NETZ[n].q.includes(q)) return q;
    } catch (e) {
      /* the usual size */
    }
    return NETZ[n].q[0];
  }
  function lege(N, n, von, nach) {
    const mA = ort(N, von),
      mB = ort(N, nach, mA);
    if (!mA || !mB) return null;
    const a = ort(N, von, mB),
      b = ort(N, nach, a);
    const kv = N.knoten.get(von[0]),
      kn = N.knoten.get(nach[0]),
      reihe = n === 'pv' && kv.art === 'modul' && kn.art === 'modul' && ab(a, b) < 3, // from module to module along the frame
      innen = reihe || (kv.im || kv.id) === (kn.im || kn.id);
    const P = innen || ab(a, b) < 1.2 ? [a.slice(0, 2), b.slice(0, 2)] : weg(N, a, b);
    if (ab(P[0], P[P.length - 1]) < 0.12 && P.length < 3) P[P.length - 1] = [P[0][0] + 0.12, P[0][1]];
    const laenge = GBFORM.laenge(P);
    return {
      P,
      laenge,
      weg: innen || n === 'rauch' ? 'wand' : 'erde',
      tief: innen ? 0 : NETZ[n].tief,
      q: groesse(N, n, von, nach, laenge),
    };
  }
  function leitung(N, n, von, nach) {
    const w = lege(N, n, von, nach);
    return w && ding(w.P, { netz: n, von, nach, q: w.q, weg: w.weg, tief: w.tief });
  }
  function ding(P, o) {
    // the thing lies along its longest straight part (the show of the trench digs there)
    let b = { l: -1, az: 90 };
    for (let i = 0; i < P.length - 1; i++) {
      const l = ab(P[i], P[i + 1]);
      if (l > b.l)
        b = {
          l,
          az: Math.round((Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) * 180) / Math.PI + 360) % 360,
        };
    }
    const g = GBFORM.legen(
      P.map(q => [q[0], q[1], 1]),
      { b: 0.1, az: b.az }
    );
    return g && { typ: 'leitung', x: g.x, y: g.y, az: g.az, o: Object.assign({}, g.o, o) };
  }
  function folge(items, site) {
    const L = items.filter(it => it.typ === 'leitung');
    if (!L.length) return { weg: [], neu: 0 };
    const weg_ = [];
    let neu = 0,
      N = netz(items, site);
    for (const it of L) {
      const o = it.o;
      if (!o.von || !o.nach) continue; // laid by hand from nowhere: it stays
      if (!N.knoten.has(o.von[0]) || !N.knoten.has(o.nach[0])) {
        weg_.push(it.id);
        continue;
      }
      const f = GBKAT.opts('leitung', o).f,
        P = GBFORM.welt(it, f.p),
        m = ort(N, o.von, P[1]),
        z = ort(N, o.nach, P[P.length - 2]);
      // a building's end may lie anywhere on its wall, a device's end at its connection
      const da = (v, p, soll) => {
        const k = N.knoten.get(v[0]);
        return k.haus ? Math.abs(GBFORM.abstand(k.foot, p[0], p[1])) < 0.12 : ab(p, soll) < 0.08;
      };
      if (da(o.von, P[0], m) && da(o.nach, P[P.length - 1], z)) continue;
      let g;
      if (o.hand) {
        P[0] = [m[0], m[1], 1];
        P[P.length - 1] = [z[0], z[1], 1];
        g = ding(P, {});
      } else {
        const w = lege(N, o.netz, o.von, o.nach);
        g = w && ding(w.P, { weg: o.weg === 'luft' ? 'luft' : w.weg, tief: w.weg === 'erde' ? o.tief || w.tief : 0 });
      }
      if (!g) continue;
      it.x = g.x;
      it.y = g.y;
      it.az = g.az;
      it.o = Object.assign({}, o, g.o);
      neu++;
      N = netz(items, site); // (the next one may share its trench)
    }
    return { weg: weg_, neu };
  }
  // a type of the catalogue for a job: VSKERN.finde('strom', 'station') → the first that does it, or null
  const finde = (gewerk, art) => GBKAT.TYPEN.find(T => T.vs && T.vs.gewerk === gewerk && T.vs.art === art) || null;
  return {
    NETZ,
    HEUTE,
    heuteOk,
    netz,
    inseln,
    bedarf,
    jahr,
    lauf,
    tag,
    pruefe,
    ort,
    lege,
    leitung,
    ding,
    folge,
    finde,
    spanne,
    HAUS,
  };
})();
if (typeof window !== 'undefined') window.VSKERN = VSKERN;
