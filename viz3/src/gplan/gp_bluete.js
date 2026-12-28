// ===================== natur-ernte 1: the bloom calendar – what blooms when, where the gaps are, what fills them (GPBLUETE, pure) =====================
// Falko, 23.12.2026, ticked: „Blühkalender – was wann blüht, wo Lücken sind, welche Pflanze sie füllt“. Pure (no three, no page – tested in node:
// viz3/test/unit/natur_ernte_bluete.test.mjs); gg/gg_bluete.js shows it.
//   GPBLUETE.zeilen({ pflanzen, beete, baeume, db })   the rows: one per kind, earliest first – pflanzen: GPLAN.entries(), beete: [{ name, art, tage, farben, n }]
//                                                 from planned beds, baeume: the trees of today [{ art, x, y }]
//   GPBLUETE.monate(zeilen)                       twelve months: { m, arten, bienen, duft, stand: 'voll' | 'wenig' | 'luecke' | 'ruhe', farben }
//   GPBLUETE.vorschlaege(db, zeilen, m, n, urteil?)   n plants that bloom in month m and suit this garden: [{ p, text, monate, auch }]; urteil(p): what knows its ground and
//                                                 climate (planner: STANDORT.urteil)
//   GPBLUETE.tag(zeilen, m)                       the day of the month (day of the year) on which most of it is in bloom
//   GPBLUETE.platz(p, S, o)                       a good place for one: { x, y, punkte, grund } – sun, soil, border, ways, neighbours
//   GPBLUETE.band(z, W, H) · .bluete(form, farbe, mitte)   the stripe with its blossoms and the drawn blossom (SVG)
// The garden lies at about 400 m in a valley that is late in spring (GPMODEL.leaves): of a month a kind blooms in, its first days still fail. The soil is
// the brook's loam, fresh, pH about 6 (gplan/gplan_rules.js SOIL); the season of the bees is March to October.
import { GPMODEL as M } from './gplan_model.js';
import { GPRULES } from './gplan_rules.js';
import { GPSUN } from './gplan_sun.js';
import { GPBLDATEN as D } from './gp_bluete_daten.js';
export const GPBLUETE = (() => {
  // the first day of each month (day of the year), and of the year after
  const TAG1 = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335, 366];
  const KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const { min, max, round, hypot, abs, sin, cos, PI, floor } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    h01 = M.hash01;
  // ---------------- colours ----------------
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)),
    hex = c => '#' + c.map(v => clamp(round(v), 0, 255).toString(16).padStart(2, '0')).join(''),
    misch = (a, b, t) => {
      const A = rgb(a),
        B = rgb(b);
      return hex(A.map((v, i) => v + (B[i] - v) * t));
    };
  // the word for a blossom's colour
  function farbname(f) {
    const [r, g, b] = rgb(f).map(v => v / 255),
      mx = max(r, g, b),
      mn = min(r, g, b),
      d = mx - mn,
      s = mx ? d / mx : 0;
    if (s < 0.17) return 'weiß';
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h < 12 || h >= 345) return s < 0.45 ? 'rosa' : 'rot';
    if (h < 40) return s < 0.4 ? 'cremeweiß' : 'orange';
    if (h < 66) return s < 0.3 ? 'cremeweiß' : 'gelb';
    if (h < 170) return 'grünlich';
    if (h < 232) return 'blau';
    if (h < 300) return 'violett';
    return 'rosa';
  }
  // ---------------- times ----------------
  // months [from, to] as days of the year: in this valley the first days of a month are still too early, and the last blossoms fade before its end
  function tageAus(mon) {
    if (!mon) return null;
    const eng = mon[0] === mon[1];
    return [TAG1[mon[0] - 1] + (eng ? 3 : 6), TAG1[mon[1]] - (eng ? 3 : 5)];
  }
  // days of one month a kind is in bloom (a range may wrap the year)
  function tageImMonat(t, m) {
    const a = TAG1[m - 1],
      b = TAG1[m] - 1;
    const ov = (x, y) => max(0, min(y, b) - max(x, a) + 1);
    return t[0] <= t[1] ? ov(t[0], t[1]) : ov(t[0], 366) + ov(1, t[1]);
  }
  const merkmal = id => {
    const e = D.ART[id];
    return e
      ? { form: e[0], mitte: e[1], schau: e[2], duft: e[3], biene: e[4], erst: D.ERST.includes(id) }
      : { form: 'schale', mitte: '#d8b84a', schau: 1, duft: 0, biene: 0, erst: false };
  };
  const mitName = e => ({ form: e[0], mitte: e[1], schau: e[2], duft: e[3], biene: e[4], erst: false });
  // ---------------- harvest: the days its own text names („Mitte September“, „Ende Juli bis Mitte August“, „Ab Mitte Juli“), else its months ----------------
  const MONATE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(M.monthName),
    TEIL = { Anfang: [1, 10], Mitte: [11, 20], Ende: [21, 31] };
  const imMonat = (m, d) => min(TAG1[m] - 1, TAG1[m - 1] + d - 1);
  function erntetage(p) {
    const e = p && p.ernte;
    if (!e) return null;
    const def = [TAG1[e.monate[0] - 1], TAG1[e.monate[1]] - 1],
      nam = MONATE.join('|'),
      t = String(e.text || '');
    // „Anfang bis Mitte Juli“, „Mitte bis Ende August“
    let q = new RegExp('(Anfang|Mitte|Ende) bis (Anfang|Mitte|Ende) (' + nam + ')').exec(t);
    if (q) {
      const m = MONATE.indexOf(q[3]) + 1;
      if (M.inMonths(m, e.monate)) return [imMonat(m, TEIL[q[1]][0]), imMonat(m, TEIL[q[2]][1])];
    }
    // „Ende Juli bis Mitte August“
    q = new RegExp('(Anfang|Mitte|Ende) (' + nam + ') bis (?:zu )?(Anfang|Mitte|Ende)[^ ]* (' + nam + ')').exec(t);
    if (q) {
      const a = MONATE.indexOf(q[2]) + 1,
        b = MONATE.indexOf(q[4]) + 1;
      if (M.inMonths(a, e.monate) || M.inMonths(b, e.monate))
        return [imMonat(a, TEIL[q[1]][0]), imMonat(b, TEIL[q[3]][1])];
    }
    // „Mitte Juli bis September“
    q = new RegExp('(Anfang|Mitte|Ende) (' + nam + ') bis (' + nam + ')').exec(t);
    if (q) {
      const a = MONATE.indexOf(q[2]) + 1,
        b = MONATE.indexOf(q[3]) + 1;
      if (M.inMonths(a, e.monate) && M.inMonths(b, e.monate)) return [imMonat(a, TEIL[q[1]][0]), TAG1[b] - 1];
    }
    // cherries ripen by their „Kirschwoche“: the fifth ends June here, each later one about nine days on
    q = /(\d+)\. Kirschwoche/.exec(t);
    if (q) return [176 + (+q[1] - 5) * 9, 191 + (+q[1] - 5) * 9];
    q = new RegExp('(Ab |ab )?(Anfang|Mitte|Ende) (' + nam + ')').exec(t);
    if (q) {
      const m = MONATE.indexOf(q[3]) + 1;
      if (M.inMonths(m, e.monate)) {
        const a = imMonat(m, TEIL[q[2]][0]);
        // „ab …“: until the end of its months; a single third: two weeks of picking
        return q[1] ? [a, max(def[1], a + 13)] : [a, max(a + 13, min(def[1], a + 18))];
      }
    }
    return def;
  }
  // ---------------- the rows ----------------
  const LEER = { pflanzen: [], beete: [], baeume: [] };
  function zeilen(o = {}) {
    const Q = Object.assign({}, LEER, o),
      by = new Map();
    const dazu = (key, z, wo) => {
      let r = by.get(key);
      if (!r) by.set(key, (r = Object.assign({ key, wo: [] }, z, { n: 0 })));
      r.n += z.n || 1;
      if (wo) r.wo.push(wo);
      return r;
    };
    for (const e of Q.pflanzen || []) {
      const p = e && e.p;
      if (!p) continue;
      const q = merkmal(p.id),
        t = p.bluete && !q.erst ? tageAus(p.bluete.monate) : null,
        er = erntetage(p);
      if (!t && !er) continue;
      dazu(
        'p:' + p.id,
        Object.assign(
          {
            id: p.id,
            p,
            name: M.fullName(p),
            quelle: 'plan',
            tage: t ? [t] : [],
            farben: [(p.darstellung && p.darstellung.bluete) || (p.bluete && p.bluete.farbe) || '#f4efe6'],
            ernte: er,
            frucht: (p.darstellung && p.darstellung.frucht) || '#6f9a45',
            n: 1,
          },
          q
        ),
        [e.x, e.y]
      );
    }
    for (const b of Q.beete || []) {
      const art = D.BEETE[b.art] ? b.art : String(b.art).replace(/^k_/, ''), // (k_…: the kinds of the kitchen garden, gp_ernte_arten.js)
        e = D.BEETE[art];
      if (!e || !b.tage || !b.tage.length) continue;
      const r = dazu(
        'b:' + art,
        Object.assign(
          {
            id: art,
            name: e[0],
            quelle: 'beet',
            im: b.name,
            tage: b.tage,
            farben: b.farben && b.farben.length ? b.farben : [e[6] || '#f4efe6'],
            ernte: null,
            n: b.n || 1,
          },
          mitName(e.slice(1))
        ),
        b.wo || null
      );
      if (b.name && r.im && r.im !== b.name && !r.im.includes(b.name)) r.im += ', ' + b.name;
    }
    for (const b of Q.baeume || []) {
      const e = D.HEUTE[b.art];
      if (!e) continue;
      dazu(
        'h:' + b.art,
        Object.assign(
          {
            id: b.art,
            name: e.name,
            quelle: 'heute',
            tage: e.tage,
            farben: [e.farbe],
            ernte: e.ernte || null,
            frucht: e.frucht,
            n: 1,
          },
          mitName(e.m)
        ),
        [b.x, b.y]
      );
    }
    for (const r of by.values()) {
      r.monate = Array.from({ length: 12 }, (_, i) => r.tage.reduce((s, t) => s + tageImMonat(t, i + 1), 0));
      r.erst0 = r.tage.length ? min(...r.tage.map(t => t[0])) : 400 + (r.ernte ? r.ernte[0] : 0);
    }
    return [...by.values()].sort((a, b) => a.erst0 - b.erst0 || a.name.localeCompare(b.name, 'de'));
  }
  // in bloom in a month: at least a week of it
  const blueht = (z, m) => z.monate[m - 1] >= 7;
  const SAISON = [3, 4, 5, 6, 7, 8, 9, 10];
  function monate(Z) {
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1,
        L = Z.filter(z => blueht(z, m)),
        S = L.filter(z => z.schau > 0),
        s = S.reduce((q, z) => q + z.schau, 0);
      return {
        m,
        arten: S.length,
        alle: L.length,
        namen: S.map(z => z.name),
        bienen: L.filter(z => z.biene > 0).length,
        duft: S.filter(z => z.duft > 0).length,
        farben: S.flatMap(z => z.farben.slice(0, 1).map(f => [f, z.schau])),
        ernte: Z.filter(z => z.ernte && tageImMonat(z.ernte, m) >= 5).length,
        stand: !SAISON.includes(m) ? 'ruhe' : !S.length ? 'luecke' : S.length < 2 || s < 3 ? 'wenig' : 'voll',
      };
    });
  }
  // the day to show of a month: when most is in bloom, near its middle if all days are alike
  function tag(Z, m) {
    let b = TAG1[m - 1] + 14,
      bw = -1;
    for (let d = TAG1[m - 1] + 3; d < TAG1[m] - 3; d++) {
      const w =
        Z.reduce(
          (s, z) =>
            s +
            (z.tage.some(t => (t[0] <= t[1] ? d >= t[0] + 3 && d <= t[1] - 3 : d >= t[0] || d <= t[1]))
              ? z.schau + 0.2
              : 0),
          0
        ) -
        abs(d - TAG1[m - 1] - 14) * 0.012;
      if (w > bw) {
        bw = w;
        b = d;
      }
    }
    return b;
  }
  const luecken = Mo => Mo.filter(q => q.stand === 'luecke').map(q => q.m);
  // the word on a month, one sentence
  function satz(Mo, m) {
    const q = Mo[m - 1],
      n = M.monthName(m);
    if (q.stand === 'ruhe')
      return q.arten
        ? `${n}: ${q.namen.slice(0, 2).join(' und ')} – ${q.arten === 1 ? 'eine' : 'einige'} der wenigen Blüten im Winter.`
        : `${n}: Der Garten ruht.`;
    if (q.stand === 'luecke') return `${n}: Es blüht nichts${q.alle ? ', was man vom Weg aus sieht' : ''}.`;
    // the two colours one sees most
    const F = {};
    for (const [f, s] of q.farben) F[farbname(f)] = (F[farbname(f)] || 0) + s;
    const fa = Object.entries(F)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(e => e[0]);
    if (q.arten === 1) return `${n}: Nur ${q.namen[0]} blüht.`;
    return `${n}: ${q.arten} Arten blühen, vor allem ${fa.join(' und ')}${q.bienen ? `; ${q.bienen === q.alle ? 'alle' : q.bienen} für Bienen` : ''}${q.duft ? (q.duft === 1 ? ', eine duftet' : `, ${q.duft} duften`) : ''}.`;
  }
  // ---------------- what fills a gap ----------------
  // how well a plant suits this ground and climate: null – not here; else points and what to mind
  function passt(p, urteil) {
    const u = urteil && urteil(p);
    if (u)
      return u.passt === 'nein'
        ? null
        : { s: u.passt === 'ja' ? 2 : -0.5, acht: ((u.gruende || []).find(g => g.passt === 'knapp') || {}).text || '' };
    // (nobody says: the loam and the winters of the first garden)
    const b = p.boden || {},
      art = b.art || [],
      nass = b.feuchte || [],
      ein = p.form === 'einjaehrig';
    let s = 0,
      acht = '';
    if (!art.some(a => a === 'lehm' || a === 'tonlehm' || a === 'lehmsand')) return null;
    if (b.ph && (b.ph[0] > 6.5 || b.ph[1] < 5.7)) return null;
    if (art.includes('lehm') || art.includes('tonlehm')) s += 1.5;
    else acht = 'etwas Kies oder Sand in den Lehm mischen';
    if (nass.length === 1 && nass[0] === 'trocken') s -= 2.5;
    else if (nass.includes('frisch')) s += 0.5;
    // the valley at 400 m: −20 °C must do no harm to what stays; what flowers before the last frost may lose its blossom
    if (!ein && p.frosthaerte_c > -17) s -= 3.5;
    const bl = p.bluete || {};
    if (!ein && bl.spaetfrost === 'hoch') s -= 4;
    else if (!ein && bl.spaetfrost === 'mittel') s -= 0.8;
    return { s, acht };
  }
  const GROSS = new Set(['baum-stark', 'baum-sehr-stark']);
  function vorschlaege(db, Z, m, n = 3, urteil = null) {
    const schon = new Set(Z.map(z => z.id)),
      namen = new Set(Z.map(z => z.name.split(' ‚')[0])),
      Mo = monate(Z),
      L = [];
    for (const p of (db && db.list) || []) {
      const q = merkmal(p.id);
      if (schon.has(p.id) || q.erst || !p.bluete || q.schau < 1) continue;
      const t = tageAus(p.bluete.monate),
        im = Array.from({ length: 12 }, (_, i) => tageImMonat(t, i + 1));
      if (im[m - 1] < 12) continue;
      const pa = passt(p, urteil);
      if (!pa) continue;
      // a forest tree for one month of blossom is no answer in a garden
      if (GROSS.has(p.nachbarrecht)) continue;
      const auch = Mo.filter(k => k.m !== m && k.stand !== 'ruhe' && im[k.m - 1] >= 12),
        // at its best in just this month: near the middle of its time
        mi = (t[0] + t[1]) / 2,
        hoch = 1 - min(1, abs(mi - (TAG1[m - 1] + 15)) / ((t[1] - t[0]) / 2 + 12)),
        s =
          pa.s +
          hoch * 3.4 +
          q.schau * 2.4 +
          q.biene * 1.2 +
          q.duft * 1.1 +
          min(
            2.4,
            auch.reduce((a, k) => a + (k.stand === 'luecke' ? 1 : k.stand === 'wenig' ? 0.6 : 0.1), 0)
          ) +
          (p.ernte ? 0.6 : 0) -
          (p.schicht === 'baum' ? 2.6 : p.schicht === 'kleinbaum' ? 0.8 : 0) -
          (namen.has(p.name) ? 2.5 : 0) -
          // a bean flowers, but nobody plants it for that
          (p.form === 'einjaehrig' && !(p.funktionen || []).includes('zier') && q.schau < 2 ? 2.5 : 0);
      L.push({
        p,
        q,
        s,
        acht: pa.acht,
        im,
        auch: auch.filter(k => k.stand !== 'voll').map(k => k.m),
        farbe: farbname(p.bluete.farbe || '#ffffff'),
      });
    }
    const out = [];
    while (out.length < n && L.length) {
      // the next one: not the same storey and colour as those before
      let b = -1,
        bw = -Infinity;
      L.forEach((e, i) => {
        if (out.some(o => o.p.name === e.p.name)) return;
        const w =
          e.s -
          out.filter(o => o.p.schicht === e.p.schicht).length * 1.9 -
          out.filter(o => o.farbe === e.farbe).length * 0.9 -
          out.filter(o => o.q.form === e.q.form).length * 0.4;
        if (w > bw) {
          bw = w;
          b = i;
        }
      });
      if (b < 0) break;
      out.push(L.splice(b, 1)[0]);
    }
    return out.map(e => ({
      p: e.p,
      name: M.fullName(e.p),
      farbe: e.p.bluete.farbe,
      merkmal: e.q,
      monate: e.p.bluete.monate,
      auch: e.auch,
      acht: e.acht,
      punkte: +e.s.toFixed(2),
      text: grund(e),
    }));
  }
  function grund(e) {
    const p = e.p,
      q = e.q,
      T = [M.monthRange(p.bluete.monate).replace('–', ' bis ')];
    if (q.duft === 2) T.push('duftet');
    if (q.biene === 2) T.push('voller Bienen');
    if (p.ernte && (p.funktionen || []).some(f => f === 'ertrag' || f === 'gewuerz')) T.push('auch zum Ernten');
    const h = M.finalSize(p).h;
    T.push(h < 1 ? round(h * 20) * 5 + ' cm' : M.de(h, h < 3 ? 1 : 0) + ' m hoch');
    return T.join(' · ');
  }
  // ---------------- a good place ----------------
  // how many of a kind one sets together: a tree alone, perennials in threes and fives
  function anzahl(p) {
    if (
      p.einzeln || // (one big thing: a bed, a fire place – gg/gg_ernte.js)
      p.schicht === 'baum' ||
      p.schicht === 'kleinbaum' ||
      p.schicht === 'strauch' ||
      p.schicht === 'kletter'
    )
      return 1;
    const w = (p.breite_m[0] + p.breite_m[1]) / 2;
    return p.form === 'zwiebel' && w < 0.2 ? 9 : w < 0.36 ? 7 : w < 0.75 ? 5 : 3;
  }
  // the places of the group round its middle: a loose cluster, never a row
  function gruppe(p, x, y, k = 0) {
    const n = anzahl(p),
      w = (p.breite_m[0] + p.breite_m[1]) / 2;
    if (n === 1) return [[x, y]];
    const a = max(0.16, w * 0.78),
      out = [];
    for (let i = 0; i < n; i++) {
      const r = i ? a * Math.sqrt(i) * 0.95 : 0,
        t = i * 2.39996 + h01(p.id + k) * 6.283;
      out.push([
        x + cos(t) * r * 1.12 + (h01(p.id + k + 'x' + i) - 0.5) * a * 0.28,
        y + sin(t) * r * 0.92 + (h01(p.id + k + 'y' + i) - 0.5) * a * 0.28,
      ]);
    }
    return out;
  }
  // the share of a June day in shade, as the adviser reckons it (gplan_rules.js 8): the buildings, the trees of today, what is planned
  function schattenteil(x, y, S, P0) {
    const cs = [];
    for (const b of S.buildings || []) if (b.h) cs.push({ foot: b.foot, h: b.h });
    for (const t of S.trees || [])
      cs.push({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] } });
    for (const e of P0) if (e.holz) cs.push({ x: e.x, y: e.y, c: M.crown(e.p, M.sizeAt(e.p, 8, 'platz')) });
    return cs.length ? GPSUN.shadeShare(x, y, 0.25, cs, 2026, 6, 21, 30).share : 0;
  }
  // S: GPLAN.site(); o: { pflanzen: [{ x, y, p }], sperren: [polygon …] planned things, leer: [polygon …] planned beds with nothing in them, legal: Map,
  // sonne(x, y) → hours or undefined, haus: [[x, y] …] where people sit }
  function platz(p, S, o = {}) {
    if (!S || !S.boundary || S.boundary.length < 3) return null;
    const { inPoly, edgeDist, lineDist } = GPRULES,
      baum = p.schicht === 'baum' || p.schicht === 'kleinbaum',
      holz = baum || p.schicht === 'strauch',
      kletter = p.schicht === 'kletter',
      G = M.sizeAt(p, 999, 'platz'),
      R = G.w / 2,
      n = anzahl(p),
      // how far the group reaches
      rg = n > 1 ? max(...gruppe(p, 0, 0).map(q => hypot(q[0], q[1]))) + R : baum ? min(R, 1) : R,
      B = S.boundary,
      legal = o.legal && o.legal.get(p.nachbarrecht),
      grenz = max(legal ? legal.abstand_m || 0 : 0, holz ? min(R, 2) : rg + 0.3),
      nurSonne = p.licht.length === 1 && p.licht[0] === 'sonne',
      schatten = p.licht.includes('schatten'),
      nass = (p.boden && p.boden.feuchte) || [],
      stau = p.boden && p.boden.staunaesse === 'nein',
      P0 = (o.pflanzen || []).map(e => ({
        x: e.x,
        y: e.y,
        p: e.p,
        R: M.sizeAt(e.p, 999, 'platz').w / 2,
        holz: M.isTree(e.p) || e.p.schicht === 'strauch',
      })),
      frei = o.sperren || [],
      x0 = min(...B.map(q => q[0])),
      x1 = max(...B.map(q => q[0])),
      y0 = min(...B.map(q => q[1])),
      y1 = max(...B.map(q => q[1])),
      glocke = (v, a, b) => Math.exp(-(((v - a) / b) ** 2)),
      L = [];
    for (let x = x0; x <= x1; x += 0.5)
      for (let y = y0; y <= y1; y += 0.5) {
        if (!inPoly(x, y, B)) continue;
        const dg = edgeDist(x, y, B);
        if (dg < grenz) continue;
        // an empty bed waits for just this
        const imBeet =
          !holz && !kletter && (o.leer || []).some(q => inPoly(x, y, q) && edgeDist(x, y, q) >= min(rg * 0.55, 0.4));
        let ok = true,
          dh = 99,
          haus = null;
        for (const b of S.buildings || []) {
          const d = inPoly(x, y, b.foot) ? 0 : edgeDist(x, y, b.foot);
          if (d < (baum ? R * 0.9 + 0.5 : holz ? R + 0.4 : kletter ? 0.3 : rg + 0.35)) {
            ok = false;
            break;
          }
          if (d < dh && b.key !== 'pavillon') {
            dh = d;
            haus = b;
          }
        }
        if (!ok) continue;
        let dw = 99;
        for (const w of S.paths || []) dw = min(dw, lineDist(x, y, w));
        dw -= S.pathW || 0.6;
        if (!imBeet && dw < (baum ? max(1, R * 0.55) : rg + 0.12)) continue;
        if (S.bridge && (inPoly(x, y, S.bridge) || edgeDist(x, y, S.bridge) < 1.5 + rg)) continue;
        const db = S.brook ? S.brook(x, y) : 99;
        if (db < (S.ditch || 2.25) + 0.6 + (holz ? 0.8 : rg) || (stau && db < (S.wet || 6) + 0.3)) continue;
        for (const q of frei) {
          if (inPoly(x, y, q) || edgeDist(x, y, q) < (baum ? R * 0.7 + 0.3 : holz ? R * 0.8 + 0.2 : rg + 0.15)) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        let unter = false;
        for (const t of S.trees || []) {
          const d = hypot(t[0] - x, t[1] - y);
          if (d < (holz ? t[2] * 0.8 + R : 0.9 + rg)) {
            ok = false;
            break;
          }
          if (d < t[2] + 0.4) unter = true;
        }
        if (!ok || (unter && nurSonne)) continue;
        let nah = 99;
        for (const e of P0) {
          const d = hypot(e.x - x, e.y - y),
            need =
              holz && e.holz
                ? (R + e.R) * 0.92
                : e.holz
                  ? min(e.R, 1.2) * 0.6 + rg
                  : holz
                    ? min(R, 1.2) * 0.6 + e.R
                    : rg + e.R * 0.9;
          if (d < need) {
            ok = false;
            break;
          }
          nah = min(nah, d - need);
        }
        if (!ok) continue;
        for (const u of p.unvertraeglich || [])
          if (P0.some(e => (u.mit === e.p.id || u.mit === '*') && hypot(e.x - x, e.y - y) < (u.radius_m || R)))
            ok = false;
        if (!ok) continue;
        // where one passes and sits: herbs and flowers beside the way and near the house, shrubs a little back, trees out on the lawn
        let s = 0;
        const dHaus = o.haus && o.haus.length ? min(...o.haus.map(q => hypot(q[0] - x, q[1] - y))) : dh;
        if (baum) s += glocke(dw, 3.5, 3) + glocke(dh, 8, 6) + 0.6 * glocke(dg, grenz + 1, 2.5);
        else if (holz) s += glocke(dw, 1.6 + R, 2.2) + 0.7 * glocke(dg, grenz + 0.3, 1.6) + 0.5 * glocke(dh, 5, 4);
        else s += 1.3 * glocke(dw, rg + 0.35, 1.1) + 1.1 * glocke(dHaus, 3.5, 3.5);
        // plants stand together – not strewn over the lawn
        if (P0.length) s += (holz ? 0.4 : 1) * glocke(nah, 0.15, 1.1);
        if (imBeet) s += 3.4;
        if (kletter) s += 2.5 * glocke(dh, 0.4, 0.4);
        if (nass.includes('feucht')) s += 0.6 * glocke(db, 5, 3);
        else if (nass.includes('trocken')) s += 0.3 * clamp((db - 6) / 10, 0, 1);
        if (unter) s += schatten ? 0.8 : -0.3;
        L.push({ x, y, s: s + h01(p.id + x + ',' + y) * 0.05, dw, dh, db, nah, haus, unter, imBeet });
      }
    if (!L.length) return null;
    L.sort((a, b) => b.s - a.s);
    // the best of different corners; the sun decides among them – first by the adviser's own reckoning, so that it has nothing to say afterwards
    const K = [],
      dunkel = nurSonne ? 0.5 : schatten ? 2 : 0.8;
    for (const e of L) {
      if (K.every(q => hypot(q.x - e.x, q.y - e.y) > 1.6)) K.push(e);
      if (K.length >= (dunkel < 1 ? 64 : 22)) break;
    }
    if (dunkel < 1) {
      for (const e of K) {
        const zuviel = schattenteil(e.x, e.y, S, P0) - dunkel + 0.05;
        if (zuviel > 0) e.s -= 1.4 + 5 * zuviel;
      }
      K.sort((a, b) => b.s - a.s);
      K.length = min(K.length, 22);
    }
    if (o.sonne)
      for (const e of K) {
        const h = o.sonne(e.x, e.y);
        if (!Number.isFinite(h)) continue;
        e.h = h;
        e.s += nurSonne
          ? clamp((h - 6) * 0.55, -3, 0.9)
          : schatten
            ? clamp((5 - h) * 0.3, -1.2, 0.8)
            : clamp((h - 3) * 0.4, -1.5, 0.6);
      }
    K.sort((a, b) => b.s - a.s);
    const e = K[0],
      W = [];
    if (e.imBeet) W.push('im leeren Beet');
    else if (e.nah < 1.2) W.push('neben deinen anderen Pflanzen');
    else if (e.dw < 2.2) W.push('gleich am Weg');
    else if (e.haus && e.dh < 6) W.push(M.de(e.dh, 0) + ' m vom ' + (e.haus.g === 'f' ? 'Haus' : e.haus.name));
    else if (e.db < 8) W.push('nah am Bach');
    else W.push('frei auf dem Rasen');
    if (Number.isFinite(e.h)) W.push(M.de(e.h, 0) + ' Stunden Sonne im Juni');
    return { x: e.x, y: e.y, punkte: gruppe(p, e.x, e.y), h: e.h, grund: W.join(', ') };
  }
  // ---------------- drawn blossoms (SVG, about 20 units across, the middle at 0, 0) ----------------
  const r1 = v => String(round(v * 10) / 10);
  function bluete(form, farbe, mitte = '#d8b84a') {
    const dunkel = misch(farbe, '#3a2a30', 0.34),
      tief = misch(farbe, '#3a2a30', 0.16),
      hell = misch(farbe, '#ffffff', 0.4),
      gruen = '#6d8a48',
      st = `stroke="${dunkel}" stroke-width=".55" stroke-linejoin="round"`,
      kranz = (n, d, f = farbe, w = 0, extra = st) =>
        Array.from(
          { length: n },
          (_, i) => `<path d="${d}" fill="${f}" ${extra} transform="rotate(${r1((i * 360) / n + w)})"/>`
        ).join(''),
      punkte = (L, r, f = farbe) =>
        L.map(
          ([x, y, s = 1]) =>
            `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r * s)}" fill="${f}" stroke="${dunkel}" stroke-width=".35"/>`
        ).join(''),
      stiel = (d, w = 0.9) =>
        `<path d="${d}" fill="none" stroke="${gruen}" stroke-width="${w}" stroke-linecap="round"/>`,
      auge = (r, f = mitte) => `<circle r="${r}" fill="${f}" stroke="${misch(f, '#2a1c14', 0.35)}" stroke-width=".4"/>`;
    // a small flower of five dots at a place
    const klein = (x, y, r, f = farbe, k = 0) =>
      Array.from({ length: 5 }, (_, i) => {
        const a = (i * 72 + k * 31) * (PI / 180);
        return `<circle cx="${r1(x + cos(a) * r)}" cy="${r1(y + sin(a) * r)}" r="${r1(r * 0.72)}" fill="${f}" stroke="${dunkel}" stroke-width=".25"/>`;
      }).join('') + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r * 0.42)}" fill="${mitte}"/>`;
    switch (form) {
      case 'schale': {
        // apple, cherry, plum: five round petals, a brush of stamens
        const fad = Array.from({ length: 9 }, (_, i) => {
          const a = (i * 40 + 12) * (PI / 180),
            r = i % 2 ? 4.4 : 3.3;
          return `<path d="M0 0L${r1(cos(a) * r)} ${r1(sin(a) * r)}" stroke="${misch(mitte, '#ffffff', 0.35)}" stroke-width=".45"/><circle cx="${r1(cos(a) * r)}" cy="${r1(sin(a) * r)}" r=".72" fill="${mitte}"/>`;
        }).join('');
        return (
          kranz(5, 'M0 -1.2C-4.9 -2.6 -5.7 -8.6 -1.4 -9.8Q0 -10.1 1.4 -9.8C5.7 -8.6 4.9 -2.6 0 -1.2Z') +
          kranz(5, 'M0 -2C-.9 -4 -.6 -6.4 0 -7.6C.6 -6.4 .9 -4 0 -2Z', tief, 0, 'opacity=".45"') +
          fad
        );
      }
      case 'rose5':
        return (
          kranz(
            5,
            'M0 -1C-5.4 -2.6 -6.6 -8.6 -2.8 -9.9C-1.3 -10.3 -.4 -9.4 0 -8.5C.4 -9.4 1.3 -10.3 2.8 -9.9C6.6 -8.6 5.4 -2.6 0 -1Z'
          ) +
          kranz(5, 'M0 -.6C-2.6 -1.6 -2.6 -4.6 0 -5C2.6 -4.6 2.6 -1.6 0 -.6Z', hell, 0, 'opacity=".8"') +
          Array.from(
            { length: 12 },
            (_, i) =>
              `<circle cx="${r1(cos(i * 0.524) * 2.9)}" cy="${r1(sin(i * 0.524) * 2.9)}" r=".62" fill="${mitte}"/>`
          ).join('') +
          auge(1.3, misch(mitte, '#6a7a2a', 0.35))
        );
      case 'rose':
        return (
          kranz(6, 'M0 0C-6 -2.4 -6.4 -9 0 -9.8C6.4 -9 6 -2.4 0 0Z') +
          kranz(5, 'M0 0C-4.6 -2 -4.8 -6.6 0 -7.2C4.8 -6.6 4.6 -2 0 0Z', misch(farbe, '#ffffff', 0.12), 24) +
          kranz(4, 'M0 0C-3 -1.4 -3.2 -4.3 0 -4.8C3.2 -4.3 3 -1.4 0 0Z', tief, 50) +
          `<path d="M-1.6 .4C-1.6 -1.8 1.6 -1.8 1.5 .2C1.3 1.6 -.6 1.6 -.5 .3" fill="none" stroke="${dunkel}" stroke-width=".7" stroke-linecap="round"/>`
        );
      case 'stern':
        return kranz(5, 'M0 .4C-2.9 -1.8 -2.5 -6.4 0 -9.9C2.5 -6.4 2.9 -1.8 0 .4Z') + auge(1.9);
      case 'lilie':
        return (
          kranz(3, 'M0 0C-4.4 -2.6 -3.4 -8 0 -10C3.4 -8 4.4 -2.6 0 0Z', tief, 60) +
          kranz(3, 'M0 0C-3.6 -2.6 -2.8 -8 0 -10C2.8 -8 3.6 -2.6 0 0Z') +
          kranz(6, 'M0 -1L0 -5.4', 'none', 20, `stroke="${mitte}" stroke-width=".6"`)
        );
      case 'kreuz':
        return (
          [
            [-4.6, 2.4],
            [4.8, 1.6],
            [0, -4.6],
            [0.4, 5.4],
          ]
            .map(
              ([x, y], i) =>
                `<g transform="translate(${x} ${y}) rotate(${i * 21}) scale(.5)">${kranz(4, 'M0 0C-4 -2 -3.4 -8.4 0 -9.6C3.4 -8.4 4 -2 0 0Z')}${auge(1.8)}</g>`
            )
            .join('') + ''
        );
      case 'korb':
        return (
          kranz(13, 'M0 -2C-1.9 -4 -1.8 -8.8 0 -9.9C1.8 -8.8 1.9 -4 0 -2Z', misch(farbe, '#3a2a30', 0.08), 13.8) +
          kranz(13, 'M0 -2C-1.7 -4 -1.7 -8.4 0 -9.6C1.7 -8.4 1.7 -4 0 -2Z') +
          auge(3.3) +
          Array.from(
            { length: 8 },
            (_, i) =>
              `<circle cx="${r1(cos(i * 0.785) * 2)}" cy="${r1(sin(i * 0.785) * 2)}" r=".45" fill="${misch(mitte, '#ffffff', 0.35)}"/>`
          ).join('')
        );
      case 'mohn':
        return (
          kranz(2, 'M0 0C-8.6 -1 -8.4 -9.6 0 -9.8C8.4 -9.6 8.6 -1 0 0Z', tief) +
          kranz(2, 'M0 0C-8.2 -1 -8 -9 0 -9.2C8 -9 8.2 -1 0 0Z', farbe, 90) +
          Array.from(
            { length: 10 },
            (_, i) => `<circle cx="${r1(cos(i * 0.628) * 3)}" cy="${r1(sin(i * 0.628) * 3)}" r=".6" fill="${mitte}"/>`
          ).join('') +
          auge(1.8)
        );
      case 'dolde': {
        // a flat head of many small flowers on rays
        const L = [
          [-8, -1.6],
          [-5.4, -4.6],
          [-2, -6.3],
          [2, -6.3],
          [5.4, -4.6],
          [8, -1.6],
          [-4.4, -1.4],
          [0, -2.6],
          [4.4, -1.4],
        ];
        return (
          L.map(([x, y]) => stiel(`M0 8.6Q${r1(x * 0.35)} ${r1(3 + y * 0.2)} ${r1(x)} ${r1(y + 1)}`, 0.5)).join('') +
          stiel('M0 10L0 7.6', 1) +
          L.map(([x, y], i) => klein(x, y, 1.75, farbe, i)).join('')
        );
      }
      case 'kugel': {
        const L = [];
        for (let i = 0; i < 22; i++) {
          const a = i * 2.39996,
            r = 6.4 * Math.sqrt(i / 22);
          L.push([cos(a) * r, sin(a) * r - 2.4, 1 - 0.25 * (r / 6.4)]);
        }
        return stiel('M0 10L0 2', 1.1) + `<circle cy="-2.4" r="7" fill="${tief}" opacity=".8"/>` + punkte(L, 1.7);
      }
      case 'kopf':
        // thyme: small heads at the ends of leafy twigs
        return (
          stiel('M-1 10Q-3.6 4 -4.6 -1M0 10Q0 2 0 -4M1 10Q3.6 4 4.8 0', 0.8) +
          `<path d="M-3.6 5.5l-2.6 -1M-4.4 3l-2.4 -.2M.1 4.4l2.6 -1.2M0 1.6l-2.6 -1M3.4 5.6l2.6 -.6" stroke="${gruen}" stroke-width="1.5" stroke-linecap="round"/>` +
          klein(-4.8, -3, 1.5, farbe, 1) +
          klein(-3.4, -1.4, 1.2, farbe, 2) +
          klein(0, -6.4, 1.7, farbe, 3) +
          klein(-1.3, -4.4, 1.2, farbe, 0) +
          klein(1.4, -4.6, 1.2, farbe, 4) +
          klein(5, -2, 1.5, farbe, 5) +
          klein(3.9, -0.4, 1.1, farbe, 2)
        );
      case 'aehre': {
        // lavender, sage, delphinium: whorls of small lips up a stem
        let s = stiel('M0 10L0 -8.6', 0.9);
        for (let i = 0; i < 6; i++) {
          const y = 5.4 - i * 2.6,
            b = 3.5 - i * 0.42;
          s += `<path d="M0 ${r1(y)}C${r1(-b)} ${r1(y - 0.2)} ${r1(-b - 0.8)} ${r1(y - 2.6)} ${r1(-b * 0.5)} ${r1(y - 2.9)}C0 ${r1(y - 2.8)} -.4 ${r1(y - 1)} 0 ${r1(y)}Z" fill="${i % 2 ? farbe : tief}" ${st}/><path d="M0 ${r1(y)}C${r1(b)} ${r1(y - 0.2)} ${r1(b + 0.8)} ${r1(y - 2.6)} ${r1(b * 0.5)} ${r1(y - 2.9)}C0 ${r1(y - 2.8)} .4 ${r1(y - 1)} 0 ${r1(y)}Z" fill="${i % 2 ? tief : farbe}" ${st}/>`;
        }
        return s + `<circle cy="-9" r="1" fill="${mitte}"/>`;
      }
      case 'rispe': {
        const L = [
          [0, -8],
          [-2.6, -5.6],
          [2.6, -5.8],
          [-4.6, -2.4],
          [0, -3.4],
          [4.6, -2.6],
          [-2.4, 0],
          [2.6, 0.2],
        ];
        return (
          stiel('M0 10L0 -5', 1) +
          stiel('M0 5L-4 -1M0 5L4 -1M0 2L-2.4 -4M0 2L2.4 -4', 0.5) +
          L.map(([x, y], i) => klein(x, y, 1.9, farbe, i)).join('')
        );
      }
      case 'traube': {
        const L = [
          [1.2, -5.4],
          [-1.7, -3.4],
          [2, -1.6],
          [-1.4, 0.4],
          [1.8, 2.4],
          [-0.8, 4.4],
          [0.8, 6.6],
        ];
        return (
          stiel('M-3 -9.6Q0 -9.8 .2 -6L.4 8', 0.8) +
          L.map(([x, y], i) => klein(x, y, 1.75 - i * 0.1, farbe, i)).join('')
        );
      }
      case 'glocke': {
        const g = (x, y, s, w) =>
          `<g transform="translate(${x} ${y}) rotate(${w}) scale(${s})"><path d="M-3 -4.6C-4.6 -1.4 -4 2.6 -5.4 5.4Q-3.6 4.6 -2.6 6.4Q-.9 4.8 0 6.6Q.9 4.8 2.6 6.4Q3.6 4.6 5.4 5.4C4 2.6 4.6 -1.4 3 -4.6Z" fill="${farbe}" ${st}/><path d="M-1 -4C-1.8 -1 -1.4 2 -1.8 4.6" fill="none" stroke="${tief}" stroke-width=".8"/><path d="M-3.4 -4.2Q0 -7.4 3.4 -4.2Q0 -3 -3.4 -4.2Z" fill="${gruen}"/></g>`;
        return (
          stiel('M-8 -8.6Q0 -10.4 7 -6.4', 0.9) + g(-4.6, -2.4, 0.74, 8) + g(4.4, 1.4, 0.8, -10) + g(0, -1.4, 0.5, 0)
        );
      }
      case 'trichter':
        return (
          kranz(5, 'M0 0C-6.4 -3 -5.6 -7.6 -2.4 -8.6Q-.6 -9.2 0 -10Q.6 -9.2 2.4 -8.6C5.6 -7.6 6.4 -3 0 0Z') +
          kranz(5, 'M0 0L0 -7.4', 'none', 0, `stroke="${tief}" stroke-width=".7"`) +
          `<circle r="2.8" fill="${misch(farbe, mitte, 0.6)}"/>` +
          auge(1.2)
        );
      case 'falter':
        return (
          stiel('M0 10Q1 6 0 2.6', 0.9) +
          `<path d="M0 2.6C-9 3 -10.4 -6 -4.4 -8.4Q-1.6 -9.4 0 -7.2Q1.6 -9.4 4.4 -8.4C10.4 -6 9 3 0 2.6Z" fill="${farbe}" ${st}/><path d="M0 3C-4.8 2.6 -5 -1.6 -2.2 -2.6Q0 -3 2.2 -2.6C5 -1.6 4.8 2.6 0 3Z" fill="${mitte}" ${st}/><path d="M0 -2.4L0 2.4" stroke="${dunkel}" stroke-width=".5"/>`
        );
      case 'narzisse':
        return (
          kranz(6, 'M0 0C-3.8 -2.6 -3.4 -7.6 0 -10C3.4 -7.6 3.8 -2.6 0 0Z') +
          `<circle r="4" fill="${mitte}" stroke="${misch(mitte, '#5a2a0a', 0.35)}" stroke-width=".6"/>` +
          Array.from(
            { length: 10 },
            (_, i) =>
              `<circle cx="${r1(cos(i * 0.628) * 3.9)}" cy="${r1(sin(i * 0.628) * 3.9)}" r=".95" fill="${mitte}" stroke="${misch(mitte, '#5a2a0a', 0.35)}" stroke-width=".35"/>`
          ).join('') +
          `<circle r="2.2" fill="${misch(mitte, '#5a2a0a', 0.4)}"/><circle r=".9" fill="#f2dc7a"/>`
        );
      case 'tulpe':
        return (
          stiel('M0 10L0 3', 1.1) +
          `<path d="M-5.6 -8.4Q-3.4 -6.4 -2.6 -5Q-1.4 -8 0 -9.8Q1.4 -8 2.6 -5Q3.4 -6.4 5.6 -8.4C7 -2 5.4 4 0 4.2C-5.4 4 -7 -2 -5.6 -8.4Z" fill="${farbe}" ${st}/><path d="M0 -9.4C-3.4 -4 -3 2 0 4C3 2 3.4 -4 0 -9.4Z" fill="${tief}" ${st}/>`
        );
      case 'akelei':
        return (
          stiel('M0 -10L0 -5.6', 0.9) +
          `<path d="M-6.4 -9C-5.4 -5 -4 -3 -2 -2M6.4 -9C5.4 -5 4 -3 2 -2M-2.6 -9.8C-2 -6 -1 -4 0 -3M2.6 -9.8C2 -6 1 -4 0 -3" fill="none" stroke="${farbe}" stroke-width="1.7" stroke-linecap="round"/>` +
          `<path d="M0 -4C-4 -4 -9.6 .6 -9.8 4C-6 4.6 -2.4 2.6 0 -1C2.4 2.6 6 4.6 9.8 4C9.6 .6 4 -4 0 -4Z" fill="${farbe}" ${st}/><path d="M-4.6 0C-5 4.4 -3 6.8 0 7C3 6.8 5 4.4 4.6 0C2 -2.4 -2 -2.4 -4.6 0Z" fill="${misch(farbe, '#ffffff', 0.62)}" ${st}/>` +
          stiel('M-1.4 6.6L-1.8 9.4M0 6.8L0 9.9M1.4 6.6L1.8 9.4', 0.5).replaceAll(gruen, mitte)
        );
      case 'katze': {
        // the willow's silver catkins with their yellow stamens
        const k = (x, y, w) =>
          `<g transform="translate(${x} ${y}) rotate(${w})"><ellipse rx="2.7" ry="4.4" fill="${misch(farbe, '#eef0ea', 0.35)}" ${st}/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${r1(cos(i * 2.4) * 2.3 * Math.sqrt((i + 1) / 12))}" cy="${r1(sin(i * 2.4) * 4 * Math.sqrt((i + 1) / 12))}" r=".62" fill="${mitte}"/>`).join('')}</g>`;
        return (
          `<path d="M-3 10Q-1 2 2.4 -9.4" fill="none" stroke="#7a5a3c" stroke-width="1.3" stroke-linecap="round"/>` +
          k(-4.4, 1.8, -28) +
          k(3.4, 0.2, 26) +
          k(-0.4, -5.6, -16)
        );
      }
      case 'kaetzchen': {
        const k = (x, y, l, w) =>
          `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M0 0C-2.2 1 -2.2 ${l - 1} 0 ${l}C2.2 ${l - 1} 2.2 1 0 0Z" fill="${farbe}" ${st}/>${Array.from({ length: 5 }, (_, i) => `<path d="M-1.5 ${r1(1.4 + (i * (l - 2.4)) / 5)}q1.5 1 3 0" fill="none" stroke="${mitte}" stroke-width=".7"/>`).join('')}</g>`;
        return (
          `<path d="M-9 -8Q0 -10 8.6 -6.6" fill="none" stroke="#7a5a3c" stroke-width="1.2" stroke-linecap="round"/>` +
          k(-4.6, -8.8, 14, 6) +
          k(0.6, -9, 16.5, -2) +
          k(5, -7.8, 12.5, -8)
        );
      }
      default:
        return kranz(5, 'M0 0C-3.8 -2 -3.8 -8.4 0 -9.6C3.8 -8.4 3.8 -2 0 0Z') + auge(2);
    }
  }
  // ---------------- a kind's stripe: a soft band in its colour with blossoms strewn along it ----------------
  // → { pfade: [SVG path], blueten: [{ x, y, s, w, f }] } for a track W wide and H high; f: which of its colours
  const X = (d, W) => ((d - 1) / 365) * W;
  function band(z, W, H) {
    const pfade = [],
      bl = [],
      cy = H / 2;
    let nr = 0;
    for (const t0 of z.tage)
      for (const t of t0[0] <= t0[1]
        ? [t0]
        : [
            [t0[0], 366],
            [1, t0[1]],
          ]) {
        const a = X(t[0], W),
          b = X(t[1] + 1, W),
          l = b - a,
          st = t0[2] ?? 1,
          hh = (H * 0.27 + 0.8) * (0.62 + 0.38 * st),
          rand = min(l * 0.42, 26),
          // it begins with a few blossoms, stands full, fades – and its edge is no ruler's
          h = x =>
            hh *
            Math.sqrt(clamp(min(x - a, b - x) / rand, 0, 1)) *
            (0.86 + 0.14 * sin(x * 0.21 + h01(z.key) * 9) + 0.07 * sin(x * 0.53 + h01(z.key + 'b') * 9)),
          N = max(5, round(l / 7)),
          o = [],
          u = [];
        for (let i = 0; i <= N; i++) {
          const x = a + (l * i) / N;
          o.push(r1(x) + ' ' + r1(cy - h(x)));
          u.push(r1(x) + ' ' + r1(cy + h(x) * 0.96));
        }
        pfade.push('M' + o.join('L') + 'L' + u.reverse().join('L') + 'Z');
        // blossoms: closer in the middle of its time, a little up and down, none like the next
        const schritt = (H * 0.72) / (0.7 + 0.3 * st);
        for (let x = a + schritt * (0.42 + 0.3 * h01(z.key + 'a')); x < b - schritt * 0.3;) {
          const k = z.key + nr++,
            mitte = clamp(min(x - a, b - x) / rand, 0, 1);
          bl.push({
            x: x + (h01(k + 'x') - 0.5) * schritt * 0.3,
            y: cy + (h01(k + 'y') - 0.5) * H * 0.2,
            s: (0.56 + 0.38 * mitte) * (0.86 + 0.28 * h01(k + 's')) * (0.8 + 0.2 * st),
            w: round((h01(k + 'w') - 0.5) * 50),
            f: floor(h01(k + 'f') * max(1, z.farben.length)),
          });
          x += schritt * (0.82 + 0.42 * h01(k + 'n'));
        }
      }
    return { pfade, blueten: bl };
  }
  return {
    TAG1,
    KURZ,
    MONATE,
    SAISON,
    DATEN: D,
    merkmal,
    farbname,
    misch,
    tageAus,
    tageImMonat,
    erntetage,
    zeilen,
    monate,
    luecken,
    satz,
    tag,
    passt,
    vorschlaege,
    anzahl,
    gruppe,
    platz,
    bluete,
    band,
    X,
    abs,
  };
})();
