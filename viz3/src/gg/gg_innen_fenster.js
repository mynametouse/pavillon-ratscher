// ===================== natur-innen: a furnished house in the evening, seen from the garden (GGINNENFENSTER) =====================
// Falko, 23.12.2026: „eine wunderschöne Stimmung aber auch Funktionalität zu kombinieren“. What one sees of a lit room from the lawn: its windows shine, their
// light falls onto the grass, out of an open door too; a glass house glows all round. No light is made for it: as natur-haus1 did for the bungalow of today
// (garden/details_haus1_licht.js FENSTERLICHT) a picture multiplies what is drawn behind it, colour × (1 + light) – grass stays grass, only brighter and
// warmer. One mesh a house for ground and panes (gbau/gb_innen_licht.js says where), laid on the ground as it is there; a second one veils the panes with
// warm light, strongly from afar, where the things and lamps in the room are not loaded, a little from near. Nothing of it by day.
// The garden's one shared lamp (garden/garten_in.js GARTEN) knows no walls: from outside it lit the lawn through them, the eaves, the tree beside the house.
// While nobody is in the lit room it stands in its middle and reaches just to the walls (a lamp of its own in GLAMPS, as gg/gg_innen_raum.js does it by day).
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { DOORS } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { worldOf } from '../garden/site_base.js';
import { FENSTERLICHT } from '../garden/details_haus1_licht.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBINNENLICHT } from '../gbau/gb_innen_licht.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGFEUER } from './gg_feuer.js';
import { GGINNEN } from './gg_innen.js';
import { GGINNENRAUM } from './gg_innen_raum.js';
import { GGNUTZEN } from './gg_nutzen.js';
export const GGINNENFENSTER = (() => {
  const S = { gebaut: 0, ms: 0, an: 0 };
  const ground = (x, y) => KERN.ground(x, y);
  const WEIT = 160, // m: further away nothing shines
    NAH = 36, // m: nearer, what really burns counts (its lamps are loaded, gg/gg_innen.js); further, what would burn by itself
    HOCH = 0.14; // m over the ground: the short grass is lit with it
  const ROOT = new THREE.Group();
  ROOT.name = 'gginnen-fenster';
  ROOT.userData.noMerge = true;
  scene.add(ROOT);
  const H = new Map(); // id → { L, sig, boden, glanz, tuer, … }
  // ---------------- the picture: [0] the patch before a window, [1] a pane, [2] round a glass house (v: away from its wall) ----------------
  const FELD = 64;
  let T = null;
  function bild() {
    if (T) return T;
    const d = new Uint8Array(3 * FELD * FELD * 4);
    for (let y = 0; y < FELD; y++)
      for (let x = 0; x < 3 * FELD; x++) {
        const f = Math.floor(x / FELD),
          u = ((x % FELD) + 0.5) / FELD,
          v = (y + 0.5) / FELD,
          k =
            f === 0
              ? FENSTERLICHT.hell(0, u, v)
              : f === 1
                ? 0.3 * FENSTERLICHT.hell(1, u, v)
                : 0.9 * Math.pow(1 - v, 1.5),
          i = (y * 3 * FELD + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.round(255 * Math.max(0, Math.min(1, k)));
        d[i + 3] = 255;
      }
    T = new THREE.DataTexture(d, 3 * FELD, FELD, THREE.RGBAFormat);
    T.magFilter = T.minFilter = THREE.LinearFilter;
    T.needsUpdate = true;
    return T;
  }
  const uv = (f, u, v) => [(f * FELD + 0.8 + u * (FELD - 1.6)) / (3 * FELD), (0.8 + v * (FELD - 1.6)) / FELD];
  const schleier = () =>
    new THREE.MeshBasicMaterial({
      map: bild(),
      color: 0x000000,
      transparent: true,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  // ---------------- the nets ----------------
  const leer = () => ({ p: [], t: [], ix: [] });
  // rows of points [x, y, z, u, v] as triangles whose front looks up
  function gitter(G, N) {
    const n = N[0].length;
    N.forEach((r, j) => {
      const i0 = G.p.length / 3;
      for (const q of r) {
        G.p.push(q[0], q[2], -q[1]);
        G.t.push(q[3], q[4]);
      }
      if (j === N.length - 1) return;
      for (let i = 0; i < n - 1; i++) {
        const a = i0 + i,
          b = a + 1,
          c = a + n,
          A = N[j][i],
          B = N[j][i + 1],
          C = N[j + 1][i],
          hoch = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0;
        if (hoch) G.ix.push(a, b, c, b, c + 1, c);
        else G.ix.push(a, c, b, b, c, c + 1);
      }
    });
  }
  function scheibe(G, E, zf) {
    const i = G.p.length / 3;
    E.forEach((e, j) => {
      G.p.push(e[0], zf + e[2], -e[1]);
      G.t.push(...uv(1, j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0));
    });
    G.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function netz(G, m, L, name) {
    if (!G.ix.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(G.t, 2));
    g.setIndex(G.ix);
    g.computeBoundingSphere();
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.visible = me.castShadow = me.receiveShadow = false;
    me.renderOrder = 3;
    me.raycast = () => {}; // never picked: a click on the lawn beside a house is a click on the lawn
    me.userData.noMerge = true;
    me.matrixAutoUpdate = false;
    me.matrix.copy(L.group.matrixWorld);
    me.matrixWorld.copy(me.matrix); // (ROOT stands at the origin)
    ROOT.add(me);
    return me;
  }
  function weg(h) {
    for (const k of ['boden', 'glanz', 'tuer'])
      if (h[k]) {
        ROOT.remove(h[k]);
        h[k].geometry.dispose();
        h[k].material.dispose();
        h[k] = null;
      }
  }
  // the opening f's light laid on the ground (or on the porch's boards) of the building L
  function lege(G, L, f) {
    const R = L.B.innen.raum;
    for (const N of GBINNENLICHT.fleck(R, f))
      gitter(
        G,
        N.map(r =>
          r.map(q => [
            q.x,
            q.y,
            q.dielen ? R.zf + 0.012 : ground(...GB3D.toSite(L.r, q.x, q.y)) - L.gz + HOCH,
            ...uv(0, q.u, q.v),
          ])
        )
      );
  }
  const glas = L => !!(L.B.facts && L.B.facts.glas);
  const glasTuer = L => !!(L.B.doors && L.B.doors[0] && L.B.doors[0].glass);
  function baue(id, L) {
    const t0 = performance.now(),
      R = L.B.innen.raum,
      B = leer(),
      F = leer(),
      D = leer(),
      T1 = GBINNENLICHT.tuer(R),
      h = {
        id,
        L,
        sig: sig(L),
        boden: null,
        glanz: null,
        tuer: null,
        k: 0,
        f: 0,
        d: 0,
        zk: 0,
        zf: 0,
        zd: 0,
        hand: null,
      };
    if (glas(L)) {
      gitter(
        B,
        GBINNENLICHT.ring(R).map(r =>
          r.map(q => [q.x, q.y, ground(...GB3D.toSite(L.r, q.x, q.y)) - L.gz + HOCH, ...uv(2, 0.5, q.v)])
        )
      );
      for (const w of GBINNENLICHT.waende(R)) scheibe(F, GBINNENLICHT.scheibe(R, w, 0), R.zf);
    } else {
      for (const f of R.fenster) {
        if (f.a1 - f.a0 < 0.2 || f.h - f.s < 0.2) continue;
        lege(B, L, f);
        const E = GBINNENLICHT.scheibe(R, f);
        scheibe(B, E, R.zf);
        scheibe(F, E, R.zf);
      }
      if (T1) {
        // (in the doorway, behind the leaf: through its glass, or once it stands open, one looks into the lit room)
        const E = GBINNENLICHT.scheibe(R, T1, 0.03, 0.105);
        lege(D, L, T1);
        scheibe(D, E, R.zf);
        if (glasTuer(L)) scheibe(F, E, R.zf);
      }
    }
    h.boden = netz(B, FENSTERLICHT.stoff(bild()), L, 'gginnen-fensterlicht');
    h.glanz = netz(F, schleier(), L, 'gginnen-fensterglanz');
    h.tuer = netz(D, FENSTERLICHT.stoff(bild()), L, 'gginnen-tuerlicht');
    S.gebaut++;
    S.ms = +(performance.now() - t0).toFixed(1);
    return h;
  }
  const sig = L => [L.it.x, L.it.y, L.it.az, L.gz].join('|');
  // ---------------- how strongly a room shines, 0 … 1 ----------------
  const elektrisch = d => !!(d.decke || (d.wand && d.hoch) || d.daemmer);
  const stark = (d, el, k) => (el ? (d.decke ? 0.9 : 0.55) * Math.min(1, k + 0.1) : 0.34);
  const dazu = (a, b) => 1 - (1 - a) * (1 - b);
  function brennt(h) {
    let k = 0,
      hand = false;
    for (const lp of GGNUTZEN.LAMPEN.values()) {
      if (lp.id !== h.id || lp.verandaLampe) continue;
      if (lp.hand) hand = true;
      if (!lp.an) continue;
      const d = GBINNEN.ding(lp.n.d) || {};
      k = dazu(k, stark(d, lp.elektrisch, lp.hand ? 1 : GGINNENRAUM.lampe(lp, h.L).k));
    }
    for (const q of GGFEUER.Q.values()) if (q.id === h.id && q.brennt) k = dazu(k, 0.3);
    h.hand = hand ? { k, nacht: GGNUTZEN.nacht() } : null;
    return k;
  }
  // … and from afar, where its lamps are not loaded: what comes on by itself in the evening, or what was switched by hand before one left
  function braennte(h) {
    if (h.hand && h.hand.nacht === GGNUTZEN.nacht()) return h.hand.k;
    let k = 0,
      ofen = false;
    for (const e of h.L.B.innen.liste) {
      const d = GBINNEN.ding(e.d);
      if (!d || e.y > h.L.B.innen.raum.hd) continue;
      for (const n of d.nutzen || []) {
        if (n.art === 'ofen' || (n.art === 'feuer' && d.kat === 'ofen')) ofen = true;
        if (n.art !== 'licht') continue;
        const el = elektrisch(d),
          w = GGINNENRAUM.lampe({ n: { d: e.d }, elektrisch: el }, h.L);
        if (w.an) k = dazu(k, stark(d, el, w.k));
        break;
      }
    }
    return ofen && GGINNENRAUM.ofen(h.L) ? dazu(k, 0.3) : k;
  }
  // ---------------- the shared lamp, while one looks in from outside ----------------
  const aussen = {
    key: 'gginnen-aussen',
    b: { c: [0, 0], az: 90 },
    lx: 0,
    ly: 0,
    z: 0,
    mat: null,
    glow: 0,
    dist: 3,
    decay: 1, // (falls off more slowly: it stands for the light the walls throw back)
    inten: 1,
    color: 0xffd6a0,
    sw: null,
    label: '',
    room: () => aussen.id !== 0,
    id: 0,
  };
  GLAMPS.push(aussen);
  // o: the place that counts, auge: where one looks from (both site metres)
  function lampe(o, auge) {
    let best = null,
      bd = 30;
    const zuFuss = P.mode === 'walk';
    for (const l of GLAMPS) {
      if (l === aussen || l === GGINNENRAUM.tag || !GARTEN.isOn(l.key) || (l.b && l.b.weg)) continue;
      if (zuFuss && l.room(P.x, P.y, P.feet + 1)) {
        best = null;
        break;
      }
      const w = worldOf(l.b, l.lx, l.ly),
        d = Math.hypot(w[0] - o[0], w[1] - o[1]);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    const h = best ? hausVon(best.key) : null,
      an = !!h && !glas(h.L) && h.zk > 0.02;
    if (!an) {
      if (aussen.id) {
        aussen.id = 0;
        GARTEN.set(aussen.key, false, true);
      }
      return;
    }
    const L = h.L,
      R = L.B.innen.raum,
      dx = auge[0] - L.r.cx,
      dy = auge[1] - L.r.cy,
      q = GBINNENLICHT.lampe(R, dx * L.r.c + dy * L.r.s, -dx * L.r.s + dy * L.r.c),
      inten = +(0.55 + 1.5 * h.staerke).toFixed(2);
    let hellste = best;
    for (const l of GLAMPS)
      if (l.inten > hellste.inten && GARTEN.isOn(l.key) && l !== aussen && hausVon(l.key) === h) hellste = l;
    if (
      aussen.id === h.id &&
      aussen.sig === h.sig &&
      Math.abs(aussen.inten - inten) < 0.05 &&
      Math.hypot(aussen.lx - q.x, aussen.ly - q.y) < 0.03
    )
      return;
    Object.assign(aussen, {
      id: h.id,
      sig: h.sig,
      lx: q.x,
      ly: q.y,
      z: L.gz + R.zf + q.z,
      dist: q.reicht,
      inten,
      color: hellste.color,
      b: { c: [L.it.x, L.it.y], az: L.it.az },
    });
    GARTEN.set(aussen.key, true, true);
    GARTEN.place(true);
    markDirty(true);
  }
  // the house a lamp or a stove of GLAMPS stands in (gg/gg_nutzen.js 'gginnen:id:…', gg/gg_feuer.js 'gginnen-feuer:id:…')
  function hausVon(key) {
    const m = /^gginnen(?:-feuer)?:([^:]+):/.exec(key);
    return m ? H.get(+m[1]) || H.get(m[1]) || null : null;
  }
  // the small lights (GGABEND: candles, the stove's flames) of a closed room nobody is in: not through its walls
  let zuSig = '';
  function waende(o) {
    const zu = [];
    for (const h of H.values()) {
      if (!h.zk || glas(h.L)) continue;
      const R = h.L.B.innen.raum,
        r = h.L.r,
        in_ = (x, y, s = 0.05) => {
          const dx = x - r.cx,
            dy = y - r.cy;
          return Math.abs(dx * r.c + dy * r.s) <= R.hw + s && Math.abs(-dx * r.s + dy * r.c) <= R.hd + s;
        };
      if (!in_(o[0], o[1])) zu.push([h, in_, h.L.gz + R.zf - 0.2, h.L.gz + R.zf + R.zh + 1.5]);
    }
    const g = zu.map(([h]) => h.id + '|' + h.sig).join();
    if (g === zuSig) return;
    zuSig = g;
    GGABEND.hinterWand(
      zu.length ? p => zu.some(([, in_, z0, z1]) => p[1] > z0 && p[1] < z1 && in_(p[0], -p[2])) : null
    );
  }
  // ---------------- three times a second: what stands, what burns, how dark it is ----------------
  const offen = L => {
    let t = 0;
    for (const k of L.doors) if (DOORS[k]) t = Math.max(t, DOORS[k].t || 0);
    return t;
  };
  let acc = 0,
    laeuft = false;
  // the wagon, the yurt, the round house … (natur-haeuser): their rooms are lit by their own lamps (gbau/gb_haus_schein.js)
  const eigen = L => !!(GBKAT.typ(L.it.typ) || {}).ganz;
  // which houses are lit here: furnished ones with a door; a bare one only gets the warm panes of render/stimmung_lampen.js (natur-stimmung)
  function nimmt(L) {
    const I = L.B && L.B.innen;
    return !!(I && I.raum && I.raum.tuer && !L.own && !eigen(L) && (I.liste.length || (I.raum.eingebaut || []).length));
  }
  function schau() {
    for (const [id, h] of H)
      if (!GB3D.LIVE.has(id)) {
        weg(h);
        H.delete(id);
        markDirty(true);
      }
    const n = GB3D.LIVE.size ? FENSTERLICHT.dunkel() : 0,
      o = KERN.where ? KERN.where() : null;
    if (n <= 0.02 || !o) {
      for (const h of H.values()) h.zk = h.zf = h.zd = 0;
      laeuft = laeuft || [...H.values()].some(h => h.k || h.f || h.d);
      if (aussen.id) lampe([1e9, 1e9], [1e9, 1e9]);
      waende([1e9, 1e9]);
      return;
    }
    for (const [id, L] of GB3D.LIVE) {
      let h = H.get(id);
      if (!nimmt(L)) {
        if (h) h.zk = h.zf = h.zd = 0;
        continue;
      }
      const weit = Math.hypot(o[0] - L.it.x, o[1] - L.it.y);
      if (h && (h.L !== L || h.sig !== sig(L))) {
        // rebuilt, moved or turned: the same light at the new place
        const alt = h;
        weg(h);
        h = Object.assign(baue(id, L), { k: alt.k, f: alt.f, d: alt.d, hand: alt.hand });
        H.set(id, h);
        for (const m of ['boden', 'glanz', 'tuer']) zeige(h, m);
      }
      const k =
        weit > WEIT || !L.group.visible
          ? 0
          : weit < NAH && GGINNEN.ALL.has(id)
            ? brennt(h || { id, L })
            : braennte(h || { id, L });
      if (!h) {
        if (k <= 0.01) continue;
        h = baue(id, L);
        H.set(id, h);
      }
      h.staerke = k;
      h.zk = k * n;
      h.zf = k * n * (glas(L) ? (weit < NAH ? 0.06 : 0.5) : aussen.id === id ? 0.06 : 1); // (from near one looks into the room itself)
      h.zd = k * n * (glasTuer(L) ? 0.7 : offen(L));
    }
    // (from above or beside the model: what matters is where one looks at)
    lampe(P.mode === 'walk' || !P.tgt ? o : P.tgt, o);
    waende(o);
    laeuft = true;
  }
  const WERT = { boden: 'k', glanz: 'f', tuer: 'd' };
  function zeige(h, was) {
    const me = h[was],
      k = h[WERT[was]];
    if (!me) return;
    me.visible = k > 0.01;
    if (was === 'glanz') me.material.color.setRGB(1.5 * k, 0.76 * k, 0.26 * k);
    else me.material.color.setRGB(6.4 * k, 4.3 * k, 2.0 * k); // (FENSTERLICHT's)
  }
  // the light swells and fades within half a second
  function gleite(dt) {
    let rest = false,
      an = 0;
    for (const h of H.values())
      for (const was of ['boden', 'glanz', 'tuer']) {
        const w = WERT[was],
          z = h['z' + w],
          d = z - h[w];
        if (d) {
          const s = Math.max(0.004, Math.min(1, dt * 5) * Math.abs(d));
          h[w] = Math.abs(d) <= s ? z : h[w] + Math.sign(d) * s;
          if (h[w] !== z) rest = true;
          zeige(h, was);
          markDirty(true);
        }
        if (h[was] && h[was].visible) an++;
      }
    S.an = an;
    laeuft = rest;
  }
  KERN.tick(dt => {
    if (!GB3D.LIVE.size && !H.size) return;
    acc += dt;
    if (acc >= 0.33) {
      acc = 0;
      schau();
    }
    if (laeuft) gleite(dt);
  }, 'gg/gg_innen_fenster');
  return { S, H, ROOT, aussen, schau, gleite, nimmt, eigen };
})();
window.GGINNENFENSTER = GGINNENFENSTER;
