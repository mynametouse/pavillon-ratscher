// ===================== echt-bauen: clearing the place of a planned building (GBPLATZ) =====================
// The small things of today (gbau/gb_bestand.js: the table with its chairs, the parasol, a bench …) that stand where something is to be
// built move aside in the draft – together, as they stand to one another, to the nearest free spot (gbau/gb_platz_rein.js); what has no
// such spot is taken away. One step of „Rückgängig“. The adviser's hint „Hier steht heute …“ offers it (gbau/gb_modus.js), the show of
// the building work does it before the first spade (gg/gg_schau.js).
//   GBPLATZ.imWeg(id)     [{ key, name }] standing in the way of the planned thing
//   GBPLATZ.raeumen(id)   → { text, verschoben: [name], weg: [name] } | null (nothing in the way)
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from './gb_3d.js';
import { GBAU } from './gb_modus.js';
import { GBBEST } from './gb_bestand.js';
import { GBREGELN } from './gb_regeln.js';
import { GBPLATZREIN } from './gb_platz_rein.js';
export const GBPLATZ = (() => {
  const ding = id => GBAU.state.items.find(q => q.id === id),
    foot = (it, pad = 0) => {
      const r = GBREGELN.wallRect(GBAU.built(it));
      return GBREGELN.corners(it, [r[0] - pad, r[1] + pad, r[2], r[3] + pad]);
    },
    recht = d => GBREGELN.corners({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]),
    heute = () => GBBEST.dinge().filter(d => d && !d.weg && !d.fehlt && d.r && d.r.hx < 4 && d.r.hy < 4);
  function imWeg(id) {
    const it = ding(id);
    if (!it) return [];
    const F = GBAU.built(it).facts;
    // (areas and things that hang over them take nothing away)
    if (F.flaeche || F.linie) return [];
    return GBPLATZREIN.imWeg(
      foot(it, 0.1),
      heute().map(d => ({ key: d.key, name: d.name, fest: d.fest, P: recht(d) }))
    );
  }
  const reihe = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  function raeumen(id) {
    const it = ding(id),
      W = imWeg(id);
    if (!W.length) return null;
    const site = GPLAN.site(),
      keys = new Set(W.map(d => d.key)),
      R = GBREGELN.wallRect(GBAU.built(it)),
      H = [
        ...(site.buildings || []).map(b => b.foot),
        // v25-maschinen: before a workshop's open side boards are unloaded and turned – no young tree is put there
        ...(it.typ === 'werkschuppen' ? [GBREGELN.corners(it, [R[0], R[1], R[3], R[3] + 3.2])] : []),
        ...GBAU.state.items.filter(q => !GBAU.built(q).facts.flaeche).map(q => foot(q, q.id === id ? 0.6 : 0.1)),
        ...heute()
          .filter(d => !keys.has(d.key))
          .map(recht),
        // trunks: a small square round each
        ...(site.trees || []).map(t => [
          [t[0] - 0.3, t[1] - 0.3],
          [t[0] + 0.3, t[1] - 0.3],
          [t[0] + 0.3, t[1] + 0.3],
          [t[0] - 0.3, t[1] + 0.3],
        ]),
      ],
      best = GBAU.state.best || {},
      neu = {},
      los = W.filter(d => !d.fest),
      vor = GB3D.rotOf(it),
      p0 = GB3D.toSite(vor, 0, 0),
      p1 = GB3D.toSite(vor, 0, 1),
      s = los.length ? GBPLATZREIN.schub(los, H, site.boundary, { nach: [p1[0] - p0[0], p1[1] - p0[1]] }) : null,
      verschoben = [],
      weg = [];
    for (const d of W) {
      const alt = best[d.key] || {};
      if (s && !d.fest) {
        neu[d.key] = { dx: (alt.dx || 0) + s[0], dy: (alt.dy || 0) + s[1], da: alt.da || 0 };
        verschoben.push(d.name);
      } else {
        neu[d.key] = Object.assign({}, alt, { weg: true });
        weg.push(d.name);
      }
    }
    if (!GBAU.bestand(neu)) return null;
    const text =
      (verschoben.length ? `Umgeräumt: ${reihe(verschoben)}.` : '') +
      (weg.length ? `${verschoben.length ? ' ' : ''}Im Entwurf weggenommen: ${reihe(weg)}.` : '');
    return { text, verschoben, weg };
  }
  return { imWeg, raeumen };
})();
window.GBPLATZ = GBPLATZ;
