// The workbench page of the production's scenes (gg/gg_fertigung_station.js): people at the machines, without the app. window.STAT holds the calls:
//   SZENEN=laser WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs station laser="STAT.bogen('laser')"      every step of a scene from its own camera, a contact sheet
//        … x="STAT.bogen('laser', { n: 16, spalten: 4, ab: 'brennen', bis: 'raus', B: { l: 498, b: 300, h: 35, weg: 'vier' } })"      n pictures, from this step to that one, another
//                                                                                                                                      board, another way
//        … y="STAT.rund('laser', 'einlegen', 0.5, { um: [0, 0.3, 0.95], r: 2.4, B })"              one moment from four sides
//        … --js p="STAT.pruef('laser')"                                                           the whole scene for three sizes and all its ways: hands, floor, triangles
//        … --js z="STAT.liste()"                                                                  all scenes with their steps and seconds
// Under every picture: how far the hands are from what they hold (mm; over 40 one sees it) – falko, christoph.
import { WB } from "./buehne.js";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { FBRETT } from "../../viz3/src/fert/fert_brett.js";
import { FSTATION } from "../../viz3/src/fert/fert_station.js";
import { GGFSTAT } from "../../viz3/src/gg/gg_fertigung_station.js";
import "./station_szenen.js";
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
let H = null;
function neu(id, B0 = {}) {
  if (H) GGFSTAT.frei(H);
  H = null;
  globalThis.fege?.();
  const D = FSTATION.L.find((d) => d.id === id);
  if (!D) throw new Error("no such scene: " + id);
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
    ),
    // (a place that does several steps says itself which ways it means; B0.wege: some of them otherwise)
    wege = D.beispiel
      ? Object.assign({}, D.beispiel, B0.wege)
      : Object.fromEntries(D.von.map((k) => [k, B0.weg || D.wege[0]])),
    S = { B, wege };
  H = GGFSTAT.bau(G0, null, S);
  const L = FSTATION.folge(
    D.von.find((k) => D.wege.includes(wege[k])),
    B,
    wege,
    5,
  );
  let t = 0;
  for (const s of L) ((s.t0 = t), (t += s.d));
  for (const f of FIG) (f.traegt(null), (f.g.visible = false));
  return { D, L, t, S };
}
// the film up to second t, picture by picture, so that people walk and hands arrive
const DT = 1 / 15;
let FEGE = 0;
const bei = (Q, t) => Q.L.findLast((q) => q.t0 <= t + 1e-9);
function lauf(Q, von, bis, je) {
  for (let t = von; t <= bis + 1e-9; t += DT) {
    const s = bei(Q, t);
    GGFSTAT.stelle(H, s, Math.min(1, (t - s.t0) / s.d), Q.S);
    GGFSTAT.leute(H, DT);
    if (je) je(s, t);
    if (!(++FEGE % 120)) globalThis.fege?.(); // (several of these run beside a browser: the memory is small)
  }
  return bei(Q, bis);
}
const mess = () =>
  FIG.map((f) => (f.g.visible ? Math.round(1000 * (f.mess.hand || 0)) : null));
