// The workbench page that follows one person through a real building step from close up: how the hands lie on parts and tools, where the feet stand.
//   node tools/werkbank/skizze_bild.mjs nah s10="NAH.reihe(9, 0, 12)"      step index, person 0…3, number of pictures
import { WB } from "./buehne.js";
import "./schau.js";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
const F = (w) => GGHAND.figur(w);
// the bungalow's gable for the extensions beside the winter garden (as in schau.js and in the unit test of gbau/gb_wg.js)
const uk = [-2.95, 0, 2.95].map((x) => [x, 3 - 0.42 * Math.abs(x)]);
const WIRT = {
  art: "giebel",
  vor: 0.5,
  uk,
  first: { x: 0, z: 3, tan: 0.42 },
  wandOk: 2.15,
  oeff: [
    { a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true },
    { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false },
  ],
};
const NAH = {
  // NAH.lade('wg') · NAH.lade('anbau-veranda') · NAH.lade('trockenmauer', { … })
  lade(typ = "wg", o = {}) {
    if (/^anbau-/.test(typ))
      o = { an: "bungalow", traufe: 1.96, form: "giebel", wirt: WIRT, ...o };
    return window.SCHAU.lade(typ, o);
  },
  // the steps in one line each: number, title, who does what
  liste: () =>
    window.SCHAU.B.W.schritte.map(
      (s, i) =>
        `${i + 1} ${s.titel} | ` +
        (s.griffe || [])
          .map((g) => g.wer + ":" + g.art + (g.teil ? "(" + g.teil + ")" : ""))
          .join(" "),
    ),
  // o: { von, bis: film seconds, dist, w1: angle from the way the person looks, hoch, nur: 'griff' | 'geh' … }
  reihe(i, w, n = 12, o = {}) {
    if (!window.SCHAU.B) NAH.lade();
    const B = window.SCHAU.B;
    B.zu(i);
    B.spiel(true);
    const t0 = o.von || 0,
      t1 = o.bis || B.D.dauer,
      z = [],
      log = [];
    for (let k = 0; k < n; k++) {
      const bis = t0 + ((t1 - t0) * (k + 0.5)) / n;
      z.push({
        vor: () => {
          while (B.i === i && B.tf < bis - 1e-3)
            B.takt(Math.min(1 / 24, bis - B.tf));
          const f = F(w),
            p = f.g.position,
            q = B.S.leute[w],
            az = (-f.g.rotation.y * 180) / Math.PI,
            a = ((az + (o.w1 ?? 55)) * Math.PI) / 180,
            d = o.dist || 3.4,
            hoch = p.y + (o.hoch ?? 0.9);
          z[k].von = [
            p.x + Math.sin(a) * d,
            -p.z + Math.cos(a) * d,
            hoch + 0.55,
          ];
          z[k].nach = [
            p.x + Math.sin((az * Math.PI) / 180) * 0.25,
            -p.z + Math.cos((az * Math.PI) / 180) * 0.25,
            hoch,
          ];
          const m = f.mess;
          z[k].text =
            `${B.tf.toFixed(1)} ${q.tut}${q.g ? ":" + q.g.art : ""}${q.trag ? " +Teil" : ""}`;
          log.push(
            [
              z[k].text,
              "h" + (m.hand * 1000).toFixed(0),
              "g" + m.gelenk.toFixed(0),
              "d" + m.dreh.toFixed(0),
            ].join(" "),
          );
        },
        von: [0, 0, 5],
        nach: [0, 0, 0],
        fov: o.fov || 38,
      });
    }
    WB.tafel(z, o.sp || 4);
    return log;
  },
};
// every grip of a step once, from close up, at the share k of its time; o: { sp, max, wer }
NAH.griffe = (i, o = {}) => {
  if (!window.SCHAU.B) NAH.lade();
  const B = window.SCHAU.B,
    L = [],
    log = [];
  B.zu(i);
  B.spiel(true);
  // first run: when who does what
  const offen = [null, null, null, null];
  const N = Math.ceil(B.D.dauer * 24);
  for (let k = 0; k < N && B.i === i; k++) {
    B.takt(1 / 24);
    B.S.leute.forEach((q, w) => {
      const a = q.tut === "griff" ? q.g.art + q.g.a : null;
      if (offen[w] && offen[w].k !== a) offen[w] = null;
      if (a && !offen[w])
        L.push((offen[w] = { k: a, art: q.g.art, w, a: B.tf, b: B.tf }));
      if (offen[w]) offen[w].b = B.tf;
    });
  }
  const M = L.filter(
    (x) =>
      (o.wer == null || x.w === o.wer) &&
      (!o.art || x.art === o.art) &&
      x.b > x.a,
  ).slice(o.ab || 0, (o.ab || 0) + (o.max || 16));
  M.forEach((x) => (x.t = x.a + (x.b - x.a) * (o.k ?? 0.6)));
  M.sort((a, b) => a.t - b.t);
  B.zu(i);
  B.spiel(true);
  const z = M.map((x, k) => ({
    vor: () => {
      while (B.i === i && B.tf < x.t - 1e-3)
        B.takt(Math.min(1 / 24, x.t - B.tf));
      const f = F(x.w),
        p = f.g.position,
        az = (-f.g.rotation.y * 180) / Math.PI,
        a = ((az + (o.w1 ?? 60) * (k % 2 && !o.eins ? -1 : 1)) * Math.PI) / 180,
        d = o.dist || 3.2,
        hoch = p.y + (o.hoch ?? 0.85);
      z[k].von = [p.x + Math.sin(a) * d, -p.z + Math.cos(a) * d, hoch + 0.6];
      z[k].nach = [
        p.x + Math.sin((az * Math.PI) / 180) * 0.3,
        -p.z + Math.cos((az * Math.PI) / 180) * 0.3,
        hoch,
      ];
      z[k].text = `${i + 1} ${x.t.toFixed(1)}s ${f.name} ${x.art}`;
      const m = f.mess;
      log.push(
        [
          z[k].text,
          "h" + (m.hand * 1000).toFixed(0),
          "g" + m.gelenk.toFixed(0),
          "d" + m.dreh.toFixed(0),
        ].join(" "),
      );
    },
    von: [0, 0, 5],
    nach: [0, 0, 0],
    fov: 38,
  }));
  WB.tafel(z, o.sp || 4);
  return log;
};
// steps played through in numbers: the worst of every grip and every carrying, only what is over a limit
//   NAH.messe(0, 40)  → „11 Falko setzen firststiel-h  Hand 0.31 m · Gelenk 92° · …“
// hand: metres from the hand to where it should lie (the median of the grip) · fuss: metres a standing foot slides from one picture to the next
NAH.messe = (von = 0, bis = von, o = {}) => {
  if (!window.SCHAU.B) NAH.lade();
  const B = window.SCHAU.B,
    aus = [],
    fps = o.fps || 24,
    med = L => L.sort((a, b) => a - b)[Math.floor(L.length / 2)] || 0,
    max = L => Math.max(0, ...L);
  for (let i = von; i <= bis; i++) {
    B.zu(i);
    B.spiel(true);
    const G = new Map();
    const N = Math.ceil(B.D.dauer * fps);
    const alt = [0, 1, 2, 3].map(() => null);
    for (let k = 0; k < N && B.i === i; k++) {
      B.takt(1 / fps);
      B.S.leute.forEach((q, w) => {
        const f = F(w);
        if (!f.g.visible) return;
        const key = q.tut === 'griff' ? `${f.name} ${q.g.art} ${q.g.teil || ''}` : q.trag ? `${f.name} (${q.tut}) trägt` : `${f.name} (${q.tut})`,
          m = f.mess,
          e = G.get(key) || G.set(key, { n: 0, hand: [], gelenk: [], spitze: [], fuss: [], bock: 0 }).get(key);
        e.n++;
        e.hand.push(m.hand);
        e.gelenk.push(m.gelenk);
        e.spitze.push(m.spitze);
        e.fuss.push(m.fuss);
        const P = ['LeftFoot', 'RightFoot'].map(b => f.rig.n[b].wp.clone());
        alt[w] = P;
        const K = f._.K;
        if (K && K.bock) e.bock = K.bock;
      });
    }
    for (const [k, e] of G) {
      const h = med(e.hand),
        hx = max(e.hand),
        g = med(e.gelenk);
      if (h > (o.hand ?? 0.03) || g > (o.gelenk ?? 75) || o.alles)
        aus.push(`${i + 1} ${k}  Hand ${h.toFixed(3)} (max ${hx.toFixed(2)}) Gelenk ${g.toFixed(0)}° n ${e.n}`);
    }
  }
  return aus;
};
window.NAH = NAH;
