// v26: every hinged door of the garden of today opened by a click on its leaf and closed by a click on its open leaf, from in front and from behind – on the
// model without a browser (lauf.mjs, seite.mjs). At the caravan and the greenhouse something behind the door took the click (game/input.js clickPick, game/play.js tap).
//   node viz3/test/nachbau/tueren.mjs klick figur|augen       over the figure's shoulder | from its eyes        (python3 …/v25_haerte.py <port> nachbau=tueren)
import { starte } from './lauf.mjs';
const [, sicht = 'figur'] = process.argv.slice(2);
const T = await starte({ suche: '?gg&bauphase=0', uhr: 'rechenzeit' }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null');
E(`window.TUER = {
  wand: () => Object.values(DOORS).map(q => q.group).filter(Boolean),
  // the pixel on the page nearest to the door's middle where a click meets this door first (within 4 m, as game/input.js) – null when it cannot be seen
  wo(k) {
    const r = document.querySelector('#stage canvas').getBoundingClientRect(), rc = new THREE.Raycaster(), n = new THREE.Vector2();
    GAME.cam.updateMatrixWorld();
    const p = new THREE.Box3().setFromObject(DOORS[k].group).getCenter(new THREE.Vector3()).project(GAME.cam), x0 = ((p.x + 1) / 2) * r.width, y0 = ((1 - p.y) / 2) * r.height;
    rc.far = 4;
    if (p.z > 1) return null;
    for (let a = 0; a <= 60; a += 3) for (let i = 0; i < 24; i++) {
      const x = x0 + Math.cos(i * 0.2618) * a, y = y0 + Math.sin(i * 0.2618) * a;
      if (x < 2 || y < 2 || x > r.width - 2 || y > r.height - 2) continue;
      rc.setFromCamera(n.set((x / r.width) * 2 - 1, (-y / r.height) * 2 + 1), GAME.cam);
      const h = rc.intersectObjects(TUER.wand(), true).find(q => q.object.visible);
      if (h && h.object.userData.door === k) return [r.left + x, r.top + y];
      if (!a) break;
    }
    return null;
  },
  klick(x, y) {
    const cv = document.querySelector('#stage canvas');
    for (const t of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0, pointerType: 'mouse', isPrimary: true }));
  },
}; 0`);
const D = J(`Object.keys(DOORS).filter(k => { const D = DOORS[k]; if (D.kind !== 'hinge' || D.gbau || !D.group) return false;
  for (let a = D.group; a; a = a.parent) if (!a.visible) return false; return Math.hypot(D.pos[0] - 2, D.pos[1] + 5) < 30; })
  .map(k => { const D = DOORS[k]; return { k, pos: D.pos, a: D.a, z: D.z, z1: D.z1 }; })`);
let n = 0;
const FUND = [],
  ging = new Set();
for (const d of D)
  for (const s of [1, -1]) {
    const k = JSON.stringify(d.k),
      x = d.pos[0] - d.a[1] * s * 1.7,
      y = d.pos[1] + d.a[0] * s * 1.7,
      dx = d.pos[0] - x,
      dy = d.pos[1] - y,
      yaw = (Math.atan2(dx, dy) * 180) / Math.PI,
      pitch = (Math.atan2(d.z + Math.min(1.1, (d.z1 - d.z) * 0.55) - (d.z + 1.62), Math.hypot(dx, dy)) * 180) / Math.PI,
      zeile = [];
    E(`GAME.setView3(${sicht !== 'augen'}, true); GAME.view(${x}, ${y}, ${d.z} + 1.62, ${yaw}, ${pitch}); 0`);
    T.schritt(3);
    for (const soll of [1, 0]) {
      const at = J(`TUER.wo(${k})`);
      if (!at) {
        zeile.push(soll ? 'von hier nicht zu sehen' : 'offen nicht zu sehen');
        break;
      }
      E(`TUER.klick(${at[0]}, ${at[1]}); 0`);
      T.schritt(30);
      n++;
      const ja = J(`DOORS[${k}].target`) === soll;
      zeile.push((soll ? 'auf ' : 'zu ') + (ja ? 'ja' : 'NEIN'));
      if (!ja) FUND.push(`${d.k} von ${s > 0 ? 'vorn' : 'hinten'}: ein Klick auf die Tür [${at.map(Math.round)}] ${soll ? 'öffnet' : 'schließt'} sie nicht`);
      else if (!soll) ging.add(d.k);
    }
    console.log(`Tür ${d.k} ${s > 0 ? 'vorn' : 'hinten'}: ${zeile.join(', ')}`);
    E(`DOORS[${k}].target = 0; 0`);
    T.schritt(30);
  }
if (D.length < 8 || ging.size < 6) FUND.push(`nur ${ging.size} von ${D.length} Türen gingen auf und wieder zu`);
for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
for (const f of FUND) console.log('\nFUND ' + f);
console.log('ENDE ' + JSON.stringify({ n, funde: FUND.length, tueren: D.length, aufUndZu: [...ging] }));
process.exit(FUND.length ? 1 : 0);
