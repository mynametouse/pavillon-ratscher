// The gardens to feel at home in (viz3/src/gbau/gb_ideen_gaerten.js), drawn once by the generator and kept as data: the shelf shows them at once, their pictures
// (…/gaerten/<id>-tag.jpg, <id>-abend.jpg) show exactly what a click lays into the draft.
//   node tools/garten/fertige.mjs            writes viz3/extra/natur-ideen/dist/gaerten/gaerten.json
//   node tools/garten/fertige.mjs --pruefe   only says what would change (exit code 1 when something would)
// Run it again when the generator, the catalogue's free types or the site of today have changed; then take the pictures anew (viz3/test/natur_gaerten.py).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
  ),
  M = (f) => import(pathToFileURL(path.join(ROOT, "viz3", "src", f)).href),
  { GBFORM: F } = await M("gbau/gb_form.js"),
  { GBIDEEN: G } = await M("gbau/gb_ideen.js"),
  { GBNATUR: N } = await M("gbau/gb_natuerlich.js"),
  { GPMODEL } = await M("gplan/gplan_model.js"),
  { GGDATEN } = await M("gg/gg_dinge_daten.js");
await M("gbau/gb_innen.js");
G.dinge = GGDATEN;
const lies = (f) =>
    JSON.parse(fs.readFileSync(path.join(ROOT, "viz3", f), "utf8")),
  SITE = lies("test/unit/fixtures/garten_site0.json"),
  P = (f) => lies("extra/pflanzen/dist/gartenplaner/" + f),
  DB = GPMODEL.index({
    pflanzen: P("pflanzen.json"),
    regeln: P("regeln.json"),
    gilden: P("gilden.json"),
  }),
  ZIEL = path.join(
    ROOT,
    "viz3",
    "extra",
    "natur-ideen",
    "dist",
    "gaerten",
    "gaerten.json",
  );
const RAD = Math.PI / 180,
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  r2 = (v) => Math.round(v * 100) / 100,
  n360 = (a) => ((a % 360) + 360) % 360,
  kompass = (a, b) => n360(Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD);
