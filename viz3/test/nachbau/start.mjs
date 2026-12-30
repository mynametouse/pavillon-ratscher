// natur-start: the start with what an earlier visit put away (boot/laden_vorrat.js) gives the same garden, bit for bit – on the model without a browser (lauf.mjs, seite.mjs): one start with
// an empty store, one of another version of the program with what the first put there, and every net of the scene, its place, its material, the colliders and the sequence of random numbers are compared.
//   node viz3/test/nachbau/start.mjs [suche]        (three processes; PAV_MEHR as for the others; ZEIT=1 only says how long the modules took)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ICH = fileURLToPath(import.meta.url),
  [, , teil = '', datei = '', suche0 = ''] = process.argv;
if (!['aus', 'aus2', 'leer', 'voll'].includes(teil)) {
  const f = path.join(os.tmpdir(), `start_${process.pid}`),
    suche = teil || '?gg&modus=garten&lage=echt&bauphase=0&tex2=0',
    R = {};
  let schlecht = 0;
  for (const t of ['aus', 'aus2', 'leer', 'voll']) {
    // (the last one is a new version of the program: what lasts is still good)
    const env = { ...process.env };
    if (t === 'voll') {
      const dist = env.PAV_DIST || path.join(path.dirname(ICH), '../../dist'),
        html = fs.readFileSync(env.PAV_SEITE || path.join(dist, 'index.html'), 'utf8');
      env.PAV_SEITE = f + '.html';
      fs.writeFileSync(env.PAV_SEITE, html.replace(/PAV_BUILD\.h="\w+"/, 'PAV_BUILD.h="andere"'));
    }
    const p = spawnSync(process.execPath, [...process.execArgv, ICH, t, f, suche], { stdio: 'inherit', env });
    if (p.status !== 0 || !fs.existsSync(f + '.' + t + '.json')) schlecht++;
    else R[t] = JSON.parse(fs.readFileSync(f + '.' + t + '.json', 'utf8'));
  }
  // (what differs between two starts without the store moves by itself: birds, goats, the smoke)
  const nur = (x, y) => x.netze.filter(k => !new Set(y.netze).has(k)).map(k => k.split('|')[0]),
    selbst = new Set(R.aus && R.aus2 ? [...nur(R.aus, R.aus2), ...nur(R.aus2, R.aus)] : []);
  selbst.delete('');
  const gleich = (a, b, was) => {
    if (!R[a] || !R[b]) return;
    // (nets put together and taken apart again while the world runs – their parts are compared themselves –, and what comes along the streets)
    const FLUESSIG = /^(farb:netz|instanzen|strassen |welt-dinge |ernte:|ferne |voegel )/,
      ruht = r => ({
        ...r,
        netze: r.netze.filter(k => !selbst.has(k.split('|')[0]) && !FLUESSIG.test(k)),
      }),
      A = ruht(R[a]),
      B = ruht(R[b]);
    const zahl = L => L.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map()),
      x = zahl(A.netze),
      y = zahl(B.netze),
      fehlt = [...x].filter(([k, n]) => (y.get(k) || 0) < n).map(([k]) => k),
      mehr = [...y].filter(([k, n]) => (x.get(k) || 0) < n).map(([k]) => k),
      // (the same net in another place is something without a name that was under way: a car, a door in the wind. More than a handful of them is a garden put up wrongly)
      ohneOrt = k => k.split('|').toSpliced(1, 2).join('|'),
      anders = new Set(mehr.map(ohneOrt)),
      unterwegs = fehlt.filter(k => anders.has(ohneOrt(k))).length,
      ok =
        fehlt.length === unterwegs &&
        mehr.length === unterwegs &&
        unterwegs < 9 &&
        A.zufall === B.zufall &&
        A.col === B.col;
    console.log(
      (ok ? 'gut   ' : 'FUND  ') + was,
      JSON.stringify({
        netze: A.netze.length,
        zufall: A.zufall === B.zufall,
        col: A.col === B.col,
        fehlt: fehlt.length,
        mehr: mehr.length,
        unterwegs,
      })
    );
    for (const k of [...fehlt.slice(0, 12), '–', ...mehr.slice(0, 12)]) if (!ok) console.log('      ', k);
    if (!ok) schlecht++;
  };
  gleich('aus', 'leer', 'first visit: the same garden as without the store');
  gleich('aus', 'voll', 'after a new version: the same garden out of the store');
  const z = t => (R[t] ? `${t} ${R[t].module} ms` : '');
  console.log(
    'modules (processor):',
    z('aus'),
    z('leer'),
    z('voll'),
    '| store',
    R.leer && R.leer.S.mb.toFixed(1) + ' MB, ' + R.leer.S.neu + ' results, taken',
    R.voll && R.voll.S.n + ', worked out again ' + R.voll.S.neu
  );
  console.log('moves by itself, left out:', [...selbst].join(', ') || '–');
  for (const t of ['aus.json', 'aus2.json', 'leer.json', 'voll.json', 'dauer.bin', 'fassung.bin', 'html'])
    fs.rmSync(f + '.' + t, { force: true });
  process.exit(schlecht ? 1 : 0);
}
const { starte } = await import('./lauf.mjs'),
  BLATT = ['dauer', 'fassung'],
  { FEHLER } = await import('./seite.mjs'),
  // the browser's store: a file per sheet
  blatt = k => datei + '.' + k + '.bin',
  hebe = k => (fs.existsSync(blatt(k)) ? new Uint8Array(fs.readFileSync(blatt(k))).buffer : null);
