// How good are the outlines (docs/planer/schreber.md)?   node tools/planer/schreber/miss.mjs <folder of klicks.mjs>            says it
//                                                        node tools/planer/schreber/miss.mjs <folder of klicks.mjs> <table>    writes the candidates for passen.py
import {
  closeSync,
  openSync,
  readFileSync,
  readdirSync,
  writeSync,
} from "node:fs";
import { SCHREBERBILD } from "../../../viz3/src/grund/karte/schreber_bild.js";
import { iou } from "./geo.mjs";
const [ordner, tabelle] = process.argv.slice(2),
  N = 144,
  z = { n: 0, eins: 0, zwei: 0, vier: 0, gut: 0, summe: 0, best: 0, ms: 0 },
  aus = tabelle && openSync(tabelle, "w");
for (const f of readdirSync(ordner).filter((f) => f.endsWith(".json"))) {
  const J = JSON.parse(readFileSync(`${ordner}/${f}`)),
    r = readFileSync(`${ordner}/${f.replace(".json", ".bin")}`),
    [K, I] = [r.subarray(0, N * N), r.subarray(N * N)].map((b) =>
      Float32Array.from(b, (v) => v / 255),
    );
  if (aus) {
    const C = [];
    SCHREBERBILD.rechtecke(K, I, N, 0.5, 72, 72, (g, ...wo) =>
      C.push([
        g.reduce((s, v, i) => s + v * SCHREBERBILD.WERT[i], 0),
        g,
        wo,
      ]),
    );
    C.sort((a, b) => b[0] - a[0]);
    for (const [s, g, wo] of [
      ...C.slice(0, 300),
      ...C.filter((_, i) => i > 300 && i % 997 === 0).slice(0, 30),
    ])
      writeSync(
        aus,
        [
          z.n,
          J.fenster,
          iou(SCHREBERBILD.ecken(0.5, 72, 72, ...wo), J.P).toFixed(4),
          s.toFixed(4),
          ...g.slice(1).map((v) => v.toFixed(4)),
          ...wo.map((v, i) => (i ? v - 72 : v)),
        ].join("\t") + "\n",
      );
  }
  const t = performance.now(),
    q = SCHREBERBILD.passe(K, I, N, 0.5, 72, 72).map((p) => iou(p.P, J.P));
  z.ms += performance.now() - t;
  z.n++;
  z.summe += q[0] || 0;
  z.best += Math.max(0, ...q);
  z.gut += (q[0] || 0) > 0.6;
  z.eins += (q[0] || 0) > 0.7;
  z.zwei += Math.max(0, ...q.slice(0, 2)) > 0.7;
  z.vier += Math.max(0, ...q) > 0.7;
}
if (aus) closeSync(aus);
const p = (v) => Math.round((100 * v) / z.n) + " %";
console.log(
  `${z.n} clicks, ${Math.round(z.ms / z.n)} ms each. First proposal: ${(z.summe / z.n).toFixed(3)} in common on average, over 0.6 ${p(z.gut)}, over 0.7 ${p(z.eins)}; one of two over 0.7 ${p(z.zwei)}, one of four ${p(z.vier)} (best of four ${(z.best / z.n).toFixed(3)})`,
);
