// v25-haerte: everything once, on the model without a browser (lauf.mjs, seite.mjs) – what haerte_seite.js and haerte_teile.js do inside the page.
//   node viz3/test/nachbau/haerte.mjs karten 1/4              every card of every shelf, the first of four slices (1/4:kurz – without every button)
//   node viz3/test/nachbau/haerte.mjs karten 1/4:um           the same slice, the last cards first
//   node viz3/test/nachbau/haerte.mjs karten typ=laube,bank   only cards whose name, group or shelf has one of these words in it
//   node viz3/test/nachbau/haerte.mjs zufall 7                chance, beginning 7
//   node viz3/test/nachbau/haerte.mjs wechsel 1/3             every tool and window, in every view
//   node viz3/test/nachbau/haerte.mjs speichern               a plan with one of everything, saved, the page started anew with that store, the same again
//   node viz3/test/nachbau/haerte.mjs alt V21q                a plan as V21q, V22h, V23a, V23b, V24 saved it
//   node viz3/test/nachbau/haerte.mjs schutz V23b,V24         … and every thing of it touched, exchanged, taken back, saved, loaded again (V21q … V25b);
//                                                             V25b:1/3 – every kind of thing once, the first of three slices; V21q:nur – compared only
//                                                             SCHREIB=1: writes down how this version shows it (schutz_v25b.json)
//                                                             (six add-ons of the row stand free since V51: today's workshop, whose wall they leaned on, went to its real place)
//   node viz3/test/nachbau/haerte.mjs gross                   one change in a plan of 403 things builds what has changed, not everything
//   node viz3/test/nachbau/haerte.mjs fremd                   a plan with things only a newer version knows
//   node viz3/test/nachbau/haerte.mjs zwei                    two windows of the page at once
//   node viz3/test/nachbau/haerte.mjs laden                   the window at the till closes
//   node viz3/test/nachbau/haerte.mjs lecks                   the same again and again: what grows and never goes
// MINUTEN: how long it may take (14), SUCHE: the page's address, AUS: a file for the result as JSON. Exit code 1 when something was found.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starte } from './lauf.mjs';
let [teil = 'karten', wahl = '1/1'] = process.argv.slice(2);
const zeile = t => process.stdout.write(t + '\n'),
  GEMERKT = process.env.SPEICHER ? JSON.parse(fs.readFileSync(process.env.SPEICHER, 'utf8')) : null,
  weiter = teil === 'speichern' || teil === 'schutz',
  REF = new URL('./schutz_v25b.json', import.meta.url),
  fassung = wahl;