if (!teil.startsWith('aus'))
  globalThis.PAV_VORRAT = {
    b: teil === 'voll' ? BLATT.map(hebe) : null,
    da: Promise.resolve(),
    lager: {
      put: async (k, a) => fs.writeFileSync(blatt(k), new Uint8Array(await a.arrayBuffer())),
      match: async k => (hebe(k) ? new Response(hebe(k)) : undefined),
    },
  };
process.on(
  'exit',
  () =>
    fs.existsSync(datei + '.' + teil + '.json') ||
    console.log('FUND  the start broke off: ' + FEHLER.slice(0, 2).join(' | ').slice(0, 900))
);
const T = await starte({ suche: suche0, uhr: 'rechenzeit' });
// (what comes in portions – far cells, the harvest, the streets' things – is there after a while; the modules' time is taken before)
const module = Math.round(LADEZEIT.werte().moduleSumme),
  zufall = LADEVORRAT.zufall();
for (let i = 0, n = 0, ruhig = 0; i < 45 && (i < 14 || ruhig < 8); i++) {
  T.schritt(25);
  await T.ruhe(60);
  let k = 0;
  GAME.scene.traverse(o => (k += o.isMesh ? 1 : 0));
  ruhig = k === n ? ruhig + 1 : 0;
  n = k;
}
// (a hash of the bytes: FNV over 32 bits at a time)
const hash = a => {
  if (!a) return 0;
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
    n = b.length >> 2,
    w = b.byteOffset % 4 === 0 ? new Uint32Array(b.buffer, b.byteOffset, n) : new Uint32Array(b.slice(0, n * 4).buffer);
  let h = 2166136261;
  for (let i = 0; i < n; i++) h = Math.imul(h ^ w[i], 16777619);
  for (let i = n * 4; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619);
  return (h >>> 0).toString(36);
};
const G = new Map(),
  geo = g => {
    let s = G.get(g);
    if (!s) {
      s =
        Object.entries(g.attributes || {})
          .map(
            ([n, q]) =>
              n + ':' + (q.array || (q.data && q.data.array) ? hash(q.array || q.data.array) : '-') + '/' + q.count
          )
          .sort()
          .join(' ') +
        ' i:' +
        (g.index ? hash(g.index.array) + '/' + g.index.count : '-') +
        ' s:' +
        (g.boundingSphere ? hash(new Float64Array([...g.boundingSphere.center, g.boundingSphere.radius])) : '-');
      G.set(g, s);
    }
    return s;
  },
  netze = [];
GAME.scene.updateMatrixWorld(true);
GAME.scene.traverse(o => {
  if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry) return;
  const m = [].concat(o.material)[0];
  // (people walk, smoke and flames turn to the eye: where they are just now depends on the clock)
  if (o.isSkinnedMesh || (m && m.isShaderMaterial && o.geometry.attributes.position.count < 9)) return;
  netze.push(
    [
      o.name,
      hash(new Float64Array(o.matrixWorld.elements)),
      o.isInstancedMesh ? hash(o.instanceMatrix.array) + (o.instanceColor ? hash(o.instanceColor.array) : '') : '',
      m && m.type + (m.color ? m.color.getHexString() : '') + (m.map ? 'm' : ''),
      o.castShadow ? 'c' : '',
      geo(o.geometry),
    ].join('|')
  );
});
const S = window.LADEVORRAT ? LADEVORRAT.S : {};
fs.writeFileSync(
  datei + '.' + teil + '.json',
  JSON.stringify({
    netze,
    zufall,
    col: hash(new TextEncoder().encode(JSON.stringify(GAME.COL.map(c => c.slice(0, 9))))),
    module,
    S,
    fehler: T.FEHLER.length,
  })
);
if (teil === 'leer') {
  await LADEVORRAT.sichere();
  // what lies in it: size and what working it out cost, dearest first
  for (const b of BLATT.map(hebe)) {
    if (!b) continue;
    const liste = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 16, new Uint32Array(b, 0, 2)[1]))),
      ms = k => (S.wer[k.slice(0, k.lastIndexOf('#'))] || [0, 0])[1];
    for (const [k, v] of Object.entries(liste).sort((x, y) => ms(y[0]) - ms(x[0])))
      console.log(
        String(Math.round(ms(k))).padStart(8) + ' ms',
        (v[1] / 1e6).toFixed(2).padStart(7) + ' MB  ' + k.slice(0, 80) + ' … ' + k.slice(k.lastIndexOf('#'))
      );
  }
}
console.log(teil, 'modules', module, 'ms', 'nets', netze.length, T.FEHLER.slice(0, 2).join(' ').slice(0, 400));
process.exit(0);
