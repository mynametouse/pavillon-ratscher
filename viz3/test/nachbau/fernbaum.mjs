// v27-ferne: every tree and shrub of today one sees can be put right – chosen by a click, dragged, taken back, kept over a reload – on the model without a
// browser (lauf.mjs, seite.mjs). Needs the measured trees (viz3/dist/geo/trees.b64.json); where a folder lacks them: PAV_MEHR=<another dist or repo>.
//   node viz3/test/nachbau/fernbaum.mjs            all of it, then once more with what was saved            (python3 …/v25_haerte.py <port> nachbau=fernbaum)
import { starte } from './lauf.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const NEU = process.argv[2] === 'neu'; // the second start: what was saved is there
const T = await starte({
    suche: '?gg&bauphase=0&lage=echt',
    uhr: 'rechenzeit',
    speicher: NEU ? JSON.parse(process.env.FERN_SPEICHER) : {},
  }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null');
const FUND = [];
const pruefe = (was, ok, mehr) => {
  const t = was + (mehr === undefined ? '' : ' – ' + JSON.stringify(mehr));
  console.log((ok ? '  ok    ' : '  FUND  ') + t);
  if (!ok) FUND.push(t);
};
const ende = () => {
  for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
  for (const f of FUND) console.log('\nFUND ' + f);
  console.log('ENDE ' + JSON.stringify({ lauf: NEU ? 'neu geladen' : 'erster', funde: FUND.length }));
};
E(`window.FB = {
  cv: () => document.querySelector('#stage canvas'),
  // where a point of the site is on the page
  pix(x, y, z) {
    GAME.applyCam && GAME.applyCam(); GAME.cam.updateMatrixWorld();
    const r = FB.cv().getBoundingClientRect(), p = new THREE.Vector3(x, z, -y).project(GAME.cam);
    return p.z > 1 ? null : [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height, p.z];
  },
  maus(t, x, y, b) {
    FB.cv().dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, button: 0, buttons: b, pointerType: 'mouse', isPrimary: true }));
  },
  klick(p) { FB.maus('pointermove', p[0], p[1], 0); FB.maus('pointerdown', p[0], p[1], 1); FB.maus('pointerup', p[0], p[1], 0); },
  // the instance as it is drawn: where it stands and how high it is scaled
  bild(idx) {
    const q = idx >= 2e6 ? STRAUCHREG[idx - 2e6] : RATSCHER.treeRecs[idx - 1e6], m = new THREE.Matrix4(), [im, i] = q.inst[0];
    im.getMatrixAt(i, m);
    const e = m.elements, c = q.col >= 0 && q.col != null ? COL[q.col] : null;
    return { x: +e[12].toFixed(2), y: +(-e[14]).toFixed(2), hoch: +Math.hypot(e[4], e[5], e[6]).toFixed(4), rec: [q.x, q.y, +q.h.toFixed(2), +q.r.toFixed(2)],
      col: c ? [+((c[0] + c[1]) / 2).toFixed(2), +((c[2] + c[3]) / 2).toFixed(2), c[7] === 1e9] : null,
      kugel: im.boundingSphere ? +(im.boundingSphere.center.distanceTo(new THREE.Vector3(e[12], e[13], e[14])) - im.boundingSphere.radius).toFixed(1) : null };
  },
  stamm: (x, y) => WCOL.treeAt(x, y, 0.2),
  zahl: () => { let n = 0; scene.traverse(o => o.isMesh && n++); return n; },
}; 0`);
console.log(
  'gemessene Bäume',
  J('RATSCHER.treeRecs ? RATSCHER.treeRecs.length : 0'),
  'Sträucher',
  J('STRAUCHREG.length')
);
console.log(
  J(
    '({ gg: GG.on, sicht: GG.ansichtNow(), fern: GBFERN.S, wcol: [WCOL.nTree, WCOL.nR], garten: GBLAGE.garten.length })'
  )
);
ende();
process.exit(FUND.length ? 1 : 0);
