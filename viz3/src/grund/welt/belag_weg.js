// ===================== planer: what a plan lays over the ways and yards of today takes their place (BELAGWEG) =====================
// Three things know of the paving of today: its net (belag.js), the picture of the near ground with the mask that says „no grass here“ (garden/env.js, boden_bild.js) and the
// vegetation's map (wuchs.js). All three were made for the day the garden opened; a lawn laid on the yard stayed under its stones. Now a moment after the plan has changed the
// outlines of its things are read, and where they lie on something of today (belag_weg_rein.js) the net is cut, the ground painted green, and grass grows. Taken away again, hidden
// („Vorher“) or moved, and the stones are back. A garden whose plan touches nothing of today costs nothing but the look. It is worked out between the pictures, a few milliseconds
// at a time: on a very large plot it is half a second of work.
//   BELAGWEG.S      { m2: taken up now, n: how often worked out, ms: the last time }        .drin(x, y)   gone at this place?        .jetzt()   at once (tests)
import * as THREE from 'three';
import { R } from '../../core/head.js';
import { KERN } from '../../core/kern.js';
import { HAEPPCHEN } from '../../core/haeppchen.js';
import { markDirty } from '../../core/assets.js';
import { STREAM } from '../../garden/stream_geo.js';
import { gmask, gmTex, gpaint, gpTex, GSZ, toPxF } from '../../garden/env.js';
import { RASENECHT } from '../../garden/rasen_echt.js';
import { GMASK, GRASS } from '../../garden/grass.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { BELAG } from './belag.js';
import { BELAGREIN } from './belag_rein.js';
import { BELAGWEGREIN as REIN } from './belag_weg_rein.js';
import { WUCHSWELT } from './wuchs.js';
export const BELAGWEG = (() => {
  const { min, max, floor, ceil } = Math,
    P = window.GRUNDSTUECK,
    S = { m2: 0, n: 0, ms: 0 },
    WARTET = 0.15, // s after the last change: a thing that is carried about leaves the ground alone
    GROSS = 4e6, // points of a sheet: beyond that the ground keeps its colour (the stones go, the grass grows)
    heute = BELAGREIN.dinge(P)
      .filter(q => !q.fern)
      .map(
        ({ d }) =>
          d.umriss ||
          GBFORM.band(
            GBFORM.kurve(
              d.linie.map(q => [q[0], q[1], 1]),
              false,
              0.3
            ),
            d.breite || 1.2
          ).P
      ) // prettier-ignore
      .filter(Q => Q && Q.length > 2);
  if (!heute.length) return { S, drin: () => false, jetzt() {} };
  const K = [...heute.map(Q => GBFORM.kasten(Q)), null].reduce((a, k) => (k ? [min(a[0], k[0]), max(a[1], k[1]), min(a[2], k[2]), max(a[3], k[3])] : a)), // prettier-ignore
    g = GBFORM.kasten(P.grenze),
    // the piece of the two sheets round it, as they were painted (the sheets themselves are let go of once the page has loaded)
    stueck = (blatt, tafel, farbe) => {
      const p = blatt.width,
        px = toPxF(p),
        [a, c] = [px(max(K[0], g[0]) - 1, min(K[3], g[3]) + 1), px(min(K[1], g[1]) + 1, max(K[2], g[2]) - 1)],
        [x, y] = [max(0, floor(a[0])), max(0, floor(a[1]))],
        [w, h] = [min(p, ceil(c[0])) - x, min(p, ceil(c[1])) - y];
      if (w < 2 || h < 2 || w * h > GROSS) return null;
      const war = document.createElement('canvas');
      ((war.width = w), (war.height = h));
      war.getContext('2d').drawImage(blatt, x, y, w, h, 0, 0, w, h);
      return { war, tafel, farbe, x, y, w, h, p };
    },
    BLATT = [stueck(gpaint, gpTex, '#829a58'), stueck(gmask, gmTex, 'rgb(0,255,0)')],
    KIES = GMASK.d.slice();
  let W = null,
    alt = '', // the outlines that are worked in, or are being worked in now
    uhr = 0,
    lauf = null, // … in steps
    fertig = { alt: '', W: null, S: null }; // what was worked out last: „Heute“ and back costs nothing

  function plan() {
    const G = window.GB3D;
    if (!G || !G.LIVE || !G.sichtbar()) return [];
    const A = [];
    for (const { it, B } of G.LIVE.values()) {
      const f = B && B.foot;
      if (!f || !REIN.nimmt(it, f.form)) continue;
      const Q = f.form || [[-f.hx, -f.hy], [f.hx, -f.hy], [f.hx, f.hy + (f.ver || 0)], [-f.hx, f.hy + (f.ver || 0)]]; // prettier-ignore
      A.push(GBFORM.welt(it, Q).map(q => [q[0], q[1]]));
    }
    return A;
  }
  // the near ground: green where the stones are gone, its edge as soft as it was round them
  function male() {
    for (const B of BLATT) {
      if (!B) continue;
      const c = document.createElement('canvas'),
        mass = B.p / GSZ,
        ganz = toPxF(B.p),
        px = (x, y) => {
          const q = ganz(x, y);
          return [q[0] - B.x, q[1] - B.y];
        };
      ((c.width = B.w), (c.height = B.h));
      const z = c.getContext('2d');
      z.drawImage(B.war, 0, 0);
      if (W) {
        z.beginPath();
        for (const Q of [
          ...W.P,
          ...W.R.map(([a, b, u, o]) => [
            [a, u],
            [b, u],
            [b, o],
            [a, o],
          ]),
        ]) {
          // prettier-ignore
          Q.forEach((q, i) => z[i ? 'lineTo' : 'moveTo'](...px(q[0], q[1])));
          z.closePath();
        }
        z.save();
        if (B.tafel === gmTex) {
          z.filter = `blur(${max(1, mass * 0.12)}px)`;
          z.fillStyle = B.farbe;
          z.fill();
        } else {
          z.clip();
          z.fillStyle = B.farbe;
          z.fillRect(0, 0, B.w, B.h);
          RASENECHT.male(z, px, mass, RASENECHT.plan({ garten: STREAM.GARTEN }), STREAM.GARTEN);
        }
        z.restore();
      }
      const t = new THREE.CanvasTexture(c);
      R.copyTextureToTexture(t, B.tafel, null, new THREE.Vector2(B.x, B.p - B.y - B.h));
      t.dispose();
    }
  }
  function waechst() {
    const n = GMASK.n,
      px = toPxF(n),
      [a, c] = [px(K[0] - 1, K[3] + 1), px(K[1] + 1, K[2] - 1)];
    for (let j = max(0, floor(a[1])); j < min(n, ceil(c[1])); j++)
      for (let i = max(0, floor(a[0])); i < min(n, ceil(c[0])); i++) {
        const k = j * n + i;
        GMASK.d[k] =
          W && KIES[k] && REIN.drin(W, ((i + 0.5) / n - 0.5) * GSZ, (0.5 - (j + 0.5) / n) * GSZ) ? 0 : KIES[k];
      }
    WUCHSWELT.auf(W && ((x, y) => REIN.drin(W, x, y)));
  }
  function* arbeite(A, neu) {
    const t0 = performance.now(),
      war = W;
    if (A.length && neu !== fertig.alt) {
      const w = yield* REIN.rechneS({ heute, plan: A, grenze: P.grenze });
      fertig = { alt: neu, W: w, S: w && (yield* BELAG.schnitt(w)) };
    }
    W = A.length ? fertig.W : null;
    S.m2 = W ? Math.round(W.m2 * 10) / 10 : 0;
    if (!W && !war) return;
    BELAG.ohne(W, W && fertig.S);
    yield;
    male();
    yield;
    waechst();
    S.n++;
    S.ms = Math.round(performance.now() - t0);
    markDirty(true);
  }
  // are there other outlines than those that are worked in? (Only what comes near something of today, to the centimetre: what is done elsewhere in the garden changes nothing here)
  function sieh() {
    uhr = 0;
    const A = plan().filter(Q => Q.some(q => q[0] > K[0]) && Q.some(q => q[0] < K[1]) && Q.some(q => q[1] > K[2]) && Q.some(q => q[1] < K[3])), // prettier-ignore
      neu = A.length ? JSON.stringify(A.map(Q => Q.map(q => [Math.round(q[0] * 100), Math.round(q[1] * 100)]))) : '';
    if (neu === alt) return;
    alt = neu;
    lauf = arbeite(A, neu);
  }
  const weiter = bis => {
    while (lauf && performance.now() < bis) if (lauf.next().done) lauf = null;
  };
  function jetzt() {
    sieh();
    weiter(Infinity);
  }
  const vor = GRASS.onFoot;
  GRASS.onFoot = () => {
    if (vor) vor();
    uhr = WARTET;
  };
  let gezeigt = true;
  KERN.tick(dt => {
    // („Heute“ hides the whole plan at a stroke: the stones are there in the same picture)
    const da = !window.GB3D || GB3D.sichtbar();
    if (da !== gezeigt) {
      gezeigt = da;
      jetzt();
    } else if (uhr > 0 && (uhr -= dt) <= 0) sieh();
    if (lauf) weiter(performance.now() + HAEPPCHEN.ms(5));
  }, 'grund/welt/belag_weg');
  return { S, jetzt, drin: (x, y) => !!W && REIN.drin(W, x, y) };
})();
window.BELAGWEG = BELAGWEG;
