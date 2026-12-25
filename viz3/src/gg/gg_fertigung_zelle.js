// ===================== V42: one arm, two heads, one place to dock – the cell in which all scenes of the arm play (GGFZELLE) =====================
// Falko, 25.12.2026, 0:17: „Beim Greifarm hat er auch auf einmal einen anderen Arm dran … Der ist ja gar nicht angebaut. Da muss ja vorher irgendwie anscheinend mal gewechselt worden sein.
// Ich werde mir ja wohl nicht 2 Greifarme holen, sondern einen mit unterschiedlichen Greifern.“
// So the cell stands there the same in every scene (gg/gg_fs_arm.js): the column with the arm, at its right hand the lift for the boards, before that the stand it puts them down on, before it
// one place to dock: a plate with two bolts. The bath, the laser, the table (rollers for the carton; for sanding a plate with suckers lies on them) stand on castors, one of them is docked, the
// others wait at the edge. A post carries the buttons and, below, the head that is not on the arm. Heads are changed by hand (a lever), devices are pushed: the steps 'greifer' and
// 'andocken' (fert/fert_st_arm.js) before a scene, if the one before has left something else (Z.schritt.vor). Where all this is: ORT.arm of fert/fert_halle.js.
//   GGFZELLE.baue(Z, id, { boards, … }) → C       once, in `bau`; draws the cell and whatever of it the ways need (Z.wege)
//     C.N             the net of what stands still, to draw more into it; C.fest([[nets, part, x, y, z, az] …]) puts all of it there, last of all
//     C.uhr(was, t) → s     the scene's own second, 0 when its own first step begins (it may be a little longer when he comes from the dock: then s begins below 0)
//     C.T             the second each of its own steps begins at, C.T.ende
//     C.fuehre({ p, r, auf, roll, kipp }, spin)     the arm with the head of this scene: p the middle between the pads (or of the paper), r the heading of the hand → the board's place for Z.hin
//     C.bahn(L)       → s => { p, r, auf, roll, kipp }     L: [[second, { p, r, auf, roll, kipp }, 'l' straight | 'b' round the column, { hoch, um, roll, kipp }] …]
//     C.vorher(was, t) → { leute, ton } | null      last in `bild`: the two steps before; else head and devices stand as they shall
//     C.druck(s, kn)  → how he stands before the buttons and presses (kn: the second it is pressed); .lampe(s, von, bis) lit between the two
//     C.tisch, .bad, .laser   the devices that are there: { G, … what moves in them }
import * as THREE from 'three';
import { FHALLE } from '../fert/fert_halle.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTATION } from '../fert/fert_station.js';
import { FWAGEN } from '../fert/fert_wagen.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { GGFKIT } from './gg_fertigung_kit.js';
export const GGFZELLE = (() => {
  const { teil, mix, clamp, glatt } = GGFKIT,
    { sin, cos, atan2, hypot, min, max, abs, PI } = Math,
    { an, um, reihe } = FNETZ,
    D2R = PI / 180,
    { ARM, MAG, BADW } = FZELLE,
    gruppe = () => new THREE.Group();
  // ---------------------------------------------------------------- where all of it is ----------------------------------------------------------------
  const O = FHALLE.ORT.arm,
    mitte = r => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2],
    Q = O.saeule,
    M = mitte(O.heber), // the middle of the boards on the lift
    AB = { x: mitte(O.ablage)[0], z: 0.64, flach: 0.12, rechen: k => 0.323 + 0.076 * k }, // the stand: flat at the back, pegs at the front
    DOCK = [0, 0.31],
    PU = [0.95, 0.66], // the post
    RAST = [-0.5, 0.66], // the lever that lets the bolts go
    WAGEN = O.wagen, // here the trolley waits (wagenOrt: where it really does), its upper rails at WAGEN_Z
    WAGEN_Z = 0.64,
    GERAET = { schleiftisch: 'tisch', rollenbahn: 'tisch', tauchbad: 'bad', laser: 'laser' },
    PARK = { tisch: [-2.49, 0.61, 90], laser: [-2.47, -0.19, 180], bad: [-2.71, -1.0, 90] },
    TI = { rollen: 0.72, sauger: 0.875, c: 0.05 }, // the table: top of its rollers, lips of the suckers, so far before its middle lies the board
    BY = 0.12, // so far before the middle of its castors the tub is
    KNOPF = [-0.055, 0.075, 1.32],
    // the arm at rest: near the lift, over nothing that moves
    RUHE = { x: -0.223, y: -0.049, z: 1.505, r: -31 },
    // … and where a head is changed; how the heads hang on the post, one between the legs of the other
    WECHSEL = { x: 0.34, y: 0.56, z: 1.25, r: 20 },
    HAKEN = {
      greifer: { x: PU[0], y: PU[1] + 0.07, z: 1.1, r: 0 },
      teller: { x: PU[0], y: PU[1] + 0.07, z: 0.86, r: 0 },
    };
  // ---------------------------------------------------------------- nets ----------------------------------------------------------------
  // nets laid together: L = [[net { pos, nor, col, idx }, x, y, z, az] …] → one
  function eins(L) {
    let n = 0,
      m = 0;
    for (const [g] of L) {
      n += g.pos.length;
      m += g.idx.length;
    }
    const R = { pos: new Float32Array(n), nor: new Float32Array(n), col: new Float32Array(n), idx: new Uint32Array(m) };
    n = m = 0;
    for (const [g, x = 0, y = 0, z = 0, az = 0] of L) {
      const c = cos(az * D2R),
        s = sin(az * D2R),
        { pos: p, nor: q } = g,
        a = n / 3;
      // (three's frame: x, up, −y)
      for (let i = 0; i < p.length; i += 3) {
        R.pos[n + i] = p[i] * c - p[i + 2] * s + x;
        R.pos[n + i + 1] = p[i + 1] + z;
        R.pos[n + i + 2] = p[i] * s + p[i + 2] * c - y;
        R.nor[n + i] = q[i] * c - q[i + 2] * s;
        R.nor[n + i + 1] = q[i + 1];
        R.nor[n + i + 2] = q[i] * s + q[i + 2] * c;
      }
      R.col.set(g.col, n);
      for (let i = 0; i < g.idx.length; i++) R.idx[m + i] = g.idx[i] + a;
      n += p.length;
      m += g.idx.length;
    }
    return R;
  }
  const sammle = (R, k, e) => (R[k] || (R[k] = [])).push(e),
    fertig = R => Object.fromEntries(Object.entries(R).map(([k, L]) => [k, eins(L)])),
    // rubber and wood of what moves shine like lacquer: one net less for each part
    glanz = s => (s === 'matt' || s === 'licht' ? 'lack' : s);
  function einig(N, ja = () => true) {
    const R = {};
    for (const [k, g] of Object.entries(N)) if (ja(k.split(':')[0])) sammle(R, k.replace(':matt', ':lack'), [g]);
    return fertig(R);
  }
  // several nets in one for each surface: L = [[nets, part, x, y, z, az] …]
  function zusammen(L, wie = glanz) {
    const R = {};
    for (const [N, t, x, y, z, az] of L) for (const [k, g] of Object.entries(N)) if (k.startsWith(t + ':')) sammle(R, 'fest:' + wie(k.split(':')[1]), [g, x, y, z, az]); // prettier-ignore
    return fertig(R);
  }
  // a place in the frame of an object (z up), seen from the scene
  const _v = new THREE.Vector3(),
    _w = new THREE.Matrix4();
  const ortVon = (Z, o, x, y, z) => {
    o.updateWorldMatrix(true, false);
    Z.G.worldToLocal(_v.set(x, z, -y).applyMatrix4(o.matrixWorld));
    return [_v.x, -_v.z, _v.y];
  };
  const wegVon = (Z, o, x, y, z) => {
    o.updateWorldMatrix(true, false);
    _v.set(x, z, -y).transformDirection(o.matrixWorld).transformDirection(_w.copy(Z.G.matrixWorld).invert());
    return [_v.x, -_v.z, _v.y];
  };
  // through places at their times: K = [[second, …] …], standing still at the end, and at the beginning, too, if it is said (ruht)
  function kurve(t, K, ruht) {
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const p = K[i],
      q = K[i + 1],
      d = q[0] - p[0],
      u = clamp((t - p[0]) / d, 0, 1),
      weg = (a, b, k) => (b[k] - a[k]) / (b[0] - a[0]);
    return p.slice(1).map((_, j) => {
      const k = j + 1,
        m = i ? weg(K[i - 1], q, k) : ruht ? 0 : weg(p, q, k),
        n = K[i + 2] ? weg(p, K[i + 2], k) : 0,
        v = 1 - u;
      return p[k] * v * v * (1 + 2 * u) + m * d * u * v * v + q[k] * u * u * (3 - 2 * u) - n * d * u * u * v;
    });
  }
  // ---------------------------------------------------------------- the way of the hand ----------------------------------------------------------------
  // speed that swells and fades: a third of the time up, a third down
  const lauf = (u, a = 0.34) => {
    u = clamp(u, 0, 1);
    const f = q => a * (q * q * q - (q * q * q * q) / 2);
    return (u < a ? f(u / a) : u > 1 - a ? 1 - a - f((1 - u) / a) : a / 2 + u - a) / (1 - a);
  };
  // one round way from a to b about the column: k (0 … 1) of its length → between them
  function bogen(a, b, { hoch: h0 = 1.24, um = 0, rund = 0.2, ein = 0.12 }) {
    const pol = p => [atan2(p[1] - Q[1], p[0] - Q[0]), hypot(p[0] - Q[0], p[1] - Q[1])],
      [f0, r0] = pol(a.p),
      [f1, r1] = pol(b.p),
      hoch = max(h0, a.p[2], b.p[2]);
    let df = f1 - f0;
    df -= 2 * PI * Math.round(df / (2 * PI));
    if (um && df * um < 0) df += um * 2 * PI;
    const tief = min(ein * min(1, abs(df)), max(0, (r0 + r1) / 2 - 0.5)), // on its way it draws the board in
      S = max(1e-4, hypot(abs(df) * ((r0 + r1) / 2 - tief * 0.6), r1 - r0)),
      va = max(0, min(hoch - a.p[2], rund)),
      vb = max(0, min(hoch - b.p[2], rund)),
      ha = min(S / 2, max(va, 0.03)),
      hb = min(S / 2, max(vb, 0.03)),
      // the hand's heading against the way out from the column (degrees), the short way
      nah = w => w - 360 * Math.round(w / 360),
      d0 = nah(a.r - (90 - f0 / D2R)),
      d1 = nah(b.r - (90 - f1 / D2R)),
      e = (p, q) => (PI / 2) * hypot(p, q) * Math.SQRT1_2,
      L = [hoch - a.p[2] - va, e(ha, va), S - ha - hb, e(hb, vb), hoch - b.p[2] - vb].map(v => max(0, v)),
      G = L.reduce((p, q) => p + q, 0);
    return k => {
      let l = clamp(k, 0, 1) * G,
        i = 0;
      while (i < 4 && l > L[i]) l -= L[i++];
      const t = L[i] ? min(1, l / L[i]) : 1,
        w = (t * PI) / 2;
      const [σ, z] =
        i === 0
          ? [0, a.p[2] + l]
          : i === 1
            ? [ha * (1 - cos(w)), hoch - va + va * sin(w)]
            : i === 2
              ? [ha + l, hoch]
              : i === 3
                ? [S - hb + hb * sin(w), hoch - vb + vb * cos(w)]
                : [S, hoch - vb - l];
      const q = clamp(σ / S, 0, 1),
        f = f0 + df * q,
        r = mix(r0, r1, q) - tief * sin(PI * q) ** 2;
      return { p: [Q[0] + r * cos(f), Q[1] + r * sin(f), z], r: 90 - f / D2R + mix(d0, d1, glatt(q)), q };
    };
  }
  function bahn(L, H) {
    const W = L.map((e, i) => (i && e[2] === 'b' ? bogen(L[i - 1][1], e[1], e[3] || {}) : null));
    return s => {
      let i = 1;
      while (i < L.length - 1 && s > L[i][0]) i++;
      const [t0, a] = L[i - 1],
        [t1, b, art, x] = L[i],
        u = clamp((s - t0) / max(1e-6, t1 - t0), 0, 1),
        k = art === 'b' ? lauf(u) : glatt(u),
        o = W[i] ? W[i](k) : { p: a.p.map((v, j) => mix(v, b.p[j], k)), r: mix(a.r, b.r, k), q: k },
        ka = a.kipp || 0,
        kb = b.kipp || 0,
        im = w => (w ? glatt((o.q - w[0]) / (w[1] - w[0])) : o.q);
      o.auf = mix(a.auf || 0, b.auf || 0, o.q);
      o.roll = mix(a.roll || 0, b.roll || 0, im(x && x.roll));
      o.kipp = mix(ka, kb, im(x && x.kipp));
      if (ka !== kb) {
        // a head that tilts: its axle goes straight on, the paper follows
        const vor = w => sin(w * D2R) * H,
          ab = w => cos(w * D2R) * H,
          f = vor(o.kipp) - mix(vor(ka), vor(kb), o.q);
        o.p[0] += f * sin(o.r * D2R);
        o.p[1] += f * cos(o.r * D2R);
        o.p[2] -= ab(o.kipp) - mix(ab(ka), ab(kb), o.q);
      }
      return o;
    };
  }
  // ---------------------------------------------------------------- the arm and its heads ----------------------------------------------------------------
  // a turn and a shift of FNETZ (z up) into an object
  const _x = new THREE.Vector3(),
    _y = new THREE.Vector3(),
    _z = new THREE.Vector3();
  const SPANN = 0.012; // so far the legs of the yoke are open at rest, and when it hangs there
  const setze = (g, M) => {
    _x.set(M[0], M[6], -M[3]);
    _y.set(M[2], M[8], -M[5]);
    _z.set(-M[1], -M[7], M[4]);
    g.matrix.makeBasis(_x, _y, _z).setPosition(M[9], M[11], -M[10]);
    g.matrixWorldNeedsUpdate = true;
  };
  const punkt = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z + M[9], M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]], // prettier-ignore
    richtung = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z], // prettier-ignore
    // a flange at x, y, z that looks to r
    lage = o => reihe(an(o.x, o.y, o.z), um.z((90 - o.r) * D2R));
  // parts that are placed by a matrix each
  function glieder(Z, N, namen) {
    const T = {};
    for (const t of namen) {
      const g = Z.netz(N, t);
      if (!g.children.length) continue;
      T[t] = Z.dazu(g);
      g.matrixAutoUpdate = false;
    }
    return T;
  }
  // the sander: a fork, in it a spindle with a hood round its disc (it turns: part 'teller', zero in the axle about which the spindle tilts). KOPF: from there to the paper
  const KOPF = 0.14,
    TELLER = 0.075;
  function schleifkopf() {
    const N = FNETZ.neu(),
      G = ARM.greif,
      R = KOPF;
    N.teil('greif').stoff('metall');
    N.zyl('x', [0, 0, 0], 0.036, 0.0135, 0.026, '#c3c7c9', { seg: 22 });
    N.quader(0.02, G - 0.075, -0.024, 0.024, -0.019, 0.019, '#9aa0a4', { f: 0.003 });
    N.quader(G - 0.075, G - 0.063, -0.063, 0.063, -0.024, 0.024, '#c3c7c9', { f: 0.002 });
    for (const s of [-1, 1]) N.quader(G - 0.064, G + 0.022, min(s * 0.051, s * 0.063), max(s * 0.051, s * 0.063), -0.024, 0.024, '#c3c7c9', { f: 0.002 }); // prettier-ignore
    N.stoff('lack');
    N.zyl('y', [G, 0, 0], 0.027, 0.063, 0.108, '#2b2f32', { seg: 18, f: 0.004 });
    N.teil('balken');
    N.zyl('y', [G, 0, 0], 0.014, -0.051, 0.051, '#8f9599', { seg: 14 });
    N.dreh('z', [G, 0, 0], [[0, 0.048], [0.034, 0.048], [0.041, 0.041], [0.041, -0.07], [0.03, -0.078], [0.03, -R + 0.045]], '#d6dadb', { seg: 26 }); // prettier-ignore
    N.dreh('z', [G, 0, 0], [[0.0405, 0.03], [0.0418, 0.03], [0.0418, 0.022], [0.0405, 0.022]], '#4f8791', { seg: 26 }); // prettier-ignore
    N.dreh('z', [G, 0, 0], [[0.03, -R + 0.05], [0.05, -R + 0.046], [0.079, -R + 0.03], [0.081, -R + 0.014], [0.0785, -R + 0.014]], '#3d4348', { seg: 30 }); // prettier-ignore
    // where the dust leaves the hood: a bend upwards beside the spindle
    N.rohr([[G - 0.05, -0.03, -R + 0.036], [G - 0.078, -0.036, -R + 0.05], [G - 0.088, -0.04, -R + 0.08], [G - 0.088, -0.044, -R + 0.105]], 0.019, '#2b2f32', { seg: 12 }); // prettier-ignore
    N.teil('teller');
    N.zyl('z', [0, 0, 0], TELLER, -R, -R + 0.002, '#b98a55', { seg: 36, f: 0 });
    N.zyl('z', [0, 0, 0], TELLER - 0.001, -R + 0.002, -R + 0.013, '#2c3134', { seg: 36, f: 0.002 });
    for (let i = 0; i < 6; i++) N.mit(um.z((i * PI) / 3), () => N.quader(TELLER - 0.003, TELLER + 0.0006, -0.006, 0.006, -R + 0.004, -R + 0.011, '#c9a13a', { f: 0 })); // prettier-ignore
    return einig(N.fertig());
  }
  // a head: its parts under the matrix of the flange. H: from the axle of the beam to where it works; setz(M, auf, kipp, spin): there it is now. lebt: false – it only hangs there and is
  // carried, all of it one stiff piece
  function kopf(Z, name, yoke, lebt) {
    const G = ARM.greif;
    if (name === 'greifer') {
      const N = lebt ? yoke : zusammen([[yoke, 'greif'], [yoke, 'vorn', 0, SPANN], [yoke, 'hinten', 0, -SPANN]]), // prettier-ignore
        T = glieder(Z, N, lebt ? ['greif', 'vorn', 'hinten'] : ['fest']);
      return {
        T,
        H: ARM.buegel,
        // (his right hand, his left one on the beam: from before the head, that is to +y and −y of it)
        r: [G, 0.165, 0],
        l: [G, -0.165, 0],
        dick: 0.021,
        setz(M, auf = 0) {
          this.M = M;
          if (!lebt) return setze(T.fest, M);
          setze(T.greif, M);
          setze(T.vorn, reihe(M, an(0, auf, 0)));
          setze(T.hinten, reihe(M, an(0, -auf, 0)));
        },
      };
    }
    const N = schleifkopf(),
      T = glieder(Z, lebt ? N : zusammen([[N, 'greif'], [N, 'balken'], [N, 'teller', G]]), lebt ? ['greif', 'balken', 'teller'] : ['fest']); // prettier-ignore
    return {
      T,
      H: KOPF,
      r: [G, 0.088, 0],
      l: [G - 0.012, -0.066, -0.004],
      dick: 0.027,
      setz(M, auf, k = 0, spin = 0) {
        const B = lebt ? reihe(M, an(G, 0, 0), um.y(-k), an(-G, 0, 0)) : M;
        this.M = M;
        this.B = B;
        if (!lebt) return setze(T.fest, M);
        setze(T.greif, M);
        setze(T.balken, B);
        setze(T.teller, reihe(B, an(G, 0, 0), um.z(spin)));
      },
    };
  }
  // a hose of n short rings along a smooth line through a few points (set anew in every picture, nothing is built)
  function schlauch(Z, n, r) {
    const N = Z.neu();
    N.teil('s').stoff('lack');
    N.dreh('z', [0, 0, 0], [[r * 0.9, -0.5], [r * 1.06, -0.2], [r * 1.06, 0.2], [r * 0.9, 0.5]], '#4b5257', { seg: 10 }); // prettier-ignore
    const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 's'), n),
      a = new THREE.Vector3(),
      b = a.clone(),
      c = a.clone(),
      q = new THREE.Quaternion(),
      hoch = new THREE.Vector3(0, 1, 0),
      s = a.clone(),
      C = new THREE.CatmullRomCurve3([], false, 'centripetal');
    Z.dazu(V.G);
    V.zahl(n);
    return P => {
      while (C.points.length < P.length) C.points.push(new THREE.Vector3());
      C.points.length = P.length;
      P.forEach((p, i) => GGFKIT.ort(p[0], p[1], p[2], C.points[i]));
      C.getPoint(0, a);
      for (let i = 0; i < n; i++) {
        C.getPoint((i + 1) / n, b);
        const l = c.subVectors(b, a).length() || 1e-4;
        V.setz(i, s.addVectors(a, b).multiplyScalar(0.5), q.setFromUnitVectors(hoch, c.multiplyScalar(1 / l)), a.set(1, l * 1.12, 1)); // prettier-ignore
        a.copy(b);
      }
    };
  }
  // ---------------------------------------------------------------- what stands there ----------------------------------------------------------------
  // the yellow line on the floor: P = [[x, y] …]
  function linie(N, P, b = 0.06) {
    N.stoff('lack');
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, y0] = P[i],
        [x1, y1] = P[i + 1];
      N.quader(min(x0, x1) - b / 2, max(x0, x1) + b / 2, min(y0, y1) - b / 2, max(y0, y1) + b / 2, 0, 0.003, '#e2b21c', { f: 0 }); // prettier-ignore
    }
  }
  const DUNKEL = '#33383c',
    BLECH = '#5b6368',
    BIRKE = '#c39a68';
  // the post: a small screen, a green button at the right of who stands before it, a red one at his left; below two forks for the heads. staub: a vacuum beside it, a boom for its hose
  const SAUGER = [1.22, 0.72],
    GALGEN = [1.13, 0.52, 1.78];
  function saeule(N, staub) {
    const [x, y] = PU,
      q = (x0, x1, y0, y1, z0, z1, c, o) => N.quader(x + x0, x + x1, y + y0, y + y1, z0, z1, c, o);
    N.stoff('lack');
    q(-0.14, 0.14, -0.13, 0.13, 0, 0.012, DUNKEL, { f: 0.002 });
    q(-0.03, 0.03, -0.03, 0.03, 0.012, 1.26, DUNKEL, { f: 0.003 });
    q(-0.12, 0.12, -0.05, 0.05, 1.24, 1.51, '#d6dadb', { f: 0.008 });
    q(-0.1, 0.1, 0.05, 0.053, 1.37, 1.49, '#15181a', { f: 0 });
    N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.022, y + 0.05, y + 0.054, '#d8a816', { seg: 18 });
    N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.0155, y + 0.054, y + 0.078, '#b3261e', { seg: 18, f: 0.004 });
    N.zyl('y', [x + KNOPF[0], 0, KNOPF[2]], 0.019, y + 0.05, y + 0.056, '#2b2f32', { seg: 18 });
    // a fork each: the neck of the head lies in it, its plate behind it
    for (const k in HAKEN) {
      const z = HAKEN[k].z;
      q(-0.012, 0.012, 0.028, 0.106, z - 0.062, z - 0.04, BLECH, { f: 0.002 });
      q(-0.045, 0.045, 0.1, 0.106, z - 0.062, z - 0.0195, BLECH, { f: 0.001 });
      for (const s of [-1, 1]) q(min(s * 0.0255, s * 0.045), max(s * 0.0255, s * 0.045), 0.1, 0.106, z - 0.03, z + 0.024, BLECH, { f: 0.001 }); // prettier-ignore
    }
    if (!staub) return;
    const [u, v] = SAUGER,
      s = (x0, x1, y0, y1, z0, z1, c, o) => N.quader(u + x0, u + x1, v + y0, v + y1, z0, z1, c, o);
    s(-0.16, 0.16, -0.19, 0.19, 0.07, 0.36, '#3d4348', { f: 0.012 });
    s(-0.15, 0.15, -0.18, 0.18, 0.36, 0.5, '#c9ccca', { f: 0.02 });
    s(-0.09, 0.09, 0.1795, 0.184, 0.39, 0.46, '#23272a', { f: 0 });
    N.zyl('z', [u, v - 0.08, 0], 0.032, 0.5, 0.52, '#23272a', { seg: 16 });
    N.stoff('matt');
    for (const a of [-0.13, 0.13]) for (const b of [-0.15, 0.15]) N.zyl('x', [0, v + b, 0.045], 0.045, u + a - 0.014, u + a + 0.014, '#23272a', { seg: 16, f: 0.004 }); // prettier-ignore
    N.stoff('metall');
    N.rohr([[x + 0.012, y - 0.04, 0.9], [x + 0.012, y - 0.06, 1.3], [x + 0.03, y - 0.07, 1.62], [x + 0.09, y - 0.1, 1.76], [GALGEN[0], GALGEN[1], 1.8]], 0.009, '#b9bfc2', { seg: 8 }); // prettier-ignore
  }
  // its lamp and its screen, dark or (over them) lit; the button
  function schirm(N, an) {
    const e = an ? 0.0008 : 0,
      [c, b] = an ? ['#39d06a', '#2f7d5a'] : ['#6b5310', '#3a3f42'];
    N.stoff('lack');
    N.zyl('z', [0, 0, 0], 0.022 + e, 1.512, 1.58 + e, c, { seg: 18, f: 0.006 });
    N.quader(-0.09, 0.09, 0.0525, 0.055 + e, 1.38, 1.48, b, { f: 0 });
    for (let i = 0; i < 3; i++) N.quader(-0.075, 0.03 + 0.03 * (i % 2), 0.055, 0.057 + e, 1.455 - i * 0.026, 1.463 - i * 0.026, '#dfe8ea', { f: 0 }); // prettier-ignore
  }
  function lampe(N) {
    N.teil('an');
    schirm(N, true);
    N.teil('knopf');
    N.zyl('y', [KNOPF[0], 0, KNOPF[2]], 0.0145, 0.054, 0.068, '#2f9e57', { seg: 18, f: 0.003 });
  }
  // where a device is docked: a plate with two rails for its castors, two bolts that come up into the bar under it, a post with the lever for both
  const BOLZEN = [0.2, 0.64];
  function platz(N) {
    const [u, v] = RAST;
    N.stoff('metall');
    N.quader(-0.42, 0.42, -0.05, 0.72, 0, 0.005, '#8f9599', { f: 0 });
    N.stoff('lack');
    for (const s of [-1, 1]) {
      N.quader(min(s * 0.352, s * 0.37), max(s * 0.352, s * 0.37), -0.04, 0.6, 0.005, 0.032, '#d8a816', { f: 0.003 });
      N.zyl('z', [s * BOLZEN[0], BOLZEN[1], 0], 0.02, 0.005, 0.1, DUNKEL, { seg: 14, f: 0.002 });
    }
    N.quader(-0.36, 0.36, -0.045, -0.03, 0.005, 0.05, '#d8a816', { f: 0.003 });
    N.quader(u, 0.21, 0.694, 0.708, 0.006, 0.018, BLECH, { f: 0 });
    N.quader(u - 0.05, u + 0.05, v - 0.05, v + 0.05, 0, 0.01, DUNKEL, { f: 0.002 });
    N.quader(u - 0.018, u + 0.018, v - 0.018, v + 0.018, 0.01, 0.84, DUNKEL, { f: 0.003 });
    N.stoff('metall');
    N.zyl('x', [0, v, 0.835], 0.012, u - 0.026, u + 0.026, '#c3c7c9', { seg: 14 });
  }
  // the stand: two rails of beech, flat at the back, at the front pegs between which boards stand on edge; so narrow that a device gets past
  function ablage(N) {
    const { x, z } = AB,
      c = '#2f5f63';
    N.stoff('lack');
    for (const y of [-0.02, 0.6]) {
      for (const s of [-1, 1]) N.quader(x + s * 0.11 - 0.015, x + s * 0.11 + 0.015, y - 0.015, y + 0.015, 0.012, z - 0.034, c); // prettier-ignore
      N.quader(x - 0.14, x + 0.14, y - 0.015, y + 0.015, 0, 0.012, c, { f: 0.002 });
      N.quader(x - 0.095, x + 0.095, y - 0.012, y + 0.012, z - 0.058, z - 0.034, c);
    }
    N.quader(x - 0.012, x + 0.012, -0.005, 0.585, 0.2, 0.224, c);
    N.stoff('metall');
    // (what still drips falls on a sheet)
    N.quader(x - 0.14, x + 0.14, 0.26, 0.61, z - 0.09, z - 0.087, '#b9bfc2', { f: 0 });
    for (const y of [0.26, 0.61]) N.quader(x - 0.14, x + 0.14, y - 0.001, y + 0.001, z - 0.09, z - 0.07, '#b9bfc2', { f: 0 }); // prettier-ignore
    N.stoff('matt');
    for (const s of [-1, 1]) {
      N.quader(x + s * 0.11 - 0.015, x + s * 0.11 + 0.015, -0.035, 0.615, z - 0.034, z, '#c9a877', { f: 0.001 });
      N.quader(x + s * 0.11 - 0.014, x + s * 0.11 + 0.014, -0.03, 0.27, z, z + 0.0015, '#33463f', { f: 0 });
      for (let k = 0; k < 5; k++) N.zyl('z', [x + s * 0.11, 0.285 + 0.076 * k, 0], 0.006, z - 0.002, z + 0.13, '#d8bd8f', { seg: 8 }); // prettier-ignore
    }
  }
  // ---------------------------------------------------------------- the devices on castors ----------------------------------------------------------------
  // each in a frame of its own: x across, +y to him, its zero at DOCK when it is docked. Under its front all have the same bar for the bolts
  function rolle(N, x, y, r = 0.04) {
    N.stoff('metall');
    N.quader(x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0.088, 0.096, '#8f9599');
    for (const s of [-1, 1]) N.quader(x + s * 0.015, x + s * 0.0185, y - 0.012, y + 0.02, r * 0.7, 0.09, '#8f9599', { f: 0 }); // prettier-ignore
    N.stoff('matt');
    N.zyl('x', [0, y + 0.006, r], r, x - 0.012, x + 0.012, '#2b2d2f', { seg: 18, f: 0.004 });
  }
  function riegel(N, b = 0.28) {
    N.stoff('lack');
    N.quader(-b, b, 0.312, 0.348, 0.116, 0.14, '#8f9599', { f: 0.002 });
    for (const s of [-1, 1]) N.zyl('z', [s * BOLZEN[0], BOLZEN[1] - DOCK[1], 0], 0.019, 0.108, 0.148, '#c3c7c9', { seg: 14, f: 0.002 }); // prettier-ignore
  }
  // rollers between two cheeks, a stop at the arm's end; under them a shelf for paper, open to him, runners for the plate with the suckers, a pump
  function tisch(N, pumpe) {
    for (const x of [-0.285, 0.285])
      for (const y of [-0.33, 0.33]) {
        rolle(N, x, y);
        N.stoff('lack').quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.096, 0.66, DUNKEL, { f: 0.002 });
      }
    for (const y of [-0.33, 0.33]) N.quader(-0.267, 0.267, y - 0.014, y + 0.014, 0.2, 0.228, DUNKEL);
    for (const x of [-0.285, 0.285]) N.quader(x - 0.014, x + 0.014, -0.312, 0.312, 0.2, 0.228, DUNKEL);
    for (const s of [-1, 1]) {
      N.quader(min(s * 0.296, s * 0.32), max(s * 0.296, s * 0.32), -0.37, 0.37, 0.65, TI.rollen + 0.01, BLECH, { f: 0.002 }); // prettier-ignore
      N.quader(min(s * 0.252, s * 0.268), max(s * 0.252, s * 0.268), -0.3, 0.3, 0.44, 0.452, BLECH, { f: 0 });
    }
    N.quader(-0.32, 0.32, -0.37, -0.355, 0.66, 0.79, BLECH, { f: 0.002 });
    N.quader(-0.3, 0.3, 0.352, 0.37, 0.635, 0.7, BLECH, { f: 0.003 });
    N.stoff('metall');
    for (let i = 0; i < 9; i++) N.zyl('x', [0, -0.32 + i * 0.08, TI.rollen - 0.02], 0.02, -0.296, 0.296, '#c3c7c9', { seg: 12 }); // prettier-ignore
    N.stoff('matt');
    N.quader(-0.267, 0.267, -0.3, 0.345, 0.61, 0.62, BIRKE, { f: 0 });
    N.quader(-0.27, 0.27, -0.315, 0.315, 0.228, 0.242, BIRKE);
    if (pumpe) {
      N.stoff('lack');
      N.quader(-0.2, 0.04, -0.14, 0.08, 0.242, 0.4, '#2f5f63', { f: 0.01 });
      N.zyl('x', [0, -0.03, 0.33], 0.055, 0.04, 0.15, BLECH, { seg: 18, f: 0.004 });
      N.rohr([[0.1, 0.02, 0.35], [0.16, 0.16, 0.34], [0.24, 0.27, 0.45], [0.252, 0.29, 0.6], [0.252, 0.29, 0.7]], 0.007, '#3f7d86', { seg: 8 }); // prettier-ignore
    }
    riegel(N);
  }
  // the plate that is laid on the rollers for sanding: four suckers on their posts for boards of l × b, a rail with the valve. Zero: under its middle; lips at 0.153
  const PLATTE = { oben: [0, TI.c, TI.sauger - 0.153], unten: [0, 0, 0.452], ventil: [0.2, 0.245, 0.068] };
  function platte(N, l, b) {
    const t = 0.028,
      zS = 0.153,
      [vx, vy] = PLATTE.ventil;
    N.stoff('lack');
    N.quader(-0.25, 0.25, -0.23, 0.275, 0, t, '#aeb3b6', { f: 0.003 });
    const [sx, sy] = [l * 0.24, b * 0.2];
    for (const x of [-sx, sx])
      for (const y of [-sy, sy]) {
        N.stoff('metall');
        N.zyl('z', [x, y, 0], 0.03, t, t + 0.012, '#9aa0a4', { seg: 18 });
        N.zyl('z', [x, y, 0], 0.011, t + 0.012, zS - 0.024, '#c3c7c9', { seg: 12 });
        N.stoff('matt');
        N.dreh(
          'z',
          [x, y, 0],
          [
            [0.014, zS - 0.026],
            [0.02, zS - 0.014],
            [0.032, zS],
            [0, zS],
          ],
          '#b0452c',
          { seg: 20 }
        );
        N.rohr([[x, y, t + 0.03], [x * 0.9, y + 0.03, t + 0.02], [x * 0.5, 0.1, t + 0.008], [0.05, 0.2, t + 0.008], [vx - 0.05, vy, t + 0.02]], 0.0045, '#3f7d86', { seg: 6 }); // prettier-ignore
      }
    N.stoff('lack');
    N.quader(vx - 0.05, vx + 0.045, vy - 0.025, vy + 0.025, t, t + 0.04, '#9aa0a4', { f: 0.003 });
  }
  // the devices the ways need, each a group; what moves in the one that plays (id) is a part of its own, in the others all is one
  const BAUT = {
    tisch(Z, G, lebt, { schleift, B }) {
      const N = Z.neu();
      N.teil('fest');
      tisch(N, schleift);
      G.add(Z.netz(zusammen([[N.fertig(), 'fest']])));
      const T = { G };
      if (schleift) {
        const P = Z.neu(),
          H = (T.hebel = lebt ? gruppe() : null);
        P.teil('fest');
        platte(P, B.l / 1000, B.b / 1000);
        // the valve's lever: its zero on the block, along it when it is shut
        P.teil(lebt ? 'hebel' : 'fest').stoff('lack');
        const [x, y, z] = lebt ? [0, 0, 0] : PLATTE.ventil;
        P.zyl('z', [x, y, 0], 0.012, z, z + 0.016, '#c3c7c9', { seg: 14 });
        // (nobody works: it points to him)
        if (lebt) P.quader(-0.07, 0.008, -0.007, 0.007, 0.012, 0.022, '#b3261e', { f: 0.002 });
        else P.quader(x - 0.007, x + 0.007, y - 0.008, y + 0.07, z + 0.012, z + 0.022, '#b3261e', { f: 0.002 });
        const F = P.fertig();
        T.platte = gruppe();
        T.platte.add(Z.netz(zusammen([[F, 'fest']])));
        if (H) {
          H.add(Z.netz(F, 'hebel'));
          T.platte.add(Z.hin(H, ...PLATTE.ventil));
        }
        G.add(T.platte);
        T.liegt = oben => Z.hin(T.platte, ...(oben ? PLATTE.oben : PLATTE.unten), 0);
      }
      return T;
    },
    bad(Z, G, lebt) {
      const R = FZELLE.tauchwagen(),
        N = Z.neu(),
        [hx, hz] = BADW.scharnier;
      N.teil('fest');
      riegel(N);
      if (!lebt) {
        G.add(Z.netz(zusammen([[R, 'fest', 0, BY], [R, 'deckel', hx, BY, hz], [N.fertig(), 'fest']]))); // prettier-ignore
        return { G };
      }
      G.add(
        Z.netz(
          zusammen([
            [R, 'fest', 0, BY],
            [N.fertig(), 'fest'],
          ])
        )
      );
      const oel = Z.netz(R, 'oel'),
        deckel = Z.netz(einig(R, t => t === 'deckel'), 'deckel'); // prettier-ignore
      G.add(Z.hin(oel, 0, BY, BADW.boden + 0.002), Z.hin(deckel, hx, BY, hz));
      return { G, oel, deckel, auf: w => Z.hin(deckel, hx, BY, hz, 0, 0, -w) };
    },
    // (its front looks to the lift, its lid opens to the other side: so arm and man both get at it)
    laser(Z, G, lebt) {
      const R = FZELLE.laser({ teile: true, rollen: true }),
        N = Z.neu(),
        E = Z.neu(),
        [xs, ys] = [0.37, -0.296];
      E.teil('fest');
      riegel(E, 0.3);
      // the motor that lifts the lid, at the hinge
      N.teil('fest').stoff('lack');
      N.zyl('x', [0, ys, 1.02], 0.032, xs + 0.004, xs + 0.03, '#2b2f32', { seg: 18, f: 0.004 });
      N.quader(xs - 0.006, xs + 0.026, ys - 0.03, ys + 0.03, 0.93, 1.01, '#2b2f32', { f: 0.003 });
      const steht = [[E.fertig(), 'fest'], [N.fertig(), 'fest', 0, 0, 0, 270], [R, 'fest', 0, 0, 0, 270]]; // prettier-ignore
      const L = Z.hin(gruppe(), 0, 0, 0, 270);
      G.add(L);
      if (!lebt) {
        G.add(Z.netz(zusammen([...steht, [R, 'deckel', 0.296, 0, 1.02, 270], [R, 'bruecke', 0, 0.331, 0, 270], [R, 'kopf', 0.2, 0.3, 0, 270]]))); // prettier-ignore
        return { G };
      }
      G.add(Z.netz(zusammen(steht)));
      const T = { G, L },
        Lm = einig(R, t => t !== 'fest');
      for (const t of ['deckel', 'bruecke', 'kopf', 'strahl']) L.add((T[t] = Z.netz(Lm, t)));
      Z.hin(T.deckel, 0, ys, 1.02);
      T.auf = w => Z.hin(T.deckel, 0, ys, 1.02, 0, w);
      return T;
    },
  };
  // ---------------------------------------------------------------- the lift ----------------------------------------------------------------
  // with n boards of one state; three of them he still brings (they lie on the trolley, or are in his hands) → { V, pack, mitte(how far it is under its place), stelle(so far, [x, y, z, az] of
  // the three | none, how many have gone) }
  const HEBT = 7; // (so many, in every scene: then the lift stands as high)
  function heber(Z, zu, n = HEBT) {
    const [l, b, h] = [Z.B.l / 1000, Z.B.b / 1000, Z.B.h / 1000],
      je = h + 0.0007,
      N = FZELLE.magazin({ n: 0, halb: true, l, b, h }),
      x0 = M[0] - MAG.x[0],
      V = zu ? Z.bretter(n, zu) : null,
      lift = Z.dazu(Z.netz(einig(N, t => t === 'heber'), 'heber'), x0, M[1], 0), // prettier-ignore
      pack = Z.dazu(gruppe()),
      platz = (i, tief) => MAG.oben - h / 2 - (HEBT - 1 - i) * je - tief;
    if (V) Z.dazu(V.G);
    return {
      net: [N, 'fest', x0, M[1]],
      V,
      pack,
      je,
      oben: MAG.oben - h / 2,
      mitte: tief => platz(HEBT - 2, tief),
      stelle(tief, hand, weg = 0) {
        Z.hin(lift, x0, M[1], platz(0, tief) - h / 2 + 0.012);
        if (!V) return;
        V.zahl(n - weg);
        for (let i = 0; i < n - weg; i++)
          if (hand && i >= n - 3) V.setz(i, hand[0], hand[1], hand[2] + (i - n + 2) * je, hand[3]);
          else V.setz(i, ...M, platz(i, tief), 0);
        if (hand) Z.hin(pack, ...hand);
      },
    };
  }
  const TIEF = 0.045; // so far under its place the lift waits for them
  // ---------------------------------------------------------------- the trolley ----------------------------------------------------------------
  // The film brings it, to where the ground plan finds a place for it: that may be some steps farther along the way than ORT.arm says. → [x, y] in the frame of the scene
  function wagenOrt(Z) {
    const S = Z.r && Z.r.W && Z.r.W.S, // (the story, as gg/gg_fertigung_wagen.js has it)
      e = S && S.halle && S.halle.plan.ort.arm;
    if (!e) return WAGEN;
    const [s, c] = [sin(e.az * D2R), cos(e.az * D2R)],
      [x, y] = [e.wagen[0] - e.x, e.wagen[1] - e.y];
    return [x * c - y * s, x * s + y * c];
  }
  // ---------------------------------------------------------------- all of it ----------------------------------------------------------------
  const DRUECKT = { art: 'spitz', f: [0, -1, -0.1] },
    SEITEN = [['l', 1], ['r', -1]]; // prettier-ignore
  function baue(Z, id, { boards = null } = {}) {
    const D = FSTATION.L.find(q => q.id === id),
      { B, wege: W } = Z,
      braucht = {
        tisch: W.schleifen === 'arm' || W.fein === 'arm' || W.verpacken === 'arm',
        bad: W.oelen === 'arm',
        laser: W.gravur === 'arm',
      },
      schleift = W.schleifen === 'arm' || W.fein === 'arm' || D.kopf === 'teller',
      greift = braucht.bad || braucht.laser || W.verpacken === 'arm' || W.wenden === 'arm' || D.kopf === 'greifer',
      weg = W[D.von.find(k => W[k])] || D.wege[0],
      eigen = GERAET[D.dock],
      N = Z.neu(),
      K = Z.neu(),
      teile = [];
    braucht[eigen] = true;
    N.teil('fest');
    // the field of the arm; does it serve the router, that stands in it, too
    const rx = W.wenden === 'arm' ? 1.62 : 0.78;
    linie(N, [[-1.25, -0.72], [-1.25, 0.96]]); // prettier-ignore
    linie(N, [[-1.25, 0.96], [rx, 0.96]]); // prettier-ignore
    linie(N, [[rx, 0.96], [rx, W.wenden === 'arm' ? -1.45 : -0.3]]); // prettier-ignore
    saeule(N, schleift);
    N.mit(an(...PU, 0), () => schirm(N, false));
    platz(N);
    ablage(N);
    lampe(K);
    K.teil('stift').stoff('metall');
    for (const s of [-1, 1]) K.zyl('z', [s * BOLZEN[0], BOLZEN[1], 0], 0.009, 0.03, 0.152, '#dfe3e5', { seg: 10, f: 0.002 }); // prettier-ignore
    K.teil('rast').stoff('lack');
    K.quader(-0.009, 0.009, -0.009, 0.009, 0, 0.13, '#b3261e', { f: 0.002 });
    K.zyl('z', [0, 0, 0], 0.0145, 0.1, 0.205, '#1d1f21', { seg: 14, f: 0.004 });
    const F = K.fertig(),
      [an1, knopf, stift, rast] = ['an', 'knopf', 'stift', 'rast'].map(k => Z.dazu(Z.netz(F, k)));
    for (const g of [an1, knopf]) Z.hin(g, ...PU, 0);
    // ---- the arm ----
    const A = FZELLE.arm({ l: B.l / 1000 }),
      R = einig(A, t => t !== 'fest'),
      T = glieder(Z, R, ['dreh', 'ober', 'unter', 'hand', 'hebel']),
      koepfe = {};
    if (greift) koepfe.greifer = kopf(Z, 'greifer', R, D.kopf === 'greifer');
    if (schleift) koepfe.teller = kopf(Z, 'teller', null, D.kopf === 'teller');
    teile.push([A, 'fest', ...Q]);
    // the flange to o = { x, y, z, r }; hebel: 0 shut … 1 open → where it is
    function flansch(o, hebel = 0) {
      const g = (90 - o.r) * D2R,
        L = ARM.greif,
        w = FZELLE.winkel([o.x - Q[0] + L * cos(g), o.y - Q[1] + L * sin(g), o.z], g),
        P = FZELLE.pose(w, 0, hebel),
        hin = an(Q[0], Q[1], 0);
      for (const t in T) setze(T[t], reihe(hin, P[t]));
      C.P = P;
      C.weit = hypot(o.x - Q[0] - ARM.hand * cos(g), o.y - Q[1] - ARM.hand * sin(g), o.z - ARM.h0 - ARM.s); // (its reach: 1.158)
      return reihe(hin, P.greif);
    }
    // ---- the devices ----
    const dinge = {};
    for (const k in braucht) if (braucht[k]) dinge[k] = BAUT[k](Z, Z.dazu(gruppe()), k === eigen, { schleift, B });
    const steh = (k, x, y, az) => dinge[k] && Z.hin(dinge[k].G, x, y, 0, az),
      liegt = oben => dinge.tisch && dinge.tisch.liegt && dinge.tisch.liegt(oben);
    const mag = heber(Z, boards);
    teile.push(mag.net);
    mag.stelle(TIEF);
    // (the trolley is the film's own, gg/gg_fertigung_wagen.js: only the workbench, where nobody brings one, gets a still one)
    if (!Z.r) Z.dazu(Z.netz(FWAGEN.ding('bretter', { rechen: false }), 'fest'), WAGEN[0], WAGEN[1], 0, WAGEN[2]).userData.lose = true; // prettier-ignore
    const hose = schleift ? schlauch(Z, 44, 0.018) : null;
    // the hose hangs from its boom: over the table to the sander, or down to it when that hangs on the post
    function schlauchZu() {
      if (!hose) return;
      const S = koepfe.teller,
        a = punkt(S.B, ARM.greif - 0.088, -0.044, 0.1 - KOPF),
        b = punkt(S.B, ARM.greif - 0.085, -0.075, 0.03),
        weit = hypot(b[0] - GALGEN[0], b[1] - GALGEN[1]),
        nah = clamp(1 - (weit - 0.35) / 0.5, 0, 1);
      hose([
        a,
        b,
        [mix(b[0], GALGEN[0], 0.3 + 0.55 * nah), mix(b[1], GALGEN[1], 0.3 + 0.3 * nah), mix(b[2], GALGEN[2], mix(0.62, 0.3, nah))], // prettier-ignore
        [mix(b[0], GALGEN[0], mix(0.72, 1.02, nah)), mix(b[1], GALGEN[1], 0.75), mix(b[2], GALGEN[2], mix(0.98, 0.72, nah))], // prettier-ignore
        [GALGEN[0], GALGEN[1], GALGEN[2]],
        [GALGEN[0] + 0.07, GALGEN[1] + 0.01, GALGEN[2] - 0.16],
        [SAUGER[0] + 0.02, SAUGER[1] - 0.12, 1.0],
        [SAUGER[0], SAUGER[1] - 0.08, 0.52],
      ]);
    }
    // ---- what is when ----
    const zeiten = new Map(),
      plan = vor => {
        const k = vor ? vor.kopf + vor.dock : '';
        if (!zeiten.has(k)) zeiten.set(k, D.schritte0(B, weg, { vor }));
        return zeiten.get(k);
      },
      S0 = plan(null),
      C = {
        N,
        Q,
        M,
        AB,
        mag,
        wagen: wagenOrt(Z),
        T: {},
        weit: 0,
        kopf: D.kopf,
        dock: D.dock,
        spaet: 0, // so much longer its first step takes when he comes from the dock
        kam: false, // its device was docked just before
        ruhe: { p: [0, 0, 0], r: RUHE.r, auf: SPANN },
      };
    let t0 = 0;
    for (const [k, d] of S0) {
      C.T[k] = t0;
      t0 += d;
    }
    C.T.ende = t0;
    Object.assign(C, dinge);
    const H = koepfe[D.kopf].H,
      eins1 = S0[0][0];
    C.ruhe.p = [RUHE.x + ARM.greif * sin(RUHE.r * D2R), RUHE.y + ARM.greif * cos(RUHE.r * D2R), RUHE.z - H];
    C.fest = L => Z.dazu(Z.netz(zusammen([[N.fertig(), 'fest'], ...teile, ...(L || [])], s => (s === 'licht' ? 'lack' : s)))); // prettier-ignore
    C.bahn = L => bahn(L, H);
    let jetzt = null; // the step that is shown
    C.uhr = (was, t) => {
      jetzt = Z.schritt || {};
      const v = jetzt.davor || jetzt.vor || null;
      C.kam = !!v && !!GERAET[v.dock] && GERAET[v.dock] !== eigen;
      const spaet = (C.spaet = plan(v).find(q => q[0] === eins1)[1] - S0[0][1]);
      return was === eins1 ? t - spaet : was in C.T ? C.T[was] + t : -spaet;
    };
    C.fuehre = ({ p, r, auf = 0, roll = 0, kipp = 0 }, spin = 0) => {
      const g = r * D2R,
        k = kipp * D2R,
        a = -H * sin(k) - ARM.greif,
        F = flansch({ x: p[0] + a * sin(g), y: p[1] + a * cos(g), z: p[2] + H * cos(k), r });
      koepfe[D.kopf].setz(F, auf, k, spin);
      return [...p, r, roll, 0];
    };
    // the lamp: lit while it works
    C.lampe = (s, von, bis = Infinity) => {
      an1.visible = s >= von && s < bis;
    };
    C.druck = (s, kn) => {
      const druck = teil(s, kn - 0.12, kn) * (1 - teil(s, kn + 0.3, kn + 0.45)),
        finger = teil(s, kn - 0.6, kn - 0.1) * (1 - teil(s, kn + 0.35, kn + 0.8)),
        [x, y] = PU;
      Z.hin(knopf, x, y - 0.007 * druck, 0);
      return { x: x - 0.02, y: y + 0.61, az: 180, an: [x + KNOPF[0], y + 0.06, KNOPF[2] + 0.06], r: [x + KNOPF[0], y + KNOPF[1] - 0.004 + 0.1 * (1 - finger) - 0.007 * druck, KNOPF[2]], rh: DRUECKT }; // prettier-ignore
    };
    // ---- the cell as it stands: the head `k` on the arm, the device `d` docked ----
    const riegelZu = zu => {
      Z.hin(stift, 0, 0, -0.046 * (1 - zu));
      Z.hin(rast, ...RAST, 0.835, 0, 8 - 76 * (1 - zu));
    };
    function parke(d) {
      for (const k in dinge) steh(k, ...(k === d ? [...DOCK, 0] : PARK[k]));
    }
    function haenge(k) {
      for (const q in koepfe) if (q !== k) koepfe[q].setz(lage(HAKEN[q]), SPANN);
    }
    // userData.arm: all that is the arm just now, for a still picture of the cell without it – while it serves the router it is drawn there (GGFARM)
    for (const k in T) T[k].userData.arm = true;
    function amArm(k) {
      for (const q in koepfe) for (const g of Object.values(koepfe[q].T)) g.userData.arm = q === k;
    }
    // the plate with the suckers lies on the rollers as long as nobody packs
    const packt = D.dock === 'rollenbahn';
    C.vorher = (was, t) => {
      const v = (jetzt && (jetzt.davor || jetzt.vor)) || null,
        kopf0 = v && koepfe[v.kopf] ? v.kopf : D.kopf,
        dock0 = v && v.dock ? v.dock : D.dock;
      amArm(was === 'greifer' ? kopf0 : D.kopf);
      if (was !== 'greifer' && was !== 'andocken') {
        parke(eigen);
        riegelZu(1);
        haenge(D.kopf);
        liegt(!packt);
        schlauchZu();
        return null;
      }
      C.lampe(0, 1);
      riegelZu(1);
      if (was === 'greifer') {
        parke(GERAET[dock0]);
        liegt(dock0 !== 'rollenbahn');
        const ich = wechsle(kopf0, D.kopf, t);
        schlauchZu();
        return { leute: [ich, null], ton: { rpm: 0 } };
      }
      haenge(D.kopf);
      koepfe[D.kopf].setz(flansch(RUHE), SPANN);
      const ich = GERAET[dock0] === eigen ? nimmPlatte(t) : dockt(GERAET[dock0], eigen, t);
      schlauchZu();
      return { leute: [ich, null], ton: { rpm: 0 } };
    };
    // ---- the head is changed ----
    // the arm holds it out to him; lever up, off with it, on the post; the other one from there on the arm, lever down
    function wechsle(alt, neu, t) {
      const pol = o => [atan2(o.y - Q[1], o.x - Q[0]), hypot(o.x - Q[0], o.y - Q[1])],
        [f0, r0] = pol(RUHE),
        [f1, r1] = pol(WECHSEL),
        k = lauf(t / 1.35) * (1 - lauf((t - 5.95) / 1.05)),
        f = mix(f0, f1, k),
        r = mix(r0, r1, k),
        F = { x: Q[0] + r * cos(f), y: Q[1] + r * sin(f), z: mix(RUHE.z, WECHSEL.z, k), r: mix(RUHE.r, WECHSEL.r, k) },
        auf = teil(t, 1.45, 1.8) * (1 - teil(t, 5.5, 5.85)),
        FM = flansch(F, auf),
        // so far before the flange; before the fork, over it
        ab = (o, d, hoch = 0) => ({ x: o.x + d * sin(o.r * D2R), y: o.y + d * cos(o.r * D2R), z: o.z + hoch, r: o.r }),
        weg = L => {
          let i = 1;
          while (i < L.length - 1 && t > L[i][0]) i++;
          const [a, p] = L[i - 1],
            [b, q] = L[i],
            u = teil(t, a, b);
          return { x: mix(p.x, q.x, u), y: mix(p.y, q.y, u), z: mix(p.z, q.z, u), r: mix(p.r, q.r, u) };
        },
        // (either comes to its fork from before it, the sander low enough to pass under the beam of the yoke)
        A = koepfe[alt],
        N1 = koepfe[neu],
        HA = HAKEN[alt],
        HN = HAKEN[neu];
      if (t < 2.05) A.setz(FM, SPANN);
      else A.setz(lage(weg([[2.05, WECHSEL], [2.4, ab(WECHSEL, 0.07)], [3.0, ab(HA, 0.3, 0.05)], [3.35, ab(HA, 0, 0.05)], [3.55, HA]])), SPANN); // prettier-ignore
      if (t > 5.45) N1.setz(FM, SPANN);
      else N1.setz(lage(weg([[3.95, HN], [4.15, ab(HN, 0, 0.05)], [4.5, ab(HN, 0.3, 0.05)], [5.1, ab(WECHSEL, 0.07)], [5.45, WECHSEL]])), SPANN); // prettier-ignore
      // he: before the arm, a step to the post and back
      const da = [WECHSEL.x + 0.6 * sin(WECHSEL.r * D2R), WECHSEL.y + 0.6 * cos(WECHSEL.r * D2R)],
        dort = [PU[0] - 0.13, PU[1] + 0.72],
        g = teil(t, 2.35, 3.1) * (1 - teil(t, 4.4, 5.1)),
        her = teil(t, -0.6, 1.0),
        X = t < 3.75 ? A : N1,
        ich = {
          x: mix(mix(-0.35, da[0], her), dort[0], g),
          y: mix(mix(1.5, da[1], her), dort[1], g),
          az: mix(mix(150, 200, her), 172, g),
          an: punkt(X.M, ARM.greif, 0, 0),
        },
        griff = (sd, H) => {
          ich[sd] = punkt(H.M, ...H[sd]);
          ich[sd + 'h'] = {
            art: 'greif',
            r: H.dick,
            f: richtung(H.M, -0.9, 0, 0.35),
            n: richtung(H.M, -0.35, 0, -0.9),
          };
        },
        // the knob of the lever, the hand under it
        w = -0.45 + 1.75 * auf,
        knauf = () => {
          ich.r = punkt(FM, 0.0065, 0.102 * cos(w), 0.102 * sin(w));
          ich.rh = { art: 'greif', r: 0.011, f: richtung(FM, -1, 0, 0), n: richtung(FM, 0, -sin(w), cos(w)) };
        };
      if (t > 0.95 && t < 3.7) griff('l', A);
      else if (t >= 3.7 && t < 5.95) griff('l', N1);
      if ((t > 1.0 && t < 1.82) || (t > 5.25 && t < 5.95)) knauf();
      else if (t >= 1.82 && t < 3.7) griff('r', A);
      else if (t >= 3.7 && t <= 5.25) griff('r', N1);
      return ich;
    }
    // ---- another device to the dock ----
    // bolts down, out with the one, off to the left with it; then (a cut) he comes with the other one, in, bolts up. The time in between is not shown. Reckoned is his way – x, y, the way he
    // looks –, the device goes before him; no farther out than the floor of the cell reaches
    const GASSE = { tisch: -1.45, bad: -1.37, laser: -1.33 }, // there each of them just gets past the trolley
      STANGE = { tisch: [0.36, 0.7], bad: [0.385, 0.9], laser: [0.395, 0.775] }, // the edge he takes hold of: y, z
      SCHNITT = 3.0;
    function dockt(alt, neu, t) {
      const vorn = t < SCHNITT,
        w = vorn ? alt : neu,
        [sy, sz] = STANGE[w],
        g = GASSE[w],
        y0 = DOCK[1] + sy + 0.42,
        [mx, my, hin] = vorn
          ? kurve(t, [[0.95, 0, y0, 180], [1.45, 0.02, 1.53, 180], [1.8, 0.15, 1.77, 192], [2.2, 0.58, 1.67, 230], [2.6, 0.64, 1.33, 264], [3.0, 0.25, 1.25, 270], [3.4, -0.25, 1.25, 270]], true) // prettier-ignore
          : kurve(t, [[2.7, g, -0.2, 0], [3.2, g, 0.32, 2], [3.6, -1.47, 0.64, 36], [4.0, -1.36, 1.0, 70], [4.4, -1.0, 1.3, 93], [4.85, -0.64, 1.66, 135], [5.25, -0.2, 1.74, 168], [5.5, -0.02, 1.58, 179], [6.0, 0, y0, 180]]), // prettier-ignore
        x = mx + (sy + 0.42) * sin(hin * D2R),
        y = my + (sy + 0.42) * cos(hin * D2R),
        az = hin - 180;
      for (const k in dinge) steh(k, ...(k === w ? [x, y, az] : PARK[k]));
      liegt(!packt || vorn);
      const zu = vorn ? 1 - teil(t, 0.55, 0.9) : teil(t, 6.15, 6.5);
      riegelZu(zu);
      const c = cos(az * D2R),
        s = sin(az * D2R),
        im = (a, b) => [x + a * c + b * s, y - a * s + b * c],
        // (at the dock he stands a little to the left, there the lever is in reach of his right hand)
        am = vorn ? 1 - teil(t, 0.95, 1.4) : teil(t, 5.7, 6.1),
        [px, py] = im(-0.12 * am, sy + 0.42),
        ich = { x: px, y: py, az: hin, an: [x, y, 0.75] },
        stange = (sd, a) => {
          ich[sd] = [...im(a, sy), sz];
          ich[sd + 'h'] = { art: 'kante', f: [-s, -c, -0.25], n: [0, 0, -1] };
        },
        a = (8 - 76 * (1 - zu)) * D2R;
      if (vorn && t < 0.5) Object.assign(ich, { x: mix(-0.45, px, teil(t, -0.5, 0.45)), y: mix(1.4, py, teil(t, -0.5, 0.45)) }); // prettier-ignore
      if (!vorn || t > 0.4) stange('l', 0.17);
      if ((vorn && t > 0.25 && t < 1.0) || (!vorn && t > 5.9)) {
        // the lever: up it holds, to him it lets go
        ich.r = [RAST[0], RAST[1] - 0.15 * sin(a), 0.835 + 0.15 * cos(a)];
        ich.rh = { art: 'greif', r: 0.014, f: [0, -cos(a), -sin(a)], n: [1, 0, 0] };
        ich.an = [RAST[0] + 0.2, RAST[1], 0.8];
      } else if (!vorn || t >= 1.0) stange('r', -0.17);
      return ich;
    }
    // from sanding to packing it is the same table: only the plate comes off, onto its runners under the rollers
    function nimmPlatte(t) {
      parke(eigen);
      const P = dinge.tisch.platte,
        [, y0, z0] = PLATTE.oben,
        [, y1, z1] = PLATTE.unten,
        hoch = teil(t, 0.7, 1.2),
        raus = teil(t, 1.0, 1.9),
        ab = teil(t, 1.7, 2.6),
        rein = teil(t, 2.5, 3.4),
        y = mix(mix(y0, 0.66, raus), y1, rein),
        z = mix(z0 + 0.09 * hoch, z1 + 0.004, ab);
      Z.hin(P, 0, y, z, 0);
      const Y = DOCK[1] + y,
        ich = { x: 0, y: mix(1.1, 1.42, raus) - 0.1 * rein, az: 180, an: [0, Y, z] };
      if (t > 0.25 && t < 3.5)
        for (const [k, v] of SEITEN) {
          ich[k] = [v * 0.24, Y + 0.262, z + 0.014];
          ich[k + 'h'] = { art: 'kante', f: [-0.2 * v, -1, 0], n: [0, 0, 1] };
        }
      return ich;
    }
    return C;
  }
  return { baue, bahn, lauf, eins, zusammen, einig, ortVon, wegVon, schleifkopf, gruppe, Q, M, AB, DOCK, PU, WAGEN_Z, TI, PLATTE, BY, TIEF, TELLER, KOPF, HAKEN, PARK }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.GGFZELLE = GGFZELLE;