const STAT = {
  FIG,
  // how much floor a scene takes (cm, its own frame): its furniture without the boards, and where people stand and walk
  fuss(id, weg) {
    const Q = neu(id, weg ? { weg } : {}),
      K = [1e9, -1e9, 1e9, -1e9, 0],
      M = [1e9, -1e9, 1e9, -1e9],
      box = new WB.THREE.Box3(),
      q = new WB.THREE.Box3();
    lauf(Q, 0, Q.t, (s, t) => {
      for (const w of H.o.leute || []) if (w) { M[0] = Math.min(M[0], w.x); M[1] = Math.max(M[1], w.x); M[2] = Math.min(M[2], w.y); M[3] = Math.max(M[3], w.y); } // prettier-ignore
      if (Math.round(t / DT) % 10) return;
      const Z = H.z;
      Z.G.updateMatrixWorld(true);
      box.makeEmpty();
      const geh = (o) => {
        if (!o.visible || o.userData.lose) return;
        if (o.isMesh && o.geometry.attributes.position.count) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        }
        for (const c of o.children) geh(c);
      };
      geh(Z.G);
      K[0] = Math.min(K[0], box.min.x);
      K[1] = Math.max(K[1], box.max.x);
      K[2] = Math.min(K[2], -box.max.z);
      K[3] = Math.max(K[3], -box.min.z);
      K[4] = Math.max(K[4], box.max.y); // prettier-ignore
    });
    const cm = (L) => L.map((v) => Math.round(v * 100));
    return { id, weg: Object.values(Q.S.wege)[0], kasten: cm(K), leute: cm(M) };
  },
  FSTATION,
  liste: () => FSTATION.L.map(d => `${d.id} (${d.von.join('+')}: ${d.wege.join(', ')}) ` + d.schritte0(FBRETT.ok({}), d.wege[0], {}).map(s => `${s[0]} ${s[1]} s`).join(' · ')), // prettier-ignore
  bogen(id, o = {}) {
    const Q = neu(id, o.B),
      n = o.n || 12,
      a = o.ab ? Q.L.find((s) => s.teil === o.ab).t0 : 0,
      e = o.bis ? ((s) => s.t0 + s.d)(Q.L.find((q) => q.teil === o.bis)) : Q.t,
      M = [],
      Z = [];
    let t = 0;
    for (let i = 0; i < n; i++) {
      const ziel = a + ((i + 0.5) / n) * (e - a),
        q = { text: "" };
      q.vor = () => {
        const s = lauf(Q, t, ziel);
        t = ziel + DT;
        const [von, nach, fov] = GGFSTAT.blick(
          H,
          s,
          Math.min(1, (ziel - s.t0) / s.d),
        );
        Object.assign(q, {
          von: o.von || von,
          nach: o.nach || nach,
          fov: o.fov || fov,
        });
        M.push([s.teil + " " + ((ziel - s.t0) / s.d).toFixed(2), ...mess()]);
        q.text = o.ohne ? "" : M[M.length - 1].join(" ");
      };
      Z.push(q);
    }
    WB.tafel(Z, o.spalten || 4);
    return M.map((q) => q.join(" ")).join(" | ");
  },
  rund(id, teil, u = 0.5, o = {}) {
    const Q = neu(id, o.B),
      s = Q.L.find((q) => q.teil === teil),
      m = o.um || [0, 0.4, 0.95],
      r = o.r || 2.4;
    lauf(Q, 0, s.t0 + u * s.d);
    WB.tafel([30, 120, 210, 300].map(w => ({ von: [m[0] + r * Math.sin((w * Math.PI) / 180), m[1] + r * Math.cos((w * Math.PI) / 180), m[2] + 0.6], nach: m, fov: o.fov || 40, text: `${teil} ${u} von ${w}°` })), 2); // prettier-ignore
    return mess();
  },
  // hands: a hand that has had 0.7 s to get there and is still more than 40 mm off, step by step; floor: somebody stands in a machine (D.sperr) or outside the stage; how much there is to draw
  pruef(id) {
    const D = FSTATION.L.find((d) => d.id === id),
      R = [];
    // (a place that does several steps: with all of them, and with some of them done elsewhere)
    const AUS = { "planen-o": "-", "planen-u": "-" },
      FAELLE = !D.beispiel
        ? D.wege.map((weg) => ({ weg }))
        : [{}, { wege: AUS }, { wege: { ...AUS, schweizer: "-" } }, { wege: { ...AUS, rille: "-", kante: "-" } }, { wege: { rille: "-", kante: "-", schweizer: "-" } }, { unten: "fase" }]; // prettier-ignore
    for (const fall of FAELLE)
      for (const [name, B] of Object.entries({
        klein: { l: 348, b: 200, h: 30 },
        mittel: { l: 398, b: 250, h: 30 },
        gross: { l: 498, b: 300, h: 35 },
      })) {
        const Q = neu(id, Object.assign({}, fall, B)),
          seit = [0, 0],
          war = [null, null],
          schlecht = {},
          boden = {};
        lauf(Q, 0, Q.t, (s, t) => {
          const m = mess(),
            L = H.o.leute || [];
          FIG.forEach((f, i) => {
            const w = L[i],
              k = w ? [w.e ? w.e.uuid : "", !!w.l, !!w.r].join() : null;
            if (k !== war[i]) ((war[i] = k), (seit[i] = t));
            if (!w) return;
            if (m[i] > 40 && t - seit[i] > 0.7)
              schlecht[s.teil + ["/falko", "/christoph"][i]] = Math.max(
                schlecht[s.teil + ["/falko", "/christoph"][i]] || 0,
                m[i],
              );
            if (![w.x, w.y].every(Number.isFinite)) boden[s.teil] = "NaN";
            if (Math.abs(w.x) > 2.7 || w.y > 2.2 || w.y < -1.6)
              boden[s.teil] =
                "ausserhalb " + w.x.toFixed(1) + " " + w.y.toFixed(1);
            for (const [x0, x1, y0, y1] of Q.D.sperr ||
              GGFSTAT.SZENEN.get(id).sperr ||
              [])
              if (
                w.x > x0 - 0.1 &&
                w.x < x1 + 0.1 &&
                w.y > y0 - 0.1 &&
                w.y < y1 + 0.1
              )
                boden[s.teil] =
                  "in der Maschine " + w.x.toFixed(2) + " " + w.y.toFixed(2);
          });
        });
        let dreiecke = 0,
          netze = 0;
        H.G.traverse((o) => {
          if (!o.isMesh) return;
          netze++;
          const g = o.geometry;
          dreiecke +=
            ((g.index ? g.index.count : g.attributes.position.count) / 3) *
            (o.isInstancedMesh ? o.count : 1);
        });
        R.push({
          weg: fall.weg || JSON.stringify(fall),
          name,
          s: Q.t,
          haende: schlecht,
          boden,
          dreiecke: Math.round(dreiecke),
          netze,
        });
      }
    return R;
  },
};
window.STAT = STAT;
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
