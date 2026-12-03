// ===================== feat/garten-masse 2: measures in the garden mode – the chosen thing's distances in the plan, the guide lines
// while it snaps (GGMASSE) =====================
// Falko, 3.12.2026: „enorm nützlich … und praktisch“, planning in detail. What gbau/gb_masse.js (GBMASSE, pure) works out is drawn
// here: for the thing chosen in the plan dashed lines with labels to the boundary, to the nearest building of today and to the
// nearest other thing („9,1 m zur Grenze“, „2,0 m zur Garage“) – they follow while it is dragged; the label to the boundary takes the
// colour of what the adviser says (3 m and more green, a hint amber, not allowed red). While a thing snaps: the guide lines.
// For the others (guard: window.GGMASSE): raste(item, x, y, opt) → { x, y, linien }, rasteWinkel(item, az, opt) → { az, … },
// abstaende(item) → { grenze, bau, teil, text, stufe } – all with the mode's own state (GBAU.state, GPLAN.site()) filled in.
// Nothing runs before the mode starts (the plan view's hook draws nothing while GBAU.on is false), nothing is left after „Beenden“.
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBMASSE } from '../gbau/gb_masse.js';
export const GGMASSE = (() => {
  // rast: the guide lines of the last snap { id, linien }
  const S = { on: false, rast: null };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const f1 = v => v.toFixed(1);
  const site = () => (GPLAN.site ? GPLAN.site() : null);
  const item = id => GBAU.state.items.find(it => it.id === id) || null;
  // metres on the ground per pixel of the plan
  const wpp = () => P.th / Math.max(1, stage.clientHeight);
  // the thing chosen: the frame's selection where the frame runs, else the mode's own
  function gewaehlt() {
    const G = window.GG,
      s = G && G.on ? G.sel : undefined;
    if (s !== undefined) return s && s.art === 'bau' ? item(s.id) : null;
    return item(GBAU.ui.sel);
  }
  // a thing of the plan with its construction (the mode keeps it), all of them
  const mit = it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o, B: GBAU.built(it) });
  const alle = () => GBAU.state.items.map(mit);
  const voll = it => (it && it.id != null && item(it.id) === it ? mit(it) : it);
  // ---------------- for the others: distances and snapping with the mode's state ----------------
  // the distances of a thing of the plan – or of one not set yet ({ typ, x, y, az, o }): { grenze, bau, teil } as GBMASSE.abstaende,
  // with text („9,1 m zur Grenze · 2,0 m zur Garage“) and stufe ('ok' | 'hint' | 'warn' | '': what the adviser says about the boundary)
  function abstaende(it) {
    const v = voll(it),
      A = GBMASSE.abstaende(v, alle(), site());
    A.text = GBMASSE.text(A);
    A.stufe = GBMASSE.stufe(v, A);
    return A;
  }
  // the reach of a snap: eight pixels in the plan, at most 30 cm; elsewhere 30 cm
  const reichweite = () => (P.mode === 'top' ? Math.max(0.15, Math.min(0.3, wpp() * 8)) : 0.3);
  // where the thing would snap when it is moved to (x, y): { x, y, linien, art } – the guide lines are shown until the drag ends
  // (gbau:zieht with ende, a pointer let go) or raste(null) says so. opt: { tol, frei: true = no snapping (Alt held) }
  function raste(it, x, y, opt = {}) {
    if (!it) {
      if (S.rast) {
        S.rast = null;
        neu();
      }
      return null;
    }
    const r = GBMASSE.raste(voll(it), x, y, alle(), site(), Object.assign({ tol: reichweite() }, opt));
    S.rast = r.linien.length ? { id: it.id, linien: r.linien } : null;
    return r;
  }
  // the direction a thing would snap to when it is turned to az: { az, art, name, linien }
  function rasteWinkel(it, az, opt = {}) {
    const r = GBMASSE.rasteWinkel(voll(it), az, alle(), site(), opt);
    S.rast = r.linien.length ? { id: it.id, linien: r.linien } : null;
    return r;
  }
  // ---------------- drawing (SVG): lines with a dark edge, labels as pills ----------------
  const pfad = (pts, cls) => `<path class="${cls}" d="M${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L')}"/>`;
  const strich = (pts, cls) => pfad(pts, 'gg-masse-u') + pfad(pts, cls);
  const breite = t => t.length * 6.65 + 13;
  const pille = (c, t, cls) =>
    `<g class="gg-masse-p${cls ? ' ' + cls : ''}" transform="translate(${f1(c[0])},${f1(c[1])})"><rect x="${f1(-breite(t) / 2)}" y="-9.5" width="${f1(breite(t))}" height="19" rx="6"/><text class="gg-masse-t" y="0.5">${esc(t)}</text></g>`;
  // the first of the places where a label of width w covers none of those set before
  function platz(belegt, orte, w) {
    const rect = c => [c[0] - w / 2 - 3, c[1] - 12, c[0] + w / 2 + 3, c[1] + 12],
      frei = c => {
        const r = rect(c);
        return !belegt.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      },
      c = orte.find(frei) || orte[0];
    belegt.push(rect(c));
    return c;
  }
  // the part of the screen line a–b inside the picture (a margin for the panels' edges), or null
  function sichtbar(a, b, W, H) {
    let t0 = 0,
      t1 = 1;
    const d = [b[0] - a[0], b[1] - a[1]],
      lo = [8, 8],
      hi = [W - 8, H - 8];
    for (let k = 0; k < 2; k++) {
      if (Math.abs(d[k]) < 1e-9) {
        if (a[k] < lo[k] || a[k] > hi[k]) return null;
        continue;
      }
      let ta = (lo[k] - a[k]) / d[k],
        tb = (hi[k] - a[k]) / d[k];
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return null;
    }
    return [
      [a[0] + d[0] * t0, a[1] + d[1] * t0],
      [a[0] + d[0] * t1, a[1] + d[1] * t1],
    ];
  }
  // a dimension: the dashed line a–b (screen), a tick at b, its label beside the middle of what is seen of it
  function mass(a, b, t, cls, belegt, W, H) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      // the side of the line that looks up the screen
      n = u[0] > 0 ? [u[1], -u[0]] : [-u[1], u[0]],
      vis = sichtbar(a, b, W, H);
    let h =
      strich([a, b], 'gg-masse-l') +
      strich(
        [
          [b[0] + n[0] * 7, b[1] + n[1] * 7],
          [b[0] - n[0] * 7, b[1] - n[1] * 7],
        ],
        'gg-masse-e'
      );
    if (!vis) return h;
    const m = [(vis[0][0] + vis[1][0]) / 2, (vis[0][1] + vis[1][1]) / 2],
      w = breite(t),
      c = platz(
        belegt,
        [14, -14, 34, -34, 54, -54].map(k => [m[0] + n[0] * k, m[1] + n[1] * k]),
        w
      );
    // inside the picture
    c[0] = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, c[0]));
    c[1] = Math.max(16, Math.min(H - 16, c[1]));
    return h + pille(c, t, cls);
  }
  // the guide lines of a snap
  function linien(L, p, belegt, W, H) {
    let h = '';
    for (const l of L) {
      const a = p(l.a),
        b = p(l.b);
      if (l.art === 'abstand') h += mass(a, b, l.text || '', 'rast', belegt, W, H);
      else h += strich([a, b], 'gg-masse-f ' + l.art);
    }
    return h;
  }
  // the distances of the chosen thing: to the boundary (always), to a building of today within 25 m, to another thing within 8 m
  function masse(it, p, belegt, W, H) {
    const A = abstaende(it),
      g = A.grenze,
      B = GBAU.built(it);
    let h = '';
    if (g && !g.aussen && g.d > 0.005)
      h += mass(p(g.a), p(g.b), GBMASSE.meter(g.d) + ' m zur Grenze', A.stufe, belegt, W, H);
    for (const [e, weit] of [
      [A.bau, 25],
      [A.teil, 8],
    ])
      if (e && !e.ueber && e.d > 0.005 && e.d < weit)
        h += mass(
          p(e.a),
          p(e.b),
          GBMASSE.meter(e.d) + ' m ' + GBMASSE.zu(e.name, e.g),
          e.d < 1 && B && !B.facts.klein ? 'hint' : '',
          belegt,
          W,
          H
        );
    return h;
  }
  // where the mode itself writes at the chosen thing (its sizes along two sides, its name, the handle that turns it): kept free
  function schonDa(it, p) {
    const B = GBAU.built(it);
    if (!B) return [];
    const f = B.foot,
      { u, v } = GBMASSE.achsen(it.az),
      at = (lx, ly) => p([it.x + lx * u[0] + ly * v[0], it.y + lx * u[1] + ly * v[1]]),
      k = wpp(),
      box = (c, w, hh) => [c[0] - w / 2, c[1] - hh / 2, c[0] + w / 2, c[1] + hh / 2];
    return [
      box(at(0, -f.hy - Math.max(0.5, k * 16)), 52, 18),
      box(at(-f.hx - Math.max(0.6, k * 20), f.ver / 2), 52, 18),
      box(at(0, f.hy + f.ver + Math.max(1.2, k * 34)), 24, 24),
      box(at(0, 0), B.facts.klein ? 0 : B.facts.name.length * 6.6, 16),
    ];
  }
  // ---------------- the plan view (world/siteplan.js hooks): drawn above the outlines of the mode ----------------
  const ZEICHNE = {
    draw(pr, W, H) {
      if (!S.on || !GBAU.on || P.mode !== 'top') return '';
      const p = q => pr(q[0], q[1], 0.06),
        it = gewaehlt(),
        belegt = it ? schonDa(it, p) : [];
      let h = '';
      if (it) h += masse(it, p, belegt, W, H);
      if (S.rast) h += linien(S.rast.linien, p, belegt, W, H);
      return h ? '<g class="gg-masse">' + h + '</g>' : '';
    },
  };
  SITEPLAN.hooks.push(ZEICHNE);
  // draw again after something of ours changed
  function neu() {
    if (S.on && P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
  }
  // ---------------- start and end with the mode ----------------
  const AB = [];
  function start() {
    if (S.on) return;
    S.on = true;
    // a drag that ends takes its guide lines along
    const los = () => raste(null);
    window.addEventListener('pointerup', los, true);
    window.addEventListener('pointercancel', los, true);
    AB.push(
      () => window.removeEventListener('pointerup', los, true),
      () => window.removeEventListener('pointercancel', los, true),
      KERN.on('gbau:zieht', e => {
        if (e && e.ende) raste(null);
      }),
      KERN.on('gbau:auswahl', () => raste(null))
    );
    neu();
  }
  function ende() {
    if (!S.on) return;
    S.on = false;
    S.rast = null;
    for (const f of AB.splice(0))
      try {
        f();
      } catch (e) {}
  }
  KERN.on('gbau:modus', e => (e && e.on ? start() : ende()));
  return {
    abstaende,
    raste,
    rasteWinkel,
    get on() {
      return S.on;
    },
    get linien() {
      return S.rast ? S.rast.linien : [];
    },
  };
})();
window.GGMASSE = GGMASSE;
window.GBMASSE = GBMASSE;
