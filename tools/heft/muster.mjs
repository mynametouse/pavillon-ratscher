// The building booklet of a building without the app and without a browser: writes the HTML (gbau/gb_heft_seiten.js), pictures included.
//   node tools/heft/muster.mjs wintergarten out/heft.html            the winter garden at the gable of the bungalow
//   node tools/heft/muster.mjs laube out/laube.html '{"w":4,"d":3}'  any type of the catalogue with options (needs a plan: gbau/gb_werk.js)
//   … then: bash tools/browser_lock.sh python3 tools/heft/pdf.py out/heft.html "out/Bauheft.pdf"
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../viz3/src/gbau/'),
  PLAN = process.env.HEFT_PLAN || SRC; // where the building and its plan come from (another worktree: its folder viz3/src/gbau/)
const lade = async (f, k, von = SRC) => (await import(von + f))[k];
// ---- a small PNG writer: flat fills with few colours → a palette
const T = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = b => {
  let c = -1;
  for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const stueck = (t, d) => {
  const b = Buffer.concat([Buffer.from(t, 'latin1'), d]),
    l = Buffer.alloc(4),
    q = Buffer.alloc(4);
  l.writeUInt32BE(d.length);
  q.writeUInt32BE(crc(b));
  return Buffer.concat([l, b, q]);
};
export function png(w, h, rgba) {
  const px = new Uint32Array(rgba.buffer, rgba.byteOffset, w * h),
    M = new Map(),
    P = [];
  let idx = Buffer.alloc((w + 1) * h);
  for (let y = 0, k = 0; y < h && idx; y++)
    for (let x = 0; x < w; x++, k++) {
      let i = M.get(px[k]);
      if (i === undefined) {
        i = P.length;
        if (i > 255) {
          idx = null;
          break;
        }
        M.set(px[k], i);
        P.push(px[k]);
      }
      idx[y * (w + 1) + 1 + x] = i;
    }
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8;
  ih[9] = idx ? 3 : 2;
  const teile = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', ih)];
  if (idx) teile.push(stueck('PLTE', Buffer.from(P.flatMap(c => [c & 255, (c >> 8) & 255, (c >> 16) & 255]))));
  else {
    idx = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0, k = 0, o = 0; y < h; y++) {
      o++;
      for (let x = 0; x < w; x++, k++) {
        idx[o++] = px[k] & 255;
        idx[o++] = (px[k] >> 8) & 255;
        idx[o++] = (px[k] >> 16) & 255;
      }
    }
  }
  teile.push(stueck('IDAT', zlib.deflateSync(idx, { level: 9 })), stueck('IEND', Buffer.alloc(0)));
  return 'data:image/png;base64,' + Buffer.concat(teile).toString('base64');
}
// the gable of the bungalow as gbau/gb_passung.js measures it (test/unit/garten_wg.test.mjs)
export const WIRT = {
  art: 'giebel',
  vor: 0.5,
  uk: [
    [-2.95, 3 - 0.42 * 2.95],
    [0, 3],
    [2.95, 3 - 0.42 * 2.95],
  ],
  first: { x: 0, z: 3, tan: 0.42 },
  wandOk: 2.15,
  oeff: [
    { a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true },
    { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false },
  ],
};
export async function heft(typ, o = {}, x = {}) {
  const GBBAU = await lade('gb_bau.js', 'GBBAU', PLAN),
    S = await lade('gb_heft_seiten.js', 'GBHEFTSEITEN');
  let GBWERK = null;
  try {
    GBWERK = await lade('gb_werk.js', 'GBWERK', PLAN);
  } catch (e) {}
  const wg = typ === 'wintergarten',
    B = GBBAU.build(
      wg ? 'anbau-wintergarten' : typ,
      wg ? Object.assign({ an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }, o) : o
    ),
    W = GBWERK ? GBWERK.planVon(B) : B.werk ? B.werk() : null;
  if (!W) throw new Error('kein Werkplan für ' + typ);
  const H = S.plane(B, W, Object.assign({ datum: '22.12.2026', ort: wg ? 'Am Giebel des Bungalows, Garten bei Ratscher' : 'Garten bei Ratscher' }, x)),
    M = new Map(),
    ms = [];
  for (const a of H.bilder) {
    const t = performance.now();
    M.set(a.key, H.bild(a, png));
    ms.push(performance.now() - t);
  }
  return { H, html: S.html(H, M), ms };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , typ = 'wintergarten', aus = 'heft.html', o = '{}'] = process.argv,
    t = performance.now(),
    { H, html, ms } = await heft(typ, JSON.parse(o));
  fs.mkdirSync(path.dirname(path.resolve(aus)), { recursive: true });
  fs.writeFileSync(aus, html);
  console.log(
    `${H.seiten.length} Seiten, ${H.bilder.length} Bilder (im Mittel ${Math.round(ms.reduce((a, b) => a + b, 0) / ms.length)} ms, höchstens ${Math.round(Math.max(...ms))} ms), ${(html.length / 1048576).toFixed(1)} MB, ${((performance.now() - t) / 1000).toFixed(1)} s → ${aus}`
  );
}
