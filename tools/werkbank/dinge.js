// The workbench page of the workshop's things as the planner sets them (fert/fert_typen.js, fert/fert_mod_platz.js), beside the scenes of the film they stand for. window.DINGE holds the calls:
//   WB_GROSS=1800x1200 node --no-warnings tools/werkbank/skizze_bild.mjs dinge alle="DINGE.bogen([['fert-schleifbank'], ['fert-oeltisch', { mit: 'regal' }]])"      things, a contact sheet
//        … p="DINGE.paar('leisten')"          the still picture of a scene, and what „Einrichten“ sets there (FPLATZ.DING), from the same eye
//        … --js m="DINGE.mass()"              for every scene: the furniture's box against the box of what is set, centimetres
//        … --js h="DINGE.hash()"              a number for all a scene draws: the same before and after a net has moved from one file to another
import { WB } from "./buehne.js";
import { FBRETT } from "../../viz3/src/fert/fert_brett.js";
import { FPLATZ } from "../../viz3/src/fert/fert_platz.js";
import { FSTATION } from "../../viz3/src/fert/fert_station.js";
import { FSTOFF } from "../../viz3/src/fert/fert_stoff.js";
import { GBBAU } from "../../viz3/src/gbau/gb_bau.js";
import { GBKAT } from "../../viz3/src/gbau/gb_katalog.js";
import { GGFSTAT } from "../../viz3/src/gg/gg_fertigung_station.js";
import { MODSTOFF } from "../../viz3/src/werk/mod_stoff.js";
import "./station_szenen.js";
const { THREE } = WB;
globalThis.document ||= {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, { set: () => true, get: (t, k) => () => (/Gradient|Pattern/.test(k) ? { addColorStop() {} } : k === 'measureText' ? { width: 0 } : undefined) }), // prettier-ignore
  }),
};
const BR = {
    l: 398,
    b: 250,
    h: 30,
    rille: true,
    unten: "schweizer",
    gravur: "blatt",
    holz: "raeucher",
  },
  G0 = new THREE.Group();
WB.scene.add(G0);
let H = null;
// a scene at the first moment of its first step (or u of the step `teil`)
function szene(id, weg, u = 0, teil) {
  if (H) GGFSTAT.frei(H);
  G0.clear();
  globalThis.fege?.();
  const D = FSTATION.L.find((d) => d.id === id);
  if (!D) throw new Error("no such scene: " + id);
  const B = FBRETT.ok(BR),
    wege = Object.fromEntries(D.von.map((k) => [k, weg || D.wege[0]])),
    S = { B, wege },
    L = FSTATION.folge(D.von[0], B, wege, 5, { vor: null });
  H = GGFSTAT.bau(G0, null, S);
  GGFSTAT.stelle(H, teil ? L.find((s) => s.teil === teil) : L[0], u, S);
  H.z.G.updateMatrixWorld(true);
  return H.z.G;
}
// every net of it that is seen: fn(mesh, its matrix)
function netze(G, fn, lose = false) {
  const m = new THREE.Matrix4(),
    geh = (o) => {
      if (!o.visible || (!lose && o.userData.lose)) return;
      if (o.isInstancedMesh)
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          if (m.getMaxScaleOnAxis() > 0.01)
            fn(o, m.clone().premultiply(o.matrixWorld));
        }
      else if (o.isMesh && o.geometry.attributes.position) fn(o, o.matrixWorld);
      for (const c of o.children) geh(c);
    };
  G.updateMatrixWorld(true);
  geh(G);
}
const ALLE = [['leisten'], ['oelregal'], ['tauchbad'], ['grossekiste'], ['spruehen'], ['nebel'], ['schrank'], ['fraestisch'], ['fraeskante'], ['leimgeraet'], ['rahmenpresse'], ['plattenwagen', 'einzeln'], ['plattenwagen', 'wagen'], ['hubtisch'], ['leimstation']]; // prettier-ignore
function hash(L = ALLE) {
  const aus = {},
    p = new THREE.Vector3();
  for (const [id, weg] of L)
    for (const u of [0, 0.6]) {
      let h = 7,
        n = 0;
      const G = szene(id, weg, u),
        S = [];
      netze(
        G,
        (o, m) => {
          const P = o.geometry.attributes.position;
          let q = 0;
          for (let i = 0; i < P.count; i++) {
            p.fromBufferAttribute(P, i).applyMatrix4(m);
            q =
              (q +
                Math.round(p.x * 1e4) * 3 +
                Math.round(p.y * 1e4) * 5 +
                Math.round(p.z * 1e4) * 7) |
              0;
          }
          n += P.count;
          S.push(q);
        },
        true,
      );
      for (const q of S.sort((a, b) => a - b)) h = (h * 31 + q) | 0;
      aus[`${id}${weg ? ":" + weg : ""}@${u}`] = [n, h];
    }
  return aus;
}
// ---- a thing of the catalogue as the page builds it, its middle at the zero of the group ----
const MAT = (k) =>
  /^fert_/.test(k)
    ? FSTOFF.mat(k.slice(5))
    : /^mw/.test(k)
      ? MODSTOFF.mat(k)
      : new THREE.MeshStandardMaterial({
          color:
            { holz: 0xb59468, stein: 0x9a968c }[k] ||
            (/dach|well|blech/.test(k) ? 0x8f9498 : 0xa58c68),
          roughness: 0.8,
        });
