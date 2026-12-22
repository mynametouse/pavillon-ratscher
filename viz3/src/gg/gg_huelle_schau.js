// ===================== echt-bauen umbau: watch an opening being made in a wall of today (GGHUSCHAU) =====================
// Falko, 22.12.2026: „… auch zeigen wie z. B. die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut
// dokumentiert umsetzen … Auch Umbauten“. The building plan of a window, a door, a passage set in or closed (gbau/gb_huelle_plan.js)
// played by the stage of gg/gg_schau.js at the building itself: its wall stands bare where the plan's pieces are – they wear its own boards,
// each at its place, so at the first moment nothing looks different –, the building is open at the top, people walk in through its door.
// Afterwards the model has the opening as the draft has it.
//   GGHUSCHAU.id(key, job)    the name of a job for GGSCHAU.starte: 'oeff:bungalow:n1'
//   GGHUSCHAU.L(id)           what the stage asks of a planned thing: { it, B, gz } and its own hooks { haken, fokus, zeig(on) } | null
//   GGHUSCHAU.auftrag(key, oeffnung)   the job that makes, moves or closes this opening | null
//   GGHUSCHAU.html(key, oeffnung) · klick(button, key)   „So wird es gemacht“ in the properties (gg/gg_huelle.js): the steps to read, the
//                             button to watch
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { lbox } from '../garden/site_base.js';
import { HUELLE } from '../garden/huelle.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBHUELLE } from '../gbau/gb_huelle.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
export const GGHUSCHAU = (() => {
  const C = new Map(), // id → { j: the change as text, L }
    PL = new Map(); // key:job → { j, P }: the plans read in the properties
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // the draft's change of a building (through window: this module also runs in the unit tests, without the whole workplace)
  const aend = k => ((window.GBAU.state.best || {}).oeff || {})[k] || null,
    id = (k, job) => 'oeff:' + k + ':' + job;
  function planVon(k, job) {
    const c = aend(k),
      n = k + ':' + job,
      j = JSON.stringify(c),
      e = PL.get(n);
    if (e && e.j === j) return e.P;
    const J = c && GBHUELLE.plaene(k, c).find(q => q.id === job),
      P = J ? J.plan() : null;
    PL.set(n, { j, P });
    return P;
  }
  // the pieces that stand already in the wall's own boards: cut from it where they lie, the picture on them runs on
  function geoOf(k, P, W, M) {
    const { a, sg } = P.ort,
      x = W.run === 'x',
      T = new THREE.Matrix4();
    // the building's frame → the plan's (both as three has them: x, up, −y)
    if (x) T.set(W.k, 0, 0, -W.k * a, 0, 1, 0, 0, 0, 0, W.k, W.k * W.aus, 0, 0, 0, 1);
    else T.set(0, 0, W.k, W.k * a, 0, 1, 0, 0, -W.k, 0, 0, W.k * W.aus, 0, 0, 0, 1);
    return p => {
      if (p.still) return null;
      const S = p.m === 'bestand:aussen' ? M.aussen : p.m === 'bestand:innen' ? M.innen : null;
      if (!S || p.t !== 'box') return GB3D.geoOf(p);
      const [x0, x1, y0, y1, z0, z1] = p.a,
        A = [a + sg * x0, a + sg * x1].sort((u, v) => u - v),
        Q = [W.aus + W.k * y0, W.aus + W.k * y1].sort((u, v) => u - v),
        G = new THREE.Group(),
        me = lbox(G, W.run, A[0], A[1], Q[0], Q[1], z0, z1, S.m, S.grain ? { grain: S.grain } : {});
      if (!me) return null;
      me.updateMatrix();
      const g = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry;
      g.clearGroups();
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(T, me.matrix));
    };
  }
  function neuL(k, job, c) {
    const P = planVon(k, job);
    if (!P) return null;
    const W = GBHUELLE.waende(k).find(q => q.id === P.ort.w),
      M = HUELLE.stoffe(k, W.id),
      len = W.a1 - W.a0,
      at = t => [W.a[0] + ((W.b[0] - W.a[0]) * (t - W.a0)) / len, W.a[1] + ((W.b[1] - W.a[1]) * (t - W.a0)) / len],
      p = at(P.ort.a),
      az = ((Math.atan2(W.n[1], -W.n[0]) * 180) / Math.PI + 360) % 360;
    M.g.updateWorldMatrix(true, false);
    const gz = M.g.matrixWorld.elements[13],
      f = GBUMBAU.fakten(k);
    // (painted in this draft: its boards wear the paint)
    const aussen =
        f && f.farbe ? () => GB3D.mat(f.senk ? 'fassV' : 'fassH', { farbe: f.farbe }) : () => [].concat(M.aussen.m)[0],
      eigen = {
        'bestand:aussen': aussen,
        'bestand:innen': () => [].concat(M.innen.m)[0],
        'bestand:rahmen': () => (/^(tuer|dtuer|durch)$/.test(P.was) ? M.zarge : M.rahmen),
        'bestand:blatt': () => M.blatt,
        eiche: () => M.schwelle,
      };
    const site = GPLAN.site ? GPLAN.site() : null,
      foot = ((site && site.buildings) || []).filter(b => b.key === k).map(b => b.foot)[0] || null;
    const L = {
      it: { id: id(k, job), typ: 'umbau', x: p[0], y: p[1], az, o: {} },
      B: { o: {}, doors: [], parts: P.teile.flatMap(t => t.p), facts: { name: P.name }, werk: () => P },
      gz,
      fokus: { art: 'bestand', id: k },
      zeig(on) {
        GBHUELLE.zeige(k, on ? P : null, c);
      },
      haken: {
        geoOf: geoOf(k, P, W, M),
        mat: m => (eigen[m] ? eigen[m]() : GB3D.mat(m, {})),
        // inside one stands on its floor
        boden(x, y) {
          if (foot && GBREGELN.inP([x, y], foot)) return gz + W.zf;
          const z = KERN.ground ? KERN.ground(x, y) : 0;
          return Number.isFinite(z) ? z : 0;
        },
        hindernis() {
          const O = window.GGSCHAU ? window.GGSCHAU.hindernis(null, k) : [];
          // its own walls: one looks over them, not through them – in short pieces (a box along the garden's axes round a wall that runs a
          // little askew would reach far into the room), and without the field the plan's own pieces stand in
          for (const q of GBHUELLE.waende(k)) {
            const n = Math.ceil((q.a1 - q.a0) / 0.4),
              z = Math.max(...q.zw.map(v => v[1])),
              e = 0.02;
            for (let s = 0; s < n; s++) {
              const a = q.a0 + ((q.a1 - q.a0) * (s + 0.5)) / n;
              if (q.id === P.feld.w && a > P.feld.a0 && a < P.feld.a1) continue;
              const [u, v] = [s / n, (s + 1) / n].map(t => [
                q.a[0] + (q.b[0] - q.a[0]) * t,
                q.a[1] + (q.b[1] - q.a[1]) * t,
              ]);
              O.push([
                Math.min(u[0], v[0]) - e,
                Math.max(u[0], v[0]) + e,
                Math.min(u[1], v[1]) - e,
                Math.max(u[1], v[1]) + e,
                gz,
                gz + z,
              ]);
            }
          }
          return O;
        },
      },
    };
    Object.defineProperty(L.haken, 'frei', { get: () => window.GGSCHAU.frei(null, k), enumerable: true });
    return L;
  }
  function L(i) {
    const m = /^oeff:([^:]+):(.+)$/.exec(String(i));
    if (!m || !GBHUELLE.kann(m[1])) return null;
    const c = aend(m[1]),
      j = JSON.stringify(c),
      e = C.get(i);
    if (e && e.j === j) return e.L;
    const N = c ? neuL(m[1], m[2], c) : null;
    C.clear();
    if (N) C.set(i, { j, L: N });
    return N;
  }
  // ---------------- in the properties ----------------
  const auftrag = (k, o) => {
    const c = aend(k);
    return (c && GBHUELLE.plaene(k, c).find(j => j.neu === o || j.alt === o)) || null;
  };
  const dauer = P => {
    const h = P.schritte.reduce((s, q) => s + (q.minuten * q.leute) / 60, 0);
    return h < 12
      ? Math.round(h) + ' Arbeitsstunden'
      : Math.round(h / 16) <= 1
        ? 'ein Tag zu zweit'
        : Math.round(h / 16) + ' Tage zu zweit';
  };
  function html(k, o) {
    const J = auftrag(k, o),
      P = J && planVon(k, J.id);
    if (!P) return '';
    const offen = window.GG && window.GG.falt && window.GG.falt.offen('eig:huelle-plan');
    return (
      `<div class="gg-hu-bau"><span class="gg-mono">Echt bauen</span><p>${P.schritte.length} Schritte, etwa ${dauer(P)} (angenommen).</p>` +
      (window.GGSCHAU
        ? `<div class="gg-akt"><button type="button" class="gg-btn acc sm" data-hu-schau="${esc(J.id)}" title="Falko, Christoph, Sarah und Ronald bauen es Handgriff für Handgriff vor">Zuschauen</button></div>`
        : '') +
      `<details class="gg-mehr gg-falt" data-falt="eig:huelle-plan"${offen ? ' open' : ''}><summary><span class="gg-falt-n">So wird es gemacht</span></summary><ol class="gg-hu-schritte">${P.schritte
        .map(
          s =>
            `<li><b>${esc(s.titel)}</b> <i>${s.leute === 1 ? 'allein' : 'zu ' + ['', '', 'zweit', 'dritt', 'viert'][s.leute]}, ${s.minuten} min</i><p>${esc(s.was)}</p><p class="ok">${esc(s.achten)}</p>${s.sicher ? `<p class="warn">${esc(s.sicher)}</p>` : ''}</li>`
        )
        .join('')}</ol></details></div>`
    );
  }
  function klick(b, k) {
    if (!b.dataset.huSchau || !window.GGSCHAU) return false;
    window.GGSCHAU.starte(id(k, b.dataset.huSchau), { art: 'zuschauen' });
    return true;
  }
  return { id, L, auftrag, planVon, html, klick, dauer };
})();
window.GGHUSCHAU = GGHUSCHAU;
