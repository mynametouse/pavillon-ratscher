// The whole film „Vom Block zum Brett“ on the workbench, without the page: every step with the people in it, from the film's own cameras. window.FILM holds the calls:
//   WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs film a="FILM.bogen(['platten', 'leim-1', 'pressen'], { je: 3, spalten: 3 })"      these steps, 3 pictures each
//        … a="FILM.bogen(['oelen'], { je: 6, kam: 'ganz', wege: { oelen: 'tauch' }, B: { holz: 'raeucher' } })"      another camera, other ways, another board
//        … --js s="FILM.schritte({ wege: {…} })"      all steps with their seconds
// Stand-ins for the page: ersatz_film.mjs
import { WB } from "./buehne.js";
import { TICKS, cam } from "./ersatz_film.mjs";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { FABLAUF } from "../../viz3/src/fert/fert_ablauf.js";
import { GGFBLOCK } from "../../viz3/src/gg/gg_fertigung_block.js";
import "./station_szenen.js";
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
const mess = () =>
  FIG.map((f) => (f.g.visible ? Math.round(1000 * (f.mess.hand || 0)) : null));
function los(o = {}) {
  const wege = Object.assign({}, FABLAUF.STUFEN[0].wege, o.wege);
  GGFBLOCK.zeig({
    B: Object.assign(
      { l: 398, b: 250, h: 30, rille: true, unten: "schweizer" },
      o.B,
    ),
    wege,
    plan: 1,
    steht: () => true,
    lauf: false,
  });
  return GGFBLOCK.S.A;
}
const FILM = {
  GGFBLOCK,
  FIG,
  los,
  // every step of these stages (or ways) for a moment: what throws, what is no number     … --js p="FILM.pruef()"
  pruef(
    L = FABLAUF.STUFEN.map((q) => [q.id, q.wege]),
    Bs = [
      { holz: "raeucher", gravur: "Ratscher" },
      { l: 498, b: 300, h: 35 },
    ],
  ) {
    const R = [];
    for (const [name, wege] of L)
      for (const B of Bs) {
        let A;
        try {
          A = los({ wege, B });
        } catch (e) {
          R.push([name, "los", e.stack.split("\n").slice(0, 3).join(" ")]);
          continue;
        }
        const G = GGFBLOCK,
          alle = [];
        for (const s of A.schritte) {
          alle.push(s.id);
          for (const u of [0.02, 0.5, 0.98])
            try {
              G.springe(s.t0 + u * s.d);
              for (let i = 0; i < 4; i++) G.schritt(1 / 15);
              if (
                ![
                  cam.position.x,
                  cam.position.y,
                  cam.quaternion.x,
                  cam.fov,
                ].every(Number.isFinite)
              )
                R.push([name, s.id, u, "camera"]);
              for (const f of FIG)
                if (
                  f.g.visible &&
                  ![f.g.position.x, f.g.position.z, f.g.rotation.y].every(
                    Number.isFinite,
                  )
                )
                  R.push([name, s.id, u, "figure"]);
            } catch (e) {
              R.push([
                name,
                s.id,
                u,
                e.stack.split("\n").slice(0, 3).join(" "),
              ]);
            }
        }
        globalThis.fege?.();
        R.push([name, 'ok', A.schritte.length + ' Schritte', Math.round(A.d) + ' s', A.kapitel.map(k => k.name + (k.t0 < 0 ? '-' : '')).join(' '), alle.filter(q => /:/.test(q)).map(q => q.split(':')[0]).filter((q, i, l) => l.indexOf(q) === i).join(' ')]); // prettier-ignore
      }
    return R.map((r) => r.join(" | ")).join("\n");
  },
  schritte: (o) =>
    los(o)
      .schritte.map((s) => `${s.id} ${s.d.toFixed(1)}`)
      .join(" · "),
  bogen(ids, o = {}) {
    const A = los(o),
      je = o.je || 2,
      M = [],
      Z = [];
    for (const id of ids) {
      const s = A.von.get(id);
      if (!s) throw new Error("no step " + id);
      for (let i = 0; i < je; i++) {
        const u = o.u ? o.u[i] : (i + 0.5) / je,
          q = { text: "" };
        q.vor = () => {
          const S = GGFBLOCK.S,
            z = s.t0 + u * s.d;
          // (a run-up of two seconds: people walk to their places, hands arrive)
          if (!(S.t > s.t0 - 0.01 && S.t < z))
            GGFBLOCK.springe(Math.max(0, z - 2.2));
          if (o.kam) S.kam = o.kam;
          const dt = 1 / 15;
          for (let n = 0; n < 200 && S.t < z - 1e-6; n++) {
            S.t = Math.min(z, S.t + dt);
            GGFBLOCK.schritt(dt);
          }
          for (let n = 0; n < 6; n++) GGFBLOCK.schritt(1e-4);
          const d = new WB.THREE.Vector3();
          cam.updateMatrixWorld(true);
          cam.getWorldDirection(d);
          const p = cam.position;
          Object.assign(q, {
            von: [p.x, -p.z, p.y],
            nach: [p.x + d.x, -p.z - d.z, p.y + d.y],
            fov: cam.fov,
          });
          M.push([id, u.toFixed(2), ...mess()].join(" "));
          q.text = M[M.length - 1];
        };
        Z.push(q);
      }
    }
    WB.tafel(Z, o.spalten || 4);
    return M.join(" | ");
  },
};
window.FILM = FILM;
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
void TICKS;