// does the straight line a–b cross this outline?
const quer = (a, b, Q) =>
  Q.some((p, i) => {
    const q = Q[(i + 1) % Q.length],
      o = (u, v, w) =>
        (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    return o(a, b, p) * o(a, b, q) < 0 && o(p, q, a) * o(p, q, b) < 0;
  });
// where one stands to see the garden at its best: what carries it in the middle of the picture, much of what is lovely round it, a path at one's feet;
// abend: lights count double, and the last glow in the north-west behind them
function blick(g, zeig, abend, ausser) {
  const haupt = g.items.filter((it) => it.st === zeig);
  if (!haupt.length) return null;
  const m = haupt.reduce(
      (s, it) => [s[0] + it.x / haupt.length, s[1] + it.y / haupt.length],
      [0, 0],
    ),
    E = N.umfeld(SITE),
    frei = g.items
      .filter((it) => it.o && it.o.f)
      .map((it) => ({ it, U: F.welt(it, F.umriss(it.o.f, { q: 0.5 })) })),
    fest = frei.filter((e) =>
      /^(beet|hecke|teich|mauer|huegel|zaun)-frei$/.test(e.it.typ),
    ),
    wege = frei.filter((e) => e.it.typ === "weg-frei"),
    wiese = frei.filter(
      (e) =>
        e.it.typ === "wiese-frei" && ["hoch", "mohn"].includes(e.it.o.wiese),
    ),
    dinge = g.items.filter((it) => !(it.o && it.o.f)),
    baeume = [
      ...SITE.trees.map((t) => [t[0], t[1], 0.5]),
      ...g.pflanzen
        .filter((p) => GPMODEL.isTree(DB.byId.get(p.id)))
        .map((p) => [p.x, p.y, 0.35]),
      ...g.pflanzen
        .filter((p) => DB.byId.get(p.id).schicht === "strauch")
        .map((p) => [p.x, p.y, 0.9]),
    ];
  let best = null;
  for (const r of [4.6, 5.4, 6.3, 7.4, 8.6])
    for (let a = 0; a < 360; a += 7.5) {
      const p = [m[0] + Math.sin(a * RAD) * r, m[1] + Math.cos(a * RAD) * r],
        yaw = kompass(p, m);
      if (E.klar(p[0], p[1]) < 0.7 || E.innen(p[0], p[1]) < 1.2) continue;
      if (
        fest.some(
          (e) =>
            F.drin(e.U, p[0], p[1]) ||
            (e.it.typ === "hecke-frei" && quer(p, m, e.U)),
        )
      )
        continue;
      if (dinge.some((it) => weit([it.x, it.y], p) < 1.3)) continue;
      if ([...SITE.buildings].some((b) => quer(p, m, b.foot))) continue;
      if (
        baeume.some(
          (t) => N.randD([p, m], t[0], t[1], true) < t[2] || weit(t, p) < 1.6,
        )
      )
        continue;
      if (ausser && weit(ausser, p) < 2.5) continue;
      let w = 0;
      const imBild = (x, y, von = 1.5, bis = 17) => {
        const d = weit([x, y], p),
          da = Math.abs(((kompass(p, [x, y]) - yaw + 540) % 360) - 180);
        return d > von && d < bis && da < 33 ? 1 - 0.035 * d : 0;
      };
      for (const it of dinge) {
        const d = it.o.moebel ? it.o.moebel[0].d : it.typ,
          licht = /latern|licht|leucht|feuer|glaes|kette/.test(d);
        w +=
          imBild(it.x, it.y) *
          (it.typ === "rosenbogen" ? 3 : licht ? (abend ? 2.4 : 0.8) : 1);
      }
      for (const e of frei) {
        const c = F.mitte(e.U);
        w +=
          imBild(c[0], c[1], 1) *
            {
              "beet-frei": 2,
              "teich-frei": 3,
              "hecke-frei": 0.8,
              "mauer-frei": 1.2,
              "wiese-frei": 0.7,
              "huegel-frei": 1.2,
            }[e.it.typ] || 0;
      }
      for (const t of g.pflanzen) w += imBild(t.x, t.y) * 0.5;
      if (wege.some((e) => F.drin(e.U, p[0], p[1]))) w += 2;
      if (wiese.some((e) => F.drin(e.U, p[0], p[1]))) w -= 2.5;
      // (true headings: the plan is drawn turned by −23.457°)
      const echt = n360(yaw - 23.5);
      if (abend && echt > 255 && echt < 350) w += 1.5;
      if (!abend && echt > 200 && echt < 300) w -= 1.5; // (into the low sun)
      w -= 0.12 * Math.abs(r - 6);
      if (!best || w > best.w) best = { w, p, yaw };
    }
  return best ? [r2(best.p[0]), r2(best.p[1]), Math.round(best.yaw)] : null;
}
const ZEIG = {
  abendgarten: ["feuerrund", "tafelrund"],
  haengematte: ["haengeplatz", "tafelrund"],
  duftgarten: ["duftrund", "tafelrund"],
  bachgarten: ["teichplatz", "bachufer"],
  waldrandgarten: ["waldrand", "tafelrund"],
  rosenbogen: ["bogenweg", "tafelrund"],
  bienenwiese: ["bienenhuegel", "tafelrund"],
  familiengarten: ["feuerrund", "tafelrund"],
  sternengarten: ["sternplatz", "tafelrund"],
  tafelgarten: ["tafelrund", "feuerrund"],
};
const out = [];
for (const S of G.D.GAERTEN) {
  const seed = S.beste[0],
    g = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 1e9 }),
    rest = G.pruefe(
      { items: g.items, pflanzen: g.pflanzen },
      SITE,
      DB,
      {},
    ).filter((m) => !m.ok);
  if (rest.length)
    console.log(
      "  ! " + S.id + ": " + rest.map((m) => m.k + " " + m.text).join(" | "),
    );
  const z = ZEIG[S.id] || [],
    tag = blick(g, z[0], false) || blick(g, z[1], false),
    abend = blick(g, z[0], true) || blick(g, z[1], true),
    zwei = blick(g, z[1], true);
  out.push({
    id: S.id,
    seed,
    name: S.name,
    kurz: S.kurz,
    charakter: S.charakter,
    hier: S.hier,
    text: g.text,
    kosten: g.kosten,
    lichter: g.items.filter(
      (it) =>
        it.o.moebel &&
        it.o.moebel.some((m) =>
          /latern|licht|leucht|glaes|kette|kerze|feuer|fackel/.test(m.d),
        ),
    ).length,
    blick: { tag, abend, zwei },
    bilder:
      ["tag", "abend"].every((z) =>
        fs.existsSync(path.join(path.dirname(ZIEL), `${S.id}-${z}.jpg`)),
      ) || undefined,
    items: g.items.map((it) => [it.typ, it.x, it.y, it.az, it.o, it.st]),
    pflanzen: g.pflanzen.map((p) => [p.id, p.x, p.y]),
  });
  console.log(
    `${S.id} ${seed}: ${g.items.length} Teile, ${g.pflanzen.length} Pflanzen, ${out[out.length - 1].lichter} Lichter, ${g.kosten.alles} €, Blick ${JSON.stringify(tag)} ${JSON.stringify(abend)}`,
  );
}
const neu =
  '{\n"v": 1,\n"gaerten": [\n' +
  out.map((g) => JSON.stringify(g)).join(",\n") +
  "\n]\n}\n";
if (process.argv.includes("--pruefe")) {
  const alt = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, "utf8") : "";
  console.log(alt === neu ? "unverändert" : "es würde sich etwas ändern");
  process.exit(alt === neu ? 0 : 1);
}
fs.mkdirSync(path.dirname(ZIEL), { recursive: true });
fs.writeFileSync(ZIEL, neu);
console.log(ZIEL, Math.round(neu.length / 1024) + " KB");
