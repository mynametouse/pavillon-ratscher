// natur-stauden: measures every model through the year and writes viz3/src/gbau/gb_staude_rahmen.js – how large the cards of the distance must be
//   node tools/garten/stauden_rahmen.mjs [art …]      only these kinds, the others keep what the file says
import { writeFileSync } from 'node:fs';
import { GBSTAUDEBAU as SB } from '../../viz3/src/gbau/gb_staude_bau.js';
import { RAHMEN } from '../../viz3/src/gbau/gb_staude_rahmen.js';
const NUR = process.argv.slice(2),
  R = {};
for (const id of Object.keys(SB.ARTEN)) {
  if (NUR.length && !NUR.includes(id) && RAHMEN[id]) {
    R[id] = RAHMEN[id];
    continue;
  }
  let b = 0,
    h = 0;
  for (let tag = 3; tag < 366; tag += 13)
    for (let v = 0; v < 3; v++) {
      const M = SB.modell(id, v, { tag }, 1);
      if (!M) continue;
      b = Math.max(b, M.breit);
      h = Math.max(h, M.hoch);
    }
  R[id] = [Math.ceil(b * 104) / 100, Math.ceil(h * 103) / 100];
}
const t = Object.entries(R).map(([k, v]) => `  ${k}: [${v.join(', ')}],`);
writeFileSync(
  new URL('../../viz3/src/gbau/gb_staude_rahmen.js', import.meta.url),
  '// natur-stauden: the frame of each kind\'s cards – half its width and its height at full size (m), the largest of the year (tools/garten/stauden_rahmen.mjs)\n/* prettier-ignore */\nexport const RAHMEN = {\n' +
    t.join('\n') +
    '\n};\n'
);
console.log(Object.keys(R).length, 'Arten');
