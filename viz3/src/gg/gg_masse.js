// ===================== feat/garten-masse 2: measures in the garden mode – the chosen thing's distances and handles in the plan, the
// guide lines while it snaps, the measuring tape in every view (GGMASSE) =====================
// Falko, 3.12.2026: „enorm nützlich … und praktisch“, planning in detail. What gbau/gb_masse.js (GBMASSE, pure) works out is drawn
// and handled here:
//   · the thing chosen shows, in the plan and in the bird's view, dashed lines with labels to the boundary, to the nearest building
//     of today and to the nearest other thing („9,1 m zur Grenze“, „2,0 m zur Garage“) – they follow while it is dragged; the label to
//     the boundary takes the colour of what the adviser says (3 m and more green, a hint amber, not allowed red);
//   · eight handles on its outline: dragging a side changes the width or the depth in 10-cm steps within the type's limits, the side
//     opposite stays; a corner changes both. The new outline is shown at once, the thing is built anew at most every 120 ms and once
//     at the end; a drag is one step of „Rückgängig“;
//   · while a thing snaps (raste, rasteWinkel – called by the mode's plan drag and by gg_griff): the guide lines;
//   · „Messen“ (key M, the frame's tool switch): in the plan and the bird's view point after point, every leg with its length, the sum
//     at the end, corners catch; on foot a tape – E or a click fixes its start where one looks, it follows the look, the second click
//     keeps it.
// For the others (guard: window.GGMASSE): raste(item, x, y, opt) → { x, y, linien }, rasteWinkel(item, az, opt) → { az, … },
// abstaende(item) → { grenze, bau, teil, text, stufe }, messen(on), misst, zieht – all with the mode's own state filled in.
// Nothing runs before the mode starts (the plan view's hooks do nothing while GBAU.on is false; listeners, the per-frame callback and
// the overlay come with the mode and go with it).
import * as THREE from 'three';
import { cam, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBMASSE } from '../gbau/gb_masse.js';
export const GGMASSE = (() => {
  // rast: the guide lines of the last snap { id, linien } · zug: a handle being dragged · hover: the handle under the pointer ·
  // mess: the tape { pts: [[x, y, z] …], frei: the point under the pointer or the look, fest: kept } · lage: the overlay outside the
  // plan · neu: draw the overlay again
  const S = {
    on: false,
    rast: null,
    zug: null,
    hover: null,
    // garten-griff3: where a thing dragged in the Vogelblick is held just now ({ id, x, y, az })
    live: null,
    mess: null,
    lage: null,
    neu: false,
    gg: null,
    fehler: 0,
    modus: '',
    ding: '',
    hin: '',
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const f1 = v => v.toFixed(1);
  const site = () => (GPLAN.site ? GPLAN.site() : null);
  const item = id => GBAU.state.items.find(it => it.id === id) || null;
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // metres on the ground per pixel of the plan
  const wpp = () => (SITEPLAN.wpp ? SITEPLAN.wpp() : P.th / Math.max(1, stage.clientHeight));
  const imPlan = () => P.mode === 'top' && SITEPLAN.S.on;
  // a building of today (or the pavilion) as a rectangle from its site corners: centre, heading, half spans
  function rechteck(f) {
    return {
      x: (f[0][0] + f[1][0] + f[2][0] + f[3][0]) / 4,
      y: (f[0][1] + f[1][1] + f[2][1] + f[3][1]) / 4,
      az: (Math.atan2(f[1][0] - f[0][0], f[1][1] - f[0][1]) * 180) / Math.PI,
      hx: Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]) / 2,
      hy: Math.hypot(f[3][0] - f[0][0], f[3][1] - f[0][1]) / 2,
    };
  }
  // a plant, a building of today, the pavilion as a thing with a footprint: the distances of a chosen one – no handles, no drag
  function pseudo(sel) {
    const S = site();
    if (!S || !sel) return null;
    if (sel.art === 'pflanze') {
      const p = GPLAN.state.items ? GPLAN.state.items[sel.id] : null;
      if (!p) return null;
      const B = { foot: { hx: 0.15, hy: 0.15, ver: 0 }, facts: { klein: true } };
      return { id: 'p:' + sel.id, x: p.x, y: p.y, az: 0, B };
    }
    if (sel.art !== 'bestand' && sel.art !== 'pavillon') return null;
    const b = (S.buildings || []).find(q => q.key === (sel.art === 'pavillon' ? 'pavillon' : sel.id));
    if (!b || !b.foot || b.foot.length < 4) return null;
    const r = rechteck(b.foot),
      B = { foot: { hx: r.hx, hy: r.hy, ver: 0 }, facts: { name: b.name, klein: false } };
    return { id: 'b:' + b.key, x: r.x, y: r.y, az: r.az, key: b.key, B };
  }
  // the thing chosen: the frame's selection where the frame runs, else the mode's own
  function gewaehlt() {
    const G = window.GG,
      s = G && G.on ? G.sel : undefined;
    if (s !== undefined) return s ? (s.art === 'bau' ? item(s.id) : pseudo(s)) : null;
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
      S = site(),
      // a building of today or the pavilion chosen: the nearest building of today is another one – itself is dropped
      siteAdj = v && v.key && S ? { boundary: S.boundary, buildings: S.buildings.filter(b => b.key !== v.key) } : S,
      A = GBMASSE.abstaende(v, alle(), siteAdj);
    A.text = GBMASSE.text(A);
    A.stufe = GBMASSE.stufe(v, A);
    return A;
  }
  // the reach of a snap: eight pixels in the plan, at most 30 cm; on foot 30 cm.
  // garten-griff3: in the Vogelblick eight pixels too (the camera's distance to what it looks at gives the scale) – it was 30 cm
  // however near the camera stood: 25 pixels and more that a dragged thing stuck to a line the hand had long left
  const reichweite = () =>
    P.mode === 'top'
      ? Math.max(0.15, Math.min(0.3, wpp() * 8))
      : P.mode === 'orbit'
        ? Math.max(
            0.1,
            Math.min(0.3, ((2 * Math.tan((cam.fov * Math.PI) / 360) * P.r) / Math.max(1, stage.clientHeight)) * 8)
          )
        : 0.3;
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
    if (opt.still) return r; // V65: carried on foot – it lines up, and nothing is written over the garden
    S.rast = r.linien.length ? { id: it.id, linien: r.linien } : null;
    if (!imPlan()) S.neu = true;
    return r;
  }
  // the direction a thing would snap to when it is turned to az: { az, art, name, linien }
  function rasteWinkel(it, az, opt = {}) {
    const r = GBMASSE.rasteWinkel(voll(it), az, alle(), site(), opt);
    if (opt.still) return r;
    S.rast = r.linien.length ? { id: it.id, linien: r.linien } : null;
    if (!imPlan()) S.neu = true;
    return r;
  }
  // ---------------- drawing (SVG): lines with a dark edge, labels as pills ----------------
  const weg = pts => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L');
  const pfad = (pts, cls) => `<path class="${cls}" d="${weg(pts)}"/>`;
  const strich = (pts, cls) => pfad(pts, 'gg-masse-u') + pfad(pts, cls);
  const breite = t => t.length * 6.65 + 13;
  const pille = (c, t, art) =>
    `<g class="gg-masse-p${art ? ' gg-masse-' + art : ''}" transform="translate(${f1(c[0])},${f1(c[1])})"><rect x="${f1(-breite(t) / 2)}" y="-9.5" width="${f1(breite(t))}" height="19" rx="6"/><text class="gg-masse-t" y="0.5">${esc(t)}</text></g>`;
  // the first of the places (inside the picture) where a label of width w covers none of those set before – else the first that
  // covers only what may be covered (q.weich: the chosen thing, the mode's own labels at it), never a panel or another label
  function platz(belegt, orte, w, W, H) {
    const rein = c => [Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, c[0])), Math.max(16, Math.min(H - 16, c[1]))],
      rect = c => [c[0] - w / 2 - 3, c[1] - 12, c[0] + w / 2 + 3, c[1] + 12],
      frei = (c, hart) => {
        const r = rect(c);
        return !belegt.some(q => (!hart || !q.weich) && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      },
      L = orte.map(rein),
      c = L.find(q => frei(q)) || L.find(q => frei(q, true)) || L[0];
    belegt.push(rect(c));
    return c;
  }
  // the part of the screen line a–b inside the picture, or null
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
  // where the label of the screen line a–b goes: beside the middle of what is seen of it, clear of the line (above a line that
  // runs across, next to one that runs up); then beside its far and its near part; hinten: a line shorter than its label gets it
  // beyond its far end first – the boundary's label then stands outside the garden. The first place that covers nothing set before
  // (the chosen thing, the panels, other labels) is taken.
  function schildOrt(a, b, w, belegt, W, H, hinten) {
    const vis = sichtbar(a, b, W, H);
    if (!vis) return null;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      // the side of the line that looks up the screen
      n = u[0] > 0 ? [u[1], -u[0]] : [-u[1], u[0]],
      Lv = Math.hypot(vis[1][0] - vis[0][0], vis[1][1] - vis[0][1]),
      auf = t => [vis[0][0] + (vis[1][0] - vis[0][0]) * t, vis[0][1] + (vis[1][1] - vis[0][1]) * t],
      k1 = (Math.abs(n[0]) * w) / 2 + Math.abs(n[1]) * 9.5 + 6,
      neben = (t, k) => {
        const m = auf(t);
        return [m[0] + n[0] * k, m[1] + n[1] * k];
      },
      ke = (Math.abs(u[0]) * w) / 2 + Math.abs(u[1]) * 9.5 + 11,
      ende = [vis[1][0] + u[0] * ke, vis[1][1] + u[1] * ke],
      // beside the line, beginning a little way from its start and running on past its end
      fort = k => [vis[0][0] + u[0] * (ke + 4) + n[0] * k, vis[0][1] + u[1] * (ke + 4) + n[1] * k],
      orte = [neben(0.5, k1), neben(0.5, -k1), neben(0.75, k1), neben(0.75, -k1), neben(0.25, k1), neben(0.25, -k1)];
    orte.push(fort(k1), fort(-k1), ende, neben(0.5, k1 + 22), neben(0.5, -k1 - 22), neben(0.5, k1 + 44));
    // … and anywhere along what is seen of it (a line running under a panel)
    for (const t of [0.9, 0.1, 0.6, 0.4]) orte.push(neben(t, k1), neben(t, -k1));
    return platz(belegt, hinten && Lv < w + 24 ? [ende, ...orte] : orte, w, W, H);
  }
  // a dimension from the site point A to B: the dashed line as the projector draws it (in the bird's view split where the chosen
  // thing hides it), a tick at B where B is seen, its label beside the longest part that is seen
  function mass(PR, A, Bp, t, art, belegt, W, H, hinten) {
    const segs = PR.linie(A, Bp);
    if (!segs.length) return '';
    let h = '',
      best = null;
    for (const sg of segs) {
      h += strich(sg, 'gg-masse-l');
      const a = sg[0],
        b = sg[sg.length - 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!best || l > best.l) best = { a, b, l };
    }
    const last = segs[segs.length - 1],
      b = last[last.length - 1],
      b0 = last[Math.max(0, last.length - 2)],
      pb = PR.p(Bp);
    if (pb && Math.hypot(pb[0] - b[0], pb[1] - b[1]) < 1.5) {
      const L = Math.hypot(b[0] - b0[0], b[1] - b0[1]) || 1,
        n = [-(b[1] - b0[1]) / L, (b[0] - b0[0]) / L];
      h += strich(
        [
          [b[0] + n[0] * 7, b[1] + n[1] * 7],
          [b[0] - n[0] * 7, b[1] - n[1] * 7],
        ],
        'gg-masse-e'
      );
    }
    const c = best.l > 2 ? schildOrt(best.a, best.b, breite(t), belegt, W, H, hinten) : null;
    return h + (c ? pille(c, t, art) : '');
  }
  // ---------------- projecting: the plan gives its own; outside the plan the camera, lines follow the ground ----------------
  // a projector is { p(q) → [sx, sy] | null, linie(a, b) → [[[sx, sy] …] …] } for site points q = [x, y]
  const planPR = pr => ({
    p: q => pr(q[0], q[1], 0.06),
    linie: (a, b) => [[pr(a[0], a[1], 0.06), pr(b[0], b[1], 0.06)]],
  });
  // what hides the ground in the bird's view: boxes in a thing's frame { c, u, v, r: [x0, x1, y0, y1], z: [z0, z1] } – its walls up to
  // the eaves, its roof from the eaves to the ridge (a line on the ground behind it is not drawn across it)
  function deckel(it) {
    const B = it ? GBAU.built(it) : null;
    if (!B || B.facts.flaeche || B.facts.linie) return [];
    const f = B.foot,
      { u, v } = GBMASSE.achsen(it.az),
      z0 = Math.min(...GBMASSE.ecken(it, B).map(q => boden(q[0], q[1]))) - 0.3,
      wand = z0 + 0.3 + (B.facts.klein ? B.facts.first : B.facts.wand),
      box = (r, za, zb) => ({ c: [it.x, it.y], u, v, r, z: [za, zb] }),
      L = [];
    if (B.facts.kind !== 'offen') L.push(box([-f.hx, f.hx, -f.hy, f.hy], z0, wand));
    if (!B.facts.klein && f.roof) L.push(box(f.roof, wand - 0.25, z0 + 0.3 + B.facts.first));
    return L;
  }
  // does a box lie between the eye E and the point Q (site coordinates, z up)?
  function verdeckt(E, Q, D) {
    for (const b of D) {
      const loc = p => {
          const d = [p[0] - b.c[0], p[1] - b.c[1]];
          return [d[0] * b.u[0] + d[1] * b.u[1], d[0] * b.v[0] + d[1] * b.v[1], p[2]];
        },
        e = loc(E),
        q = loc(Q),
        lo = [b.r[0], b.r[2], b.z[0]],
        hi = [b.r[1], b.r[3], b.z[1]];
      // the eye inside it (walking through a door): it hides nothing
      if (e.every((x, k) => x > lo[k] && x < hi[k])) continue;
      let t0 = 0,
        t1 = 0.999,
        rein = true;
      for (let k = 0; k < 3 && rein; k++) {
        const d = q[k] - e[k];
        if (Math.abs(d) < 1e-9) {
          if (e[k] < lo[k] || e[k] > hi[k]) rein = false;
          continue;
        }
        let ta = (lo[k] - e[k]) / d,
          tb = (hi[k] - e[k]) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 > t1) rein = false;
      }
      if (rein) return true;
    }
    return false;
  }
  function kameraPR(W, H, D = []) {
    const near = cam.near * 1.02,
      inv = cam.matrixWorldInverse,
      E = [cam.position.x, -cam.position.z, cam.position.y],
      sicht = q => V(q[0], q[1], boden(q[0], q[1]) + 0.04).applyMatrix4(inv),
      bild = v => {
        const w = v.clone().applyMatrix4(cam.projectionMatrix);
        return [((w.x + 1) / 2) * W, ((1 - w.y) / 2) * H];
      };
    return {
      p: q => {
        const v = sicht(q);
        return v.z > -near ? null : bild(v);
      },
      // sampled along the ground (the tape lies on it), cut where it passes behind the eye or behind what hides it; the edges found
      // by a few halvings
      linie: (a, b) => {
        const n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.75))),
          at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          da = t => {
            const q = at(t),
              v = sicht(q);
            if (v.z > -near) return null;
            return D.length && verdeckt(E, [q[0], q[1], boden(q[0], q[1]) + 0.04], D) ? null : v;
          },
          out = [];
        let cur = [],
          vt = 0,
          vv = da(0);
        if (vv) cur.push(bild(vv));
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            v = da(t);
          if (!!v !== !!vv) {
            let lo = vt,
              hi = t,
              vlo = vv,
              vhi = v;
            for (let k = 0; k < 5; k++) {
              const m = (lo + hi) / 2,
                vm = da(m);
              if (!!vm === !!vlo) {
                lo = m;
                vlo = vm;
              } else {
                hi = m;
                vhi = vm;
              }
            }
            if (vv) {
              cur.push(bild(vlo));
              if (cur.length > 1) out.push(cur);
              cur = [];
            } else cur = [bild(vhi)];
          }
          if (v) cur.push(bild(v));
          vt = t;
          vv = v;
        }
        if (cur.length > 1) out.push(cur);
        return out;
      },
    };
  }
  // the guide lines of a snap
  function linien(L, PR, belegt, W, H) {
    let h = '';
    for (const l of L) {
      if (l.art === 'abstand')
        h += mass(PR, l.a, l.b, l.text || '', 'rst', belegt, W, H, / zur Grenze$/.test(l.text || ''));
      else for (const sg of PR.linie(l.a, l.b)) h += strich(sg, 'gg-masse-f gg-masse-f-' + l.art);
    }
    return h;
  }
  // the distances of the chosen thing: to the boundary (always), to a building of today within 25 m, to another thing within 8 m
  function masse(it, PR, belegt, W, H) {
    const A = abstaende(it),
      g = A.grenze,
      B = GBMASSE.bau(voll(it)),
      eins = (e, t, art) => mass(PR, e.a, e.b, t, art, belegt, W, H, e === g);
    // a distance the thing has just snapped to is labelled by the snap (in its colour), not twice
    const schon = new Set(S.rast ? S.rast.linien.map(l => l.text) : []),
      tg = g ? GBMASSE.meter(g.d) + ' m zur Grenze' : '';
    let h = '';
    if (g && !g.aussen && g.d > 0.005 && !schon.has(tg)) h += eins(g, tg, A.stufe);
    for (const [e, weit] of [
      [A.bau, 25],
      [A.teil, 8],
    ]) {
      const t = e ? GBMASSE.meter(e.d) + ' m ' + GBMASSE.zu(e.name, e.g) : '';
      if (e && !e.ueber && e.d > 0.005 && e.d < weit && !schon.has(t))
        h += eins(e, t, e.d < 1 && B && !B.facts.klein ? 'hint' : '');
    }
    return h;
  }
  // what labels keep clear of: the chosen thing itself and what the mode writes at it (its sizes along two sides, its name, the handle
  // that turns it) …
  function schonDa(it, PR) {
    // (an outline not built yet – a handle is being dragged – must not go through the mode's cache of constructions)
    const B = GBMASSE.bau(voll(it));
    if (!B) return [];
    const f = B.foot,
      { u, v } = GBMASSE.achsen(it.az),
      at = (lx, ly) => PR.p([it.x + lx * u[0] + ly * v[0], it.y + lx * u[1] + ly * v[1]]),
      E = [at(-f.hx, -f.hy), at(f.hx, -f.hy), at(f.hx, f.hy + f.ver), at(-f.hx, f.hy + f.ver)].filter(Boolean),
      box = (c, w, hh) => (c ? [c[0] - w / 2, c[1] - hh / 2, c[0] + w / 2, c[1] + hh / 2] : null),
      L = [];
    if (E.length === 4)
      L.push([
        Math.min(...E.map(q => q[0])) - 6,
        Math.min(...E.map(q => q[1])) - 6,
        Math.max(...E.map(q => q[0])) + 6,
        Math.max(...E.map(q => q[1])) + 6,
      ]);
    if (P.mode === 'top') {
      const k = wpp();
      L.push(
        box(at(0, -f.hy - Math.max(0.5, k * 16)), 52, 18),
        box(at(-f.hx - Math.max(0.6, k * 20), f.ver / 2), 52, 18),
        box(at(0, f.hy + f.ver + Math.max(1.2, k * 34)), 24, 24)
      );
    }
    // a label may cover these where there is no other place (never a panel, never another label)
    return L.filter(Boolean).map(r => Object.assign(r, { weich: true }));
  }
  // … and the panels that lie over the picture (the workplace's, or the old windows): looked up a few times a second at most
  let tafelT = -1e9,
    TAFELN = [];
  function tafeln() {
    const t = performance.now();
    if (t - tafelT < 300) return TAFELN;
    tafelT = t;
    const r0 = stage.getBoundingClientRect();
    TAFELN = [];
    for (const el of document.querySelectorAll(
      '#ggtop,#ggbib,#ggeig,#ggwerk,#gghin,#gghebel,#ggpop,#gbau,#gbbar,#gplan'
    )) {
      const r = el.getBoundingClientRect();
      if (
        r.width > 4 &&
        r.height > 4 &&
        r.right > r0.left &&
        r.left < r0.right &&
        r.bottom > r0.top &&
        r.top < r0.bottom
      )
        TAFELN.push([r.left - r0.left - 4, r.top - r0.top - 4, r.right - r0.left + 4, r.bottom - r0.top + 4]);
    }
    return TAFELN;
  }
  // ---------------- the handles ----------------
  // a site point on the screen (pixels of the stage), with the camera as it stands
  const schirm = q => {
    if (P.mode === 'top') return SITEPLAN.pr(q[0], q[1], 0.06); // (as the handles are drawn there)
    const w = V(q[0], q[1], 0.06).project(cam);
    return [((w.x + 1) / 2) * stage.clientWidth, ((1 - w.y) / 2) * stage.clientHeight];
  };
  // the handles of a thing that have room on the screen: p(q) projects; each { g, p, s: its place on the screen, w: its turn (°) }
  function griffeAmSchirm(it, p) {
    const T = GBKAT.typ(it.typ),
      B = GBAU.built(it);
    if (!T || !B || T.id === 'frei' || T.frei) return []; // echt-bauen baukasten: a free building is as large as its parts (natur-wege: a free form has its points)
    const f = B.foot,
      { u, v } = GBMASSE.achsen(it.az),
      at = (lx, ly) => p([it.x + lx * u[0] + ly * v[0], it.y + lx * u[1] + ly * v[1]]),
      c0 = at(-f.hx, -f.hy),
      cx = at(f.hx, -f.hy),
      cy = at(-f.hx, f.hy + f.ver);
    // (garten-griff3: the handles in the Vogelblick too – a corner behind the eye: none)
    if (!c0 || !cx || !cy) return [];
    const sx = Math.hypot(cx[0] - c0[0], cx[1] - c0[1]),
      sy = Math.hypot(cy[0] - c0[0], cy[1] - c0[1]),
      H = GBMASSE.griffe(it, GBAU.lim(it), B),
      eck = H.some(h => h.g[0] && h.g[1]) && sx >= 18 && sy >= 18,
      w = (Math.atan2(cx[1] - c0[1], cx[0] - c0[0]) * 180) / Math.PI,
      mitte = at(0, f.ver / 2);
    // corners need both spans; a side's middle needs room between its corners – tiny on the screen: no handles, the thing is taken whole
    return H.filter(h => (h.g[0] && h.g[1] ? eck : h.g[0] ? (eck ? sy >= 36 : sx >= 18) : eck ? sx >= 36 : sy >= 18))
      .map(h => Object.assign(h, { s: p(h.p), w, mitte }))
      .filter(h => h.s && h.mitte);
  }
  // the handle under the pointer – never more than half the way to the next one, so the thing itself can still be taken
  function griffBei(it, e) {
    const r = stage.getBoundingClientRect(),
      mx = e.clientX - r.left,
      my = e.clientY - r.top,
      H = griffeAmSchirm(it, schirm);
    let tol = e.pointerType && e.pointerType !== 'mouse' ? 16 : 9,
      best = null;
    for (let i = 0; i < H.length; i++)
      for (let j = i + 1; j < H.length; j++)
        tol = Math.min(tol, Math.hypot(H[i].s[0] - H[j].s[0], H[i].s[1] - H[j].s[1]) * 0.45);
    for (const h of H) {
      const d = Math.hypot(h.s[0] - mx, h.s[1] - my);
      // (… nor than half the way to the middle: whoever takes a small one there wants it somewhere else, not wider)
      if (d <= tol && d <= Math.hypot(h.s[0] - h.mitte[0], h.s[1] - h.mitte[1]) * 0.45) {
        tol = d;
        best = h;
      }
    }
    return best;
  }
  // the pointer's arrow over a handle: along the way it moves on the screen
  function pfeil(h) {
    const a = (Math.atan2(h.s[1] - h.mitte[1], h.s[0] - h.mitte[0]) * 180) / Math.PI,
      k = ((Math.round(a / 45) % 4) + 4) % 4;
    return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][k];
  }
  const gleich = (a, b) => (a ? !!b && a[0] === b[0] && a[1] === b[1] : !b);
  // while a handle is dragged: the outline the thing will have, at once – the thing itself follows a moment later – and its size
  // beside the handle held (at the type's limit it says so)
  function zugSvg(it, PR, belegt, W, H) {
    const z = S.zug && S.zug.id === it.id ? S.zug : null;
    if (!z || !z.neu) return '';
    const st = z.start,
      r = z.neu,
      E = GBREGELN.corners({ x: r.x, y: r.y, az: st.az }, [-r.w / 2, r.w / 2, -r.d / 2, r.d / 2 + st.ver]).map(PR.p),
      griff = GBMASSE.griffe({ x: r.x, y: r.y, az: st.az }, null, {
        foot: { hx: r.w / 2, hy: r.d / 2, ver: st.ver },
      }).find(q => gleich(q.g, z.g)),
      hp = PR.p(griff.p),
      mi = PR.p([r.x, r.y]);
    if (E.some(q => !q) || !hp || !mi) return '';
    const L = Math.hypot(hp[0] - mi[0], hp[1] - mi[1]) || 1,
      d = [(hp[0] - mi[0]) / L, (hp[1] - mi[1]) / L],
      am = r.am[0] || r.am[1],
      t =
        GBMASSE.de(r.w) +
        ' × ' +
        GBMASSE.de(r.d) +
        ' m' +
        (r.f ? ', ' + GBMASSE.de(z.eigen[1] * r.f) + ' m hoch' : '') +
        (am ? (am < 0 ? ' · kleiner geht nicht' : ' · größer geht nicht') : ''),
      w = breite(t),
      k = Math.abs(d[0]) * (w / 2) + Math.abs(d[1]) * 9.5 + 16,
      c = platz(
        belegt,
        [
          [hp[0] + d[0] * k, hp[1] + d[1] * k],
          [hp[0] + d[0] * k - d[1] * 26, hp[1] + d[1] * k + d[0] * 26],
          [hp[0] + d[0] * k + d[1] * 26, hp[1] + d[1] * k - d[0] * 26],
        ],
        w,
        W,
        H
      );
    return (
      `<polygon class="gg-masse-n" points="${E.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ')}"/>` +
      pille(c, t, am ? 'hint' : 'rst')
    );
  }
  // the handles: white squares on the outline, turned with it; the one under the pointer or held is marked
  function griffeSvg(it, PR) {
    // (no handles while the thing itself is dragged)
    if (S.mess || GBAU.ui.arm || (GBAU.ui.drag && !S.zug)) return '';
    const z = S.zug && S.zug.id === it.id ? S.zug : null,
      vor = wird(it);
    let h = '';
    for (const g of vor ? griffeFrei(vor, PR.p) : griffeAmSchirm(it, PR.p)) {
      const on = z ? gleich(z.g, g.g) : gleich(S.hover, g.g);
      h += `<rect class="gg-masse-g${on ? ' gg-masse-an' : ''}" x="${f1(g.s[0] - 4.5)}" y="${f1(g.s[1] - 4.5)}" width="9" height="9" rx="2" transform="rotate(${f1(g.w)} ${f1(g.s[0])} ${f1(g.s[1])})"/>`;
    }
    return h;
  }
  // the thing as the handle being dragged will make it (not built yet), or null
  function wird(it) {
    const z = S.zug && S.zug.id === it.id ? S.zug : null,
      r = z && z.neu;
    return r
      ? { id: it.id, typ: it.typ, x: r.x, y: r.y, az: it.az, o: Object.assign({}, it.o, { w: r.w, d: r.d }) }
      : null;
  }
  // the handles of an outline not built yet (while a handle is dragged): the same eight, at the new size
  function griffeFrei(vor, p) {
    const B = { foot: { hx: vor.o.w / 2, hy: vor.o.d / 2, ver: S.zug.start.ver } },
      { u } = GBMASSE.achsen(vor.az),
      a = p([vor.x, vor.y]),
      b = p([vor.x + u[0], vor.y + u[1]]);
    if (!a || !b) return [];
    const w = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    return GBMASSE.griffe(vor, S.zug.lim, B)
      .map(h => Object.assign(h, { s: p(h.p), w }))
      .filter(h => h.s);
  }
  // While a handle is dragged the thing itself follows at most every 120 ms: its size and place are written into the plan's item and
  // the 3D garden is built anew – nothing is recorded, saved or announced yet (as when the mode itself drags a thing).
  function folge(z) {
    const it = item(z.id),
      r = z.neu;
    if (!it || !r || (r.w === z.last.w && r.d === z.last.d)) return;
    z.t = performance.now();
    z.last = { w: r.w, d: r.d };
    z.n++;
    it.x = r.x;
    it.y = r.y;
    // (F20: a thing out of a picture grows with its frame – from what it was when the drag began)
    const E = GBAU.EIGEN.von && GBAU.EIGEN.von.o({ typ: it.typ, o: z.start.o }, { w: r.w, d: r.d }, { f: r.f });
    Object.assign(it.o, { w: r.w, d: r.d }, E);
    GB3D.sync(GBAU.state.items);
  }
  function bald() {
    const z = S.zug;
    if (!z || !z.neu || z.timer || (z.neu.w === z.last.w && z.neu.d === z.last.d)) return;
    const warte = 120 - (performance.now() - z.t);
    if (warte <= 0) folge(z);
    else
      z.timer = setTimeout(() => {
        z.timer = 0;
        if (S.zug === z) {
          folge(z);
          neu();
        }
      }, warte);
  }
  // the thing as it was when the drag began
  function zurueck(z) {
    const it = item(z.id);
    if (!it) return null;
    it.x = z.start.x;
    it.y = z.start.y;
    it.o = Object.assign({}, z.start.o);
    return it;
  }
  // The drag is over: the whole of it goes into the plan as one change – one step of „Rückgängig“ (one gbau:schritt for the frame's
  // history), saved, checked by the adviser. GBAU.setze does that where the mode has it; else: the picture of before is laid on the
  // mode's pile by hand, x, y and d are written (setOpt would round the middle to 10 cm – it moves by 5), one setOpt('w') builds, saves
  // and announces, and the picture it took in between is dropped.
  function fertig(z) {
    clearTimeout(z.timer);
    const r = z.neu,
      st = z.start,
      it = zurueck(z);
    if (!it) return false;
    if (!r || (r.w === st.w && r.d === st.d)) {
      if (z.n) GB3D.sync(GBAU.state.items);
      return false;
    }
    if (typeof GBAU.setze === 'function') {
      GBAU.setze(z.id, { w: r.w, d: r.d, x: r.x, y: r.y }, { f: r.f });
      return true;
    }
    const U = GBAU.ui,
      liste = Array.isArray(U.undo);
    if (liste) U.undo.push(JSON.stringify({ items: GBAU.state.items, nid: GBAU.state.nid }));
    it.x = r.x;
    it.y = r.y;
    it.o.d = r.d;
    GBAU.setOpt(z.id, 'w', r.w);
    if (liste && U.undo.length) U.undo.pop();
    return true;
  }
  // a drag given up (Esc): the thing as it was – nothing was recorded
  function zugWeg() {
    const z = S.zug;
    if (!z) return false;
    clearTimeout(z.timer);
    S.zug = null;
    S.hover = null;
    if (zurueck(z) && z.n) GB3D.sync(GBAU.state.items);
    stage.style.cursor = '';
    neu();
    return true;
  }
  // ---------------- the measuring tape ----------------
  // corners that catch the tape: of the buildings of today, of the planned things, the boundary's, trunks and planned plants; edges
  // of the same (a point on them; from the last point the foot of the perpendicular first)
  function fangNetz() {
    const s = site(),
      punkte = [],
      kanten = [],
      ring = Pn => {
        for (let i = 0; i < Pn.length; i++) {
          punkte.push(Pn[i]);
          kanten.push([Pn[i], Pn[(i + 1) % Pn.length]]);
        }
      };
    if (s) {
      if (s.boundary) ring(s.boundary);
      for (const b of s.buildings || []) if (b.foot) ring(b.foot);
      for (const t of s.trees || []) punkte.push([t[0], t[1]]);
    }
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (B) ring(GBMASSE.ecken(it, B));
    }
    try {
      for (const q of (GPLAN.state && GPLAN.state.items) || []) punkte.push([q.x, q.y]);
    } catch (e) {}
    return { punkte, kanten };
  }
  // the reach of the catch at a point: ten pixels – in the plan by its scale, else by the distance from the eye; on foot at most 30 cm
  function fangWeite(p) {
    if (P.mode === 'top') return Math.max(0.08, wpp() * 10);
    const c = cam.position,
      d = Math.hypot(p[0] - c.x, p[1] + c.z, (p[2] ?? 0) - c.y),
      k = ((2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, stage.clientHeight)) * d * 10;
    return P.mode === 'walk' ? Math.min(0.3, Math.max(0.08, k)) : Math.max(0.08, k);
  }
  // a point for the tape from a point on the ground: caught by a corner or an edge near it
  function fange(p, alt) {
    const M = S.mess,
      von = M && M.pts.length && !M.fest ? M.pts[M.pts.length - 1] : null,
      N = fangNetz();
    if (M && M.pts.length > 1 && !M.fest) N.punkte.push(M.pts[0]);
    const f = alt ? null : GBMASSE.fangAn(p, N, fangWeite(p), von);
    return f ? [f.p[0], f.p[1], boden(f.p[0], f.p[1]), f.art] : [p[0], p[1], p[2] ?? boden(p[0], p[1]), ''];
  }
  // the look through a point of the picture (pixels of the stage; without: its middle) down to the ground: [x, y, z] or null
  function blick(mx, my) {
    const W = stage.clientWidth,
      H = stage.clientHeight;
    applyCam();
    cam.updateMatrixWorld();
    const c = cam.position,
      w = V(0, 0, 0)
        .set(mx == null ? 0 : (mx / W) * 2 - 1, my == null ? 0 : 1 - (my / H) * 2, 0.5)
        .unproject(cam);
    return GBMASSE.bodenpunkt([c.x, -c.z, c.y], [w.x - c.x, -(w.z - c.z), w.y - c.y], boden, {
      max: P.mode === 'walk' ? 80 : 600,
    });
  }
  // the point of the plan under a point of the picture, as world/siteplan.js takes it – with the camera as it stands, so nothing is
  // drawn anew for asking
  const BLICK = new THREE.Ray();
  function planPunkt(mx, my) {
    BLICK.origin.copy(cam.position);
    BLICK.direction
      .set((mx / stage.clientWidth) * 2 - 1, 1 - (my / stage.clientHeight) * 2, 0.5)
      .unproject(cam)
      .sub(cam.position)
      .normalize();
    return SITEPLAN.treffer(BLICK);
  }
  let klickT = 0;
  // a click of the tape at the ground point p. Plan and bird's view: point after point (a kept line begins anew); on foot: the start,
  // then the end is kept, then a new start
  function messKlick(p, alt) {
    const M = S.mess,
      t = performance.now();
    if (!M || !p || t - klickT < 180) return false;
    klickT = t;
    const q = fange(p, alt);
    if (M.fest) {
      M.pts = [q];
      M.fest = false;
    } else {
      const l = M.pts[M.pts.length - 1];
      if (l && Math.hypot(l[0] - q[0], l[1] - q[1]) < 0.02) return true;
      M.pts.push(q);
      if (P.mode === 'walk' && M.pts.length >= 2) M.fest = true;
    }
    M.frei = null;
    neu();
    KERN.emit('ggmasse:punkt', { n: M.pts.length, fest: M.fest });
    return true;
  }
  // the line is done and stays until the next click
  function messFertig() {
    const M = S.mess;
    if (!M || M.fest || !M.pts.length) return false;
    M.fest = true;
    M.frei = null;
    neu();
    return true;
  }
  const HINWEIS = {
    oben: 'Messen: Punkt für Punkt klicken – Ecken und Kanten fangen ein. Eingabe schließt ab, Esc beendet.',
    fuss: 'Maßband: E oder Klick setzt den Anfang, wohin du schaust; der zweite Klick hält es fest. M beendet.',
  };
  function sag(t) {
    const G = S.gg;
    S.hin = t;
    if (G && G.on && G.hinweis) G.hinweis(t);
    else if (t) toast(t, 5200);
  }
  // „Messen“ on or off (without v: the other way round)
  function messen(v) {
    const an = v === undefined ? !S.mess : !!v;
    if (!S.on || an === !!S.mess) return !!S.mess;
    if (an) {
      S.mess = { pts: [], frei: null, fest: false };
      // nothing waits to be set while measuring
      if (S.gg && S.gg.on && S.gg.arm) S.gg.arm(null);
      else {
        if (GBAU.ui.arm) GBAU.arm(null);
        if (GPLAN.arm && GPLAN.ui && GPLAN.ui.arm) GPLAN.arm(null);
      }
      // on foot: the action button and E lay the tape (as a click does while the mouse turns the view)
      KERN.act({
        id: 'ggmasse:band',
        r: 3,
        prio: 9,
        gest3: () => '',
        label: () => {
          const M = S.mess;
          if (!M || P.mode !== 'walk') return null;
          return M.fest ? 'Neu messen' : M.pts.length ? 'Maßband festhalten' : 'Maßband anlegen';
        },
        pos: () => {
          const a = (P.yaw * Math.PI) / 180,
            b = (P.pitch * Math.PI) / 180;
          return [P.x + Math.sin(a) * Math.cos(b), P.y + Math.cos(a) * Math.cos(b), P.feet + P.eyeH + Math.sin(b)];
        },
        run: () => messKlick(blick()),
      });
      sag(P.mode === 'walk' ? HINWEIS.fuss : HINWEIS.oben);
    } else {
      S.mess = null;
      KERN.unact('ggmasse:band');
      S.hin = '';
      if (S.gg && S.gg.on && S.gg.hinweis) S.gg.hinweis(null);
    }
    document.body.dataset.ggmessen = an ? '1' : '';
    stage.style.cursor = an && P.mode !== 'walk' ? 'crosshair' : '';
    KERN.emit('ggmasse:messen', { on: an });
    if (S.gg && S.gg.neu) S.gg.neu();
    neu();
    return an;
  }
  // the tape as SVG: legs with their lengths, a dot each metre, the points, the sum at the end
  function messSvg(PR, belegt, W, H) {
    const M = S.mess;
    if (!M) return '';
    const pts = M.frei && !M.fest && M.pts.length ? [...M.pts, M.frei] : M.pts,
      { teile, summe } = GBMASSE.strecke(pts),
      fuss = P.mode === 'walk';
    let h = '',
      dots = '',
      nd = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        len = teile[i - 1],
        lose = i === pts.length - 1 && pts.length > M.pts.length;
      for (const s of PR.linie(a, b)) h += strich(s, 'gg-masse-b' + (lose ? ' gg-masse-lose' : ''));
      // a dot every metre, as far as they can be told apart
      const pa = PR.p(a),
        pb = PR.p(b);
      if (len > 1 && pa && pb && Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) / len >= 5 && nd < 80)
        for (let k = 1; k < len && nd < 80; k++, nd++) {
          const q = PR.p([a[0] + ((b[0] - a[0]) * k) / len, a[1] + ((b[1] - a[1]) * k) / len]);
          if (q) dots += `<circle class="gg-masse-m" cx="${f1(q[0])}" cy="${f1(q[1])}" r="${k % 5 ? 1.6 : 2.6}"/>`;
        }
      if (len < 0.005) continue;
      // on foot the metres stand at the tape's end, else beside the leg
      const dz = (b[2] ?? 0) - (a[2] ?? 0),
        t =
          GBMASSE.band(len) +
          (fuss && Math.abs(dz) >= 0.1 ? ' · ' + GBMASSE.de(Math.abs(dz)) + ' m ' + (dz > 0 ? 'höher' : 'tiefer') : ''),
        w = breite(t);
      if (fuss) {
        if (pb) h += pille(platz(belegt, [[pb[0], pb[1] - 26]], w, W, H), t, lose ? '' : 'rst');
      } else if (pa && pb) {
        const c = schildOrt(pa, pb, w, belegt, W, H);
        if (c) h += pille(c, t, '');
      }
    }
    h += dots;
    pts.forEach((q, i) => {
      const s = PR.p(q);
      if (s)
        h += `<circle class="gg-masse-k${q[3] ? ' gg-masse-fang' : ''}" cx="${f1(s[0])}" cy="${f1(s[1])}" r="${i === pts.length - 1 && q[3] ? 5.5 : 3.6}"/>`;
    });
    // the pointer alone, before the first point of a line: where it would start (a ring where a corner catches)
    if ((!M.pts.length || M.fest) && M.frei) {
      const s = PR.p(M.frei);
      if (s)
        h += `<circle class="gg-masse-k${M.frei[3] ? ' gg-masse-fang' : ''}" cx="${f1(s[0])}" cy="${f1(s[1])}" r="${M.frei[3] ? 5.5 : 3.6}"/>`;
    }
    if (teile.length > 1) {
      const s = PR.p(pts[pts.length - 1]),
        t = 'zusammen ' + GBMASSE.band(summe);
      if (s)
        h += pille(
          platz(
            belegt,
            [
              [s[0], s[1] + 24],
              [s[0], s[1] - 24],
              [s[0] + breite(t) / 2 + 14, s[1]],
            ],
            breite(t),
            W,
            H
          ),
          t,
          'sum'
        );
    }
    return h;
  }
  // what the tape has measured (tests, others): { punkte, teile, summe, fest }
  const messung = () =>
    S.mess
      ? Object.assign({ punkte: S.mess.pts.map(q => q.slice(0, 3)), fest: S.mess.fest }, GBMASSE.strecke(S.mess.pts))
      : null;
  // ---------------- the plan view (world/siteplan.js hooks) ----------------
  // drawn above the outlines of the mode
  const ZEICHNE = {
    draw(pr, W, H) {
      if (!S.on || !GBAU.on || P.mode !== 'top') return '';
      const PR = planPR(pr),
        it = gewaehlt(),
        belegt = [...tafeln(), ...(it ? schonDa(wird(it) || it, PR) : [])];
      let h = '';
      if (it) h += zugSvg(it, PR, belegt, W, H);
      // while a handle is dragged: the distances of the outline it will have
      if (it) h += masse(wird(it) || it, PR, belegt, W, H);
      if (S.rast) h += linien(S.rast.linien, PR, belegt, W, H);
      if (it) h += griffeSvg(it, PR);
      h += messSvg(PR, belegt, W, H);
      return h ? '<g class="gg-masse">' + h + '</g>' : '';
    },
  };
  // the pointer: before the mode's own hook – taken only on a handle; while measuring a tap is a point
  const ZEIGER = {
    down(e, gp) {
      if (!S.on || !GBAU.on || P.mode !== 'top') return false;
      if (S.mess) return 'keep';
      const it = GBAU.ui.arm ? null : gewaehlt(),
        h = it ? griffBei(it, e) : null;
      if (!h) return false;
      const B = GBAU.built(it);
      S.zug = {
        id: it.id,
        g: h.g,
        start: { x: it.x, y: it.y, az: it.az, w: B.o.w, d: B.o.d, ver: B.foot.ver, o: Object.assign({}, it.o) },
        lim: GBAU.lim(it),
        eigen: GBAU.eigenMass(it),
        off: [h.p[0] - gp[0], h.p[1] - gp[1]],
        neu: null,
        last: { w: B.o.w, d: B.o.d },
        t: 0,
        timer: 0,
        n: 0,
      };
      S.hover = h.g;
      return 'take';
    },
    move(e, gp) {
      const z = S.zug;
      if (!z || !gp) return;
      z.neu = GBMASSE.groesse(z.start, z.g, [gp[0] + z.off[0], gp[1] + z.off[1]], z.lim, { gleich: !!z.eigen });
      bald();
      SITEPLAN.drawOverlay();
    },
    up() {
      const z = S.zug;
      if (!z) return;
      S.zug = null;
      const da = fertig(z);
      neu();
      if (da) KERN.emit('ggmasse:groesse', { id: z.id, w: z.neu.w, d: z.neu.d });
    },
    tap(e, gp) {
      if (!S.on || !GBAU.on || P.mode !== 'top' || !S.mess) return false;
      messKlick([gp[0], gp[1], boden(gp[0], gp[1])], e.altKey);
      return true;
    },
  };
  SITEPLAN.hooks.unshift(ZEIGER);
  SITEPLAN.hooks.push(ZEICHNE);
  // ---------------- the overlay outside the plan: the chosen thing's distances in the bird's view, guide lines and the tape there
  // and on foot ----------------
  const KAM = new Float64Array(20);
  function lageSvg(it) {
    const W = stage.clientWidth,
      H = stage.clientHeight,
      PR = kameraPR(W, H, P.mode === 'orbit' ? deckel(it) : []),
      belegt = [...tafeln(), ...(it ? schonDa(it, PR) : [])];
    let h = '';
    // garten-griff3: in the Vogelblick the chosen thing has its handles too (they were the plan's alone) – while one is dragged: the
    // outline the thing will have, and the distances of that outline
    const vogel = it && P.mode === 'orbit';
    if (vogel) h += zugSvg(it, PR, belegt, W, H);
    if (it) h += masse((vogel && wird(it)) || it, PR, belegt, W, H);
    if (S.rast) h += linien(S.rast.linien, PR, belegt, W, H);
    if (vogel) h += griffeSvg(it, PR);
    h += messSvg(PR, belegt, W, H);
    return h;
  }
  function lage(h) {
    if (!h) {
      if (S.lage && S.lage.firstChild) S.lage.textContent = '';
      return;
    }
    if (!S.lage) {
      S.lage = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      S.lage.id = 'ggmasse';
      S.lage.setAttribute('class', 'gg-masse');
      S.lage.setAttribute('aria-hidden', 'true');
      stage.appendChild(S.lage);
    }
    S.lage.setAttribute('viewBox', `0 0 ${stage.clientWidth} ${stage.clientHeight}`);
    S.lage.innerHTML = h;
  }
  // natur-innen: a house being furnished from above (gg/gg_einrichten.js): no handles and distances of its own across the room
  const moebliert = () => !!(window.GGEINR && window.GGEINR.id);
  // every frame while the mode runs: outside the plan the overlay follows the camera; on foot the tape's loose end follows the look
  function takt() {
    if (!S.on) return;
    try {
      if (P.mode !== S.modus) {
        // another view: the tape's points stay (they are places in the garden), the pointer and the loose end begin anew
        S.modus = P.mode;
        S.hover = null;
        if (S.mess) S.mess.frei = null;
        stage.style.cursor = S.mess && P.mode !== 'walk' ? 'crosshair' : '';
        // the hint for this view (on foot the tape is laid where one looks)
        const t = P.mode === 'walk' ? HINWEIS.fuss : HINWEIS.oben;
        if (S.mess && t !== S.hin) sag(t);
        S.neu = true;
      }
      if (P.mode === 'top') {
        if (S.lage && S.lage.firstChild) lage('');
        if (S.neu) {
          S.neu = false;
          if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
        }
        return;
      }
      const M = S.mess,
        it0 = P.mode === 'orbit' && !moebliert() ? gewaehlt() : null,
        // garten-griff3: while the chosen thing is dragged in the Vogelblick (gg/gg_griff.js moves its model, the plan's item
        // follows when it is let go) its distances are measured from where it is held – they stood at the old place
        it = it0 && S.live && S.live.id === it0.id ? Object.assign({}, it0, S.live) : it0;
      if (!M && !S.rast && !it) {
        if (S.lage && S.lage.firstChild) lage('');
        S.neu = false;
        S.ding = '';
        return;
      }
      applyCam();
      cam.updateMatrixWorld();
      // drawn again when the camera moved, when the chosen thing moved or changed, or when asked
      const e = cam.matrixWorld.elements,
        B = it ? GBAU.built(it) : null,
        ding = B ? [it.id, it.x, it.y, it.az, B.o.w, B.o.d, B.foot.ver, GBAU.state.items.length].join('|') : '';
      let anders =
        S.neu ||
        ding !== S.ding ||
        KAM[16] !== cam.fov ||
        KAM[17] !== stage.clientWidth ||
        KAM[18] !== stage.clientHeight;
      S.ding = ding;
      for (let i = 0; i < 16 && !anders; i++) if (KAM[i] !== e[i]) anders = true;
      if (!anders) return;
      for (let i = 0; i < 16; i++) KAM[i] = e[i];
      KAM[16] = cam.fov;
      KAM[17] = stage.clientWidth;
      KAM[18] = stage.clientHeight;
      S.neu = false;
      // on foot the loose end is where one looks: the middle of the picture
      if (M && !M.fest && P.mode === 'walk') {
        const b = blick();
        M.frei = b ? fange(b) : null;
      }
      lage(lageSvg(it));
    } catch (err) {
      if (!S.fehler) {
        S.fehler = 1;
        console.warn('gg_masse', err);
      }
    }
  }
  // draw again after something of ours changed
  function neu() {
    S.neu = true;
    if (S.on && imPlan()) {
      S.neu = false;
      SITEPLAN.drawOverlay();
    }
  }
  // ---------------- pointer and keys while the mode runs ----------------
  const aufBild = e => e.target && e.target.tagName === 'CANVAS' && stage.contains(e.target);
  const amSchirm = e => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  let unten = null;
  function zeigerUnten(e) {
    unten =
      S.mess && P.mode !== 'top' && e.button === 0 && aufBild(e)
        ? { x: e.clientX, y: e.clientY, t: e.timeStamp }
        : null;
  }
  // a click (not a drag) in the bird's view, or on foot with a free mouse: a point of the tape there
  function zeigerOben(e) {
    // garten-griff3: a handle dragged in the Vogelblick is let go – its size goes into the plan as one change
    if (S.zug && S.zug.vogel) {
      const z = S.zug;
      S.zug = null;
      const da = fertig(z);
      stage.style.cursor = '';
      neu();
      if (da) KERN.emit('ggmasse:groesse', { id: z.id, w: z.neu.w, d: z.neu.d });
      e.stopPropagation();
      return;
    }
    raste(null);
    const u = unten;
    unten = null;
    if (!u || !S.mess || P.mode === 'top' || document.pointerLockElement) return;
    if (Math.hypot(e.clientX - u.x, e.clientY - u.y) > 6 || e.timeStamp - u.t > 500) return;
    // on foot (a free mouse, a finger): where one looks; in the bird's view: under the pointer
    const s = amSchirm(e);
    messKlick(P.mode === 'walk' ? blick() : blick(s[0], s[1]), e.altKey);
  }
  function zeigerZieht(e) {
    if (!S.on) return;
    // garten-griff3: a handle dragged in the Vogelblick – the size follows the pointer's point on the ground
    if (S.zug && S.zug.vogel) {
      const z = S.zug,
        s = amSchirm(e),
        gp = blick(s[0], s[1]);
      if (gp) {
        z.neu = GBMASSE.groesse(z.start, z.g, [gp[0] + z.off[0], gp[1] + z.off[1]], z.lim, { gleich: !!z.eigen });
        bald();
        S.neu = true;
      }
      e.stopPropagation();
      return;
    }
    // … and the handle under the pointer there: it lights up, the arrow shows the way it moves
    if (P.mode === 'orbit' && !S.mess && !e.buttons) {
      const it = aufBild(e) && !GBAU.ui.arm && !moebliert() ? gewaehlt() : null,
        h = it ? griffBei(it, e) : null;
      if (!gleich(S.hover, h && h.g)) {
        S.hover = h ? h.g : null;
        S.neu = true;
      }
      const zeig = h ? pfeil(h) : '';
      if (stage.style.cursor !== zeig) stage.style.cursor = zeig;
      return;
    }
    if (S.mess) {
      if (!aufBild(e) || e.buttons) return;
      const s = amSchirm(e),
        M = S.mess;
      if (P.mode === 'top') {
        // the plan: the loose end (or, before a new line, the mark of where it would begin) follows the pointer
        const gp = planPunkt(s[0], s[1]);
        M.frei = gp ? fange([gp[0], gp[1], boden(gp[0], gp[1])], e.altKey) : null;
        SITEPLAN.drawOverlay();
      } else if (P.mode === 'orbit') {
        const b = blick(s[0], s[1]);
        M.frei = b ? fange(b, e.altKey) : null;
        S.neu = true;
      }
      return;
    }
    // garten-griff3: the plan's arrow says what a press would do – while the mode drags or turns a thing: grabbing
    if (P.mode === 'top' && e.buttons && !S.zug && GBAU.ui.drag && GBAU.ui.drag.moved) {
      if (stage.style.cursor !== 'grabbing') stage.style.cursor = 'grabbing';
      return;
    }
    // over a handle: it lights up, the arrow shows the way it moves
    if (P.mode !== 'top' || S.zug || e.buttons) return;
    if (!aufBild(e)) return GBAU.ueber(null);
    const it = GBAU.ui.arm ? null : gewaehlt(),
      h = it ? griffBei(it, e) : null;
    // … over a planned thing or the round handle that turns the chosen one: grab (a press takes it)
    let zeig = h ? pfeil(h) : '';
    if (!h && !GBAU.ui.arm) {
      const s = amSchirm(e),
        gp = planPunkt(s[0], s[1]),
        B = it ? GBAU.built(it) : null,
        dreh = B && gp ? GB3D.toSite(GB3D.rotOf(it), 0, B.foot.hy + B.foot.ver + Math.max(1.2, wpp() * 34)) : null,
        amGriff = dreh && Math.hypot(gp[0] - dreh[0], gp[1] - dreh[1]) < Math.max(0.6, wpp() * 16),
        ding = gp && !amGriff ? GBAU.treffer(gp) : null;
      if (amGriff || ding) zeig = 'grab';
      GBAU.ueber(ding);
    } else GBAU.ueber(null);
    if (stage.style.cursor !== zeig) stage.style.cursor = zeig;
    if (gleich(S.hover, h && h.g)) return;
    S.hover = h ? h.g : null;
    SITEPLAN.drawOverlay();
  }
  // garten-griff3: the Vogelblick – a press on a handle of the chosen thing takes the handle (gg/gg_griff.js asks before it takes the
  // thing itself or leaves the press to the camera); the size follows the pointer over the ground as in the plan
  function nimmt(e) {
    if (!S.on || P.mode !== 'orbit' || S.mess || S.zug || e.button !== 0 || !aufBild(e)) return false;
    const it = GBAU.ui.arm || moebliert() ? null : gewaehlt();
    if (!it) return false;
    const s = amSchirm(e),
      gp = blick(s[0], s[1]),
      h = gp ? griffBei(it, e) : null;
    if (!h) return false;
    const B = GBAU.built(it);
    S.zug = {
      id: it.id,
      g: h.g,
      start: { x: it.x, y: it.y, az: it.az, w: B.o.w, d: B.o.d, ver: B.foot.ver, o: Object.assign({}, it.o) },
      lim: GBAU.lim(it),
      eigen: GBAU.eigenMass(it),
      off: [h.p[0] - gp[0], h.p[1] - gp[1]],
      neu: null,
      last: { w: B.o.w, d: B.o.d },
      t: 0,
      timer: 0,
      n: 0,
      vogel: true,
    };
    S.hover = h.g;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch (er) {}
    neu();
    return true;
  }
  // keys without the frame (with it the frame hands them over: GG.taste)
  function taste(e) {
    if (!S.on || e.repeat || e.ctrlKey || e.metaKey || (S.gg && S.gg.on)) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const k = e.key;
    let da = false;
    if (k === 'm' || k === 'M') da = (messen(), true);
    else if (k === 'Escape') da = zugWeg() || esc0();
    else if (k === 'Enter') da = messFertig();
    if (da) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  // Esc: first the line is done, then measuring ends
  const esc0 = () => (S.mess ? (messFertig() || messen(false), true) : false);
  // ---------------- the frame (gg/gg_rahmen.js), when it comes: a tool switch, the keys, the hint line ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    S.gg = GG;
    if (GG.werkzeug)
      GG.werkzeug({
        id: 'messen',
        name: 'Messen',
        order: 10,
        an: () => !!S.mess,
        schalte: v => messen(v),
        ansichten: ['plan', 'vogel', 'fuss'],
      });
    if (GG.taste) {
      GG.taste('m', () => (messen(), true));
      GG.taste('Escape', () => zugWeg() || esc0(), { wenn: () => !!S.mess || !!S.zug });
      GG.taste('Enter', () => messFertig(), { wenn: () => !!S.mess });
      GG.taste('e', () => (messKlick(blick()), true), { ansicht: 'fuss', wenn: () => !!S.mess });
    }
  });
  // ---------------- start and end with the mode ----------------
  const AB = [];
  function start() {
    if (S.on) return;
    S.on = true;
    S.modus = P.mode;
    const hoer = (ziel, typ, fn, o) => {
      ziel.addEventListener(typ, fn, o);
      AB.push(() => ziel.removeEventListener(typ, fn, o));
    };
    hoer(window, 'pointerdown', zeigerUnten, true);
    hoer(window, 'pointerup', zeigerOben, true);
    hoer(window, 'pointercancel', () => raste(null), true);
    hoer(window, 'pointermove', zeigerZieht, true);
    hoer(window, 'keydown', taste, true);
    AB.push(
      KERN.tick(takt, 'gg/gg_masse'),
      KERN.on('gbau:zieht', e => {
        if (e && e.ende) raste(null);
        // (garten-griff3: where a dragged thing is held – for the distances in the Vogelblick)
        S.live =
          e && !e.ende && Number.isFinite(e.x) && Number.isFinite(e.y) ? { id: e.id, x: e.x, y: e.y, az: e.az } : null;
        if (P.mode === 'orbit') S.neu = true;
      }),
      KERN.on('gbau:auswahl', () => raste(null))
    );
    neu();
  }
  function ende() {
    if (!S.on) return;
    zugWeg();
    messen(false);
    S.on = false;
    S.rast = S.zug = S.hover = S.live = null;
    for (const f of AB.splice(0))
      try {
        f();
      } catch (e) {}
    if (S.lage) S.lage.remove();
    S.lage = null;
    stage.style.cursor = '';
  }
  KERN.on('gbau:modus', e => (e && e.on ? start() : ende()));
  return {
    abstaende,
    raste,
    rasteWinkel,
    messen,
    messung,
    punkt(x, y, alt) {
      klickT = 0;
      return messKlick([x, y, boden(x, y)], alt);
    },
    fertig: messFertig,
    get on() {
      return S.on;
    },
    get misst() {
      return !!S.mess;
    },
    get zieht() {
      return !!S.zug;
    },
    // garten-griff3: the Vogelblick's handles – a press on one takes it (true); the pointer is over one or drags one
    nimmt,
    get amGriff() {
      return !!S.zug || (P.mode === 'orbit' && !!S.hover);
    },
    get linien() {
      return S.rast ? S.rast.linien : [];
    },
  };
})();
window.GGMASSE = GGMASSE;
window.GBMASSE = GBMASSE;
