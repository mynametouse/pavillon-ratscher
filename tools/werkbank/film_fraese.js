// The router itself (gg/gg_fertigung_fraese.js) on the workbench, without the page: its own cameras, cutting, chips, the man at it. window.FF:
//   WB_GROSS=2000x1000 node --no-warnings tools/werkbank/skizze_bild.mjs film_fraese x="FF.bogen(['einlegen', 'spannen-A'], { je: 4 })"        steps, pictures of each
//        … x="FF.bogen(['wenden'], { je: 8, kam: 'augen', B: { l: 498, b: 300, h: 35 } })"        through his eyes, another board (arm: true – arm and magazine serve it)
//        … --js z="FF.film()"        as a chapter of the longer film: how many seconds each step takes, all of it, does it go on by itself
//        … --js p="FF.pruef()"  p="FF.pruef({ film: true })"  p="FF.pruef({ arm: true })"        everything checked: hands, speeds, board and legs in nothing
// Stand-ins for the page: ersatz_film.mjs
import { WB } from "./buehne.js";
import { cam, GB3D, GBAU, scene } from "./ersatz_film.mjs";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { GGFRAESE } from "../../viz3/src/gg/gg_fertigung_fraese.js";
import { FPLATZ } from "../../viz3/src/fert/fert_platz.js";
import { FSTOFF } from "../../viz3/src/fert/fert_stoff.js";
import { FZELLE } from "../../viz3/src/fert/fert_mod_zelle.js";
globalThis.GGSCHAU = { an: false, wer: (id) => GGHAND.figur(id) };
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true }); // prettier-ignore
const FIG = ["falko", "christoph"].map((id) => GGHAND.figur(id));
const platz = new WB.THREE.Group();
scene.add(platz);
GB3D.LIVE.set("fraese", { group: platz });
cam.aspect = WB.W / WB.H;
// arm and magazine beside it, as „Einrichten“ puts them (o.arm)
const NEBEN = {
  arm: [
    "fert-arm",
    FZELLE.arm({ l: 0.4 }),
    ["fest", "dreh", "ober", "unter", "hand", "greif", "vorn", "hinten"],
  ],
  magazin: ["fert-magazin", FZELLE.magazin(), ["fest", "heber"]],
};
function neben(arm) {
  GBAU.state.items = [{ id: "fraese", typ: "fert-fraese", x: 0, y: 0, az: 90 }];
  for (const [k, [typ, N, teile]] of Object.entries(NEBEN)) {
    const alt = GB3D.LIVE.get(k),
      g = alt ? alt.group : new WB.THREE.Group();
    if (!alt) {
      for (const t of teile) g.add(FSTOFF.gruppe(N, t));
      GB3D.LIVE.set(k, { group: g });
      scene.add(g);
    }
    const [x, y] = FPLATZ.ZELLE[k];
    g.position.set(x, 0, -y);
    g.visible = !!arm;
    g.updateMatrixWorld(true);
    if (arm) GBAU.state.items.push({ id: k, typ, x, y, az: 90 });
  }
}
const BR = (B) =>
  Object.assign({ l: 398, b: 250, h: 30, rille: true, unten: "schweizer" }, B);
const mess = () =>
  FIG.map((f) =>
    f.g.visible ? Math.round(1000 * (f.mess.hand || 0)) : null,
  ).join(" ");
