// ===================== planer: what the garden on paper learns from the property itself =====================
// gg/gg_papier.js is for every garden and knows no place. What is paved today, the contour lines of the ground as it is shaped, whose maps and pictures it rests on,
// and all of the sheet „Das Grundstück“ come from here.
import { GGPAPIER } from '../../gg/gg_papier.js';
import { BAULINIETOR } from '../bau/bau_linie_tor.js';
import { ENTWLAGE } from '../entwuerfe/entw_lage.js';
import { FORMENPLAN } from '../formen/formen_plan.js';
import { LAGEBLATT } from '../karte/lage_blatt.js';
import { STANDORT } from '../klima/standort.js';
import { LINIEN } from './linien.js';
import { QUELLENTAFEL } from './quellen.js';

const G = window.GRUNDSTUECK;
if (G)
  Object.assign(GGPAPIER.mit, {
    heute: () => ({
      flaechen: ENTWLAGE.belag(G).map(d => ({ art: d.art, P: d.P })),
      wege: ENTWLAGE.wege(G).map(d => ({ L: d.L, b: d.b })),
      linien: ENTWLAGE.linien(G).map(d => ({ typ: d.typ, L: d.L, b: d.b })),
      tore: LINIEN.tore().map(g => ({ p: g.p, q: g.q, b: (ENTWLAGE.linien(G).find(d => d.id === g.id) || { b: 0.1 }).b, zug: BAULINIETOR.plan(g) })), // prettier-ignore
    }),
    // (on level ground there are none, unless one switched them on)
    hoehen: () =>
      (FORMENPLAN.an ? FORMENPLAN.linien() : []).map(l => ({ z: l.z, haupt: !!l.haupt, zu: !!l.zu, P: l.P })),
    hoehenWas: G.ort && +G.ort.hoehe ? 'Meter über dem Meer' : 'in Metern',
    quellen: () => QUELLENTAFEL.liste(),
    grund: () => LAGEBLATT.aus(G, { klima: STANDORT.klima(), boden: STANDORT.boden() }),
  });
