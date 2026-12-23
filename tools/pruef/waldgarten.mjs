// v27-netz: checks a waldgarten.json against its contract (gplan/gp_waldgarten_schema.js)
//   node tools/pruef/waldgarten.mjs [waldgarten.json] [pflanzen.json]        without names: the ones of this folder; exit 1 when something is wrong
import fs from "node:fs";
import { GPWALDSCHEMA } from "../../viz3/src/gplan/gp_waldgarten_schema.js";
const hier = (p) => new URL("../../viz3/extra/" + p, import.meta.url),
  [
    ,
    ,
    a = hier("waldgarten/dist/gartenplaner/waldgarten.json"),
    b = hier("pflanzen/dist/gartenplaner/pflanzen.json"),
  ] = process.argv,
  lies = (f) => JSON.parse(fs.readFileSync(f, "utf8")),
  W = lies(a),
  P = lies(b),
  R = GPWALDSCHEMA.pruefe(W, P),
  n = Object.keys(W.arten || {});
for (const t of R.errors) console.log("FEHLER  " + t);
for (const t of R.warnings) console.log("Hinweis " + t);
const ohne = P.arten.filter(
  (p) => !n.some((k) => k === p.id || p.id.startsWith(k + "-")),
);
console.log(
  `${n.length} Arten, ${(W.beziehungen || []).length} Beziehungen, ${Object.keys(W.tiere || {}).length} Tiere; ${R.errors.length} Fehler, ${R.warnings.length} Hinweise`,
);
if (ohne.length)
  console.log(
    `ohne Eintrag (${ohne.length}): ${ohne.map((p) => p.id).join(", ")}`,
  );
process.exit(R.ok ? 0 : 1);
