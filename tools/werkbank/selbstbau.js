// The workbench page of one's own hands at the building itself (gg/gg_selbst_bau.js): the level, the braces, drill, screw, nail – at a real step.
//   node tools/werkbank/skizze_bild.mjs selbstbau a="BAUS.neu('laube',5,'waage')" …     then the same calls as SELBST (tools/werkbank/selbst.js)
let fertig = 0;
Object.defineProperty(globalThis, "FERTIG", {
  configurable: true,
  get: () => fertig >= 3,
  set: (v) => v && fertig++,
});
await import("./schau.js");
while (fertig < 1) await new Promise((r) => setTimeout(r, 30));
await import("./selbst.js");
while (fertig < 2) await new Promise((r) => setTimeout(r, 30));
const { WB } = await import("./buehne.js");
const { GGSKERN } = await import("../../viz3/src/gg/gg_selbst_kern.js");
const { GGSREIN } = await import("../../viz3/src/gg/gg_selbst_rein.js");
await import("../../viz3/src/gg/gg_selbst_bau.js");
const { SCHAU, SELBST } = window;
let typJetzt = "";
const BAUS = {
  // the first task of this kind in this step of this building
  neu(typ, i, art, o = {}) {
    if (SELBST.K) SELBST.K.ende();
    if (typ !== typJetzt) SCHAU.lade(typ, {});
    typJetzt = typ;
    const B = SCHAU.B;
    B.hand = true;
    B.zu(i);
    if (o.wer !== undefined) SELBST.wer = o.wer;
    SELBST.FIG.forEach((f, k) => (f.g.visible = k === SELBST.wer));
    for (const w of [3, 4, 5]) window.GGHAND.figur(w).g.visible = false;
    const L =
        art === "einpassen"
          ? [{ art, teil: null, name: "", g: null }]
          : GGSREIN.aufgaben(B.W, i).filter((a) => a.art === art),
      a = L[o.nr || 0];
    if (art === "einpassen") {
      window.GGHAND.figur(SELBST.wer ? 0 : 1).g.visible = true;
      o = { w: SELBST.wer, ...o };
    }
    if (!a)
      return {
        nichts: GGSREIN.aufgaben(B.W, i).map((q) => q.art),
        titel: B.W.schritte[i].titel,
      };
    const K = GGSKERN.stelle(SELBST.U, B, a, o);
    SELBST.setze(K);
    K.beginne(art);
    return {
      titel: B.W.schritte[i].titel,
      teil: K.S.id,
      an: a.g && a.g.an,
      ort: K.P.ort,
      stehend: !!K.S.lehne,
      oben: K.S.oben,
    };
  },
  // the picture through the worker's eyes; from outside (von, nach in the workplace's frame)
  auge() {
    SELBST.ich(true);
    const k = SELBST.K.kam;
    WB.blick(k.p, k.z, k.fov, WB.W / WB.H);
    WB.bild();
    const S = SELBST.K.S;
    return [S.ph, S.ziel, S.id, S.lehne ? S.lehne.slice() : S.n, S.blase && S.blase.x, S.hinweis];
  },
  // the pointer moved until the bubble stands: a patient hand (richtung 0: left and right, 1: up and down), t seconds
  ruhig(t, ab = 0) {
    const K = SELBST.K,
      S = K.S;
    for (let i = 0; i < t * 30; i++) {
      const w = S.lehne ? S.lehne[S.seite] : S.n,
        q = Math.abs(w - ab) > 0.35 ? -0.005 * Math.sign(w - ab) : 0;
      K.zeiger(K.P.zeig[0] + (S.lehne ? q : 0), K.P.zeig[1] + (S.lehne ? 0 : q));
      K.takt(1 / 30);
    }
    return S.lehne ? S.lehne.slice() : S.n;
  },
  // which steps of a building offer which work
  liste(typ, art) {
    if (typ !== typJetzt) SCHAU.lade(typ, {});
    typJetzt = typ;
    const W = SCHAU.B.W;
    return W.schritte
      .map((s, i) => [
        i,
        s.titel,
        GGSREIN.aufgaben(W, i)
          .map((a) => a.art)
          .join(" "),
      ])
      .filter((q) => !art || q[2].includes(art));
  },
};
window.BAUS = BAUS;
window.FERTIG = true;
export { BAUS, WB };