function ding(typ, o = {}) {
  const g = new THREE.Group(),
    B = GBBAU.build(typ, GBKAT.opts(typ, o));
  for (const p of B.parts) {
    let q = null;
    if (p.t === "netz") {
      q = new THREE.BufferGeometry();
      const n = p.pos.length,
        P = new Float32Array(n),
        N = new Float32Array(n);
      for (let i = 0; i < n; i += 3) {
        P.set([p.pos[i], p.pos[i + 2], -p.pos[i + 1]], i);
        N.set([p.nor[i], p.nor[i + 2], -p.nor[i + 1]], i);
      }
      q.setAttribute("position", new THREE.BufferAttribute(P, 3));
      q.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      q.setAttribute(
        "color",
        new THREE.BufferAttribute(Float32Array.from(p.c), 3),
      );
      q.setIndex(p.tri);
    } else if (p.mw) q = MODSTOFF.geo(p.mw);
    else if (p.t === "box") {
      const [a, b, c, d, e, f] = p.a;
      q = new THREE.BoxGeometry(b - a, f - e, d - c);
      q.translate((a + b) / 2, (e + f) / 2, -(c + d) / 2);
    }
    if (q) g.add(new THREE.Mesh(q, MAT(p.m)));
  }
  g.userData.B = B;
  return g;
}
const box = (G, lose) => {
  const b = new THREE.Box3(),
    v = new THREE.Vector3();
  netze(
    G,
    (o, m) => {
      const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++)
        b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m));
    },
    lose,
  );
  return [b.min.x, b.max.x, -b.max.z, -b.min.z, b.max.y].map((v) =>
    Math.round(v * 100),
  );
};
// what stands at a scene's place, as „Einrichten“ sets it, in the frame of the scene
function gesetzt(key) {
  const g = new THREE.Group();
  for (const e of FPLATZ.DING[key]) {
    if (e.nur) continue;
    const q = ding(e.typ, e.o);
    q.position.set(e.x, 0, -e.y);
    q.rotation.y = (-e.az * Math.PI) / 180;
    g.add(q);
  }
  return g;
}
const teile = (key) => {
  const [id, weg] = key.split(":");
  return [
    id,
    { einzeln: "einzeln", wagen: "wagen", laser: "laser", vier: "vier", hand: "hand", platz: "platz" }[weg], // prettier-ignore
  ];
};
const DINGE = {
  ding,
  szene,
  box,
  hash,
  FPLATZ,
  mass(L) {
    const aus = {};
    for (const key of L || Object.keys(FPLATZ.DING)) {
      const [id, weg] = teile(key);
      let a = null;
      if (FSTATION.L.some((d) => d.id === id)) a = box(szene(id, weg));
      G0.clear();
      const g = gesetzt(key);
      G0.add(g);
      aus[key] = { szene: a, ding: box(g, true) };
      G0.clear();
    }
    return aus;
  },
  paar(key, o = {}) {
    const [id, weg] = teile(key),
      S = szene(id, weg),
      g = gesetzt(key),
      k = box(S),
      m = [(k[0] + k[1]) / 200, (k[2] + k[3]) / 200],
      r = (o.r || 1) * Math.max(3.2, (k[1] - k[0]) / 70, k[4] / 45),
      von = [m[0] + r * 0.55, m[1] + r * 0.95, (o.z || 0.75) * r],
      nach = [m[0], m[1], k[4] / 260];
    G0.add(g);
    WB.sonne(m[0], m[1], 5);
    const z = (vor, text) => ({ vor, von, nach, fov: 34, text });
    WB.tafel(
      [
        z(() => ((S.visible = true), (g.visible = false)), key + ": Film"),
        z(
          () => ((S.visible = false), (g.visible = true)),
          FPLATZ.DING[key].map((e) => e.typ).join(" + "),
        ),
      ],
      2,
    );
    return { szene: k, ding: box(g, true) };
  },
  bogen(L, spalten = 3, o = {}) {
    const E = L.map(([typ, q]) => {
      const g = ding(typ, q || {});
      G0.add(g);
      g.visible = false;
      return { typ, q, g, k: box(((g.visible = true), g), true) };
    });
    for (const e of E) e.g.visible = false;
    WB.sonne(0, 0, 4);
    WB.tafel(
      E.map((e) => {
        const [x0, x1, y0, y1, h] = e.k.map((v) => v / 100),
          r =
            (o.r || 1) *
            Math.max(2.1, (x1 - x0) * 1.35, (y1 - y0) * 1.5, h * 1.75);
        return {
          vor: () => E.forEach((q) => (q.g.visible = q === e)),
          von: [
            (x0 + x1) / 2 + r * 0.5,
            (y0 + y1) / 2 + r * 0.95,
            h * 0.5 + r * 0.55,
          ],
          nach: [(x0 + x1) / 2, (y0 + y1) / 2, h * 0.42],
          fov: 34,
          text: `${GBKAT.typ(e.typ).name} ${e.q ? Object.values(e.q).join(" ") : ""}  ${(x1 - x0).toFixed(2)} × ${(y1 - y0).toFixed(2)} × ${h.toFixed(2)}`,
        };
      }),
      spalten,
    );
    const T = E.map((e) => {
      let n = 0;
      netze(
        ((e.g.visible = true), e.g),
        (m) => (n += (m.geometry.index || m.geometry.attributes.position).count / 3), // prettier-ignore
        true,
      );
      return [e.typ, n];
    });
    for (const e of E) e.g.removeFromParent();
    return T;
  },
};
window.DINGE = DINGE;
window.FERTIG = true;
