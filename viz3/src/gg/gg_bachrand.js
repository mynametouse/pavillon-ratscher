// ===================== natur-bach: the brook's own edge along the garden, drawn (GGBACHRAND) =====================
// Falko, 22.12.2026: „alles … sehr gerade, eckig“ – the brook ran between two ruled lines. While the garden is planned its edge is that of a brook:
// gbau/gb_bachrand.js says what lies and grows there, here it is built stretch by stretch (12 m each, one after the other between frames, only while the
// camera is near) with the two materials of the things at the bank – no program of its own. What is planned at the brook takes its place: its stretch of
// the edge is left out; piped crossings and today's steps stay free. Built anew when the week of the year or the plan at the brook changes.
//   GGBACHRAND.S { an, stuecke, tris, ms } · .schalte(false) as it was before (?nobachrand)
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, QS, QUALITY, scene, V } from '../core/head.js';
import { LAGE } from '../core/gartenrahmen.js';
import { KERN } from '../core/kern.js';
import { HAEPPCHEN } from '../core/haeppchen.js'; // v26-fluss
import { markDirty } from '../core/assets.js';
import { RENDER } from '../render/render.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBKARTEN } from '../gbau/gb_karten.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBUFER } from '../gbau/gb_bachufer.js';
import { GBBACHRAND } from '../gbau/gb_bachrand.js';
import { GBUFERMAT } from '../gbau/gb_bachufer_mat.js';
import { GB3D } from '../gbau/gb_3d.js';
export const GGBACHRAND = (() => {
  const S = { an: !QS.has('nobachrand'), stuecke: 0, tris: 0, ms: 0 };
  const LANG = 12, // m of brook a stretch
    NAH = 70; // m from the camera: farther away none is built
  const lite = () => QUALITY === 'low' || RENDER.tier === 'schnell';
  let modus = false,
    BAEUME = null;
  const ST = new Map(); // number of the stretch → { key, group, tris, x, y }
  // the trees near the brook as [t, a]
  function baeume() {
    if (BAEUME) return BAEUME;
    const B = window.STREAM,
      T = (window.SITE && window.SITE.trees) || [];
    BAEUME = T.map(q => {
      const p = LAGE.nach(q[0], q[1]),
        [t, o] = B.loc(p[0], p[1]);
      return [t, o - B.cOff(t)];
    }).filter(q => Math.abs(q[1]) < 4);
    return BAEUME;
  }
  // what is planned at the brook: [from, to, side (1, −1, 0: both), from this distance on, its outline] – a bench up on the bank leaves the water's
  // edge as it is, a bed with an outline has the long grass right up to it, not a mown square round it; what lies across the brook (a bridge, stones to
  // step on, the wheel) says itself where nothing may grow: circles round its stones, and at the water's edge as wide as T.ufer.rand
  function belegt() {
    const L = [];
    for (const l of GB3D.LIVE.values()) {
      const T = GBKAT.typ(l.it.typ);
      if (!T || !T.ufer || !l.group.visible) continue;
      const r = GBUFER.ort(T, l.B.o, l.it.x, l.it.y);
      if (!r) continue;
      const h = l.B.o.w / 2,
        U = (l.B.extra && l.B.extra.ufer) || {},
        e = T.ufer.quer
          ? { S: U.frei || [[0, 0, h]], h: h * (T.ufer.rand ?? 0.8) }
          : {
              P: (U.umriss || (l.B.foot && l.B.foot.bareForm) || []).map(q => [q[0] * 1.03, q[1] * 1.03]),
              S: U.frei || [],
              h: 0,
            },
        w = (l.it.az * Math.PI) / 180,
        vorn = T.ufer.quer ? 0 : GBUFER.mitteVon(T, l.B.o) - l.B.o.d / 2;
      Object.assign(e, { x: l.it.x, y: l.it.y, c: Math.sin(w), s: Math.cos(w) });
      e.key = [l.it.id, l.it.x, l.it.y, l.it.az, JSON.stringify(l.it.o || 0)].join(',');
      L.push([+(r.t - h - 0.6).toFixed(1), +(r.t + h + 0.6).toFixed(1), T.ufer.quer ? 0 : 1, +vorn.toFixed(2), e]);
    }
    return L;
  }
  // is the point p (a metres from the brook's middle) taken by it?
  function drin(q, p, a) {
    const e = q[4],
      dx = p[0] - e.x,
      dy = p[1] - e.y,
      x = dx * e.c + dy * e.s,
      y = -dx * e.s + dy * e.c;
    if ((a < 0.85 && Math.abs(x) < e.h) || e.S.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2] + 0.1)) return true;
    return !!e.P && (e.P.length > 2 ? GBFORM.drin(e.P, x, y) : a > q[3] - 0.12);
  }
  function weg(i, bleibt) {
    const s = ST.get(i);
    if (!s) return;
    scene.remove(s.group);
    for (const m of s.group.children) m.geometry.dispose();
    if (!bleibt && window.GRASS && GRASS.bare) GRASS.bare('ufer:rand:' + i, null);
    S.tris -= s.tris;
    ST.delete(i);
    S.stuecke = ST.size;
  }
  // (v26-fluss: a stretch part by part, a few ms a picture)
  function* baue(i, t0, t1, zu, key) {
    const w0 = performance.now(),
      B = window.STREAM,
      A = GBUFER.abschnitt(),
      tm = (t0 + t1) / 2,
      v = GBUFER.lauf(tm),
      c = B.wpt(tm, B.cOff(tm)),
      r = { cx: c[0], cy: c[1], c: v[0], s: v[1] }, // x along the brook, y to the left of it
      ort = (t, a) => {
        const p = B.wpt(t, B.cOff(t) + a),
          dx = p[0] - c[0],
          dy = p[1] - c[1];
        return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
      },
      quer = B.QUER && B.QUER.length ? B.QUER : [[B.TB - 1.25, B.TB + 1.25]],
      // y runs to the left of upstream: is that away from the garden?
      links = ort(tm, 1)[1] < 0,
      frei = (t, sd, a) =>
        // up to the walls of the pipes and the cheeks of today's steps; beyond the garden's ends it thins out
        !quer.some(q => t > q[0] - 0.15 && t < q[1] + 0.15) &&
        !(sd > 0 && (B.STAIRS || []).some(q => Math.abs(t - q.t) < 0.72)) &&
        GBFORM.rnd(Math.round(t * 40), 77) * 3 >= Math.max(A.von - t, t - A.bis) &&
        !zu.some(q => t > q[0] && t < q[1] && (!q[2] || q[2] === sd) && drin(q, B.wpt(t, B.cOff(t) + sd * a), a));
    const P = GBBACHRAND.stueck({ S: B, t0, t1, frei, baeume: baeume(), ort, sparsam: lite() });
    if (!links) for (const p of P) if (p.u && p.u.hin != null) p.u.hin = -p.u.hin;
    const by = new Map();
    for (const p of P) {
      yield;
      const g = GBUFERMAT.geo(p);
      if (!g.attributes.position.count) {
        g.dispose();
        continue;
      }
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(g);
    }
    const G = new THREE.Group(),
      ground = (x, y) => {
        const z = KERN.ground(x, y);
        return Number.isFinite(z) ? z : 0;
      },
      toSite = (q, x, y) => [q.cx + x * q.c - y * q.s, q.cy + x * q.s + y * q.c];
    let tris = 0;
    G.name = 'ufer:rand';
    G.position.copy(V(c[0], c[1], 0));
    G.rotation.y = Math.atan2(v[1], v[0]);
    for (const [m, list] of by) {
      yield;
      const fuss = GBUFERMAT.fuss(list),
        g = list.length > 1 ? BufferGeometryUtils.mergeGeometries(list, false) : list[0];
      if (list.length > 1) for (const q of list) q.dispose();
      GBUFERMAT.stelle({ g, base: g.attributes.position.array.slice(), fuss }, r, toSite, ground, 0);
      g.computeBoundingSphere();
      const me = new THREE.Mesh(g, GB3D.mat(m, {}));
      me.castShadow = m === 'u_stein' || !lite(); // (the sun's shadows are drawn anew only when something changes: the tufts cost nothing between)
      me.receiveShadow = true;
      me.userData.noMerge = true;
      me.raycast = () => {};
      G.add(me);
      tris += g.attributes.position.count / 3;
    }
    // the scanned tufts and ferns of the banks (garden/grass.js) make room for it
    if (!ST.has(i) && window.GRASS && GRASS.bare) {
      const L = [],
        R = [];
      for (let k = 0; k <= 12; k++) {
        const t = t0 + ((t1 - t0) * k) / 12;
        L.push(B.wpt(t, B.cOff(t) - B.WT - 0.05));
        R.unshift(B.wpt(t, B.cOff(t) + B.WT - 0.1));
      }
      GRASS.bare('ufer:rand:' + i, {
        c: [c[0], c[1]],
        az: (Math.atan2(v[0], v[1]) * 180) / Math.PI,
        hx: (t1 - t0) / 2 + 0.4,
        hy: B.WT + 0.5,
        P: L.concat(R),
      });
    }
    weg(i, true);
    scene.add(G);
    G.updateMatrixWorld(true);
    ST.set(i, { key, group: G, tris, x: c[0], y: c[1] });
    S.stuecke = ST.size;
    S.tris += tris;
    S.ms = Math.round(performance.now() - w0);
    markDirty(true);
  }
  // one stretch a call: the nearest that is not as it should be (sacht: only begun – the pictures go on with it)
  let lauf = null;
  function weiter(ms) {
    const w0 = performance.now();
    while (lauf) {
      if (lauf.next().done) lauf = null;
      if (performance.now() - w0 > ms) return;
    }
  }
  function schritt(sacht) {
    const B = window.STREAM;
    if (!B || !B.cOff) return;
    if (!modus || !S.an) {
      lauf = null;
      if (ST.size) {
        for (const i of [...ST.keys()]) weg(i);
        markDirty(true);
      }
      return;
    }
    const A = GBUFER.abschnitt(),
      von = A.von - 3,
      bis = A.bis + 3,
      n = Math.max(1, Math.round((bis - von) / LANG)),
      l = (bis - von) / n,
      zu = belegt(),
      woche = GBKARTEN.woche ? GBKARTEN.woche() : 0;
    for (let i = 0; i < n; i++) {
      const t0 = von + i * l,
        t1 = t0 + l,
        c = B.wpt((t0 + t1) / 2, B.cOff((t0 + t1) / 2));
      if (Math.hypot(cam.position.x - c[0], cam.position.z + c[1]) > NAH && !ST.has(i)) continue;
      const Q = zu.filter(q => q[1] > t0 && q[0] < t1),
        key = woche + '|' + Q.map(q => q[4].key).join('|');
      // (while something is drawn along the brook the grass waits: anew only when all has lain still from one look to the next)
      const s = ST.get(i);
      if (s && s.key === key) {
        s.neu = '';
        continue;
      }
      if (s && s.neu !== key) {
        s.neu = key;
        continue;
      }
      lauf = baue(i, t0, t1, Q, key);
      weiter(sacht === true ? HAEPPCHEN.ms(5) : Infinity);
      return;
    }
  }
  KERN.on('gg:modus', d => {
    modus = !!(d && (d.an ?? d.on ?? true));
  });
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (lauf) return weiter(HAEPPCHEN.ms(5));
    if (acc < 0.25) return;
    acc = 0;
    if (window.GG && 'on' in window.GG) modus = !!window.GG.on;
    schritt(true);
  }, 'gg/gg_bachrand');
  return {
    S,
    ST,
    schalte(v) {
      S.an = !!v;
      schritt();
    },
    schritt,
  };
})();
window.GGBACHRAND = GGBACHRAND;