let speicher = {};
if (teil === 'speichern') teil = 'voll';
if (teil === 'istDa') {
  speicher = GEMERKT.speicher;
  wahl = JSON.stringify(GEMERKT.soll);
}
if (teil === 'schutz') {
  const A = JSON.parse(fs.readFileSync(new URL('../unit/fixtures/entwuerfe_alt.json', import.meta.url), 'utf8')),
    ref = fs.existsSync(REF) ? JSON.parse(fs.readFileSync(REF, 'utf8')) : {},
    plaene = wahl.split(',').map(w => {
      const [name, wieviel = ''] = w.split(':');
      return { name, teil: wieviel, plan: A[name].plan, ref: process.env.SCHREIB ? null : ref[name] };
    });
  speicher = { 'pav-gbau-v1': JSON.stringify(plaene[0].plan) };
  wahl = JSON.stringify({ plaene, nurMarken: !!process.env.SCHREIB });
}
if (teil === 'alt' || teil === 'gross') {
  if (teil === 'gross') wahl = 'V25b';
  const A = JSON.parse(fs.readFileSync(new URL('../unit/fixtures/entwuerfe_alt.json', import.meta.url), 'utf8'))[wahl];
  if (!A) throw new Error('kein alter Entwurf ' + wahl);
  wahl = JSON.stringify(A.plan);
  speicher = { 'pav-gbau-v1': wahl };
}
if (teil === 'fremd') {
  // (as the preview saves it, in the coordinates of the drawing: neu-… is known nowhere, the thing `wie` stands at the very same place)
  const d = (id, typ, x, y, az, o = {}) => ({ id, typ, x, y, az, o }),
    entwurf = {
      items: [
        d(1, 'laube', 6, -16, 270, { farbe: 'rot' }),
        d(2, 'neu-roboter', 6, -16, 270, {
          wie: 1,
          art: 'maeher',
          bahn: [
            [1, 2],
            [3, 4],
          ],
        }),
        d(3, 'gartenbank', -4, -14, 30),
        d(4, 'neu-anlage', -4, -14, 30, { wie: 3 }),
        d(5, 'leitung', 6, -16, 0, {
          haengt: 1,
          art: 'strom',
          von: [4, 'strom'],
          nach: [1, 'dose'],
          weg: [
            [6, -16],
            [-4, -14],
          ],
        }),
      ],
      best: { garage: { dx: 0, dy: 0, da: 0, weg: true }, 'neu-brunnen': { weg: true } },
    };
  wahl = JSON.stringify({
    v: 1,
    nid: 6,
    ...entwurf,
    entw: {
      cur: 'A',
      rest: { B: { items: [entwurf.items[0], d(7, 'neu-roboter', 1, 1, 0)], nid: 8, best: {}, pfl: [] } },
      namen: { A: 'aus der Vorschau' },
    },
  });
  speicher = {
    'pav-gbau-v1': wahl,
    'pav-gplan-v1': JSON.stringify({ v: 2, items: [{ id: 'neue-art', x: 3, y: -12, jahr: 2026, st: 'geplant' }] }),
  };
}
const T = await starte({
  suche: process.env.SUCHE || '?modus=garten&gg=1&bauphase=0&lage=echt',
  uhr: 'rechenzeit',
  speicher,
});
for (const f of ['haerte_seite.js', 'haerte_teile.js'])
  (0, eval)(fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8'));
const H = window.HAERTE;
H.extern = () => T.FEHLER.splice(0);
H.speicher = () => Math.round(process.memoryUsage().rss / 1e6) + ' MB';
H.hoerer = () => T.HOERER.da();
H.gesagt = () => T.GESAGT;
// (SCHREIB=1: how this version shows an old plan, written down one plan after the other)
H.ablage = (name, marken) => {
  const alle = fs.existsSync(REF) ? JSON.parse(fs.readFileSync(REF, 'utf8')) : {};
  alle[name] = marken;
  fs.writeFileSync(REF, JSON.stringify(alle, null, 1) + '\n');
  zeile('aufgeschrieben: ' + name);
};
// (what was said while the page started counts too when a plan was loaded with it)
const beimStart = Object.keys(speicher).length ? [...T.KONSOLE.map(e => e.art + ': ' + e.t), ...T.FEHLER] : [];
await T.ruhe(800);
const s = await H.start(Object.keys(speicher).length > 0);
zeile(`gestartet in ${Math.round(T.zeit.fertig / 1000)} s, ${H.speicher()}, ${JSON.stringify(s)}`);
H.KONS.push(...beimStart);
const R = await H.lauf(teil, wahl, +(process.env.MINUTEN || 14), zeile);
zeile(`\n${R.n} Handlungen in ${R.sek} s, ${H.speicher()}, ${R.funde.length} Funde`);
for (const f of R.funde)
  zeile(`\nFUND ${f.art} (${f.n}×): ${f.was}\n     ${f.mehr}\n     Weg: ${f.weg.slice(-8).join(' → ')}`);
if (R.teuer.length) zeile('\nlangsam: ' + R.teuer.map(e => e.join(' ms ')).join('\n         '));
let schlecht = R.funde.length;
if (weiter && R.soll) {
  // the second start: another process, only the store goes along
  const f = path.join(process.env.TMPDIR || os.tmpdir(), `haerte_${process.pid}.json`);
  fs.writeFileSync(f, JSON.stringify({ soll: R.soll, speicher: R.speicher }));
  const p = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'istDa'], {
    env: { ...process.env, SPEICHER: f, AUS: '' },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  fs.unlinkSync(f);
  if (p.status) schlecht++;
}
const { soll, speicher: sp, funde, teuer, wahl: w, marken, ...kurz } = R;
if (process.env.AUS)
  fs.writeFileSync(process.env.AUS, JSON.stringify({ ...kurz, funde, teuer, alleKarten: H.karten, marken }, null, 1));
zeile(
  (process.env.SPEICHER ? 'ende ' : 'ENDE ') +
    JSON.stringify({ ...kurz, wahl: teil === 'schutz' ? fassung : String(w).slice(0, 20), funde: schlecht })
);
process.exit(schlecht ? 1 : 0);
