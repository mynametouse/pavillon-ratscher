// The floor plan of the workshop as a picture (fert/fert_halle.js), without page or browser:
//   node tools/werkbank/halle.mjs [heute schnell halb zelle linie falko …] [--nach DIR] [--ohne]     → DIR/<name>.png (default /tmp/werkbank/halle)
//   … platten=wagen,leimen=presse,…      any other mix, over the ways of today        --ohne: without the way of the wood        --kamera: from where the scenes are looked at
//   --packen: the stages as the search would lay them, not by hand        --alle: the best orders it has tried, row A (in line with the rails) | row B
import { mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { FBLOCK } from "../../viz3/src/fert/fert_block.js";
import { FBRETT } from "../../viz3/src/fert/fert_brett.js";
import { FHANDW } from "../../viz3/src/fert/fert_hand.js";
import { FWEGE } from "../../viz3/src/fert/fert_wege.js";
import { FWAGEN } from "../../viz3/src/fert/fert_wagen.js";
import { FHALLE } from "../../viz3/src/fert/fert_halle.js";
const FERT = new URL("../../viz3/src/fert/", import.meta.url);
for (const f of readdirSync(FERT))
  if (/^fert_st_\w+\.js$/.test(f)) await import(new URL(f, FERT).href);
const a = process.argv.slice(2),
  nach = a.includes("--nach")
    ? a.splice(a.indexOf("--nach"), 2)[1]
    : "/tmp/werkbank/halle",
  ohne = a.includes("--ohne"),
  kamera = a.includes("--kamera"),
  namen = a.filter((q) => !q.startsWith("--"));
// Falko's own mix (25.12.2026)
export const FALKO = { platten: 'wagen', leimen: 'zwingen', saegen: 'mass', format: 'cnc', 'planen-o': 'cnc', 'planen-u': 'cnc', rille: 'cnc', kante: 'cnc', schweizer: 'cnc', wenden: 'arm', schleifen: 'arm', waessern: 'nebel', fein: 'arm', raeuchern: 'schrank', oelen: 'arm', gravur: 'arm', kontrolle: 'kamera', verpacken: 'arm' }; // prettier-ignore
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' }); // prettier-ignore
export function geschichte(wege) {
  const we = Object.assign({}, FWEGE.STUFEN[0].wege, wege),
    A = FBLOCK.ablauf(B, { rauch: true, presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen', fraese: we['planen-o'] === 'cnc', hobeln: we.format === 'hobel', klotz: /klotz|hub|mass/.test(we.saegen), hand: FHANDW.schritte(B, we, () => 1), wege: we, min: () => 1 }); // prettier-ignore
  return FHALLE.folge(A, we);
}
const FARBE = { platten: '#c9a06a', leim: '#d8b26b', saege: '#9aa3a8', trommel: '#8fa3b0', kreis: '#8fa3b0', format: '#8fa3b0', breitband: '#7f97a8', fraese: '#6f8fb5', fraestisch: '#8fa9c4', hobelbank: '#c4a373', bank: '#c4a373', wasser: '#7fb7cf', rauch: '#8b7a94', oel: '#b98d4a', gravur: '#c77f6b', kamera: '#7fa98a', ende: '#a8b87a', arm: '#d99a4e', tischler: '#bbb' }; // prettier-ignore
export function zeichne(p, F, o = {}) {
  const S = 62,
    K = [p.rahmen[0], p.rahmen[1], p.rahmen[2], p.rahmen[3]],
    alle = p.L.flatMap((e) => [
      ...e.moebel,
      ...e.frei,
      [e.wagen[0], e.wagen[0], e.wagen[1], e.wagen[1]],
    ]);
  for (const r of alle)
    for (const i of [0, 1, 2, 3])
      K[i] = (i % 2 ? Math.max : Math.min)(K[i], r[i]);
  K[1] = Math.max(K[1], 3.4);
  const x0 = K[0] - 0.8,
    y1 = K[3] + 1.1,
    W = (K[1] - x0 + 0.8) * S,
    H = (y1 - K[2] + 1.2) * S,
    X = (x) => (x - x0) * S,
    Y = (y) => (y1 - y) * S,
    R = ([a, b, c, d], x) => `<rect x="${X(a).toFixed(1)}" y="${Y(d).toFixed(1)}" width="${((b - a) * S).toFixed(1)}" height="${((d - c) * S).toFixed(1)}" ${x}/>`, // prettier-ignore
    t = (x, y, s, x2 = "") =>
      `<text x="${X(x).toFixed(1)}" y="${Y(y).toFixed(1)}" text-anchor="middle" ${x2}>${s}</text>`,
    Z = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(0)}" height="${H.toFixed(0)}" font-family="DejaVu Sans" font-size="12"><rect width="100%" height="100%" fill="#fbfaf6"/>`,
    ];
  // the grid, a metre each
  for (let x = Math.ceil(x0); X(x) < W; x++) Z.push(`<path d="M${X(x)} 0V${H}" stroke="${x ? '#e4e1d8' : '#9cb'}"/>`, t(x, K[2] - 1.05, x, 'fill="#999" font-size="10"')); // prettier-ignore
  for (let y = Math.ceil(K[2] - 1.1); y < y1; y++)
    Z.push(`<path d="M0 ${Y(y)}H${W}" stroke="${y ? "#e4e1d8" : "#9cb"}"/>`);
  // today's lean-to and the roof
  Z.push(R([0.2, 2.7, -3.65, 3.15], 'fill="none" stroke="#b7b09f" stroke-dasharray="7 5"'), t(1.45, 3.25, 'Unterstand heute', 'fill="#8d8676" font-size="10"')); // prettier-ignore
  Z.push(
    R(
      p.rahmen,
      'fill="#dfe8df" fill-opacity="0.55" stroke="#5c7a5c" stroke-width="2"',
    ),
  );
  for (const e of p.L)
    for (const r of e.frei)
      Z.push(R(r, 'fill="#d66" fill-opacity="0.10" stroke="none"'));
  for (const s of p.sperr || []) {
    const c = Math.cos((s.az * Math.PI) / 180),
      n = Math.sin((s.az * Math.PI) / 180),
      E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s.x + ((u * s.w) / 2) * c + ((v * s.d) / 2) * n, s.y - ((u * s.w) / 2) * n + ((v * s.d) / 2) * c]); // prettier-ignore
    Z.push(`<path d="M${E.map((q) => X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1)).join("L")}Z" fill="#5a7d4a" fill-opacity="0.35" stroke="#5a7d4a"/>`); // prettier-ignore
  }
  p.L.forEach((e) => {
    for (const r of e.moebel)
      Z.push(R(r, `fill="${FARBE[e.id]}" fill-opacity="${r[4] > 1.4 ? 1 : 0.72}" stroke="#4a4438" stroke-width="${r[4] > 1.4 ? 1.8 : 0.9}"`)); // prettier-ignore
    // where one stands: a small arrow at its front
    const s = Math.sin((e.az * Math.PI) / 180),
      c = Math.cos((e.az * Math.PI) / 180);
    Z.push(`<path d="M${X(e.x)} ${Y(e.y)}L${X(e.x + 0.35 * s)} ${Y(e.y + 0.35 * c)}" stroke="#333" stroke-width="1.5"/><circle cx="${X(e.x)}" cy="${Y(e.y)}" r="2.4" fill="#333"/>`); // prettier-ignore
    const [wx, wy, wa] = e.wagen,
      lang = Math.abs(Math.sin((wa * Math.PI) / 180)) > 0.7;
    Z.push(R([wx - (lang ? 0.5 : 0.3), wx + (lang ? 0.5 : 0.3), wy - (lang ? 0.3 : 0.5), wy + (lang ? 0.3 : 0.5)], 'fill="none" stroke="#1f6fb2" stroke-dasharray="3 3"')); // prettier-ignore
    if (kamera)
      for (const id of e.szenen)
        for (const b of FHALLE.ORT[e.id].szenen[id].blick) {
          const w = (x, y) => [e.x + x * c + y * s, e.y - x * s + y * c],
            [u, v] = [w(b[0], b[1]), w(b[3], b[4])];
          Z.push(`<path d="M${X(u[0])} ${Y(u[1])}L${X(v[0])} ${Y(v[1])}" stroke="#7a4fc0" stroke-opacity="0.5"/><circle cx="${X(u[0])}" cy="${Y(u[1])}" r="3" fill="#7a4fc0"/>`); // prettier-ignore
        }
  });
  // the way of the wood
  let lang = 0;
  const T = [];
  if (!o.ohne)
    for (let i = 1; i < F.length; i++) {
      const A = F[i - 1].ort,
        E = F[i].ort;
      if (A === E || A === "tischler" || E === "tischler") continue;
      const w = FHALLE.weg(p, A, E);
      if (!w) continue;
      lang += w.m;
      T.push(`${A}→${E} ${w.m.toFixed(1)}${w.frei === false ? "!!" : ""}`);
      Z.push(`<path d="M${w.P.map((q) => X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1)).join("L")}" fill="none" stroke="${w.frei === false ? "#e00" : "#1f6fb2"}" stroke-width="2.2" stroke-opacity="0.75"/>`); // prettier-ignore
      const m = w.P[w.P.length >> 1],
        l = w.P[(w.P.length >> 1) - 1];
      Z.push(`<circle cx="${X((m[0] + l[0]) / 2)}" cy="${Y((m[1] + l[1]) / 2)}" r="7" fill="#fff" stroke="#1f6fb2"/>`, t((m[0] + l[0]) / 2, (m[1] + l[1]) / 2 - 0.06, i, 'font-size="9" fill="#1f6fb2"')); // prettier-ignore
    }
  // where the carts stand at rest (as large as they are, the dash: the side of the handle), and their ways there and back
  const letzt = F[F.length - 1].ort;
  for (const [was, L] of Object.entries({
    platten: [
      ["leim", "park:platten"],
      ["park:platten", "platten"],
    ],
    block: [
      ["park:block", "leim"],
      ["vortisch", "park:block"],
    ],
    bretter: [
      ["park:bretter", "saege"],
      [letzt, "park:bretter"],
    ],
  })) {
    // prettier-ignore
    const W = p.park && p.park[was],
      M = FWAGEN.MASS[was];
    if (!W) continue;
    if (!ohne)
      for (const [u, v] of L) {
        const w = FHALLE.weg(p, u, v, { was });
        if (!w || u === "tischler") continue;
        T.push(
          `${u}→${v} ${w.m.toFixed(1)}${w.stoesst ? " !" + w.stoesst : ""}`,
        );
        Z.push(`<path d="M${w.P.map((q) => X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1)).join("L")}" fill="none" stroke="#e07b00" stroke-width="1.4" stroke-dasharray="6 4" stroke-opacity="0.8"/>`); // prettier-ignore
      }
    Z.push(`<g transform="translate(${X(W[0]).toFixed(1)} ${Y(W[1]).toFixed(1)}) rotate(${W[2]})"><rect x="${(-M.w / 2) * S}" y="${(-M.l / 2) * S}" width="${M.w * S}" height="${M.l * S}" fill="#ffb347" stroke="#a45a00"/><path d="M${(-M.w / 2) * S} ${(M.l / 2 - 0.06) * S}h${M.w * S}" stroke="#a45a00" stroke-width="3"/></g>`, t(W[0], W[1] - 0.06, was, 'font-size="10" fill="#5a3200"')); // prettier-ignore
  }
  for (const e of p.L) {
    const [a, b, c, d] = e.r;
    Z.push(t((a + b) / 2, (c + d) / 2 - 0.08, `${FHALLE.ORT[e.id].n}`, 'font-weight="bold" stroke="#fff" stroke-width="3" paint-order="stroke"')); // prettier-ignore
    Z.push(t((a + b) / 2, (c + d) / 2 - 0.3, e.szenen.filter((s) => s !== "film").join(", "), 'font-size="9" stroke="#fff" stroke-width="2.5" paint-order="stroke" fill="#444"')); // prettier-ignore
  }
  Z.push(`<text x="10" y="18" font-size="14" font-weight="bold">${o.name || ""}: ${p.w} × ${p.d} m = ${p.m2} m² Dach (muss ${p.dach.muss}, soll ${p.dach.soll}), Gang ${p.gang} m, Holzweg ${lang.toFixed(0)} m${o.text || ""}</text>`); // prettier-ignore
  Z.push("</svg>");
  return { svg: Z.join("\n"), lang, T };
}
if (a.includes('--alle')) globalThis.HALLE_ZEIG = L => { for (const v of L.slice(0, 8)) console.log('  ', v.wert.toFixed(1), v.A.map(t => t.id).join(' '), '|', v.B.map(t => t.id).join(' ')); }; // prettier-ignore
if (
  process.argv[1] &&
  import.meta.url.endsWith(path.basename(process.argv[1]))
) {
  mkdirSync(nach, { recursive: true });
  for (const name of namen.length
    ? namen
    : [...FWEGE.STUFEN.map((s) => s.id), "falko"]) {
    const st = [...FWEGE.STUFEN, ...FWEGE.NEBEN].find((s) => s.id === name),
      wege = st ? st.wege : name === "falko" ? FALKO : Object.fromEntries(name.split(",").map((q) => q.split("="))), // prettier-ignore
      F = geschichte(wege),
      t0 = performance.now(),
      p = FHALLE.plan(F, { stufe: st && !a.includes("--packen") ? st.id : "" }),
      ms = performance.now() - t0,
      { svg, lang, T } = zeichne(p, F, { name: name.slice(0, 40), ohne, text: `, ${ms.toFixed(0)} ms` }), // prettier-ignore
      f = path.join(nach, name.replace(/[^\w]+/g, "_").slice(0, 60));
    writeFileSync(f + ".svg", svg);
    execFileSync("rsvg-convert", [f + ".svg", "-o", f + ".png"]);
    console.log(`${name}: ${p.w} × ${p.d} m, ${p.m2} m² (muss ${p.dach.muss}), Wert ${p.wert}${p.hand ? ' von Hand' : ''}, Weg ${lang.toFixed(1)} m, ${ms.toFixed(1)} ms → ${f}.png\n   ${T.join(" · ")}`); // prettier-ignore
  }
}
