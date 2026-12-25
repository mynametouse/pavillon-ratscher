// The workbench page of the trips (gg/gg_fertigung_wagen.js): somebody brings the wood to the next place, without the app. window.WAGEN holds the calls:
//   WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs wagen x="WAGEN.bogen('gerade', { n: 12 })"     one trip from its own camera, a contact sheet
//        … x="WAGEN.bogen('ecken', { n: 12, ab: 0.6, bis: 1, zu: 'nass', n0: 12, B: { l: 498, b: 300, h: 35 } })"      from second … to …, other boards
//        … k="WAGEN.bogen('ecken', { kisten: [[1, 2, -0.6, 0.4, 1.4]] })"      with things that stand about [x0, x1, y0, y1, height]: from where does it look then
//        … y="WAGEN.rund('gerade', 0.5, { r: 2.4 })"            one moment (u) from four sides
//        … z="WAGEN.nah('gerade', [0.05, 0.1, 0.5, 0.95], 'fuss')"      hands ('hand') or the foot at the brake ('fuss') from near
//        … w="WAGEN.steht()"                                    the carts at rest, loaded and empty; WAGEN.ding() as the planner gets them
//        … --js p="WAGEN.pruef()"                               all trips: hands, feet in the cart, jumps, triangles, meshes
// The trips: WAGEN.FAHRT. Under every picture: seconds, how far the hands are from what they hold (mm; over 40 one sees it).
import { WB } from "./buehne.js";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { FBRETT } from "../../viz3/src/fert/fert_brett.js";
import { FBLOCK } from "../../viz3/src/fert/fert_block.js";
import { FSTOFF } from "../../viz3/src/fert/fert_stoff.js";
import { FWAGEN } from "../../viz3/src/fert/fert_wagen.js";
import { GGFSTAT } from "../../viz3/src/gg/gg_fertigung_station.js";
import { GGFWAGEN } from "../../viz3/src/gg/gg_fertigung_wagen.js";
// (the machines' sheet of pictures is painted on a canvas: here it stays empty, they show the colours of their corners)
globalThis.document ||= {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, { set: () => true, get: (t, k) => () => (/Gradient|Pattern/.test(k) ? { addColorStop() {} } : k === 'measureText' ? { width: 0 } : undefined) }), // prettier-ignore
  }),
};
globalThis.GGSCHAU = { an: false, wer: (id) => GGHAND.figur(id) };
GGHAND.umgebung({
  scene: WB.scene,
  lade: WB.lade,
  boden: WB.boden,
  dirty: WB.dirty,
  mat: WB.mat,
  cam: null,
  schatten: true,
});
const FIG = ["falko", "christoph"].map((id) => GGHAND.figur(id));
const G0 = new WB.THREE.Group();
WB.scene.add(G0);
const FAHRT = {
  // three metres straight on
  gerade: { was: "bretter", zu: "roh", von: { x: 0, y: 0, az: 90 }, nach: { x: 3, y: 0, az: 90 }, P: [[0, 0], [3, 0]] }, // prettier-ignore
  // nearly seven with two corners
  ecken: { was: "bretter", zu: "fein", von: { x: 0, y: 0, az: 0 }, nach: { x: 3.6, y: 3.2, az: 0 }, P: [[0, 0], [0, 1.6], [3.6, 1.6], [3.6, 3.2]] }, // prettier-ignore
  // into its place across the way
  querein: { was: "bretter", zu: "fein", von: { x: 0, y: 0, az: 90 }, nach: { x: 3.4, y: 0, az: 0 }, P: [[0, 0], [3.4, 0]] }, // prettier-ignore
  // longer than one watches
  lang: { was: "bretter", zu: "fein", von: { x: 0, y: 0, az: 0 }, nach: { x: 7, y: 4, az: 180 }, P: [[0, 0], [0, 4], [3, 5], [7, 5], [7, 4]] }, // prettier-ignore
  nass: { was: "bretter", zu: "nass", von: { x: 0, y: 0, az: 90 }, nach: { x: 3, y: 0.6, az: 90 }, P: [[0, 0], [1.4, 0], [3, 0.6]] }, // prettier-ignore
  oel: { was: "bretter", zu: "oel", wer: 1, von: { x: 0, y: 0, az: 270 }, nach: { x: -3, y: 0.6, az: 270 }, P: [[0, 0], [-1.4, 0], [-3, 0.6]] }, // prettier-ignore
  block: { was: "block", von: { x: 0, y: 0, az: 90 }, nach: { x: 3.6, y: 1, az: 45 }, P: [[0, 0], [1.8, 0], [3.6, 1]] }, // prettier-ignore
  platten: { was: "platten", von: { x: 0, y: 0, az: 90 }, nach: { x: 4, y: 1.2, az: 45 }, P: [[0, 0], [2.6, 0], [4, 1.2]] }, // prettier-ignore
  // from one table to the other
  tisch: { was: "arm", zu: "fein", n: 5, von: { x: 0, y: 0, az: 180, auf: [0, -0.48, 0.9, 180] }, nach: { x: 1.4, y: 0.3, az: 90, auf: [1.88, 0.3, 0.9, 90] }, P: [[0, 0], [1.4, 0.3]] }, // prettier-ignore
  // four panels off the table, round a corner, onto the pile on the stand
  tragen: { was: "arm", zu: "platten", n: 4, von: { x: 0, y: 0, az: 0, auf: [0, 0.62, 0.86, 0] }, nach: { x: 3.7, y: -1.16, az: 0, auf: [3.7, -0.735, 0.84, 0] }, P: [[0, 0], [1.5, -1.6], [3.5, -1.6], [3.7, -1.16]] }, // prettier-ignore
  arm: { was: "arm", zu: "fein", n: 5, von: { x: 0, y: 0, az: 180 }, nach: { x: 1.4, y: 0.3, az: 180 }, P: [[0, 0], [1.4, 0.3]] }, // prettier-ignore
};
let H = null,
  X = null,
  Z0 = null;
