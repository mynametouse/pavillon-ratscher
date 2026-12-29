// ===================== natur-fertigung 14: where the machines stand – a free place in the garden, which thing stands for which place of the film (FPLATZ, pure) =====================
//   FPLATZ.finde(site, { w, d, vor, nahe, items, klein, az, rand })   → { x, y, az } or null
//                               (site: GPLAN.site(); items: outlines [[x, y] …] to keep clear of; klein: today's small things, better not under the roof)
//   FPLATZ.blick(site, P, { w, d, r, seite })                  → { az, el, r, zu, tgt }         from where one sees into it, past crowns and houses
//   FPLATZ.aufstellung('fraese'), .setze('fraese', P, { halle })     the router alone under a roof of its own     → [{ typ, x, y, az, o }] for WPLATZ.setzeAlle
// V42 (Falko, 25.12.2026: „Auch diese ganzen Trockenschränke und Wässerschränke und so weiter müssen ja irgendwo stehen“): a stage stands where the film has it (fert/fert_halle.js). This is
// the one table that says which thing of the planner stands for which place of the film, and where its middle lies there – „Einrichten“ sets by it, the film finds by it.
//   FPLATZ.DING[scene]          [{ typ, o, x, y, az, mit, nur, genau, wenn }] in the frame of the scene. The first one is the place's own thing; mit: it comes with it (genau: only one with just
//                               these options is it, wenn(wege): only for these ways); nur: not set, but if it stands there the scene plays at it
//   FPLATZ.dinge(f, wege)       the ones for a place f of FHALLE.folge { ort, szene, weg } (or 'park:bretter', 'park:block')
//   FPLATZ.stelle(plan, F, wege, D)   → [{ typ, o, x, y, az, ort }] in the frame of the mill: all that the plan has and the garden has not (D: what .suche has found there)
//   FPLATZ.suche(F, wege, L)    L: what stands in the garden, nearest first [{ key, typ, o, x, y, az }] in the frame of the mill → { fest: place → { x, y, az, key }, dinge: place → key,
//                               'place+1' → the key of what came with it (its number in the table) }
import { WPREIN } from '../werk/platz_rein.js';
import { FMPLATZ } from './fert_mod_platz.js';
import { FZELLE } from './fert_mod_zelle.js';
export const FPLATZ = (() => {
  const { hypot, min, max, cos, sin, PI, abs } = Math;
  const seg = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const drin = (p, P) => {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (
        P[i][1] > p[1] !== P[j][1] > p[1] &&
        p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
      )
        r = !r;
    return r;
  };
  // how far apart two outlines are (0: they touch or overlap)
  function abstand(A, B) {
    if (A.some(p => drin(p, B)) || B.some(p => drin(p, A))) return 0;
    let d = Infinity;
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < B.length; j++)
        d = min(d, seg(A[i], B[j], B[(j + 1) % B.length]), seg(B[j], A[i], A[(i + 1) % A.length]));
    return d;
  }
  function finde(S, { w, d, vor = 4, nahe, items = [], klein = [], az = [270, 180, 0, 90], rand = 3, weit = 26 }) {
    const bau = (S.buildings || []).map(b => b.foot).filter(Boolean),
      G = S.boundary || null,
      // (trunks: [x, y, half the crown's breadth, …])
      baum = (S.trees || []).filter(t => hypot(t[0] - nahe[0], t[1] - nahe[1]) < weit + 14),
      busch = (S.busch || []).filter(t => hypot(t[0] - nahe[0], t[1] - nahe[1]) < weit + 14),
      mitte = G ? [G.reduce((s, p) => s + p[0], 0) / G.length, G.reduce((s, p) => s + p[1], 0) / G.length] : [0, 0];
    let best = null;
    function probe(x, y, q, a) {
      const weg = hypot(x - nahe[0], y - nahe[1]);
      // the open side to the south counts most: light falls in, and one looks at it with the garden behind
      let wert = weg + [0, 5, 7, 5][q % 4] + hypot(x - mitte[0], y - mitte[1]) * 0.05;
      if (best && wert >= best.wert) return;
      const P = { x, y, az: a },
        K = WPREIN.viereck(P, [-w / 2, w / 2, -d / 2, d / 2]),
        V = WPREIN.viereck(P, [-w / 2, w / 2, d / 2, d / 2 + vor]);
      if (G) {
        if (!K.every(p => drin(p, G)) || !V.every(p => drin(p, G))) return;
        for (let e = 0; e < G.length; e++) for (const p of K) if (seg(p, G[e], G[(e + 1) % G.length]) < rand) return;
      }
      for (const t of baum) {
        const p = [t[0], t[1]],
          r = t[2] || 2,
          dk = drin(p, K) ? 0 : min(...K.map((k, e) => seg(p, k, K[(e + 1) % 4])));
        if (dk < 1 || (r > 0.8 && drin(p, V))) return;
        // under a crown it is dark, and things fall on the roof
        if (dk < r) wert += (r - dk) * 2;
      }
      if (best && wert >= best.wert) return;
      if (S.brook && K.some(p => S.brook(p[0], p[1]) < 5)) return;
      if (bau.some(B => abstand(K, B) < 1.55 || abstand(V, B) < 0.2)) return;
      if (items.some(B => abstand(K, B) < 0.4 || abstand(V, B) < 0.1)) return;
      // (a young tree, a planting hole, a bench of today never under the roof while there is another place at all; before it they may stand)
      for (const B of klein) wert += abstand(K, B) < 0.3 ? 40 : abstand(V, B) < 0.1 ? 2 : 0;
      // the hedge: never in it, and not with one's nose at it either
      for (const t of busch) {
        const p = [t[0], t[1]];
        if (drin(p, K)) wert += 30;
        else {
          const dk = min(...K.map((k, e) => seg(p, k, K[(e + 1) % 4]))) - (t[2] || 1);
          if (dk < 0) wert += 3 - dk * 4;
          else if (drin(p, V)) wert += 1.5;
        }
      }
      if (best && wert >= best.wert) return;
      for (const L of S.paths || [])
        for (let e = 0; e + 1 < L.length; e++)
          if (K.some((p, j) => kreuzt(p, K[(j + 1) % 4], L[e], L[e + 1]))) wert += 6;
      if (!best || wert < best.wert) best = { x, y, az: a, q, wert };
    }
    // every metre first, from near to far; then half a metre round the best
    const N = [],
      n = Math.ceil(weit);
    for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) if (hypot(i, k) <= weit) N.push([hypot(i, k), i, k]);
    N.sort((a, b) => a[0] - b[0]);
    for (const [r, i, k] of N) {
      if (best && r >= best.wert) break;
      for (const [q, a] of az.entries()) probe(nahe[0] + i, nahe[1] + k, q, a);
    }
    if (best) {
      const { x, y, q, az: a } = best;
      for (const dx of [-0.5, 0, 0.5]) for (const dy of [-0.5, 0, 0.5]) probe(x + dx, y + dy, q, a);
    }
    return best && { x: WPREIN.r2(best.x), y: WPREIN.r2(best.y), az: best.az };
  }
  const kreuzt = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  // From where one looks at it: before the open side, half from above. Rays go from the eye to what stands under the roof; crowns (egg-shaped, the
  // lowest fifth is stem), houses and the hall's own three walls stop them. The usual place first, another only where that sees clearly more.
  // seite: how far the picture's middle is moved to the side for the sheet, as a share of r.
  function blick(S, P, { w, d, r, seite = 0, hoch = 2.3 }) {
    const RAD = PI / 180,
      Z = [];
    for (const [u, v, z] of [
      [-0.4, 0.3, 0.6],
      [-0.4, -0.25, 1.2],
      [-0.2, 0.1, 0.9],
      [0, -0.25, 1.2],
      [0, 0.3, 0.4],
      [0.2, 0.1, 0.9],
      [0.4, 0.3, 0.6],
      [0.4, -0.25, 1.2],
      [-0.2, -0.3, 1.4],
      [0.2, -0.3, 1.4],
    ]) {
      const p = WPREIN.welt(P, u * w, v * d);
      Z.push([p[0], p[1], z]);
    }
    const nah = 3 * r,
      T = (S.trees || []).filter(t => hypot(t[0] - P.x, t[1] - P.y) < nah),
      // what leaves there are, as eggs: [middle, half breadth, half height] – crowns, and the bushes of the hedge down to the ground
      EI = [
        ...T.map(t => [[t[0], t[1], (t[3] || 6) * 0.61], (t[2] || 2) * 1.08, (t[3] || 6) * 0.41]),
        ...(S.busch || [])
          .filter(t => hypot(t[0] - P.x, t[1] - P.y) < nah)
          .map(t => [[t[0], t[1], (t[3] || 1.6) * 0.5], (t[2] || 1) * 1.05, (t[3] || 1.6) * 0.55]),
      ],
      H = (S.buildings || []).filter(b => b.foot && b.foot.some(p => hypot(p[0] - P.x, p[1] - P.y) < nah));
    // 1: free · 0: something stands in the way · between: a stem, a narrow one
    const frei = (a, b) => {
      const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      let f = 1;
      for (const [c, br, ho] of EI) {
        const q = [(a[0] - c[0]) / br, (a[1] - c[1]) / br, (a[2] - c[2]) / ho],
          g = [D[0] / br, D[1] / br, D[2] / ho],
          A = g[0] * g[0] + g[1] * g[1] + g[2] * g[2],
          B = q[0] * g[0] + q[1] * g[1] + q[2] * g[2],
          C = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - 1,
          W = B * B - A * C;
        if (C < 0) return 0;
        if (W > 0) {
          const k = (-B - Math.sqrt(W)) / A;
          if (k > 0 && k < 1) return 0;
        }
      }
      for (const t of T) if (seg([t[0], t[1]], a, b) < 0.25) f = min(f, 0.6);
      for (let i = 1; i < 40; i++) {
        const p = [a[0] + (D[0] * i) / 40, a[1] + (D[1] * i) / 40],
          z = a[2] + (D[2] * i) / 40,
          l = WPREIN.lokal(P, p[0], p[1]);
        for (const b of H) if (z < (b.h || 3) && drin(p, b.foot)) return 0;
        if (abs(l[0]) < w / 2 + 0.2 && abs(l[1]) < d / 2 + 0.2 && z < hoch) {
          // it enters over the open side, or through a wall
          if (l[1] < d / 2 - 0.5 && abs(l[0]) > w / 2 - 0.25) return 0;
          break;
        }
      }
      return f;
    };
    let best = null;
    const front = P.az - 90;
    for (const [i, k] of [1, 0.86, 1.12].entries())
      for (const [j, el] of [17, 22, 13, 28].entries())
        // (flat enough to look in under the front beam)
        for (const [m, da] of [24, -24, 8, -8, 40, -40].entries()) {
          const az = WPREIN.n360(front + da),
            R = r * k,
            s = sin(az * RAD),
            c = cos(az * RAD),
            o = WPREIN.welt(P, 0, d * 0.12),
            tgt = [o[0] + c * seite * R, o[1] - s * seite * R, 0.6],
            auge = [tgt[0] + s * cos(el * RAD) * R, tgt[1] + c * cos(el * RAD) * R, tgt[2] + sin(el * RAD) * R],
            zu = 1 - Z.reduce((q, z) => q + frei(auge, z), 0) / Z.length,
            // (twigs right before the eye are as bad as a crown in the way)
            zweige = EI.some(
              ([c, br, ho]) => hypot(auge[0] - c[0], auge[1] - c[1]) < br + 1 && abs(auge[2] - c[2]) < ho + 0.8
            ),
            wert = zu * 10 + i * 0.5 + j * 0.45 + m * 0.3 + (zweige ? 2.5 : 0);
          if (!best || wert < best.wert - 1e-9) best = { az, el, r: R, zu, tgt, wert };
        }
    return best;
  }
  // ---------------------------------------------------------------- the layouts ----------------------------------------------------------------
  // turn 0: the machine's front looks to the open side, 90: to +x (the left of the one who looks in), 270: to −x
  // How arm and magazine stand to the router, in the frame of its box (gg/gg_fertigung_arm.js looks for just this). The router is open and small: the arm's column stands
  // right of the one who works at it, the magazine behind the arm at the wall. The arm comes in over the table from the right and the front; the gantry waits at the
  // back. tisch: where the finished board comes to lie (where hands lay the board in, a little table stands right of the router: 75 cm are kept for it). V42: there the lift of the arm's
  // cell stands (ORT.arm.heber of fert/fert_halle.js), from it the arm goes on. Behind the router 35 cm stay free: there its hose swings.
  const ZELLE = { arm: [-0.9, 0.5], magazin: [-1.25, -0.25], tisch: [-1.76, 0.5] };
  const AUF = {
    // (stark: what the hall needs to bear the snow and the gusts of the place – rafters in cm, braces across –, as the adviser's sums say: gbau/gb_last_hilf.js)
    // the router alone, a roof of its own over it
    fraese: {
      w: 3.6,
      d: 3.2,
      stark: { q: 1 },
      fraese: [-0.1, -0.55],
      L: [['fert-fraese', -0.1, -0.55, 0, {}]],
    },
  };
  const aufstellung = id => AUF[id] || null;
  function setze(id, P, { halle = null, da = [] } = {}) {
    const A = AUF[id];
    if (!A) return [];
    const L = [];
    if (halle) L.push({ typ: halle.typ, x: P.x, y: P.y, az: P.az, o: Object.assign({ w: A.w, d: A.d }, halle.o) });
    for (const [typ, x, y, dreh, o] of A.L) {
      if (da.includes(typ)) continue;
      const q = WPREIN.welt(P, x, y);
      L.push({ typ, x: WPREIN.r2(q[0]), y: WPREIN.r2(q[1]), az: WPREIN.n360(P.az + dreh), o: Object.assign({}, o) });
    }
    return L;
  }
  // ---------------------------------------------------------------- V42: the things at the places of the film ----------------------------------------------------------------
  const am = (typ, k, o = {}, x = {}) => {
      const [mx, my] = FMPLATZ.mitte(k);
      return { typ, o, x: mx, y: my, az: 0, ...x };
    },
    ding = (typ, x, y, az = 0, o = {}, q = {}) => ({ typ, o, x, y, az, ...q }),
    MIT = { mit: true },
    NUR = { nur: true };
  // (where a table stands beside it the middle of both is 58 cm off the laser's own; 5.7 cm: the pipe behind it)
  const laser = breit => [
      ding('fert-laser', 0.585, -0.057, 0, { breit, ablage: 'ja' }),
      ding('fert-laser', 0, -0.057, 0, { ablage: 'nein' }, NUR),
    ],
    bank = [am('fert-schleifbank', 'schleifbank')],
    tisch = [am('fert-fraestisch', 'fraestisch')],
    // V50: the routing place as its ways need it, with the bridge or without, with the third router or without
    handfraes = ['ja', 'nein'].flatMap(b =>
      ['ja', 'nein'].map(s =>
        am(
          'fert-fraesplatz',
          'fraesplatz',
          { bruecke: b, schraege: s },
          {
            wenn: w =>
              (w['planen-o'] === 'bruecke' || w['planen-u'] === 'bruecke' ? 'ja' : 'nein') === b &&
              (w.schweizer === 'platz' ? 'ja' : 'nein') === s,
          }
        )
      )
    ),
    // the table the panels are looked at on, behind him the pallet or the cart: both turn their front to him
    leimtisch = ding('ws-leimtisch', -0.35, 0, 0, { l: '1.6', zwingen: '9' }, MIT),
    packen = [ding('ws-packtisch', 0, 0)],
    // the arm with what it needs round it: the table docked, bath and laser on their castors at the edge, if it works with them
    zelle = teil => ding('fert-armplatz', ...FZELLE.TEILE[teil].slice(0, 2), 0, { teil }, { mit: true, genau: true }),
    arm = [
      ding('fert-arm', 0, -0.42),
      zelle('dock'),
      zelle('halter'),
      zelle('heber'),
      ding('fert-tauchbad', FZELLE.PARK.bad[0] + FZELLE.BY, FZELLE.PARK.bad[1], 90, { rollen: 'ja' }, { mit: true, genau: true, wenn: w => w.oelen === 'arm' }), // prettier-ignore
      ding('fert-laser', FZELLE.PARK.laser[0], FZELLE.PARK.laser[1], 90, { rollen: 'ja' }, { mit: true, genau: true, wenn: w => w.gravur === 'arm' }), // prettier-ignore
    ];
  const DING = {
    'plattenwagen:einzeln': [ding('fert-palette', 1.75, 0, 270), leimtisch],
    'plattenwagen:wagen': [ding('ws-plattenwagen', 1.8, 0, 270), leimtisch],
    'leim/film:zwingen': [
      am('fert-leimplatz', 'leim:zwingen', { art: 'zwingen' }),
      ding('ws-leimtisch', 0, 0, 0, {}, NUR),
    ],
    'leim/film': [am('fert-leimplatz', 'leim:rahmen', { art: 'rahmen' }), ding('ws-leimtisch', 0, 0, 0, {}, NUR)],
    leimgeraet: [am('fert-leimplatz', 'leim:geraet', { art: 'geraet' }), ding('ws-leimtisch', 0, 0, 0, {}, NUR)],
    // (V47: at the block where it has been glued)
    blockrund: [am('fert-leimplatz', 'leim:rahmen', { art: 'rahmen' }), ding('ws-leimtisch', 0, 0, 0, {}, NUR)],
    vnut: [am('fert-leimplatz', 'leim:rahmen', { art: 'rahmen' }), ding('ws-leimtisch', 0, 0, 0, {}, NUR)],
    // (V58: whole panels)
    streifenkleben: [am('fert-leimplatz', 'leim:rahmen', { art: 'rahmen' }), ding('ws-leimtisch', 0, 0, 0, {}, NUR)],
    rahmenpresse: [am('fert-leimplatz', 'leim:presse', { art: 'presse' }), ding('ws-presse', -0.55, 0, 0, {}, NUR)],
    leimstation: [ding('fert-leimstation', 0, 0)],
    formatsaege: [ding('ws-formatsaege', 0, 0, 0, { schlitten: '1.6' })],
    breitband: [ding('ws-breitband', 0, 0)],
    breitbandfein: [ding('ws-breitband', 0, 0)],
    fraestisch: tisch,
    fraeskante: tisch,
    handfraes,
    hobel: [ding('ws-hobelbank', -0.42, 0, 0, { l: '1.5' })],
    feile: [ding('ws-hobelbank', -0.42, 0, 0, { l: '1.5' })],
    'bank/film': bank,
    nachschleifen: bank,
    feingang: bank,
    schiene: bank,
    feld: bank,
    spruehen: [am('fert-waesserhaube', 'wasser:regal', { art: 'regal' }), ding('ws-trockenregal', 0, 0, 0, {}, NUR)],
    nebel: [am('fert-waesserhaube', 'wasser:haube', { art: 'haube' })],
    'rauch/film': [ding('fert-raeucherkiste', 0, 0)],
    grossekiste: [ding('fert-raeucherkiste', -1.53, 0, 0, { gross: 'ja' })],
    schrank: [am('fert-raeucherschrank', 'schrank')],
    leisten: [am('fert-oeltisch', 'oeltisch:spitzen', { mit: 'spitzen' })],
    oelregal: [am('fert-oeltisch', 'oeltisch:regal', { mit: 'regal' }), ding('ws-trockenregal', 1.2, 0, 0, {}, NUR)],
    tauchbad: [ding('fert-tauchbad', 0.37, 0, 0, { ablage: 'ja' }), ding('fert-wagen', -1.52, 0.72, 270, {}, MIT), ding('fert-tauchbad', 0.85, 0, 0, { ablage: 'nein' }, NUR)], // prettier-ignore
    'laser:laser': laser('nein'),
    'laser:vier': laser('ja'),
    brennstempel: [ding('ws-packtisch', 0, 0), ding('fert-laser', 0, 0, 0, {}, NUR)],
    kamera: [am('fert-kamera', 'band', { band: 'ja' }), ding('fert-kamera', 0, 0, 0, { band: 'nein' }, NUR)],
    pruefen: packen,
    'packen:hand': packen,
    'packen:platz': packen,
    'fraese/film': [ding('fert-fraese', 0, 0)],
    'fraese/filmarm': [ding('fert-fraese', 0, 0), ding('fert-magazin', ...ZELLE.magazin, 0, {}, MIT), ding('fert-arm', ...ZELLE.arm, 0, {}, MIT)], // prettier-ignore
    arm_schleif: arm,
    arm_tauch: arm,
    arm_laser: arm,
    arm_packen: arm,
    // (the carts of the film: there +y is the way they go, the things have their bar before them; the lifting table's pedal reaches out)
    'park:bretter': [ding('fert-rollwagen', 0, 0, 180)],
    'park:block': [ding('fert-hubtisch', 0, -0.112, 180)],
  };
  const dinge = (f, wege = {}) =>
    ((typeof f === 'string'
      ? DING[f]
      : DING[`${f.ort}/${f.szene}:${wege.leimen}`] || DING[`${f.ort}/${f.szene}`] || DING[`${f.szene}:${f.weg}`] || DING[f.szene]) || []).filter(e => !e.wenn || e.wenn(wege)); // prettier-ignore
  // a thing e at the place q, and the place of a thing t that is its e
  const da = (q, e) => {
      const s = sin((q.az * PI) / 180),
        c = cos((q.az * PI) / 180);
      return { x: q.x + e.x * c + e.y * s, y: q.y - e.x * s + e.y * c, az: WPREIN.n360(q.az + e.az) };
    },
    platz = (t, e) => {
      const az = WPREIN.n360(t.az - e.az),
        s = sin((az * PI) / 180),
        c = cos((az * PI) / 180);
      return { x: t.x - e.x * c - e.y * s, y: t.y + e.x * s - e.y * c, az };
    };
  // the scene a place is set up for: its first one that has a thing
  const orte = (F, wege) => {
    const M = new Map();
    for (const f of F) if (!M.has(f.ort) && dinge(f, wege).length) M.set(f.ort, f);
    return M;
  };
  function stelle(plan, F, wege = {}, D = {}) {
    const L = [],
      hin = (q, ort, e) => {
        const p = da(q, e);
        // (one arm serves the router and the cell beside it)
        if (L.some(o => o.typ === e.typ && hypot(o.x - p.x, o.y - p.y) < 0.3)) return;
        L.push({ typ: e.typ, o: Object.assign({}, e.o), x: p.x, y: p.y, az: p.az, ort });
      };
    for (const [ort, f] of orte(F, wege)) {
      const q = plan.ort[ort];
      if (!q || q.aussen) continue;
      // (what comes with a machine that is there already comes all the same: magazine and arm to one's own router)
      dinge(f, wege).forEach((e, i) => !e.nur && !D[i ? `${ort}+${i}` : ort] && hin(q, ort, e));
    }
    return L;
  }
  function suche(F, wege, L) {
    const fest = {},
      D = {},
      belegt = new Set(),
      // how well its options are those of the table
      passt = (t, e) =>
        Object.entries(e.o).reduce((n, [k, v]) => n + (String((t.o || {})[k]) === String(v) ? 1 : -1), 0);
    // what comes with a machine that stands at q
    const begleiter = (ort, E, q) => {
      for (const [i, e] of E.entries()) {
        if (!e.mit) continue;
        const p = da(q, e),
          da1 = L.filter(o => o.typ === e.typ && hypot(o.x - p.x, o.y - p.y) < 1.2 && (!e.genau || passt(o, e) > 0)),
          // (one that another place has taken is there all the same: no second one comes into it)
          t = da1.find(o => e.typ === 'fert-arm' || !belegt.has(o.key)) || da1[0];
        if (!t) continue;
        D[`${ort}+${i}`] = t.key;
        belegt.add(t.key);
      }
    };
    for (const [ort, f] of orte(F, wege)) {
      const E = dinge(f, wege),
        // V49: it is measured by the scene it has been set up for (a gluing place with the roller stands otherwise than one with clamps), whichever comes first in the film.
        K = F.flatMap(g => (g.ort === ort ? dinge(g, wege) : [])).filter(e => !e.mit),
        // … and the real one first, wherever it stands. (Beside the gluing place there is a table for the panels, beside the oiling place a rack to dry on: they stand in for them
        // only where there is nothing better. In the hall with the gable roof the glue went on that table, and a second table stood in the first.)
        echt = new Set(K.filter(e => !e.nur).map(e => e.typ));
      let best = null;
      for (const t of [...L.filter(t => echt.has(t.typ)), ...L.filter(t => !echt.has(t.typ))]) {
        if (belegt.has(t.key)) continue;
        for (const e of K) {
          if (e.typ !== t.typ) continue;
          const n = passt(t, e) - (e.nur ? 0.5 : 0);
          if (!best || (best.t === t && n > best.n)) best = { t, e, n };
        }
        if (best) break;
      }
      if (!best) {
        // (one arm serves the router and the cell beside it: that stands where the arm is)
        const t = ort === 'arm' && L.find(o => o.typ === 'fert-arm');
        if (!t) continue;
        D.arm = t.key;
        begleiter('arm', E, platz(t, K[0]));
        continue;
      }
      const q = platz(best.t, best.e);
      fest[ort] = Object.assign({ key: best.t.key }, q);
      D[ort] = best.t.key;
      belegt.add(best.t.key);
      begleiter(ort, E, q);
    }
    return { fest, dinge: D };
  }
  return { ZELLE, DING, dinge, da, platz, stelle, suche, finde, blick, aufstellung, setze, abstand, drin, AUF };
})();
if (typeof window !== 'undefined') window.FPLATZ = FPLATZ;
