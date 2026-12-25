// The whole film „Vom Block zum Brett“ on the workbench, without the page: every step with the people in it, from the film's own cameras. window.FILM holds the calls:
//   WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs film a="FILM.bogen(['platten', 'leim-1', 'pressen'], { je: 3, spalten: 3 })"      these steps, 3 pictures each
//        … a="FILM.bogen(['oelen'], { je: 6, kam: 'ganz', wege: { oelen: 'tauch' }, B: { holz: 'raeucher' } })"      another camera, other ways, another board
//        … --js s="FILM.schritte({ wege: {…} })"      all steps with their seconds
//        … --js h="FILM.halle({ stufe: 'linie' })"    how long the workshop takes to set up, its still pictures, nets, triangles, the trips
//        stufe: 'heute' … 'linie' takes that stage's ways; fraese: false – no router; the garden round it: ORTE, GBAU.state.items of ersatz_film.mjs (window.GARTEN)
// Stand-ins for the page: ersatz_film.mjs
import { WB } from "./buehne.js";
import { GB3D, GBAU, ORTE, STUECKE, TICKS, cam } from "./ersatz_film.mjs";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { FABLAUF } from "../../viz3/src/fert/fert_ablauf.js";
import { GGFBLOCK } from "../../viz3/src/gg/gg_fertigung_block.js";
import { GGFHALLE } from "../../viz3/src/gg/gg_fertigung_halle.js";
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
  const wege = Object.assign(
    {},
    FABLAUF.STUFEN.find((q) => q.id === (o.stufe || "heute")).wege,
    o.wege,
  );
  GGFBLOCK.zeig({
    B: Object.assign(
      { l: 398, b: 250, h: 30, rille: true, unten: "schweizer" },
      o.B,
    ),
    wege,
    plan: 1,
    stufe: o.stufe || "",
    steht: () => o.fraese !== false,
    fraese: (q) => ((FILM.auftrag = q), true),
    lauf: false,
    gleich: true,
  });
  return GGFBLOCK.S.A;
}
const FILM = {
  GGFBLOCK,
  STUFEN: FABLAUF.STUFEN,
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
  halle(o) {
    const t0 = performance.now();
    los(o);
    const S = GGFBLOCK.S;
    return {
      ms: Math.round(performance.now() - t0),
      bau: S.msBau,
      halle: Math.round(S.msHalle),
      ...GGFHALLE.zahl(S.halle),
      plaetze: S.halle.plan.L.map(
        (e) => e.id + " " + e.x + "/" + e.y + "/" + e.az,
      ).join(", "),
      worte: GGFHALLE.worte(S.halle),
      wege: S.A.schritte
        .filter((s) => s.fahrt)
        .map(
          (s) =>
            `${s.id} ${s.fahrt.a}>${s.fahrt.b} ${s.fahrt.was} ${s.fahrt.zu} ${s.fahrt.n} ${s.fahrt.m.toFixed(1)}m ${s.d.toFixed(1)}s „${s.text}“`,
        ),
      d: Math.round(S.A.d),
    };
  },
  // hands farther than `ab` millimetres from what they should hold, at every step of these stages or at those that match     … --js g="FILM.haende(['linie'], /^fahrt/)"
  haende(L = FABLAUF.STUFEN.map((q) => q.id), nur = /./, ab = 40) {
    const R = [];
    for (const stufe of L) {
      const A = los({ stufe, B: { holz: "raeucher", gravur: "Ratscher" } });
      let n = 0,
        weit = 0;
      for (const s of A.schritte) {
        if (!nur.test(s.id)) continue;
        for (const u of [0.3, 0.62, 0.95]) {
          const z = s.t0 + u * s.d;
          GGFBLOCK.springe(Math.max(0, z - 1.6));
          for (let i = 0; i < 26; i++) {
            GGFBLOCK.S.t = Math.min(z, GGFBLOCK.S.t + 1 / 15);
            GGFBLOCK.schritt(1 / 15);
          }
          const m = mess();
          n++;
          weit = Math.max(weit, ...m);
          if (Math.max(...m) > ab) R.push(`  ${stufe} ${s.id} ${u}: ${m.join(" ")}`); // prettier-ignore
        }
      }
      R.push(`${stufe}: ${n} Stellen, höchstens ${weit} mm`);
    }
    return R.join("\n");
  },
  // The two old machines pushed and turned, the mill turned, another one of the draft beside today's: only the film's copy may be seen, right where the entry says     … --js d="FILM.doppelt()"
  doppelt() {
    const T = WB.THREE,
      alt = ORTE.map((e) => Object.assign({}, e)),
      R = [],
      p = new T.Vector3(),
      q = new T.Vector3(),
      ding = (e) => {
        const g = new T.Group();
        g.add(new T.Mesh(new T.BoxGeometry(0.9, 1.3, 0.9)));
        g.position.set(e.x, 0.65, -e.y);
        WB.scene.add(g);
        return g;
      },
      stell = (typ, v) =>
        Object.assign(
          ORTE.find((e) => e.typ === typ),
          v,
        ),
      SAND = "ws-trommelschleifer",
      KREIS = "ws-tischkreissaege",
      FALL = {
        "wie heute": () => {},
        "verschoben, gedreht": () => {
          stell("ws-blockbandsaege", { x: 3, y: -1, az: 98 });
          stell(SAND, { x: 5.4, y: 1.6, az: 71 });
          stell(KREIS, { x: 4.4, y: -3.4, az: 200 });
        },
        "eigener im Entwurf": () => {
          stell(SAND, { weg: true });
          ORTE.push({ typ: SAND, key: "g:12", id: 12, x: 1.6, y: 3, az: 110, o: {}, w: 1.1, d: 0.7 }); // prettier-ignore
        },
        "beide fast am selben Fleck": () => {
          stell("ws-blockbandsaege", { az: 98 });
          ORTE.push({ typ: SAND, key: "g:12", id: 12, x: 1.35, y: 2.2, az: 98, o: {}, w: 1.1, d: 0.7 }); // prettier-ignore
        },
      };
    for (const [name, tu] of Object.entries(FALL)) {
      ORTE.splice(0, ORTE.length, ...alt.map((e) => Object.assign({}, e)));
      tu();
      const D = [];
      for (const e of ORTE) {
        const g = ding(e);
        D.push([e, g]);
        if (e.weg) g.visible = false;
        if (e.heute) STUECKE.set(e.key, { g });
        else {
          GBAU.state.items.push({ id: e.id, typ: e.typ, x: e.x, y: e.y, az: e.az, o: {} }); // prettier-ignore
          GB3D.LIVE.set(e.id, { group: g });
        }
      }
      const A = los(),
        st = GGFBLOCK.rig.H.st;
      for (const [k, typ, id] of [
        ["trommel", SAND, "trommel-o"],
        ["saege", KREIS, "saeumen"],
      ]) {
        GGFBLOCK.springe(A.von.get(id).t0 + 1);
        for (let i = 0; i < 3; i++) GGFBLOCK.schritt(1 / 15);
        const e = ORTE.find((w) => w.typ === typ && !w.weg),
          c = st[k];
        c.updateWorldMatrix(true, false);
        c.getWorldPosition(p);
        q.set(1, 0, 0).transformDirection(c.matrixWorld);
        const az = (Math.atan2(q.x, -q.z) * 180) / Math.PI,
          da = ((((az - e.az) % 360) + 540) % 360) - 180,
          mm = Math.round(1000 * Math.hypot(p.x - e.x, -p.z - e.y));
        R.push(`${name}: ${k} ${mm} mm, ${da.toFixed(1)}° daneben, Kopie ${c.visible ? "da" : "FEHLT"}, noch zu sehen: ${D.filter(([w, g]) => w.typ === typ && g.visible).length}`); // prettier-ignore
      }
      GGFBLOCK.zu();
      R.push(`  danach wieder da: ${D.filter(([w, g]) => !w.weg && g.visible).length} von ${D.filter(([w]) => !w.weg).length}`); // prettier-ignore
      for (const [, g] of D) g.removeFromParent();
      STUECKE.clear();
      GB3D.LIVE.clear();
      GBAU.state.items.length = 0;
    }
    ORTE.splice(0, ORTE.length, ...alt);
    return R.join("\n");
  },
  // The router stands in the garden: the film hands over to it, the workshop stays; it goes on afterwards, or all of it is closed     … --js f="FILM.anDerFraese()"
  anDerFraese(stufe = "halb") {
    const G = GGFBLOCK,
      S = G.S,
      R = [],
      halle = () => WB.scene.children.filter((e) => /^fert-/.test(e.name)).map((e) => e.name + (e.visible ? "" : " (zu)")).join(", "), // prettier-ignore
      wie = (w) => R.push(`${w}: an ${S.an}, ruht ${S.ruht}, Schritt ${S.an ? G.wo.s.id : "–"}, im Garten: ${halle()}`), // prettier-ignore
      hin = () => {
        G.springe(S.A.halt - 0.4);
        G.lauf(true);
        for (let i = 0; i < 60 && !S.ruht; i++) G.schritt(1 / 15);
      };
    GBAU.state.items.push({ id: 7, typ: "fert-fraese", x: -6, y: 3.45, az: 270, o: {} }); // prettier-ignore
    GB3D.LIVE.set(7, { group: new WB.THREE.Group() });
    const A = los({ stufe }),
      p = S.halle.plan.ort.fraese;
    R.push(`Fräse bei ${p.x}/${p.y}/${p.az}, Fahrt dorthin: ${A.schritte.filter((s) => s.fahrt && (s.fahrt.a === "fraese" || s.fahrt.b === "fraese")).map((s) => `${s.id} ${s.fahrt.a}>${s.fahrt.b}`)}`); // prettier-ignore
    hin();
    wie("an der Fräse");
    for (const x of [0, 1, 2]) {
      cam.position.set(-6 + x, 1.6, 0.4);
      cam.updateMatrixWorld(true);
      for (const f of TICKS) f(0.4);
      R.push(`  für den Blick weg: ${[...S.halle.weg].map((b) => b.id)}`);
    }
    FILM.auftrag.danach();
    wie("weiter");
    hin();
    FILM.auftrag.zu();
    wie("geschlossen");
    GBAU.state.items.length = 0;
    GB3D.LIVE.clear();
    return R.join("\n");
  },
  schritte: (o) =>
    los(o)
      .schritte.map((s) => `${s.id} ${s.d.toFixed(1)}`)
      .join(" · "),
  // the workshop at the moment u of a step from anywhere, in the frame of the saw: views [[eye x, y, z, aim x, y, z, angle] …]     … k="FILM.von('fahrt-3', 0.6, [[-2, 2, 2, -2.6, 0, 0.6]], { stufe: 'halb' })"
  von(id, u, L, o = {}) {
    const A = los(o),
      s = A.von.get(id);
    GGFBLOCK.springe(s.t0 + u * s.d);
    for (let n = 0; n < 6; n++) GGFBLOCK.schritt(1e-4);
    const G = GGFBLOCK.rig.G,
      v = new WB.THREE.Vector3(),
      ort = ([x, y, z]) => (G.localToWorld(v.set(x, z, -y)), [v.x, -v.z, v.y]);
    if (o.alles) GGFHALLE.sicht(GGFBLOCK.S.halle, [], []);
    WB.tafel(
      L.map((q, i) => ({ text: `${id} ${u} ${i}`, von: ort(q), nach: ort(q.slice(3)), fov: q[6] || 45 })), // prettier-ignore
      o.spalten || 3,
    );
    return A.d;
  },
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
          const n1 = ids.length * je,
            sp = o.spalten || 4;
          cam.aspect = WB.W / sp / (WB.H / Math.ceil(n1 / sp));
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
window.GARTEN = { ORTE, GBAU, GB3D, STUECKE };
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
void TICKS;
