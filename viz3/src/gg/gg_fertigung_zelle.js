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
    { ARM, MAG, BADW, AB, DOCK, PU, RAST, PARK, TI, BY, KNOPF, HAKEN, KOPF, TELLER, PLATTE, LASER } = FZELLE,
    gruppe = () => new THREE.Group();
  // ---------------------------------------------------------------- where all of it is ----------------------------------------------------------------
  const O = FHALLE.ORT.arm,
    mitte = r => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2],
    Q = O.saeule,
    M = mitte(O.heber), // the middle of the boards on the lift
    WAGEN = O.wagen, // here the trolley waits (wagenOrt: where it really does), its upper rails at WAGEN_Z
    WAGEN_Z = 0.64,
    GERAET = { schleiftisch: 'tisch', rollenbahn: 'tisch', tauchbad: 'bad', laser: 'laser' },
    // the arm at rest: near the lift, over nothing that moves
    RUHE = { x: -0.223, y: -0.049, z: 1.505, r: -31 },
    // … and where a head is changed
    WECHSEL = { x: 0.34, y: 0.56, z: 1.25, r: 20 };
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
    const N = einig(FZELLE.schleifkopf()),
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
  // ---------------------------------------------------------------- the devices on castors ----------------------------------------------------------------
  // the devices the ways need, each a group; what moves in the one that plays (id) is a part of its own, in the others all is one
  const BAUT = {
    tisch(Z, G, lebt, { schleift, B }) {
      const N = Z.neu();
      N.teil('fest');
      FZELLE.tisch(N, schleift);
      G.add(Z.netz(zusammen([[N.fertig(), 'fest']])));
      const T = { G };
      if (schleift) {
        const P = Z.neu(),
          H = (T.hebel = lebt ? gruppe() : null);
        P.teil('fest');
        FZELLE.platte(P, B.l / 1000, B.b / 1000);
        P.teil(lebt ? 'hebel' : 'fest');
        FZELLE.ventil(P, lebt);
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
      const { R, steht, ruht } = FZELLE.bad(),
        [hx, hz] = BADW.scharnier;
      G.add(Z.netz(zusammen(lebt ? steht : ruht)));
      if (!lebt) return { G };
      const oel = Z.netz(R, 'oel'),
        deckel = Z.netz(einig(R, t => t === 'deckel'), 'deckel'); // prettier-ignore
      G.add(Z.hin(oel, 0, BY, BADW.boden + 0.002), Z.hin(deckel, hx, BY, hz));
      return { G, oel, deckel, auf: w => Z.hin(deckel, hx, BY, hz, 0, 0, -w) };
    },
    laser(Z, G, lebt) {
      const { R, steht, ruht } = FZELLE.laserwagen(),
        L = Z.hin(gruppe(), 0, 0, 0, 270);
      G.add(L);
      G.add(Z.netz(zusammen(lebt ? steht : ruht)));
      if (!lebt) return { G };
      const T = { G, L },
        ys = LASER[1],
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
    FZELLE.saeule(N, schleift);
    N.mit(an(...PU, 0), () => FZELLE.schirm(N, false));
    FZELLE.platz(N);
    FZELLE.ablage(N);
    FZELLE.lampe(K);
    K.teil('stift');
    FZELLE.stifte(K);
    K.teil('rast');
    FZELLE.rast(K);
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
    const schlauchZu = () => hose && hose(FZELLE.schlauch(koepfe.teller.B)); // (it hangs from its boom)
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
      for (const q in koepfe) if (q !== k) koepfe[q].setz(FZELLE.haengt(q), SPANN);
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
  return { baue, bahn, lauf, eins, zusammen, einig, ortVon, wegVon, gruppe, Q, M, AB, DOCK, PU, WAGEN_Z, TI, PLATTE, BY, TIEF, TELLER, KOPF, HAKEN, PARK }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.GGFZELLE = GGFZELLE;
