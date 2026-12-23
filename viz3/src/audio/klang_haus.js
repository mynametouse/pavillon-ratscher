// ===================== natur-klang 4: the roofs and rooms of the garden, for the ear (KLANGHAUS) =====================
// Falko, 22.12.2026 (ticked): „Regen je Dach“. Which roofs stand in the garden and what covers them – the buildings of today where a draft has left them, the
// planned ones as they stand –, where their eaves drip and their downpipe talks, and in which room one stands: what its walls are made of and how far its doors
// are open.
//   KLANGHAUS.daecher()      → [{ id, c, az, hx, hy, h, deck: 'blech' | 'ziegel' | 'glas' | 'schindel' | …, wand, offen: no walls, traufen: [[x, y, x, y]], rinne: [x, y] | null }]
//   KLANGHAUS.unter(x, y, z) → the roof over that point, or null
//   KLANGHAUS.raum(x, y, z)  → { haus, wand, auf: 0 shut … 1 a door wide open, tuer: [x, y] | null } | null out of doors or in a house that is not of the garden
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { bldRects, BUILD, inRect, PHN } from '../core/geo.js';
import { DKEYS, DOOR, doorOn, PHASE } from '../game/walkable.js';
import { sitePlace } from '../garden/places.js';
import { INSIDE, worldOf } from '../garden/site_base.js';
import { GARAGE } from '../garden/garage.js';
import { WORKS } from '../garden/workshop.js'; // v25-blick
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { KLANGREIN } from './klang_rein.js';
export const KLANGHAUS = (() => {
  // the buildings of today: the covering, the walls, the height of the eaves (m); traufe: [the eaves are the sides across the long axis, which of the two];
  // rinne: the corner the downpipe stands at (along the axis, to its left)
  const HEUTE = {
    bungalow: { deck: 'holz', wand: 'massiv', h: 2.3, traufe: [false, [1]] },
    anbau: { deck: 'holz', wand: 'massiv', h: 2.1, traufe: [false, [0]], rinne: [1, -1] },
    holzhaus: { deck: 'schindel', wand: 'holz', h: 2.2, traufe: [true, [0]], rinne: [-1, 1] },
    greenhouse: { deck: 'glas', wand: 'glas', h: 1.7, traufe: [false, [0, 1]] },
    washhouse: { deck: 'pappe', wand: 'holz', h: 2.1, traufe: [false, [1]] },
    carport: { deck: 'blech', offen: true, h: 2.9, traufe: [false, [0, 1]] },
    garage: { deck: 'blech', wand: 'blech', h: 2.3, traufe: [false, [0, 1]] },
    werkstatt: { deck: 'schindel', wand: 'holz', h: 2.8, traufe: [false, [0, 1]], rinne: [1, 1] },
  };
  let L = [],
    wann = -9,
    stand = '';
  // what is planned has changed or is hidden („Vorher“): the roofs are read anew at the next question, not up to 2.5 s later (the drops one sees fall
  // from them are set by this list: render/stimmung_dinge.js)
  for (const e of ['gbau:geaendert', 'gg:vorher']) KERN.on(e, () => (stand = ''));
  const ecke = (r, i, j) => {
    const a = (r.az * Math.PI) / 180;
    return [
      r.c[0] + Math.sin(a) * r.hx * i - Math.cos(a) * r.hy * j,
      r.c[1] + Math.cos(a) * r.hx * i + Math.sin(a) * r.hy * j,
    ];
  };
  // the two edges along x (quer: along y) or only one of them
  function kanten(r, quer, seiten) {
    const K = quer
      ? [
          [ecke(r, -1, -1), ecke(r, -1, 1)],
          [ecke(r, 1, -1), ecke(r, 1, 1)],
        ]
      : [
          [ecke(r, -1, -1), ecke(r, 1, -1)],
          [ecke(r, -1, 1), ecke(r, 1, 1)],
        ];
    return seiten.map(i => [...K[i][0], ...K[i][1]]);
  }
  function lies() {
    const O = [];
    const heute = (k, haus, r, i) => {
      const H = HEUTE[k];
      O.push({
        id: k + (i || ''),
        haus,
        ...r,
        h: H.h,
        // (before the workshop is built its place holds the old lean-to under sheet metal)
        deck: KLANGREIN.dach(k === 'werkstatt' && PHASE <= PHN.bestand ? 'blech' : H.deck),
        wand: H.wand || null,
        offen: !!H.offen,
        traufen: kanten(r, ...H.traufe),
        rinne: H.rinne && !i ? ecke(r, ...H.rinne) : null,
      });
    };
    for (const k of Object.keys(HEUTE)) {
      const B = BUILD[k];
      // (v25-blick: a roof where there is one – the workshop's outlines are the ground it takes up, its rails lie in the open)
      if (B && !B.weg) (k === 'werkstatt' ? WORKS.daecher() : bldRects(B)).forEach((r, i) => heute(k, k, r, i));
    }
    // the annex of the bungalow has a roof of its own
    for (const i of INSIDE)
      if (/Anbau/.test(i.name) && !i.b.weg)
        heute('anbau', 'bungalow', { c: worldOf(i.b, i.ox, i.oy), az: i.b.az, hx: i.hx, hy: i.hy }, 0);
    // the old tin garage on the slab, until the pavilion begins
    if (PHASE <= PHN.bestand && !GARAGE.off) {
      const r = LAGE.kasten([0, 4, 0, 4]);
      O.push({
        id: 'altegarage',
        haus: 'altegarage',
        ...r,
        h: 2.2,
        deck: 'blech',
        wand: 'blech',
        offen: false,
        traufen: kanten(r, true, [0, 1]),
        rinne: null,
      });
    }
    for (const G of GB3D.LIVE.values()) {
      if (!G.group || !G.group.visible) continue;
      const it = G.it,
        o = it.o || {},
        T = GBKAT.typ(it.typ);
      // cloth stretched over a place: a tent, an awning, a parasol
      const tuch = /zelt|tipi|jurte|segel|markise|schirm/.test(it.typ);
      if (!T || (!tuch && ((T.kind !== 'haus' && T.kind !== 'offen') || o.dach === 'pergola'))) continue;
      const u = o.ueb || 0.2,
        r = { c: [it.x, it.y], az: it.az, hx: (o.w || 3) / 2 + u, hy: (o.d || 3) / 2 + u + (o.veranda || 0) / 2 };
      if (o.veranda) {
        const a = (it.az * Math.PI) / 180;
        r.c = [it.x - (Math.cos(a) * o.veranda) / 2, it.y + (Math.sin(a) * o.veranda) / 2];
      }
      O.push({
        id: 'plan' + it.id,
        haus: 'plan' + it.id,
        plan: it.id,
        ...r,
        h: G.gz + (o.h || 2.2),
        deck: tuch ? 'plane' : KLANGREIN.dach(o.deck),
        wand: tuch ? 'plane' : T.kind === 'offen' ? null : o.wand === 'glas' || o.deck === 'glas' ? 'glas' : 'holz',
        offen: tuch ? !/zelt|tipi|jurte/.test(it.typ) : T.kind === 'offen',
        traufen: o.dach === 'sattel' ? kanten(r, o.first !== 'traufe', [0, 1]) : kanten(r, false, [0]),
        rinne: o.regen ? ecke(r, -1, -1) : null,
      });
    }
    return O;
  }
  function daecher() {
    const t = performance.now() / 1000,
      s = PHASE + '|' + GARAGE.off + '|' + GB3D.LIVE.size;
    if (t - wann > 2.5 || s !== stand) {
      L = lies();
      wann = t;
      stand = s;
    }
    return L;
  }
  function unter(x, y, z = 0) {
    let best = null;
    for (const r of daecher()) if (z < r.h + 0.6 && inRect(r, x, y) && (!best || r.h < best.h)) best = r;
    return best;
  }
  // how far from the roof's edge (0 under it) and its nearest point
  function kante(r, x, y) {
    const a = (r.az * Math.PI) / 180,
      dx = x - r.c[0],
      dy = y - r.c[1],
      u = Math.max(-r.hx, Math.min(r.hx, dx * Math.sin(a) + dy * Math.cos(a))),
      v = Math.max(-r.hy, Math.min(r.hy, -dx * Math.cos(a) + dy * Math.sin(a))),
      p = [r.c[0] + u * Math.sin(a) - v * Math.cos(a), r.c[1] + u * Math.cos(a) + v * Math.sin(a)];
    return { d: Math.hypot(p[0] - x, p[1] - y), p };
  }
  function tueren(r) {
    let auf = 0,
      p = null;
    for (const k of DKEYS()) {
      const d = DOOR[k];
      if (!d.pos || d.kind === 'machine' || !doorOn(d)) continue;
      if (Math.abs(d.pos[0] - r.c[0]) > r.hx + r.hy + 1 || Math.abs(d.pos[1] - r.c[1]) > r.hx + r.hy + 1) continue;
      if (!inRect(r, d.pos[0], d.pos[1], 0.7)) continue;
      const v = d.t * (d.kind === 'flap' ? 0.4 : 1);
      if (v > auf || !p) {
        auf = Math.max(auf, v);
        p = [d.pos[0], d.pos[1]];
      }
    }
    if (r.haus === 'altegarage' || r.haus === 'garage')
      for (const B of GARAGE.leaves || [])
        if (B.k > auf && (B.gar ? (B.gar.id === 'alt') === (r.haus === 'altegarage') : true)) auf = B.k;
    return { auf, p };
  }
  function raum(x, y, z) {
    const r = unter(x, y, z);
    if (!r || r.offen) {
      // the caravan stands under the carport
      if (r && r.haus === 'carport' && sitePlace(x, y, z) === 'Wohnwagen') {
        const d = DOOR.caravan;
        return {
          haus: 'wohnwagen',
          wand: 'wagen',
          auf: d ? d.t : 0,
          tuer: d && d.pos ? [d.pos[0], d.pos[1]] : null,
          dach: r,
        };
      }
      return null;
    }
    if (r.plan ? !inRect({ ...r, hx: r.hx - 0.25, hy: r.hy - 0.25 }, x, y) : !KERN.inside(x, y, z)) return null;
    const T = tueren(r);
    return { haus: r.haus, wand: r.wand, auf: T.auf, tuer: T.p, dach: r };
  }
  return { daecher, unter, kante, raum };
})();
window.KLANGHAUS = KLANGHAUS;