const FF = {
  GGFRAESE,
  FIG,
  bogen(ids, o = {}) {
    neben(o.arm);
    GGFRAESE.zeig("fraese", {
      B: BR(o.B),
      lauf: false,
      mass: o.mass,
      film: o.film,
    });
    const S = GGFRAESE.S,
      P = S.prog,
      je = o.je || 4,
      M = [],
      Z = [];
    if (o.kam) GGFRAESE.kamera(o.kam);
    for (const id of ids)
      for (let i = 0; i < je; i++) {
        const s = P.schritte.find((q) => q.id === id),
          u = o.u ? o.u[i] : (i + 0.5) / je,
          q = { text: "" };
        if (!s && id !== "fertig") throw new Error("no step " + id);
        q.vor = () => {
          const dt = 1 / 20;
          if (id === "fertig") {
            if (!S.fertig) GGFRAESE.springe(P.t);
            const z = ((i + 0.5) * (o.sek || 12)) / je;
            while (S.schau < z) GGFRAESE.schritt(dt);
          } else {
            const z = s.t0 + u * s.t;
            if (S.t > z || S.t < s.t0 - 0.01)
              GGFRAESE.springe(Math.max(0, i ? s.t0 : s.t0 - 0.01));
            GGFRAESE.lauf(true);
            for (let n = 0; n < 900 && S.t < z - 1e-6; n++)
              GGFRAESE.schritt(dt);
            GGFRAESE.lauf(false);
          }
          for (let n = 0; n < 30; n++)
            GGFRAESE.schritt(id === "fertig" ? 0 : 0.05);
          const d = new WB.THREE.Vector3();
          cam.updateMatrixWorld(true);
          cam.getWorldDirection(d);
          const p = cam.position;
          Object.assign(q, {
            von: [p.x, -p.z, p.y],
            nach: [p.x + d.x, -p.z - d.z, p.y + d.y],
            fov: cam.fov,
          });
          M.push(
            [
              id,
              id === "fertig"
                ? S.schau.toFixed(1)
                : ((S.t - s.t0) / s.t).toFixed(2),
              S.blick,
              mess(),
            ].join(" "),
          );
          q.text = M[M.length - 1];
        };
        Z.push(q);
      }
    WB.tafel(Z, o.spalten || 4);
    return M.join(" | ");
  },
  // everything he does, picture by picture: hands beside what they hold (over 40 mm), how fast hands go (over 4 m/s), the board in the table, the screen, the little table, his
  // legs in the stand – for three sizes, at tempo 10 or as a chapter of the film
  pruef(o = {}) {
    const R = {},
      V = new WB.THREE.Vector3(),
      inv = new WB.THREE.Matrix4();
    for (const [name, B] of Object.entries({
      klein: { l: 348, b: 200, h: 30 },
      mittel: {},
      gross: { l: 498, b: 300, h: 35 },
    })) {
      neben(o.arm);
      GGFRAESE.zeig("fraese", { B: BR(B), film: o.film, mass: o.mass });
      const S = GGFRAESE.S,
        f = FIG[0],
        dt = 1 / 30,
        E = (R[name] = {}),
        alt = {},
        merk = (art, v, wo) => {
          if (!E[art] || v > E[art][0]) E[art] = [+v.toFixed(3), wo];
        },
        drin = (p, [x0, x1, y0, y1, z0, z1]) =>
          Math.min(
            p[0] - x0,
            x1 - p[0],
            p[1] - y0,
            y1 - p[1],
            p[2] - z0,
            z1 - p[2],
          );
      let hin = 0,
        t = 0;
      while (t < 400 && (S.fertig ? S.schau < (o.film ? 2.4 : 14) : true)) {
        const w = GGFRAESE.wo.s;
        // (the cutter's own way goes by quickly)
        if (w && w.art === "bahn" && !o.film)
          GGFRAESE.springe(w.t0 + w.t + 0.01);
        GGFRAESE.lauf(true);
        GGFRAESE.schritt(dt);
        t += dt;
        const G = GGFRAESE.rig.G,
          s = GGFRAESE.wo.s,
          wo =
            (S.fertig
              ? "fertig " + S.schau.toFixed(1)
              : s.id + " " + GGFRAESE.wo.anteil.toFixed(2)) +
            " " +
            t.toFixed(1) +
            "s";
        inv.copy(G.matrixWorld).invert();
        const ort = (v) => (v.applyMatrix4(inv), [v.x, -v.z, v.y]);
        if (f.mess.hand > 0.04) {
          hin += dt;
          if (hin > 0.6) merk("hand", f.mess.hand, wo);
        } else hin = 0;
        f.g.updateMatrixWorld(true);
        for (const k of [
          "LeftHand",
          "RightHand",
          "LeftFoot",
          "RightFoot",
          "LeftLeg",
          "RightLeg",
          "LeftUpLeg",
          "RightUpLeg",
        ]) {
          f.rig.n[k].b.getWorldPosition(V);
          const p = ort(V);
          if (alt[k]) {
            const v = Math.hypot(...p.map((x, i) => x - alt[k][i])) / dt;
            if (/Hand/.test(k) && t > 0.3) merk("tempo", v, k + " " + wo);
            if (o.spur && /Hand/.test(k) && v > o.spur && t > 0.3)
              console.log(name, k, v.toFixed(1), wo);
          }
          alt[k] = p;
          // the stand (on its legs it is open: only the plate, the frame, what lies on the lower shelf), the little table
          if (!/Hand/.test(k)) {
            const a =
              drin(p, [-0.4, 0.4, -0.52, 0.48, 0, 0.84]) +
              (/UpLeg/.test(k) ? 0.02 : 0.06);
            if (a > 0) merk("beine", a, k + " " + wo);
          } else {
            const a = drin(p, [-0.32, 0.32, -0.42, 0.42, 0.5, 0.845]);
            if (a > 0) merk("handImTisch", a, k + " " + wo);
          }
        }
        const N = GGFRAESE.netz,
          h = N.o.userData.ghBox.h;
        for (let i = 0; i < 8; i++) {
          V.set(
            i & 1 ? h[0] : -h[0],
            i & 2 ? h[2] : -h[2],
            i & 4 ? h[1] : -h[1],
          ).applyMatrix4(N.o.matrixWorld);
          const p = ort(V);
          for (const [was, K] of [
            ["brettImTisch", [-0.32, 0.32, -0.42, 0.42, 0.5, 0.8395]],
            ["brettImSchirm", [0.34, 0.66, 0.27, 0.59, 0.9, 1.29]],
            ["brettImTischchen", [-1.17, -0.55, 0.08, 0.52, 0.5, 0.7415]],
          ]) {
            if (o.arm && was === "brettImTischchen") continue;
            const a = drin(p, K);
            if (a > 0.001) merk(was, a, wo);
          }
        }
        if (!E.sekunden || !S.fertig) E.sekunden = +t.toFixed(1);
      }
      GGFRAESE.zu();
      while (S.an) GGFRAESE.schritt(dt);
    }
    return R;
  },
  film(o = {}) {
    let weiter = 0,
      t = 0,
      alt = null;
    const L = [];
    neben(o.arm);
    GGFRAESE.zeig("fraese", {
      B: BR(o.B),
      film: true,
      danach: () => weiter++,
      mass: o.mass,
    });
    const S = GGFRAESE.S,
      dt = 1 / 30;
    let fertig = 0;
    while (S.an && t < 200) {
      const s = GGFRAESE.wo.s;
      if (s && s.id !== alt) (L.push([s.id, 0, 0]), (alt = s.id));
      GGFRAESE.schritt(dt);
      t += dt;
      const e = L[L.length - 1];
      if (e && !S.fertig) ((e[1] += dt), (e[2] = Math.round(S.raffer)));
      if (S.fertig) fertig += dt;
    }
    return {
      sekunden: +t.toFixed(1),
      nachEnde: +fertig.toFixed(1),
      weiter,
      an: S.an,
      schritte: L.map(
        (e) => `${e[0]} ${e[1].toFixed(1)}${e[2] ? " (" + e[2] + "×)" : ""}`,
      ).join(" · "),
    };
  },
};
window.FF = FF;
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
