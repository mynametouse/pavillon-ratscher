// How long the link of a garden gets, step by step (src/grund/ablage/teilen_schlank.js), and what takes the room in it.
//   node viz3/extra/planer-teilen/messen.mjs garden.json …        packets as files (grund_schema.js); one line of JSON for each. --link: with the finest link
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { GRUND } from '../../src/grund/grund_schema.js';
import { PACKEN } from '../../src/grund/ablage/teilen_packen.js';
import { SCHLANK } from '../../src/grund/ablage/teilen_schlank.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';
const basis = 'https://mynametouse.github.io/pavillon-ratscher/planer/',
  viel = v => PACKEN.buchstaben(PACKEN.klein(v)).length,
  zahl = L => (L || []).length;
for (const f of process.argv.slice(2).filter(a => a !== '--link')) {
  const text = readFileSync(f, 'utf8'),
    p = GRUND.lies(text).paket;
  if (!p) {
    console.log(JSON.stringify({ was: basename(f, '.json'), fehler: GRUND.lies(text).fehler }));
    continue;
  }
  const U = p.umgebung || {},
    K = SCHLANK.STUFEN.map((_, i) => SCHLANK.mach(p, i)),
    laengen = K.map(k => basis.length + '#garten=1.'.length + viel(k.kurz)),
    // each part by itself, of the finest telling and of the one that is sent
    teile = k => {
      const { bestand, gelaende, umgebung, entwurf, ...rest } = k,
        o = { rest: viel(rest) };
      if (bestand) o.bestand = viel(bestand);
      if (gelaende) o.gelaende = viel({ ...gelaende, fern: undefined });
      if (gelaende && gelaende.fern) o.fern = viel(gelaende.fern);
      for (const [n, v] of Object.entries(umgebung || {})) if (v && typeof v === 'object') o[n] = viel(v);
      if (entwurf) o.entwurf = viel(entwurf);
      return o;
    },
    t = performance.now(),
    l = TEILEN.alsLink(p, { basis }),
    ms = Math.round(performance.now() - t),
    z = TEILEN.ausLink(l.link),
    nr = laengen.indexOf(l.laenge);
  console.log(
    JSON.stringify({
      was: basename(f, '.json'),
      kB: Math.round(text.length / 1000),
      bestand: zahl(p.bestand),
      ...Object.fromEntries(['haeuser', 'baeume', 'wege', 'wasser', 'flaechen', 'linien'].map(k => [k, zahl(U[k])])),
      gitter: p.gelaende ? [p.gelaende.nx, p.gelaende.ny, zahl(p.gelaende.fern && p.gelaende.fern.z)] : null,
      laengen,
      stufe: nr,
      link: l.laenge,
      weg: l.weggelassen,
      ms,
      gelesen: z.fehler.length + z.hinweise.length ? [...z.fehler, ...z.hinweise] : 'gut',
      fein: teile(K[0].kurz),
      ...(nr > 0 ? { so: teile(K[nr].kurz) } : {}),
      ...(process.argv.includes('--link') ? { b: PACKEN.buchstaben(PACKEN.klein(K[0].kurz)) } : {}),
    })
  );
}