const GROSS = { klein: { l: 348, b: 200, h: 30 }, mittel: { l: 398, b: 250, h: 30 }, gross: { l: 498, b: 300, h: 35 } }; // prettier-ignore
// (the boards come from the stage of the machines, as in the film)
GGFSTAT.zeichne("werkbank-wagen", { bau: (Z) => (Z0 = Z), bild: () => ({}) });
function neu(B0 = {}) {
  if (H) GGFWAGEN.frei(H);
  if (X) GGFSTAT.frei(X);
  globalThis.fege?.();
  const B = FBRETT.ok(
    Object.assign(
      {
        l: 398,
        b: 250,
        h: 30,
        rille: true,
        unten: "schweizer",
        gravur: "blatt",
      },
      B0,
    ),
  );
  X = GGFSTAT.bau(G0, null, { B, wege: {} });
  GGFSTAT.szene(X, "werkbank-wagen", "hand");
  H = GGFWAGEN.bau(
    G0,
    { B, P: FBLOCK.plan(B), bretter: (n, zu) => Z0.bretter(n, zu) },
    { B },
  );
  for (const f of FIG) (f.traegt(null), (f.g.visible = false));
  return H;
}
const DT = 1 / 30;
// things that stand in the way of the camera: [x0, x1, y0, y1, height] …, and whether a line is free of them
let KISTEN = [];
function kisten(L) {
  for (const k of KISTEN) k.removeFromParent();
  KISTEN = (L || []).map((a) => WB.kasten([...a.slice(0, 4), 0, a[4]]));
  if (!L) return null;
  return (a, b) =>
    L.every((k) => {
      let t0 = 0,
        t1 = 1;
      for (const [u, v, lo, hi] of [
        [a[0], b[0], k[0], k[1]],
        [a[1], b[1], k[2], k[3]],
        [a[2], b[2], 0, k[4]],
      ]) {
        const d = v - u;
        if (Math.abs(d) < 1e-9) {
          if (u < lo || u > hi) return true;
          continue;
        }
        const p = (lo - u) / d,
          q = (hi - u) / d;
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
      return t0 >= t1;
    });
}
const hol = (name, o = {}) => {
  const f = Object.assign({}, FAHRT[name] || name, o.f);
  if (o.zu) f.zu = o.zu;
  if (o.n0) f.n = o.n0;
  // (hang: so many metres the ground rises on one metre to the east)
  if (HANG) HANG.removeFromParent();
  HANG = null;
  if (o.hang) {
    f.z = (x) => o.hang * x;
    HANG = WB.kasten([-5, 5, -3, 3, -0.02, 0], { color: 0x9a9488 });
    HANG.geometry.translate(0, -0.01, 0);
    HANG.position.set(0, 0, 0);
    HANG.rotation.z = Math.atan(o.hang);
  }
  f.d = o.d || GGFWAGEN.dauer(f);
  return f;
};
let FEGE = 0,
  HANG = null;
// the trip up to second t, picture by picture, so that he walks and his hands arrive
function lauf(f, von, bis, je) {
  let t = von;
  for (; t <= bis + 1e-9; t += DT) {
    GGFWAGEN.stelle(H, f, t / f.d);
    GGFWAGEN.leute(H, DT);
    if (je) je(t);
    if (!(++FEGE % 200)) globalThis.fege?.();
  }
  return t;
}
const mess = () =>
  FIG.map((f) => (f.g.visible ? Math.round(1000 * (f.mess.hand || 0)) : null));
// a place of a joint in the frame of the saw
const gelenk = (f, n) => {
  const p = f.rig.n[n].wp,
    q = f._.FR,
    a = (q.az * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a);
  return [q.x - p.x * c + p.z * s, q.y + p.x * s + p.z * c, q.z + p.y];
};
// what of a cart a foot or a shin can run into: [x0, x1, y0, y1, z0, z1] in its own frame
const KASTEN = {
  bretter: [[-0.25, 0.25, -0.41, 0.41, 0.15, 0.18], [-0.25, 0.25, -0.43, 0.43, 0.6, 0.64], [-0.23, -0.17, -0.44, -0.3, 0, 0.16], [0.17, 0.23, -0.44, -0.3, 0, 0.16]], // prettier-ignore
  block: [[-0.205, 0.205, -0.365, 0.335, 0.1, 0.26], [-0.2, 0.2, -0.36, -0.33, 0, 0.9]], // prettier-ignore
  platten: [[-0.375, 0.375, -0.625, 0.625, 0.12, 0.2], [-0.05, 0.05, -0.6, -0.56, 0.2, 1.2]], // prettier-ignore
};
const WAGEN = {
  FIG,
  FAHRT,
  FWAGEN,
  GGFWAGEN,
  get H() {
    return H;
  },
  bogen(name, o = {}) {
    neu(o.B);
    const f = hol(name, o),
      frei = kisten(o.kisten),
      n = o.n || 12,
      a = o.ab || 0,
      e = o.bis || f.d,
      M = [],
      Z = [];
    let t = 0;
    for (let i = 0; i < n; i++) {
      const ziel = o.genau
          ? a + (i / (n - 1)) * (e - a)
          : a + ((i + 0.5) / n) * (e - a),
        q = { text: "" };
      q.vor = () => {
        t = lauf(f, t, ziel);
        const [von, nach, fov, was] = GGFWAGEN.blick(H, ziel / f.d, frei);
        Object.assign(q, {
          von: o.von || von,
          nach: o.nach || nach,
          fov: o.fov || fov,
          r: o.r,
        });
        M.push([was, ziel.toFixed(2) + " s", ...mess()]);
        q.text = M[M.length - 1].join(" ");
      };
      Z.push(q);
    }
    WB.tafel(Z, o.spalten || 4);
    return M.map((q) => q.join(" ")).join(" | ") + " | Dauer " + f.d.toFixed(2);
  },
  rund(name, u = 0.5, o = {}) {
    neu(o.B);
    const f = hol(name, o);
    lauf(f, 0, u * f.d);
    const w = H.w,
      m = o.um || [
        w.x * 0.6 + w.mann[0] * 0.4,
        w.y * 0.6 + w.mann[1] * 0.4,
        0.85,
      ],
      r = o.r || 2.5;
    WB.tafel((o.w || [30, 120, 210, 300]).map(a => ({ von: [m[0] + r * Math.sin(((a + w.az) * Math.PI) / 180), m[1] + r * Math.cos(((a + w.az) * Math.PI) / 180), m[2] + (o.hoch ?? 0.7)], nach: m, fov: o.fov || 40, text: `${name} ${u} von ${a}°` })), o.spalten || 2); // prettier-ignore
    return mess();
  },
  nah(name, U, was = "hand", o = {}) {
    neu(o.B);
    const f = hol(name, o),
      Z = [];
    let t = 0;
    for (const u of U)
      for (const seite of o.seiten || [1, -1]) {
        const q = { text: "" };
        q.vor = () => {
          if (seite === (o.seiten || [1])[0]) t = lauf(f, t, u * f.d);
          const w = H.w,
            a = (w.az * Math.PI) / 180,
            M = H.bahn.M,
            am = (x, y, z) => [w.x + x * Math.cos(a) + y * Math.sin(a), w.y - x * Math.sin(a) + y * Math.cos(a), z], // prettier-ignore
            y = M.griff ? M.griff[0][1] : 0.35;
          Object.assign(q, was === "fuss" ? { von: am(seite * 1.15, y - 0.25, 0.75), nach: am(0.05, y - 0.12, 0.2), fov: 44 } : { von: am(seite * 0.75, y + 0.85, 1.5), nach: am(0, y - 0.05, M.griff ? 0.95 : 1.0), fov: 40 }); // prettier-ignore
          q.text = `${was} ${(u * f.d).toFixed(2)} s ` + mess().join(" ");
        };
        Z.push(q);
      }
    WB.tafel(Z, o.spalten || 4);
    return mess();
  },
  steht(o = {}) {
    neu(o.B);
    const n = H.P.n,
      L = [
        [{ x: 0, y: 0, az: 20 }, { was: "bretter", zu: "roh", n }, [1.6, 1.5, 1.35], [0, 0, 0.45]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, { was: "bretter", zu: "fein", n: 7 }, [1.6, 1.5, 1.35], [0, 0, 0.45]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, { was: "bretter", zu: "oel", n }, [1.6, 1.5, 1.35], [0, 0, 0.45]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, null, [1.6, 1.5, 1.35], [0, 0, 0.45]],
        [{ x: 0, y: 0, az: 20 }, { was: "block", n: 1 }, [1.6, 1.5, 1.35], [0, 0, 0.45]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, { was: "block", n: 1, quer: true }, [1.6, 1.5, 1.35], [0, 0, 0.45]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, { was: "block", n: 0 }, [-1.3, -1.4, 1.35], [0, 0, 0.4]], // prettier-ignore
        [{ x: 0, y: 0, az: 20 }, { was: "platten", n: H.P.platten }, [2.0, 1.8, 1.6], [0, 0, 0.6]], // prettier-ignore
      ];
    WB.tafel(
      L.map(([wo, last, von, nach]) => ({
        von: o.von || von,
        nach: o.nach || nach,
        fov: 38,
        text: last ? `${last.was} ${last.zu || ""} ${last.n}` : "leer",
        vor() {
          for (const k in H.W) H.W[k].G.visible = false;
          GGFWAGEN.steht(H, wo, last);
        },
      })),
      4,
    );
    return Object.fromEntries(
      Object.entries(H.W).map(([k, W]) => [k, zaehle(W.G)]),
    );
  },
  // how the feet stand: per tenth of a second the pace of both balls over the ground (m/s) and their height (cm)
  schlupf(name, o = {}) {
    neu(o.B);
    const f = hol(name, o),
      F = FIG[f.wer || 0],
      R = [];
    let vor = null,
      n = 0;
    lauf(f, 0, f.d, (t) => {
      const P = ["Left", "Right"].map((S) => gelenk(F, S + "ToeBase"));
      if (vor && ++n % 3 === 0) R.push(t.toFixed(2) + " v " + H.w.v.toFixed(2) + " | " + P.map((p, i) => (Math.hypot(p[0] - vor[i][0], p[1] - vor[i][1]) / DT).toFixed(2) + " @" + (p[2] * 100).toFixed(1)).join(" | ")); // prettier-ignore
      vor = P;
    });
    return R.join("\n");
  },
  // the carts as the planner gets them (FWAGEN.ding)
  ding() {
    neu();
    const L = [
      ["bretter", { rechen: true }],
      ["bretter", {}],
      ["block", {}],
      ["block", { hoch: 0.86, quer: true }],
    ].map(([was, o]) => {
      // prettier-ignore
      const g = FSTOFF.gruppe(FWAGEN.ding(was, o), "fest");
      WB.scene.add(g);
      g.visible = false;
      return [g, was + " " + JSON.stringify(o)];
    });
    WB.tafel(
      L.map(([g, text]) => ({
        von: [1.3, -1.5, 1.3],
        nach: [0, 0, 0.45],
        fov: 40,
        text,
        vor() {
          for (const [q] of L) q.visible = q === g;
        },
      })),
      4,
    );
    for (const [g] of L) g.removeFromParent();
    return L.map(([g]) => zaehle(g));
  },
  pruef(namen = Object.keys(FAHRT)) {
    const R = [];
    for (const name of namen)
      for (const [gr, B] of Object.entries(GROSS)) {
        if (gr !== "mittel" && !/gerade|block|platten|arm|oel/.test(name))
          continue;
        neu(B);
        const f = hol(name),
          i = f.wer || 0,
          F = FIG[i],
          aus = {
            name,
            gr,
            d: +f.d.toFixed(2),
            hand: 0,
            handT: 0,
            fuss: 0,
            fussT: 0,
          };
        let vor = null,
          seit = 0,
          an = "",
          sprung = 0,
          kam = 0,
          G0 = null; // where head, hands, feet were
        lauf(f, 0, f.d, (t) => {
          const m = mess()[i],
            ich = H.ich,
            k = [!!ich.l, !!ich.r, ich.tut].join();
          if (k !== an) ((an = k), (seit = t));
          if (t - seit > 0.45 && m > aus.hand)
            ((aus.hand = m), (aus.handT = +t.toFixed(2)));
          // the feet: heel, ball, toes against the cart
          const w = H.w,
            a = (w.az * Math.PI) / 180;
          if (KASTEN[f.was] && w.teil === "rollt")
            for (const S of ["Left", "Right"]) {
              const A = gelenk(F, S + "Foot"),
                Z = gelenk(F, S + "ToeBase"),
                L = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1,
                T = [Z[0] + ((Z[0] - A[0]) / L) * 0.075, Z[1] + ((Z[1] - A[1]) / L) * 0.075, Z[2]], // prettier-ignore
                K = gelenk(F, S + "Leg");
              for (const p of [
                A,
                Z,
                T,
                K,
                [0, 1, 2].map((j) => (A[j] + K[j]) / 2),
              ]) {
                // prettier-ignore
                const dx = p[0] - w.x,
                  dy = p[1] - w.y,
                  x = dx * Math.cos(a) - dy * Math.sin(a),
                  y = dx * Math.sin(a) + dy * Math.cos(a);
                for (const q of KASTEN[f.was])
                  if (
                    x > q[0] - 0.03 &&
                    x < q[1] + 0.03 &&
                    p[2] > q[4] - 0.03 &&
                    p[2] < q[5] + 0.03 &&
                    y > q[2] - 0.02 &&
                    y < q[3]
                  ) {
                    // prettier-ignore
                    const tief = Math.round(1000 * (y - q[2] + 0.02));
                    if (tief > aus.fuss)
                      ((aus.fuss = tief), (aus.fussT = +t.toFixed(2)));
                  }
              }
            }
          // nothing jerks: the fastest of head, hands and feet from picture to picture (m/s)
          const J = ["Head", "LeftHand", "RightHand", "LeftFoot", "RightFoot"].map((n) => gelenk(F, n)); // prettier-ignore
          if (G0 && vor && vor[8] === w.schnitt) J.forEach((p, q) => { const v = Math.hypot(p[0] - G0[q][0], p[1] - G0[q][1], p[2] - G0[q][2]) / DT, k = ["kopf", "haende", "haende", "fuesse", "fuesse"][q]; if (v > (aus[k] || 0)) aus[k] = +v.toFixed(1); }); // prettier-ignore
          G0 = J;
          const [auge, , , nr] = GGFWAGEN.blick(H, t / f.d),
            P = [
              w.x,
              w.y,
              w.az,
              w.mann[0],
              w.mann[1],
              auge[0],
              auge[1],
              nr,
              w.schnitt,
            ];
          if (vor && vor[7] === nr) {
            sprung = Math.max(sprung, Math.hypot(P[0] - vor[0], P[1] - vor[1]) / DT, Math.hypot(P[3] - vor[3], P[4] - vor[4]) / DT); // prettier-ignore
            kam = Math.max(kam, Math.hypot(P[5] - vor[5], P[6] - vor[6]) / DT);
          }
          const r = Math.hypot(auge[0] - (w.x + w.mann[0]) / 2, auge[1] - (w.y + w.mann[1]) / 2); // prettier-ignore
          aus.weit = [
            Math.min(aus.weit ? aus.weit[0] : 9, +r.toFixed(1)),
            Math.max(aus.weit ? aus.weit[1] : 0, +r.toFixed(1)),
          ];
          vor = P;
        });
        aus.tempo = +sprung.toFixed(2); // the fastest of cart and man, m/s (a jump would be some metres)
        aus.kamera = +kam.toFixed(2);
        aus.netze = zaehle(f.was === "arm" ? H.arm.G : H.W[f.was].G);
        R.push(aus);
      }
    return R.map((q) => JSON.stringify(q)).join("\n");
  },
};
// [triangles, meshes] of what is seen; the wood apart
function zaehle(G) {
  let d = 0,
    n = 0,
    holz = 0;
  G.traverse((o) => {
    if (!o.isMesh || (o.isInstancedMesh && !o.count)) return;
    const g = o.geometry,
      k = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); // prettier-ignore
    let lose = false;
    for (let p = o; p && p !== G; p = p.parent) lose ||= !!p.userData.lose;
    if (lose) holz += k;
    else ((d += k), n++);
  });
  return `${Math.round(d)} in ${n}, Holz ${Math.round(holz)}`;
}
window.WAGEN = WAGEN;
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
