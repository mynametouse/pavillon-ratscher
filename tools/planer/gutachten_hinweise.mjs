#!/usr/bin/env node
// ===================== which remarks do the ready gardens arrive with? (no browser) =====================
//   node --no-warnings tools/planer/gutachten_hinweise.mjs [place …]      the places of the acceptance (abnahme_orte.mjs; the name, or a part of it with a * behind: 'hang*'), default: all
//     --ideen a,b   only these templates      --zugleich 4   so many places at a time      --liste   every remark with its garden instead of one line for each kind
// Somebody lays out a garden of the library and sees in the bar: „6 Hinweise“, in the colour of a mistake. Here is counted how often that happens and why: each garden drawn as the shelf draws it,
// judged as the planner judges it (GBIDEEN.pruefe with the things as they are really built), and of its remarks those that speak against the plan (gbau/gb_hinweis_rein.js: a warning, or a hint that
// is more than good to know). The plants and the law are those of the place's own state. 0 is what it should be.
import { spawn, execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  ICH = fileURLToPath(import.meta.url),
  A = process.argv.slice(2),
  wert = n => (A.includes(n) ? A[A.indexOf(n) + 1] : null),
  orte = A.filter((a, i) => !a.startsWith('--') && !['--ideen', '--zugleich', '--ort'].includes(A[i - 1])),
  paket = ort => execFileSync(process.execPath, ['--no-warnings', path.join(HIER, 'abnahme_orte.mjs'), ...(ort ? [ort] : [])], { maxBuffer: 1 << 28 }).toString(); // prettier-ignore

if (wert("--ort")) await einer(wert("--ort"));
else await alle();

// one place: a line of JSON for each garden
async function einer(ort) {
  const hilfe = await import(
      pathToFileURL(
        path.join(HIER, "../../viz3/test/unit/planer_entwuerfe_hilfe.mjs"),
      )
    ),
    { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await hilfe.motor(),
    { GBHINWEIS } = await hilfe.hol("gbau/gb_hinweis_rein.js");
  (await hilfe.hol("gbau/gb_regeln.js")).GBREGELN.RAT.add("wagen-recht"); // (as the planner has it: viz3/planer/naht_klima.py)
  await hilfe.hol("gbau/gb_innen.js");
  await hilfe.hol("gbau/gb_mehr.js");
  const P = hilfe.grundstueck(JSON.parse(paket(ort)));
  globalThis.GRUNDSTUECK = P;
  const site = hilfe.ideenOrt(P),
    L = ENTWURF.lies(site, {}),
    recht = hilfe.ENTWLAGE.recht(hilfe.DB, site.land),
    nur = wert("--ideen") && wert("--ideen").split(",");
  for (const { K } of ENTVORLAGEN.fuer(L, {})) {
    if (nur && !nur.includes(K.id)) continue;
    const D = ENTWURF.zeichne(
      L,
      K,
      {},
      { ...ENTWMOTOR.haken(site, hilfe.DB), versuche: 1, streng: true },
    );
    if (!D) continue;
    const W = hilfe.GBIDEEN.pruefe(ENTWMOTOR.idee(D, site), site, recht, {
      echt: true,
    }).filter(
      (w) =>
        /^(warn|hint)$/.test(w.lvl) &&
        !GBHINWEIS.rat({ lv: w.lvl, k: w.k, art: w.art }),
    );
    console.log(
      JSON.stringify({
        ort,
        id: K.id,
        W: W.map((w) => [w.lvl, w.k, w.text]),
        da: [D.baeume.length, D.straeucher.length, D.beete.length, D.flaechen.filter((f) => f.art !== "weg").length, D.guete ? D.guete.punkte : 0],
      }),
    );
  }
}

async function alle() {
  const da = paket().trim().split(/\s+/),
    soll = orte.length
      ? da.filter((o) =>
          orte.some((w) =>
            w.endsWith("*") ? o.includes(w.slice(0, -1)) : o === w,
          ),
        )
      : da,
    R = [],
    offen = [...soll],
    los = async () => {
      for (let ort; (ort = offen.shift());) {
        const r = await new Promise((gut) => {
          const k = spawn(process.execPath, ['--no-warnings', ICH, '--ort', ort, ...(wert('--ideen') ? ['--ideen', wert('--ideen')] : [])]); // prettier-ignore
          let [aus, err] = ["", ""];
          k.stdout.on("data", (d) => (aus += d));
          k.stderr.on("data", (d) => (err += d));
          k.on("close", (c) => gut({ c, aus, err }));
        });
        const G = r.aus.split('\n').filter(Boolean).map(z => JSON.parse(z)); // prettier-ignore
        R.push(...G);
        console.log(`${ort}: ${r.c ? 'ABGEBROCHEN ' + r.err.trim().split('\n').slice(0, 3).join(' ') : ''}${G.length} Gärten, ${G.filter(g => g.W.length).length} mit orangem Hinweis`); // prettier-ignore
        if (A.includes("--liste"))
          for (const g of G)
            for (const w of g.W)
              console.log(`   ${g.id}: ${w[0]} ${w[1]} ${w[2]}`);
      }
    };
  await Promise.all(Array.from({ length: +(wert("--zugleich") || 4) }, los));
  const M = new Map();
  for (const g of R)
    for (const [lvl, k, text] of g.W) {
      const s = `${lvl} ${k}`;
      if (!M.has(s)) M.set(s, { n: 0, wo: new Set(), text });
      M.get(s).n++;
      M.get(s).wo.add(`${g.ort}/${g.id}`);
    }
  console.log(`\n${R.length} Gärten auf ${soll.length} Grundstücken, ${R.filter(g => g.W.length).length} mit orangem Hinweis (${R.reduce((s, g) => s + g.W.length, 0)} Hinweise)`); // prettier-ignore
  // (and is there still as much in them? A remark one gets rid of by leaving the tree out is no gain)
  const im = (i) =>
    (R.reduce((s, g) => s + g.da[i], 0) / (R.length || 1))
      .toFixed(1)
      .replace(".", ",");
  console.log(
    `Im Mittel je Garten: ${im(0)} Bäume, ${im(1)} Sträucher, ${im(2)} Beete, ${im(3)} Flächen, ${im(4)} Punkte`,
  );
  for (const [s, q] of [...M].sort((a, b) => b[1].wo.size - a[1].wo.size))
    console.log(
      `${s}: ${q.n}× in ${q.wo.size} | ${q.text.slice(0, 120)} | ${[...q.wo].slice(0, 6).join(" ")}`,
    );
}
