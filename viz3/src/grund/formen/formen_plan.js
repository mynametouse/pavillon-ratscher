// ===================== planer: the shaped ground in the plan and in its properties (FORMENPLAN) =====================
// Contour lines of the ground as it is planned (on where the land has more than a metre of relief, a tool „Höhenlinien“ switches them), the line A–B of the cut through the
// earthwork that is chosen; in its properties that cut, what is dug and filled, how high its walls get, what a hollow holds, and what to mind, with the source.
// The reckoning: formen_linien.js. The little drawings on the cards of the library: formen_bild.js
//   FORMENPLAN.zeige(on), .an      .linien() → [{ z, haupt, P }]      .teil(id) → html of the section | ''
//   FORMENPLAN.platz(id) → { fall (m), ding } | null: the level place a thing on a slope is offered      .eben(id): sets it → its id
import { P as SPIEL } from '../../game/walkable.js';
import { KERN } from '../../core/kern.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GBBILD } from '../../gbau/gb_bilder.js';
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GPLAN } from '../../gplan/gplan.js';
import { SITEPLAN } from '../../world/siteplan.js';
import { T } from '../grund_text.js';
import { FORMEN } from './formen_boden.js';
import { FORMENBILD } from './formen_bild.js';
import { FORMENLINIEN as L } from './formen_linien.js';
import { FORMENREIN } from './formen_rein.js';
import { ERDE } from './formen_typen.js';

