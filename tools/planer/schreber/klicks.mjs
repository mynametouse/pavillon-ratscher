// Allotments read from the photo (docs/planer/schreber.md): every drawn garden of the test windows as a click, and what the net answers round it.
//   node tools/planer/schreber/klicks.mjs <folder of planer_schreber_lernen: *_NN.png, *_NN.json, netz.json, netz.bin> <target folder> [gardens a window: 7]
// → <target>/<window>_<garden>.bin (two maps of 144 × 144 bytes: edge, inside) and .json { P: the garden in cells of the maps, fenster }. About a second a click. Needs ImageMagick.
// Real gardens: the folders stay outside the repository.
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { SCHREBERNETZ } from "../../../viz3/src/grund/karte/schreber_netz.js";
import { inhalt } from "./geo.mjs";
const [ordner, ziel, je = "7"] = process.argv.slice(2),
  spez = JSON.parse(readFileSync(ordner + "/netz.json")),
  b0 = readFileSync(ordner + "/netz.bin"),
  bytes = b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.length),
  n = 288,
  MPX = 0.25;
mkdirSync(ziel, { recursive: true });
let zahl = 0;
for (const f of readdirSync(ordner).filter((f) => /_\d+\.json$/.test(f))) {
  const name = f.slice(0, -5),
    { R, w, m } = JSON.parse(readFileSync(`${ordner}/${f}`)),
    b = (2 * w) / m,
    roh = `${ziel}/${name}.rgba`;
  execFileSync("convert", [
    `${ordner}/${name}.png`,
    "-depth",
    "8",
    "rgba:" + roh,
  ]);
  const d = readFileSync(roh);
  rmSync(roh);
  // (spread over the window, always the same ones)
  const L = R.map((P, id) => ({
    P,
    id,
    z: ((id * 7919 + 13) % 1009) / 1009,
  })).sort((a, b) => a.z - b.z);
  let k = 0;
  for (const { P, id, z } of L) {
    const a = Math.abs(inhalt(P));
    if (a < 90 || a > 900 || P.some((p) => p.some((v) => Math.abs(v) > w - 3)))
      continue;
    if (k++ >= +je) break;
    // somewhere in the garden, rather in its middle
    const c = [0, 1].map((i) => P.reduce((s, q) => s + q[i], 0) / P.length),
      v = ((id * 104729 + 7) % 1013) / 1013,
      e = P[id % P.length],
      kl = [
        c[0] + (e[0] - c[0]) * 0.5 * z,
        c[1] + (e[1] - c[1]) * 0.5 * v,
      ],
      X = new Uint8ClampedArray(4 * n * n),
      px = (kl[0] + w) / m,
      py = (w - kl[1]) / m,
      s = MPX / m,
      sp = (t) =>
        Math.max(
          0,
          Math.min(b - 1.001, t < 0 ? -t : t > b - 1 ? 2 * (b - 1) - t : t),
        );
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = sp(px + (i + 0.5 - n / 2) * s - 0.5),
          y = sp(py + (j + 0.5 - n / 2) * s - 0.5),
          p = Math.floor(x),
          q = Math.floor(y),
          fu = x - p,
          fv = y - q,
          o = (q * b + p) * 4;
        for (let t = 0; t < 3; t++)
          X[(j * n + i) * 4 + t] =
            (d[o + t] * (1 - fu) + d[o + 4 + t] * fu) * (1 - fv) +
            (d[o + b * 4 + t] * (1 - fu) + d[o + b * 4 + 4 + t] * fu) * fv;
        X[(j * n + i) * 4 + 3] = 255;
      }
    const A = SCHREBERNETZ.rechne(SCHREBERNETZ.norm(X, n), n, spez.lagen, bytes),
      zu = (M) => Buffer.from(Uint8Array.from(M, (v) => Math.round(v * 255)));
    writeFileSync(
      `${ziel}/${name}_${id}.bin`,
      Buffer.concat([zu(A.kante), zu(A.innen)]),
    );
    writeFileSync(
      `${ziel}/${name}_${id}.json`,
      JSON.stringify({
        P: P.map((p) => [
          (p[0] - kl[0]) / 0.5 + 72,
          (kl[1] - p[1]) / 0.5 + 72,
        ]),
        fenster: name,
      }),
    );
    zahl++;
  }
}
console.log(zahl, "clicks");
