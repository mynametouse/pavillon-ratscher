// ===================== natur-innen: soft shadows in the planned rooms (GGINNENSCHATTEN) =====================
// Falko, 23.12.2026: „bitte noch stärker auf wunderschöne Details achten“. A chair without a shadow floats. What stands, lies or hangs gets a soft shade where
// it touches: under the wardrobe, round the legs of a table, behind a picture, under the cup on the sill; along the foot of the walls and in the corners it
// is a little darker. The shades are natur-haus1's (garden/details_haus1_innen.js HI: one small picture, one material) – all of a room one mesh, made from
// the list alone, anew whenever the list changes. Seen from near only.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { HI } from '../garden/details_haus1_innen.js';
import { GBINNEN } from '../gbau/gb_innen.js';
export const GGINNENSCHATTEN = (() => {
  const S = { gebaut: 0, ms: 0, dreiecke: 0 };
  const NAH = 12; // m
  const NAME = 'gginnen-schatten';
  const { amBoden, rund, anWand, wandKante, wandEcke, bodenKante, imRaum } = HI;
  const BEINE = new Set(['sitzen', 'tisch', 'schlafen']); // light gets in under them
  // the free stretches of a0 … a1 beside the openings [a0, a1]
  function frei(a0, a1, ops) {
    const out = [];
    let a = a0;
    for (const [p, q] of ops.slice().sort((x, y) => x[0] - y[0])) {
      if (p > a + 0.02) out.push([a, Math.min(p, a1)]);
      a = Math.max(a, q);
    }
    if (a1 > a + 0.02) out.push([a, a1]);
    return out;
  }
  // the surface a small thing stands on: [x0, x1, y0, y1] or null
  function platte(R, L, H, i, z, x, y) {
    const in_ = r => x >= r[0] - 0.01 && x <= r[1] + 0.01 && y >= r[2] - 0.01 && y <= r[3] + 0.01;
    for (let j = 0; j < L.length; j++)
      if (j !== i && H[j] && Math.abs(H[j][5] - z) < 0.025 && in_(H[j])) return H[j].slice(0, 4);
    for (const r of [...(R.regal || []), ...(R.sims || [])]) if (Math.abs(r.z - z) < 0.025 && in_(r.r)) return r.r;
    if (R.baenke) {
      const B = R.baenke;
      if (Math.abs(B.zo - z) < 0.025) return [B.x0, B.x1, B.u0, B.u0 + B.ud];
      if (Math.abs(B.zu - z) < 0.025) return [B.x0, B.x1, B.u0 + B.ud, B.u0 + B.ud + B.ld];
    }
    return null;
  }
  function teile(E, G) {
    const I = E.L.B.innen,
      R = I.raum,
      L = I.liste,
      zf = R.zf,
      e = R.kind === 'sauna' ? 0.012 : R.inS || 0, // the lining; without one the studs stand open: no shade on a wall that is not there
      glatt = e > 0,
      hw = R.hw - e,
      hd = R.hd - e,
      D = L.map(q => GBINNEN.ding(q.d)),
      H = L.map((q, i) => (D[i] ? GBINNEN.huelle(q, R) : null)),
      innen = [[-hw, hw, -hd, hd]];
    // what lies on the floor first: things stand on it
    const matten = L.map((q, i) => i).filter(i => D[i] && !D[i].decke && GBINNEN.flach(D[i]) && H[i][4] < 0.05);
    const boden = (x, y) =>
      zf +
      0.003 +
      matten.reduce((z, i) => (x > H[i][0] && x < H[i][1] && y > H[i][2] && y < H[i][3] ? Math.max(z, H[i][5]) : z), 0);
    const ding = i => {
      const d = D[i],
        h = H[i],
        q = L[i];
      if (!d || d.decke) return;
      const [x0, x1, y0, y1, z0, z1] = h,
        x = (x0 + x1) / 2,
        y = (y0 + y1) / 2;
      if (matten.includes(i)) return void amBoden(G, x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, zf + 0.003, 0.05, 2);
      if (z0 < 0.04) {
        const schraeg = ((q.az % 90) + 90) % 90 > 6 && ((q.az % 90) + 90) % 90 < 84,
          beine = BEINE.has(d.kat) && !d.klein,
          m = Math.max(0.05, Math.min(0.18, z1 * 0.16)),
          st = beine ? 1 : 0,
          z = boden(x, y);
        if (schraeg) rund(G, x, y, (d.mass[0] + d.mass[2]) / 4, z, m, st);
        else amBoden(G, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, z, m, st, beine ? 0.09 : 0.02);
      } else if (d.klein) {
        const p = platte(R, L, H, i, z0, x, y);
        if (p)
          imRaum([p], zf, zf + 4, () =>
            amBoden(G, x0 + 0.012, x1 - 0.012, y0 + 0.012, y1 - 0.012, zf + z0 + 0.001, 0.035, 1, 0.012)
          );
      }
      // … and on the wall it stands or hangs at
      if (!glatt || y > R.hd) return;
      const tief = d.mass[2],
        duenn = z0 > 0.04 && tief < 0.07,
        m = duenn ? 0.03 : Math.min(0.13, 0.04 + tief * 0.22),
        st = duenn ? 1 : 2;
      for (const [w, run, c, dir, ab, a0, a1] of [
        ['h', 'x', -hd, 1, y0 + hd, x0, x1],
        ['v', 'x', hd, -1, hd - y1, x0, x1],
        ['l', 'y', -hw, 1, x0 + hw, y0, y1],
        ['r', 'y', hw, -1, hw - x1, y0, y1],
      ])
        if (
          ab < (d.wand ? 0.09 : 0.06) &&
          !d.klein &&
          !R.fenster.some(f => f.wand === w && f.a0 < a1 && f.a1 > a0 && f.s < z1 && f.h > z0)
        )
          anWand(G, run, c, dir, a0 + 0.01, a1 - 0.01, zf + z0 + 0.01, zf + z1 - 0.01, m, st);
    };
    imRaum(innen, zf, zf + R.zh, () => L.forEach((q, i) => H[i] && (H[i][2] + H[i][3]) / 2 <= R.hd && ding(i)));
    // (what stands on the veranda)
    L.forEach((q, i) => H[i] && (H[i][2] + H[i][3]) / 2 > R.hd && ding(i));
    if (!glatt) return;
    // the room itself: along the foot of its walls, in its corners, under its eaves
    const ops = w =>
        R.fenster
          .filter(f => f.wand === w)
          .map(f => [f.a0 - 0.07, f.a1 + 0.07])
          .concat(w === 'v' && R.tuer ? [[R.tuer.a0 - 0.07, R.tuer.a1 + 0.07]] : []),
      zo = zf + R.zh;
    for (const [w, run, c, dir, a] of [
      ['h', 'x', -hd, 1, hw],
      ['v', 'x', hd, -1, hw],
      ['l', 'y', -hw, 1, hd],
      ['r', 'y', hw, -1, hd],
    ]) {
      const t = w === 'v' && R.tuer ? [[R.tuer.a0, R.tuer.a1]] : [],
        O = ops(w);
      for (const [p, q] of frei(-a, a, t)) bodenKante(G, run, p, q, c, c + dir * 0.36, zf + 0.0035, 2);
      for (const [p, q] of frei(-a, a, O)) wandKante(G, run, c, dir, p, q, zf + 0.07, zf + 0.34, 3);
      // the corners: as far as the first opening
      const F = frei(-a, a, O);
      if (!F.length) continue;
      const l = F[0][0] <= -a + 0.03 ? Math.min(0.36, F[0][1] + a) : 0,
        r = F[F.length - 1][1] >= a - 0.03 ? Math.min(0.36, a - F[F.length - 1][0]) : 0;
      if (l > 0.05) wandEcke(G, run, c, dir, -a, -a + l, zf + 0.07, zo, 2);
      if (r > 0.05) wandEcke(G, run, c, dir, a, a - r, zf + 0.07, zo, 2);
    }
  }
  function weg(group) {
    const alt = group.children.find(c => c.name === NAME);
    if (!alt) return;
    group.remove(alt);
    alt.geometry.dispose();
  }
  function baue(E) {
    const t0 = performance.now(),
      G = new THREE.Group();
    weg(E.group);
    E.schatten = { sig: E.sig, L: E.L, m: null };
    const R = E.L.B.innen && E.L.B.innen.raum;
    if (!R || E.L.it.typ === 'ding') return;
    try {
      teile(E, G);
    } catch (e) {
      console.warn('gg/gg_innen_schatten', e);
      return;
    }
    if (!G.children.length) return;
    const geo = BufferGeometryUtils.mergeGeometries(
      G.children.map(c => c.geometry),
      false
    );
    const m = new THREE.Mesh(geo, G.children[0].material);
    G.children.forEach(c => c.geometry.dispose());
    geo.computeBoundingSphere();
    m.name = NAME;
    m.castShadow = m.receiveShadow = false;
    m.renderOrder = 1;
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.userData.ruht = false;
    E.group.add(m);
    E.schatten.m = m;
    S.gebaut++;
    S.dreiecke = geo.index.count / 3;
    S.ms = +(performance.now() - t0).toFixed(1);
    markDirty(true);
  }
  // (gg/gg_innen.js, four times a second)
  function takt(E) {
    if (!E.group.visible) return;
    if (!E.schatten || E.schatten.sig !== E.sig || E.schatten.L !== E.L) baue(E);
    const m = E.schatten.m;
    if (!m) return;
    const p = cam.position,
      v = Math.hypot(p.x - E.L.r.cx, -p.z - E.L.r.cy) < NAH + Math.max(E.L.B.innen.raum.w, E.L.B.innen.raum.d) / 2;
    if (m.visible !== v) {
      m.visible = v;
      markDirty(true);
    }
  }
  return { S, takt, weg };
})();
window.GGINNENSCHATTEN = GGINNENSCHATTEN;
