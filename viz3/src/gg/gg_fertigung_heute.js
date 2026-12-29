// ===================== V39: the two at today's gluing table, at the box and with the oil (GGFHEUTE) =====================
// Falko, 24.12.2026, 21:36: „… ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende Bretter bauen“. Until now one saw only one's own hands there. In front of the table
// (+y) stands the one who rolls the glue, behind it the one who fetches panel after panel from the stand at his back; at the box and at the bench it is one alone. The frame is the
// film's own (gg/gg_fertigung_block.js), wherever that part of it lies in the plan (R.RA); what they hold is what the film moves just now (S.traegt, S.mass), everything else is said here.
//   GGFHEUTE.leute(R, S, W, O, nach)   → [who stands in front | null, who stands behind | null] for GGFSTAT.person, or null: not a step of these     O: { XT, YT, XK, YK } table and box
//   GGFHEUTE.blick(R, S, W, O)         → [eye, aim, angle, name] so that both and their work are seen, or null
//   GGFHEUTE.platte(k, i, n, O, w)     where panel i is on its way from the stand (0) round the one behind into the corner (1): w = { x, y, z: over the resting height, phi }
import * as THREE from 'three';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFPRESSE } from './gg_fertigung_presse.js';
export const GGFHEUTE = (() => {
  const { teil, mix, clamp, v3 } = GGFKIT,
    { sin, cos, PI, abs, max, min } = Math,
    D2R = PI / 180,
    VORN = 0.68, // from the middle of the gluing table to the one in front of it …
    HINTEN = 0.72, // … and to the one behind it
    LOS = 0.64, // (V58: until then the clamps are off the first half, then the high corner comes)
    YV = 1.36; // the stand at his back
  // ---- the panel goes round him as he turns: off the stand, half a turn, over the corner, down, pushed home ----
  function platte(k, w) {
    const dreh = teil(k, 0.1, 0.66),
      az = 180 * (1 - dreh); // (where he looks)
    const r = mix(YV - HINTEN, HINTEN, dreh);
    w.az = az;
    w.x = r * sin(az * D2R);
    w.y = -HINTEN + r * cos(az * D2R);
    w.phi = -az * D2R;
    w.auf = teil(k, 0, 0.3); // so far lifted
    w.ab = teil(k, 0.7, 0.92); // so far down again
    return w;
  }
  // V58: the high corner, from the stand at his back round him to the stack, over what lies there; its back plate is always the one before his chest
  const EP = {};
  function ecke(r, k) {
    const w = platte(k, EP);
    GGFKIT.ort(r.XT + w.x, r.YT + w.y, mix(GGFPRESSE.HV, r.auflage, teil(k, 0.1, 0.66)) + 0.3 * (w.auf - w.ab), r.anschlag.position); // prettier-ignore
    r.anschlag.rotation.y = w.phi;
    return w;
  }
  const _a = v3(),
    _b = v3();
  // a place on a thing (its own axes, three's) → the frame of this part of the film
  const ort = (R, g, x, y, z) => {
    g.updateWorldMatrix(true, false);
    R.RA.worldToLocal(g.localToWorld(_a.set(x, y, z)));
    return [_a.x, -_a.z, _a.y];
  };
  // what the film has in its hands just now, as a thing to take hold of
  const BOX = { c: v3(), a: [v3(), v3(), v3()], h: [0, 0, 0] };
  function gegriffen(S) {
    const m = S.mass,
      L = [[m.l, 0], [m.b, 2], [m.m, 1]].sort((p, q) => q[0] - p[0]); // prettier-ignore
    L.forEach(([h, i], k) => {
      BOX.h[k] = h;
      BOX.a[k].set(0, 0, 0).setComponent(i, 1);
    });
    const u = S.traegt.userData;
    delete u.kasten;
    delete u.ghVon;
    u.ghBox = BOX;
    return S.traegt;
  }
  const F = {},
    C = {},
    L2 = [null, null],
    WP = {};
  const stell = (o, x, y, az, an) => Object.assign(o, { x, y, az, an, e: null, pkt: null, l: null, r: null, lh: null, rh: null, oben: false, tut: null }); // prettier-ignore
  // (V58: the first half of a high block is pressed as the whole one is)
  const GEHT = { ruhen: 'trocknen', 'ausrichten-u': 'ausrichten', 'auflegen-u': 'auflegen', 'pressen-u': 'pressen', 'loesen-u': 'loesen' }; // prettier-ignore
  const wie = s =>
    GEHT[s.id] ? Object.assign({}, s, { id: GEHT[s.id], kap: s.id === 'loesen-u' ? 'saegen' : s.kap }) : s;
  function leute(R, S, W, O, nach) {
    if (W.s.id === 'loesen-u' && W.u > LOS) {
      const { XT, YT } = O,
        A = R.pr.anschlag,
        k = R.pr.tausch,
        w = platte(k, WP),
        y = R.P.w / 2000 + 0.02,
        fern = mix(YT - YV, YT, teil(k, 0.1, 0.66));
      stell(F, XT + 0.18, YT + VORN + 0.06, 180, [XT, fern, 0.95]);
      stell(C, XT, YT - HINTEN - 0.05, w.az, [XT + w.x, YT + w.y, R.pr.auflage + 0.2]);
      if (k < 0.96) {
        C.l = ort(R, A, -0.21, R.pr.halt * 0.72, y);
        C.r = ort(R, A, 0.21, R.pr.halt * 0.72, y);
      }
      L2[0] = F;
      L2[1] = C;
      return L2;
    }
    const s = wie(W.s),
      u = W.s.id === 'loesen-u' ? min(1, W.u / LOS) : W.u,
      { XT, YT, XK, YK } = O,
      P = R.P,
      t = S.traegt;
    L2[0] = L2[1] = null;
    if (s.kap === 'leimen' && s.id !== 'teilen') {
      const vorn = YT + VORN,
        hoch = R.auflage + (s.i || 0) * 0.018,
        zw = R.pr.art === 'zwingen';
      stell(F, XT + 0.04, vorn, 180, [XT, YT, hoch]);
      stell(C, XT, YT - HINTEN, 0, [XT, YT, hoch]);
      const li = s.id.startsWith('leim-') ? s.i : 0;
      if (li || s.id === 'platten') {
        // ---- behind: turns to the stand, takes the next panel, turns back with it ----
        const kl = li ? clamp((u - 0.5) / 0.5, 0, 1) : clamp((u - 0.45) / 0.5, 0, 1);
        platte(kl, WP);
        C.az = WP.az;
        // a hand at either short end of the panel, wherever it is on its way
        const z0 = R.platten[li].position.y + (li * 18 + 9 - P.t / 2) / 1000,
          dx = sin(WP.az * D2R),
          dy = cos(WP.az * D2R),
          e = P.l / 2000 + 0.004;
        if (kl < 0.95 && (kl > 0 || !li || u > 0.2)) {
          C.l = [XT + WP.x - dy * e - 0.05 * dx, YT + WP.y + dx * e - 0.05 * dy, z0];
          C.r = [XT + WP.x + dy * e - 0.05 * dx, YT + WP.y - dx * e - 0.05 * dy, z0];
          C.lh = { art: 'kante', f: [dx, dy, 0], n: [dy, -dx, 0] };
          C.rh = { art: 'kante', f: [dx, dy, 0], n: [-dy, dx, 0] };
        }
        C.an = [XT + WP.x, YT + WP.y, 0.8];
        // ---- in front: rolls the glue, then helps the panel into the corner ----
        const ro = R.rolle.visible;
        if (li && ro) {
          const g = ort(R, R.rolle, 0, 0.112, -0.18);
          F.r = g;
          F.x = clamp(g[0] + 0.24, XT - 0.32, XT + 0.42);
          if (u < 0.46) F.l = [clamp(g[0] + 0.42, XT - 0.3, XT + P.l / 2000 - 0.04), YT + P.w / 2000 + 0.01, hoch + 0.012];
          else if (kl > 0.66) F.l = [XT + 0.22, YT + P.w / 2000 + 0.012, R.auflage + li * 0.018 + 0.02 + 0.05 * (1 - teil(kl, 0.7, 0.92))]; // prettier-ignore
          F.oben = true;
          F.an = u < 0.46 ? ort(R, R.rolle, 0, 0, 0) : [XT, YT, hoch];
        } else if (!li) {
          F.x = XT + 0.12;
          if (kl > 0.7) {
            F.l = [XT + 0.3, YT + P.w / 2000 + 0.012, R.auflage + 0.012 + 0.05 * (1 - teil(kl, 0.7, 0.92))];
            F.r = [XT - 0.18, YT + P.w / 2000 + 0.012, F.l[2]];
            F.oben = true;
          }
        }
      } else if (s.id === 'ausrichten' || s.id === 'auflegen') {
        if (t && S.mass) {
          F.e = gegriffen(S);
          F.x = clamp(t.position.x, XT - 0.45, XT + 0.45);
          F.y = max(vorn, -t.position.z + 0.36);
          F.an = [t.position.x, -t.position.z, t.position.y];
        } else if (s.id === 'ausrichten' && zw) {
          // the two clamps across: he in front turns the handle, he behind holds the fixed jaw against the ribs
          const i = u < 0.72 ? 0 : 1,
            x = XT + (i ? -1 : 1) * FMBLOCK.HALT.xz,
            z = R.oben + 0.03;
          F.x = x + 0.06;
          F.r = [x, YT + P.w / 2000 + 0.13, z];
          F.l = [x + 0.09, YT + P.w / 2000 - 0.02, z];
          F.oben = true;
          F.an = [x, YT + 0.2, z];
          C.x = x;
          C.r = [x + 0.05, YT - P.w / 2000 - 0.07, z];
          C.l = [x - 0.05, YT - P.w / 2000 - 0.05, z];
          C.oben = true;
          C.an = [x, YT - 0.1, z];
        } else {
          // laid straight: a hand at either end of the small beams
          const x = XT + mix(0.3, -0.3, u);
          F.x = x;
          F.l = [x + 0.1, YT + P.w / 2000 + 0.03, R.oben + 0.05];
          F.r = [x - 0.1, YT + P.w / 2000 + 0.03, R.oben + 0.05];
          F.oben = true;
          C.x = x;
          C.l = [x - 0.1, YT - P.w / 2000 - 0.03, R.oben + 0.05];
          C.r = [x + 0.1, YT - P.w / 2000 - 0.03, R.oben + 0.05];
          C.oben = true;
        }
      } else if (s.id === 'trocknen') {
        // four hours: they go
        const k = clamp((u - 0.04) / 0.5, 0, 1);
        if (k >= 1) return L2;
        F.x = XT + 0.04 + 2.4 * k;
        F.y = vorn + 0.75 * teil(k, 0, 0.35);
        C.x = XT + 2.3 * teil(k, 0.12, 1);
        C.y = YT - HINTEN - 0.3 * k;
        F.az = C.az = null;
        if (k <= 0) F.az = 180;
        F.an = C.an = null;
      }
      L2[0] = F;
      L2[1] = C;
      return L2;
    }
    if (s.id === 'loesen') {
      // clamp after clamp, he in front and he behind at the same time; then beam by beam
      const v = u < 0.36 ? u / 0.36 : u < 0.66 ? (u - 0.36) / 0.3 : (u - 0.66) / 0.34,
        x = XT + mix(0.32, -0.32, v),
        z = u < 0.36 ? R.pr.hoch + 0.16 : R.oben + 0.04,
        y = P.w / 2000 + (u < 0.36 ? 0.02 : 0.05);
      stell(F, x, YT + VORN, 180, [x, YT, z]);
      stell(C, x, YT - HINTEN, 0, [x, YT, z]);
      if (u < 0.9) {
        F.r = [x - 0.06, YT + y, z];
        F.l = [x + 0.08, YT + y, z - 0.05];
        C.r = [x + 0.06, YT - y, z];
        C.l = [x - 0.08, YT - y, z - 0.05];
        F.oben = C.oben = true;
      }
      L2[0] = F;
      L2[1] = C;
      return L2;
    }
    if (s.id === 'hobeln') {
      const h = R.H.hobel;
      if (!h || !h.visible) return null;
      stell(F, h.position.x + 0.12, YT + VORN - 0.04, 180, null);
      F.r = ort(R, h, -0.09, 0.128, 0);
      F.l = ort(R, h, 0.1, 0.1, 0);
      F.oben = true;
      F.an = ort(R, h, 0.1, 0, 0);
      L2[0] = F;
      return L2;
    }
    if (s.id === 'klotz' || s.id === 'brett') {
      if (!t || !S.mass) return null;
      const y = -t.position.z;
      stell(F, t.position.x, max(0.5, y + 0.44), 180, [t.position.x, y, t.position.y]);
      F.e = gegriffen(S);
      L2[0] = F;
      return L2;
    }
    if (s.kap === 'rauch') {
      const K = R.K,
        vorn = YK + K.d / 2 + 0.34,
        kante = K.z0 + K.h;
      if (s.id === 'nacht') return L2;
      stell(F, XK, vorn, 180, [XK, YK, kante]);
      if (s.id === 'kiste') {
        if (t && S.mass) {
          const x = t.position.x,
            y = -t.position.z;
          F.e = gegriffen(S);
          F.x = clamp(x + 0.05, XK - 0.4, XK + 0.62);
          F.y = max(vorn, y + 0.36);
          F.az = 180 - 42 * teil(x, XK + 0.35, XK + 0.95);
          F.an = [x, y, t.position.y];
        }
      } else if (s.id === 'schale' || s.id === 'zu' || s.id === 'auf') {
        const zu1 = s.id === 'schale' && u < 0.2,
          auf = s.id === 'auf' && u > 0.04 && u < 0.62;
        if (zu1 || auf) F.an = [XK, YK, kante + 0.2];
        if ((zu1 || auf) && abs(R.deckel.rotation.x) >= 0.95) {
          // (the lid leans back on its hinge: out of his reach, he lets it go)
        } else if (zu1 || auf) {
          // both hands at the front edge of the lid, which turns about its hinge behind
          F.l = ort(R, R.deckel, 0.22, 0.012, -K.d - 0.01);
          F.r = ort(R, R.deckel, -0.22, 0.012, -K.d - 0.01);
          F.an = ort(R, R.deckel, 0, 0, -K.d);
          if (auf) F.y = vorn + 0.05;
        } else if (s.id === 'schale') {
          const e = u < 0.62 ? R.kanister : R.schale;
          F.x = XK + (u < 0.62 ? 0.26 : 0.02);
          F.y = YK + K.d / 2 + 0.78;
          F.tut = 'holen';
          F.e = e;
          F.an = [e.position.x, -e.position.z, e.position.y];
        } else if (s.id === 'zu') {
          F.y = YK + K.d / 2 + 0.6;
          F.tut = 'holen';
          F.e = R.klappe;
          F.an = [XK, YK + K.d / 2, 0.2];
        } else {
          // back from the fumes, till they are gone
          F.y = vorn + 0.75 * teil(u, 0.62, 0.8);
          F.an = [XK, YK, kante + 0.3];
        }
      } else if (s.id === 'heraus') {
        R.brett.userData.kasten ||= { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [S.B.l / 1000, S.B.b / 1000, S.B.h / 1000] }; // prettier-ignore
        // out by its upper edge, then a hand at either end
        if (u < 0.36) {
          F.l = ort(R, R.brett, 0.09, 0, -S.B.b / 2000);
          F.r = ort(R, R.brett, -0.09, 0, -S.B.b / 2000);
        } else {
          F.l = ort(R, R.brett, S.B.l / 2000, 0, 0.02);
          F.r = ort(R, R.brett, -S.B.l / 2000, 0, 0.02);
        }
        F.lh = F.rh = { art: 'kante' };
        F.an = [R.brett.position.x, -R.brett.position.z, R.brett.position.y];
      }
      L2[0] = F;
      return L2;
    }
    if (s.kap === 'oel') {
      const T = R.bank,
        B = S.B;
      stell(F, T.x + 0.02, T.y + 0.57, 180, [T.x, T.y, T.z]);
      if (s.id === 'fertig') {
        // V47: a hand round either end, the fingers on the face one sees, the thumbs behind it (as it was carried their tips came through the wood)
        if (u > 0.04) {
          const m = ort(R, R.brett, 0, 0, 0),
            x = ort(R, R.brett, 1, 0, 0).map((v, i) => v - m[i]),
            n = ort(R, R.brett, 0, -1, 0).map((v, i) => v - m[i]);
          F.l = ort(R, R.brett, B.l / 2000, 0, 0);
          F.r = ort(R, R.brett, -B.l / 2000, 0, 0);
          F.lh = { art: 'brett', f: x.map(v => -v), n, r: B.h / 2000 };
          F.rh = { art: 'brett', f: x, n, r: B.h / 2000 };
        }
        F.an = [R.brett.position.x, -R.brett.position.z, R.brett.position.y];
      } else {
        const p = R.lappen.position,
          x = p.x - T.x;
        F.x = T.x + 0.05 + 0.4 * x;
        F.r = [p.x, -p.z, p.y + 0.03];
        F.l = [T.x + B.l / 2000 - 0.02, T.y + 0.03 + 0.04 * sin(PI * 2 * u), T.z + B.h / 1000 + 0.012]; // the other holds the board
        F.oben = true;
        F.an = [p.x, -p.z, p.y];
      }
      L2[0] = F;
      return L2;
    }
    void nach;
    void _b;
    void THREE;
    void abs;
    void min;
    return null;
  }
  // ---------------------------------------------------------------- the eye ----------------------------------------------------------------
  function blick(R, S, W, O) {
    if (W.s.id === 'loesen-u' && W.u > LOS) return [[O.XT + 1.7, O.YT + 1.15, 1.85], [O.XT - 0.02, O.YT - 0.42, 0.78], 50, 'ecke']; // prettier-ignore
    const s = wie(W.s),
      u = W.u,
      { XT, YT, XK, YK } = O,
      a = S.uhr;
    if (s.kap === 'leimen' && s.id !== 'teilen') {
      const z = R.auflage + (s.i || 0) * 0.018;
      if (s.i && s.i < 3 && u < 0.5)
        return [[XT + 0.95, YT - 0.5, z + 0.72], [XT - 0.02, YT + 0.12, z + 0.06], 46, 'rolle']; // from behind, past the other's arm: the roller and his face
      if (s.i || s.id === 'platten') return [[XT + 2.05 + 0.08 * sin(a * 0.3), YT + 0.85, 1.78], [XT, YT - 0.28, 0.78], 47, 'zwei']; // prettier-ignore
      if (s.id === 'ausrichten') return [[XT + 1.75, YT + 0.95, 1.72], [XT + 0.02, YT + 0.02, 0.88], 46, 'recht'];
      if (s.id === 'auflegen') return [[XT + 1.9 - 0.2 * u, YT + 1.0, 1.85], [XT, YT, 0.86], 47, 'auf'];
      if (s.id === 'pressen') return [[XT + 2.35 - 0.25 * u, YT + 0.95 + 0.25 * u, 1.92], [XT - 0.1, YT + 0.12, 0.98], 48, 'presse']; // prettier-ignore
      if (s.id === 'trocknen')
        return [[XT - 0.85 + 1.2 * u, YT + 2.1, 1.66], [XT + 0.2 * (1 - u), YT, 0.78], 46, 'trocken'];
      return null;
    }
    if (s.id === 'brett' || s.id === 'klotz') return [[-2.55, 0.35, 1.78], [-0.45, 0.16, 0.52], 46, s.id];
    if (s.id === 'spannen' || s.id === 'wieder') return [[0.25, 2.15, 1.72], [-1.02, 0.0, 0.72], 48, 'zwingen'];
    if (s.id === 'stapel') return [[R.xp - 1.5, -1.15 + 2.95, 1.85], [R.xp + 0.12, -0.8, 0.98], 50, 'stapel'];
    if (s.schnitt !== undefined && s.schnitt < 3) {
      // the one at the bar pushes the band through; then the other bends over the blank and takes it off
      const z = R.einheit.position.y;
      if (u < 0.6) return [[R.xb - 1.55, 1.75, z + 0.72], [R.xb + 0.5, 0.0, z + 0.04], 52, 'schieben'];
      return [[R.xb - 1.35, 1.55, z + 0.62], [R.xb - 0.02, -0.28, z + 0.02], 48, 'nehmen'];
    }
    if (s.schnitt !== undefined) return [[R.xb - 1.6 + 0.12 * sin(a * 0.3), 2.75, max(1.45, R.einheit.position.y + 0.6)], [R.xb + 0.42, -0.2, 0.62 + 0.25 * R.einheit.position.y], 52, 'fern']; // prettier-ignore
    if (s.id === 'loesen') return [[XT + 1.95 - 0.2 * u, YT + 1.0, 1.85], [XT - 0.05, YT, 0.84], 47, 'los'];
    if (s.id === 'hobeln') return [[XT + 1.0, YT - 1.05, 1.72], [XT, YT + 0.1, 0.9], 46, 'hobeln'];
    if (s.kap === 'rauch') {
      const zk = R.K.z0 + R.K.h;
      if (s.id === 'kiste') return [[XK - 1.3, YK - 1.0, 1.72], [XK + 0.2, YK + 0.18, 0.74], 48, 'kiste'];
      if (s.id === 'schale' || s.id === 'zu') return [[XK + 1.95, YK + 0.98, 1.08], [XK + 0.18, YK + 0.42, 0.42], 42, 'schale']; // prettier-ignore
      if (s.id === 'nacht') return [[XK - 0.5 + 0.9 * u, YK + 1.55, 0.92], [XK, YK, 0.4], 42, 'nacht'];
      if (s.id === 'auf') return [[XK - 1.35, YK - 1.05, 1.62], [XK, YK + 0.2, zk + 0.1], 48, 'auf'];
      return [[XK - 0.75, YK - 1.0, 1.62], [XK, YK + 0.35, 1.18], 44, 'heraus'];
    }
    if (s.kap === 'oel') {
      const T = R.bank;
      if (s.id === 'fertig') return [[T.x - 0.72, T.y - 1.12, 1.6], [T.x, T.y + 0.3, 1.18], 42, 'fertig'];
      return [[T.x - 0.95, T.y - 0.82, T.z + 0.68], [T.x + 0.02, T.y + 0.12, T.z + 0.06], 44, 'oel'];
    }
    return null;
  }
  return { leute, blick, platte, ecke, VORN, HINTEN, YV, LOS };
})();
if (typeof window !== 'undefined') window.GGFHEUTE = GGFHEUTE;
