// ===================== v27-fenster: who helps whom, as lines over the garden (GGWALDNETZ) =====================
// While „Waldgarten: Miteinander“ is open, thin bent lines run from plant to plant in the picture – in the plan, in the Vogelblick and on foot: green, where one
// gives the other something, orange, where it takes something away; thick, where much depends on it. Small beads move along a line from the one that gives to the
// one that gets. The mouse on a line says the sentence; a click goes on to the other plant.
// One SVG over the stage (as gg/gg_versorgung_plan.js does it for the pipes), drawn again only when the camera or the lines have changed; the beads are the
// browser's own animation – no picture of the garden is drawn for any of it, nothing runs while it is closed.
//   GGWALDNETZ.zeig({ linien, orte, wahl, hell, zeige, klick } | null)     .hell(keys of lines, { keys of plants, gut })
//     linien: GGWALDREIN.linien(…)   orte: key → { x, y, z (height of the line's end over the site's zero), name }   hell: keys of lines („a|b|hilft“) that are lit
//     zeige(line | null) the mouse is on it, klick(key) another plant is wanted
import { cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGWALDREIN as R } from './gg_waldgarten_rein.js';
export const GGWALDNETZ = (() => {
  const S = { a: null, svg: null, tip: null, B: [], k: '', p: '', nr: 0, off: null, unter: '', n: { gemalt: 0 } };
  const NS = 'http://www.w3.org/2000/svg',
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function mache() {
    if (S.svg) return;
    const s = document.createElementNS(NS, 'svg');
    s.id = 'ggwaldnetz';
    s.setAttribute('aria-hidden', 'true');
    // (a drag that begins on a line still turns the view: only a click is the line's own)
    s.addEventListener('click', e => {
      const g = e.target.closest('[data-l]'),
        o = e.target.closest('[data-o]');
      if (!S.a || (!g && !o)) return;
      e.stopPropagation();
      if (o) return void S.a.klick(o.dataset.o);
      const l = S.a.linien.find(q => q.k === g.dataset.l);
      if (l) S.a.klick(l.a === S.a.wahl ? l.b : l.a);
    });
    s.addEventListener('pointermove', e => {
      const g = e.target.closest('[data-l]');
      unter(g ? g.dataset.l : '', e);
    });
    s.addEventListener('pointerleave', () => unter(''));
    const c = stage.querySelector('canvas');
    if (c) c.after(s);
    else stage.prepend(s);
    const t = document.createElement('div');
    t.id = 'ggwaldtip';
    t.hidden = true;
    s.after(t);
    S.svg = s;
    S.tip = t;
  }
  function unter(k, e) {
    const l = k && S.a ? S.a.linien.find(q => q.k === k) : null;
    if (l && e) {
      const r = stage.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (k !== S.unter)
        S.tip.innerHTML = l.paare
          .slice(0, 2)
          .map(p => `<p>${esc(p.satz)}</p>`)
          .join('');
      S.tip.className = l.gut ? 'gut' : 'schlecht';
      S.tip.hidden = false;
      // beside the pointer, on the side where there is more room
      S.tip.style.left = Math.round(Math.min(x + 16, r.width - 276)) + 'px';
      S.tip.style.top = Math.round(y > r.height - 130 ? y - 18 - S.tip.offsetHeight : y + 18) + 'px';
    } else if (S.tip) S.tip.hidden = true;
    if (k === S.unter) return;
    S.unter = k;
    S.p = '';
    if (S.a && S.a.zeige) S.a.zeige(l);
  }
  const da = () => !!S.a && GBAU.on && ['top', 'orbit', 'walk'].includes(P.mode) && !document.body.dataset.ggschau;
  function takt() {
    if (!da()) {
      if (S.svg && S.svg.style.display !== 'none') {
        S.svg.style.display = 'none';
        unter('');
      }
      S.p = '';
      return;
    }
    mache();
    if (S.svg.style.display === 'none') S.svg.style.display = '';
    cam.updateMatrixWorld();
    const V = cam.matrixWorldInverse.elements,
      M = cam.projectionMatrix.elements,
      W = stage.clientWidth || 1,
      H = stage.clientHeight || 1,
      p = V.join() + M.join() + W + H + S.nr + S.unter;
    if (p === S.p) return;
    S.p = p;
    S.n.gemalt++;
    S.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const A = S.a,
      M2 = (A.marken && A.marken.keys) || [],
      hell = (A.hell && A.hell.length) || (M2.length && !A.marken.neu) ? new Set(A.hell) : null;
    let h = '',
      enden = new Map();
    for (const q of S.B) {
      const Z = RN.insBild(q.Q, V, M, W, H, { zu: false });
      if (Z.length < 3) continue;
      const l = q.l,
        an = l.k === S.unter || (hell && hell.has(l.k)),
        matt = (S.unter || hell) && !an,
        d = R.weich(Z),
        st = R.dick(l.kraft);
      h += `<g data-l="${esc(l.k)}" class="${l.gut ? 'gut' : 'schlecht'} s${st}${an ? ' an' : ''}${matt ? ' matt' : ''}${A.wahl ? '' : ' leise'}"><path class="b" d="${d}"/><path class="l" d="${d}"/>${l.beide ? '' : `<path class="p" d="${d}"/>`}<path class="r" d="${d}"/></g>`;
      for (const [k, z] of [
        [l.a, Z[0]],
        [l.b, Z[Z.length - 1]],
      ])
        if (!enden.has(k)) enden.set(k, [z, an, matt]);
    }
    // where lines meet there is a plant: a dot, and its name when it matters now – where there is room for it, each name once in the same corner
    const box = [],
      stoesst = b => box.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]),
      rang = ([k, [, an]]) => (k === A.wahl ? 0 : an ? 1 : 2);
    let punkte = '',
      namen = '';
    // whom a sentence of the window is about: a ring, also round those that have no line
    for (const k of M2.slice(0, 40)) {
      const o = A.orte.get(k),
        z = o && RN.insBild([RN.szene(o.x, o.y, o.z)], V, M, W, H, { zu: false })[0];
      if (!z) continue;
      punkte += `<circle class="m ${A.marken.gut ? 'gut' : 'schlecht'}" cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="11"/>`;
      enden.set(k, [z, 'marke', false]);
    }
    for (const [k, [z, an, matt]] of [...enden].sort((x, y) => rang(x) - rang(y))) {
      const o = A.orte.get(k);
      if (!o) continue;
      const haupt = k === A.wahl,
        kl = `${haupt ? ' haupt' : ''}${matt && !haupt ? ' matt' : ''}`,
        [x, y] = z;
      punkte += `<g data-o="${esc(k)}" class="o${kl}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${haupt ? 7 : 4.6}"/></g>`;
      if (!(haupt || an || (A.wahl && !matt))) continue;
      const b = (o.name.length * (haupt ? 7.9 : 7.1)) / 2 + 4,
        // above it, below it, at its sides
        T = [[0, haupt ? -13 : -10], [0, haupt ? 22 : 19], [b + 9, 4], [-b - 9, 4]].map(([dx, dy]) => [dx, dy, [x + dx - b, y + dy - 13, x + dx + b, y + dy + 4]]), // prettier-ignore
        t = T.find(q => !stoesst(q[2])) || (haupt ? T[0] : null);
      if (!t || (!haupt && an !== true && namen.includes(`>${esc(o.name)}<`) && box.some(q => q[4] === o.name && Math.hypot(q[5] - x, q[6] - y) < 90))) continue; // prettier-ignore
      box.push([...t[2], o.name, x, y]);
      namen += `<text class="n${kl}" x="${(x + t[0]).toFixed(1)}" y="${(y + t[1]).toFixed(1)}">${esc(o.name)}</text>`;
    }
    h += punkte + namen;
    S.svg.innerHTML = h;
  }
  function zeig(a) {
    S.a = a && a.linien ? a : null;
    S.nr++;
    S.B = [];
    if (S.a)
      for (const l of S.a.linien) {
        const A = S.a.orte.get(l.a),
          B = S.a.orte.get(l.b);
        if (A && B) S.B.push({ l, Q: R.bogen(A, B).map(q => RN.szene(q.x, q.y, q.z)) });
      }
    if (S.unter && !(S.a && S.a.linien.some(l => l.k === S.unter))) unter('');
    if (S.a && !S.off) S.off = KERN.tick(takt, 'gg/gg_waldgarten_netz');
    if (!S.a && S.off) {
      takt();
      S.off();
      S.off = null;
    }
  }
  // which lines are lit (a row of the window under the mouse); [] all as they are; marken: { keys, gut } the plants it is about
  function hell(L, marken) {
    if (!S.a) return;
    S.a.hell = L || [];
    S.a.marken = marken || null;
    S.nr++;
  }
  return { zeig, hell, takt, S };
})();
window.GGWALDNETZ = GGWALDNETZ;