export const FORMENPLAN = (() => {
  const { min, max, abs, round, floor, ceil } = Math,
    G = window.GRUNDSTUECK || {},
    MERK = 'gp-hoehenlinien',
    RAND = 6, // so far beyond the border the lines go on (m)
    H0 = (G.ort && +G.ort.hoehe) || 0;
  let an = null, // null: nobody has said, the land decides
    LINIEN = null,
    GGr = null;
  try {
    an = { 1: true, 0: false }[localStorage.getItem(MERK)] ?? null;
  } catch (e) {} // (no storage: the land decides)

  // ---------------- the lines ----------------
  const kasten = (() => {
    const g = G.grenze || [[-20, -20], [20, 20]], // prettier-ignore
      [X, Y] = [g.map(p => p[0]), g.map(p => p[1])];
    return [min(...X) - RAND, max(...X) + RAND, min(...Y) - RAND, max(...Y) + RAND];
  })();
  const relief = (() => {
    let r = null;
    return () => {
      if (r !== null) return r;
      let [lo, hi] = [1e9, -1e9];
      for (const [x, y] of G.grenze || []) {
        const z = FORMEN.grund(x, y);
        [lo, hi] = [min(lo, z), max(hi, z)];
      }
      return (r = max(0, hi - lo));
    };
  })();
  const soll = () => an ?? relief() > 1;
  function linien() {
    if (LINIEN) return LINIEN;
    const weit = max(kasten[1] - kasten[0], kasten[3] - kasten[2]);
    LINIEN = L.hoehenlinien((x, y) => FORMEN.hoehe(x, y) + H0, kasten, {
      schritt: max(0.5, weit / 220),
      stufe: L.stufe(max(0.4, relief())),
    });
    return LINIEN;
  }
  const kurz = v => (abs(v) < 0.005 ? '0' : String(round(v * 100) / 100).replace('.', ','));
  const weg = l => 'M' + l.P.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + (l.zu ? 'Z' : '');
  let WEG = null;
  function schicht(pr, W, H) {
    const Q = linien();
    WEG = WEG || [false, true].map(h => Q.filter(l => l.haupt === h).map(weg).join('')); // prettier-ignore
    // the plan looks straight down: one matrix lays the lines, drawn in metres, into the picture
    const o = pr(0, 0, 0),
      x = pr(1, 0, 0),
      y = pr(0, 1, 0),
      m = [x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]],
      auf = p => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
    // a height for every thicker line, where it is nearest to the middle of the picture, and none on top of another
    const orte = [],
      viele = Q.filter(l => l.haupt).length < 4;
    for (const l of Q) {
      if (!l.haupt && !viele) continue;
      let best = null,
        d = 1e9;
      for (const p of l.P) {
        const q = auf(p),
          e = abs(q[0] - W / 2) + 0.35 * abs(q[1] - H / 2);
        if (e < d && q[0] > 20 && q[0] < W - 20 && q[1] > 70 && q[1] < H - 70) [best, d] = [q, e];
      }
      if (best && !orte.some(t => abs(t.q[0] - best[0]) < 34 && abs(t.q[1] - best[1]) < 13))
        orte.push({ q: best, z: l.z });
    }
    return (
      `<g class="gp-hoehen"><g transform="matrix(${m.map(v => v.toFixed(4)).join(' ')})"><path class="fein" d="${WEG[0]}"/><path class="haupt" d="${WEG[1]}"/></g>` +
      orte.map(({ q, z }) => `<text x="${q[0].toFixed(1)}" y="${(q[1] + 3.5).toFixed(1)}">${kurz(z)}</text>`).join('') +
      '</g>'
    );
  }

  // ---------------- the earthwork that is chosen ----------------
  let S = null; // { K, id, i, schnitt, hinweise }
  function werk(id) {
    const K = FORMEN.K;
    if (S && S.K === K && S.id === id) return S;
    const i = K ? K.werke.findIndex(w => w.id === id) : -1;
    S = i < 0 ? null : { K, id, i, schnitt: L.schnitt(K, i), hinweise: null, mass: null };
    return S;
  }
  const gewaehlt = () => (GBAU.on && GBAU.ui.sel ? werk(GBAU.ui.sel) : null);
  function schnittlinie(pr) {
    const w = gewaehlt();
    if (!w) return '';
    const [a, b] = [pr(...w.schnitt.a, 0), pr(...w.schnitt.b, 0)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      ende = (p, k, t) =>
        `<g transform="translate(${(p[0] + u[0] * k).toFixed(1)} ${(p[1] + u[1] * k).toFixed(1)})"><circle r="8"/><text y="3.5">${t}</text></g>`;
    return `<g class="gp-schnittlinie"><path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>${ende(a, -10, 'A')}${ende(b, 10, 'B')}</g>`;
  }
  SITEPLAN.hooks.unshift({
    draw(pr, W, H) {
      if (!GBAU.on || SPIEL.mode !== 'top') return '';
      return (soll() ? schicht(pr, W, H) : '') + schnittlinie(pr);
    },
  });
  const zeichne = () => {
    if (SITEPLAN.S && SITEPLAN.S.on && SPIEL.mode === 'top') SITEPLAN.drawOverlay();
  };
  KERN.on('boden:geformt', () => {
    LINIEN = WEG = null;
    zeichne();
  });
  function zeige(v) {
    an = !!v;
    try {
      localStorage.setItem(MERK, an ? '1' : '0');
    } catch (e) {} // (it holds for this visit)
    zeichne();
    if (GGr) GGr.neu();
    return an;
  }

  // ---------------- its properties ----------------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const menge = v => (v < 0.095 ? kurz(round(v * 100) / 100) : v < 10 ? kurz(round(v * 10) / 10) : String(round(v)));
  function mass(w) {
    if (w.mass) return w.mass;
    const it = GBAU.state.items.find(q => q.id === w.id),
      e = (it && it.o.erd) || w.K.bilanz(w.i),
      M = (it && it.typ === 'boden-eben' && w.K.mauern(w.i)) || [];
    return (w.mass = {
      ab: e.ab || 0,
      auf: e.auf || 0,
      wasser: (it && it.typ === 'boden-mulde' && e.wasser) || 0,
      lang: M.reduce((s, m) => s + m.lang, 0),
      hoch: max(0, ...M.map(m => m.hoch)),
    });
  }
  function rat(w) {
    if (w.hinweise) return w.hinweise;
    const site = GPLAN.site ? GPLAN.site() : { trees: [] };
    return (w.hinweise = L.hinweise(w.K, w.i, {
      grenze: G.grenze,
      baeume: (site.trees || []).map(t => ({ x: t[0], y: t[1], r: t[2] })),
      haeuser: FORMEN.haeuser(),
      land: (G.ort && G.ort.bundesland) || '',
    }));
  }
  const quelle = h =>
    h.link ? ` <a href="${esc(h.link)}" target="_blank" rel="noopener noreferrer" title="${esc(h.von)}">${T('Quelle')}</a>` : ''; // prettier-ignore
  function teil(id) {
    const w = werk(id);
    if (!w) return '';
    const m = mass(w),
      rest = m.ab - m.auf,
      zeile = (k, t) => `<li${k ? ` class="${k}"` : ''}>${t}</li>`,
      Z = [];
    if (m.ab > 0.02) Z.push(zeile('ab', T('{n} m³ abgraben', { n: menge(m.ab) })));
    if (m.auf > 0.02) Z.push(zeile('auf', T('{n} m³ auffüllen', { n: menge(m.auf) })));
    if (abs(rest) > max(0.1, 0.1 * max(m.ab, m.auf)))
      Z.push(zeile('', rest > 0 ? T('{n} m³ abfahren (lose)', { n: menge(rest * ERDE.LOCKER) }) : T('{n} m³ anliefern (lose)', { n: menge(-rest * ERDE.LOCKER) }))); // prettier-ignore
    if (m.hoch) Z.push(zeile('', T('Mauer {l} m lang, bis {h} m hoch', { l: menge(m.lang), h: kurz(ceil(m.hoch * 20 - 0.01) / 20) }))); // prettier-ignore
    let h = `<div class="gp-erd">${L.bild(w.schnitt, { b: 286 })}<ul>${Z.join('')}</ul>`;
    if (m.wasser > 0.02) {
      const dach = L.dach(m.wasser);
      h += `<p>${T('Fasst {n} Liter Regen.', { n: (round(m.wasser * 100) * 10).toLocaleString('de-DE') })}`;
      if (dach) h += ` ${T('Das reicht bei {r} l/m² Starkregen für {m} m² Dach.', { r: L.REGEN, m: dach })}${quelle(L.QUELLE.regen)}`; // prettier-ignore
      h += '</p>';
    }
    // the gravest is always seen, the others one click away
    const [erst, ...mehr] = rat(w).map(q => `<p class="gp-rat">${esc(q.text)}${quelle(q)}</p>`);
    h += erst || '';
    if (mehr.length)
      h += `<details class="gg-mehr gg-falt" data-falt="eig:erde"${GGr && GGr.falt && GGr.falt.offen('eig:erde') ? ' open' : ''}><summary><span class="gg-falt-n">${mehr.length === 1 ? T('Noch ein Hinweis') : T('Noch {n} Hinweise', { n: mehr.length })}</span></summary>${mehr.join('')}</details>`;
    return h + '</div>';
  }
  // ---------------- a thing that stands on a slope: one click makes its place level ----------------
  function platz(id) {
    const it = GBAU.state.items.find(q => q.id === id),
      T0 = it && GBKAT.typ(it.typ),
      B = T0 && !FORMENREIN.ist(it) && !T0.anbau && !T0.vs && !T0.masch && GBAU.built(it),
      f = B && B.foot;
    // what lies on the ground like a cloth (a lawn, a bed, a path) may lie on a slope, a place to sit or a pond may not; lines and small things stand anywhere
    if (
      !f ||
      (f.drape && !B.facts.terrasse && !/^teich/.test(it.typ)) ||
      T0.frei === 'linie' ||
      f.hx * f.hy < 0.7 ||
      min(f.hx, f.hy) < 0.45
    )
      return null;
    return FORMENREIN.platz(it, f, FORMEN.hoehe);
  }
  function platzTeil(id) {
    const p = platz(id);
    if (!p) return '';
    return `<div class="gp-erd gp-platz"><p>${T('Der Boden fällt hier um {n} cm.', { n: round(p.fall * 100) })}</p><button type="button" class="gg-btn sm" data-platz="eben">${T('Platz eben machen')}</button></div>`;
  }
  function eben(id) {
    const p = platz(id);
    if (!p) return 0;
    const { typ, x, y, az, o } = p.ding,
      neu = GBAU.add(typ, x, y, { az, o, genau: true });
    GBAU.select(id);
    return neu;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    GGr = GG;
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'platz',
        order: 10.25,
        fuer: s => s.art === 'bau' && !!platz(s.id),
        html: s => platzTeil(s.id),
        klick: (t, s) => t.closest('[data-platz]') && eben(s.id),
      });
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'erdarbeiten',
        order: 10.3, // under its kinds, above the rows that change it
        fuer: s => s.art === 'bau' && !!werk(s.id),
        html: s => teil(s.id),
      });
    if (GG.werkzeug)
      GG.werkzeug({
        id: 'hoehenlinien',
        name: T('Höhenlinien'),
        order: 12,
        an: () => soll(),
        schalte: v => zeige(typeof v === 'boolean' ? v : !soll()),
        ansichten: ['plan'],
      });
  });

  // ---------------- the drawings on the cards ----------------
  const bild0 = GBBILD.url;
  GBBILD.url = (art, id) => (art === 'bau' && FORMENBILD.url(id)) || bild0(art, id);

  const css = document.createElement('style');
  css.textContent = `
.gp-hoehen path{fill:none;stroke:#4b3620;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.gp-hoehen .fein{stroke-width:.9px;stroke-opacity:.42}.gp-hoehen .haupt{stroke-width:1.7px;stroke-opacity:.62}
#topsvg .gp-hoehen text{font:600 10px/1 var(--f-mono);text-anchor:middle;fill:#3b2a18;stroke:#f3efe2;stroke-width:3px;stroke-linejoin:round;paint-order:stroke}
.gp-schnittlinie path{fill:none;stroke:#fff;stroke-width:1.8px;stroke-dasharray:12 4 2 4;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.7))}
.gp-schnittlinie circle{fill:#20201d}#topsvg .gp-schnittlinie text{fill:#fff;font:700 10px/1 var(--f-body);text-anchor:middle;stroke:none}
.gp-erd{display:grid;gap:7px;padding:2px 0 4px}.gp-erd svg{display:block;width:100%;height:auto;border-radius:8px;background:#e4ecee}
.gp-erd ul{display:flex;flex-wrap:wrap;gap:2px 12px;margin:0;padding:0;list-style:none;font-size:12.5px}
.gp-erd li.ab::before,.gp-erd li.auf::before{content:'';display:inline-block;width:9px;height:9px;margin-right:5px;border-radius:2px;background:#d98b55}.gp-erd li.auf::before{background:#8fb65f}
.gp-platz{grid-template-columns:1fr auto;align-items:center}.gp-erd p{margin:0;font-size:12px;line-height:1.35;color:#57564f}.gp-erd .gp-rat{padding-left:9px;border-left:2px solid #c98a2e}.gp-erd a{color:inherit;white-space:nowrap}
.gp-schnitt .erde{fill:#b99a74}.gp-schnitt .ab{fill:#d98b55}.gp-schnitt .auf{fill:#8fb65f}
.gp-schnitt .vor{fill:none;stroke:#5b4733;stroke-width:1.2;stroke-dasharray:4 3}.gp-schnitt .nach{fill:none;stroke:#3f6b2a;stroke-width:2;stroke-linejoin:round}
.gp-schnitt .wand{fill:none;stroke:#7d766b;stroke-width:5}.gp-schnitt text{font:600 10.5px/1 var(--f-body);fill:#33322d;text-anchor:middle}.gp-schnitt .ende{fill:#fff;font-weight:700}`;
  document.head.append(css);

  const api = { zeige, linien, teil, platz, eben };
  Object.defineProperty(api, 'an', { get: soll });
  return api;
})();
window.FORMENPLAN = FORMENPLAN;
