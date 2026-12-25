// ===================== V42: what stands in the rain, and a roof over it (GGFDACH) =====================
// Falko, 25.12.2026, 0:23: „Sie können auch im Freien stehen, aber dann kommt eben der Hinweis und die Option, sie zu überdachen.“ A machine of the workshop that must not get wet and stands
// under the open sky says so in its properties, in one quiet sentence; one button puts a roof over it and over its neighbours that have none either – one step of „Rückgängig“. Roofs count
// wherever they come from: today's lean-to, the carport, the garage, a workshop or a tent of the draft.
//   GGFDACH.daecher(without)     → [{ key, x, y, az, w, d }] all roofs of the garden, x along w (without: keys of the draft that do not count)
//   GGFDACH.lokal(P, L)          the same as rectangles [x0, x1, y0, y1] in the frame of P { x, y, az }        .baeume(P)  trunks near it [[x, y, crown] …]
//   GGFDACH.nass(key)            does it stand outside although it should not: 'muss' | 'soll' | ''
//   GGFDACH.vorschlag(key)       → { L: [{ typ, x, y, az, o }] the roof, namen: what gets dry, w, d, eur, zelt } or null: no room        .setze(key, 'zelt')
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
import { GPLAN } from '../gplan/gplan.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FDACH } from '../fert/fert_dach.js';
import { GGWERK } from './gg_werkstatt.js';
export const GGFDACH = (() => {
  const { min, max, abs, hypot, round } = Math,
    { n360, r2 } = WPREIN,
    WEIT = 30;
  // ---------------------------------------------------------------- the roofs there are ----------------------------------------------------------------
  function daecher(ohne = []) {
    const L = [];
    // (those of today and of the plan as built: audio/klang_haus.js knows them all; what the draft adds stands in its list, as it is right now)
    for (const r of window.KLANGHAUS ? window.KLANGHAUS.daecher() : [])
      if (r.plan == null) L.push({ key: r.id, x: r.c[0], y: r.c[1], az: r.az, w: 2 * r.hx, d: 2 * r.hy });
    for (const it of GBAU.state.items || []) {
      const T = GBKAT.typ(it.typ),
        o = T && !ohne.includes('g:' + it.id) && GBKAT.opts(it.typ, it.o);
      if (!o || !(it.typ === 'fert-zelt' || ((T.kind === 'haus' || T.kind === 'offen') && o.dach !== 'pergola')))
        continue;
      L.push({ key: 'g:' + it.id, x: it.x, y: it.y, az: it.az, w: o.w + 0.2, d: o.d + 0.2 });
    }
    return L;
  }
  // a roof or a machine as an upright rectangle in the frame of P (at a slant: the one as large that lies nearest)
  function recht(P, e) {
    const [x, y] = WPREIN.lokal(P, e.x, e.y),
      q = round(n360(e.az - P.az) / 90) % 2,
      a = (q ? e.d : e.w) / 2,
      b = (q ? e.w : e.d) / 2;
    return [x - a, x + a, y - b, y + b];
  }
  const lokal = (P, L = daecher()) => L.filter(e => hypot(e.x - P.x, e.y - P.y) < WEIT).map(e => recht(P, e));
  const baeume = P =>
    ((GPLAN.site ? GPLAN.site() : {}).trees || [])
      .filter(t => hypot(t[0] - P.x, t[1] - P.y) < WEIT)
      .map(t => [...WPREIN.lokal(P, t[0], t[1]).slice(0, 2), t[2] || 1.5]);
  // how much of a machine lies under a roof
  function unter(e, D) {
    let n = 0;
    for (const u of [-0.4, -0.2, 0, 0.2, 0.4])
      for (const v of [-0.4, -0.2, 0, 0.2, 0.4]) {
        const p = WPREIN.welt(e, u * e.w, v * e.d);
        if (D.some(r => (q => abs(q[0]) < r.w / 2 && abs(q[1]) < r.d / 2)(WPREIN.lokal(r, p[0], p[1])))) n++;
      }
    return n / 25;
  }
  // ---------------------------------------------------------------- what stands in the rain ----------------------------------------------------------------
  const nassIst = (e, D) => {
    const b = e && !e.weg ? FDACH.braucht(e.typ) : 'egal';
    return b === 'egal' || unter(e, D) > 0.7 ? '' : b;
  };
  const nass = key =>
    nassIst(
      WPLATZ.liste().find(q => q.key === key),
      daecher()
    );
  // The machine and its neighbours, one after the other as long as a step leads from one to the next, under one roof
  const NAH = 1.6,
    STEHT = 0.7;
  function vorschlag(key) {
    const alle = WPLATZ.liste(),
      D = daecher(),
      P = alle.find(q => q.key === key);
    if (!P || !nassIst(P, D)) return null;
    const L = alle
        .filter(e => hypot(e.x - P.x, e.y - P.y) < 14 && nassIst(e, D))
        .map(e => {
          const r = recht(P, e),
            q = round(n360(e.az - P.az) / 90) % 4,
            m = [r[0] - 0.1, r[1] + 0.1, r[2] - 0.1, r[3] + 0.1];
          m[[3, 1, 2, 0][q]] += [1, 1, -1, -1][q] * STEHT; // (room for who works at it)
          return { e, r, m };
        }),
      G = L.filter(q => q.e.key === key),
      H = () => [0, 1, 2, 3].map(i => (i % 2 ? max : min)(...G.map(q => q.m[i]))),
      passt = r => max(r[1] - r[0], r[3] - r[2]) <= FDACH.LANG && min(r[1] - r[0], r[3] - r[2]) <= FDACH.TIEF;
    for (;;) {
      const n = L.filter(q => !G.includes(q))
        .map(q => ({
          q,
          d: min(...G.map(g => max(g.r[0] - q.r[1], q.r[0] - g.r[1], g.r[2] - q.r[3], q.r[2] - g.r[3], 0))),
        })) // prettier-ignore
        .filter(k => k.d < NAH)
        .sort((a, b) => a.d - b.d)
        .find(k => {
          const h = H();
          return passt([min(h[0], k.q.m[0]), max(h[1], k.q.m[1]), min(h[2], k.q.m[2]), max(h[3], k.q.m[3])]);
        });
      if (!n) break;
      G.push(n.q);
    }
    const R = FDACH.decke(
        G.map(q => q.m),
        {
          alles: true,
          baum: baeume(P),
          da: lokal(P, D),
          moebel: alle.filter(e => !e.weg && hypot(e.x - P.x, e.y - P.y) < 14).map(e => recht(P, e)),
        }
      ),
      ich = G[0].r,
      q = R.find(d => FDACH.unter(ich, [d.r]) > 0.7);
    if (!q) return null;
    const m = WPREIN.welt(P, q.x, q.y),
      wo = { x: r2(m[0]), y: r2(m[1]), az: n360(P.az + (q.q ? 90 : 0)) };
    return {
      ...wo,
      w: q.w,
      d: q.d,
      namen: G.filter(e => FDACH.unter(e.r, [q.r]) > 0.7).map(e => e.e.name),
      eur: FDACH.eur(q.w, q.d),
      zelt: q.w >= 3.6 && q.d >= 2.6 ? FDACH.plane(max(4, q.w), max(3, q.d)) : null,
    };
  }
  // the roof as the draft has it: a workshop open on all sides, strong enough for the snow of the place
  const dach = (q, boden = 'kies') => ({ typ: 'werkschuppen', x: q.x, y: q.y, az: q.az, o: GBBUDGET.solide('werkschuppen', { w: q.w, d: q.d, h: 2.4, zu: 'dach', licht: 'eins', boden }) }); // prettier-ignore
  const zelt = q => ({ typ: 'fert-zelt', x: q.x, y: q.y, az: q.az, o: { w: max(4, q.w), d: max(3, q.d), h: 2.2 } });
  function setze(key, art = '') {
    const q = vorschlag(key);
    if (!q) return null;
    const k = WPLATZ.setzeAlle([art === 'zelt' ? zelt(q) : dach(q)], 'Überdachung');
    GB3D.sync(GBAU.state.items);
    return k[0] || null;
  }
  // ---------------------------------------------------------------- in the properties ----------------------------------------------------------------
  const eur = v => v.toLocaleString('de-DE') + ' €',
    zahl = v => v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    und = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || '');
  function html(s) {
    const key = GGWERK.key(s);
    if (!key || !nass(key)) return '';
    const v = vorschlag(key),
      n = v ? [...new Set(v.namen)] : [];
    return `<div class="ggf-regen"><p>Steht im Freien. Bei Regen abdecken oder überdachen.</p>${
      v
        ? `<button type="button" class="gg-btn sm" data-ggdach="dach">Überdachung dazu</button>${v.zelt ? '<button type="button" class="gg-btn sm" data-ggdach="zelt">Zelt dazu</button>' : ''}
<small>Dach ${zahl(v.w)} × ${zahl(v.d)} m über ${und(n)}. Selbst gebaut ab ${eur(v.eur[0])}${v.zelt ? `, als Lagerzelt ab ${eur(v.zelt[0])}` : ''}. Vorher beim Bauamt fragen.</small>`
        : '<small>Für ein Dach ist hier kein Platz: Ein Baum oder ein anderes Dach steht im Weg.</small>'
    }</div>`;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG || !GG.eigenschaften || !GG.eigenschaften.teil) return;
    GG.eigenschaften.teil({
      id: 'fert-regen',
      order: 10.6,
      fuer: s => !!GGWERK.key(s) && !!nass(GGWERK.key(s)),
      html,
      klick(t, s) {
        const b = t.closest('[data-ggdach]');
        if (!b) return;
        setze(GGWERK.key(s), b.dataset.ggdach);
        if (GG.neu) GG.neu();
      },
    });
  });
  return { daecher, lokal, recht, baeume, unter, nass, vorschlag, dach, zelt, setze, html };
})();
window.GGFDACH = GGFDACH;
