// v27-arten: trees and shrubs that already stand, of every kind (gbau/gb_baumart.js, gbau/gb_bestand.js, gg/gg_bestand.js) – on the model without a browser (lauf.mjs):
// each kind once; set with real clicks from above, on foot and in the plan, one after the other, in the size of the wheel; „Rückgängig“ one by one; „Noch einer wie
// dieser“; another kind; not in a house, not in the water; saved and there again; two hundred of them.
//   node viz3/test/nachbau/arten.mjs            (PAV_MEHR=<folder of a full build>: with the measured trees and the houses around)
import { starte } from './lauf.mjs';
const T = await starte({ suche: '?gg&bauphase=0&lage=echt', uhr: 'rechenzeit' }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null'),
  FUND = [],
  ok = (was, gut, mehr = '') => {
    console.log(`${gut ? 'ok  ' : 'ROT '} ${was}${mehr ? ' – ' + String(mehr).slice(0, 500) : ''}`);
    if (!gut) FUND.push(was);
    return gut;
  },
  ms = (js, n = 1) => {
    const t0 = performance.now();
    for (let i = 0; i < n; i++) E(js);
    return Math.round(((performance.now() - t0) / n) * 100) / 100;
  };
E(`window.ART = {
  cv: () => document.querySelector('#stage canvas'),
  ev(t, x, y, o = {}) { ART.cv().dispatchEvent(new PointerEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, button: 0, pointerType: 'mouse', isPrimary: true }, o))); },
  klick(x, y) { ART.ev('pointermove', x, y); ART.ev('pointerdown', x, y); ART.ev('pointerup', x, y); },
  rad(x, y, d) { const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaY: d }); ART.cv().dispatchEvent(e); },
  // the pixel where the camera sees a place of the site
  px(x, y) { const v = new THREE.Vector3(x, GBBAUMART.boden(x, y), -y), r = ART.cv().getBoundingClientRect(); GAME.cam.updateMatrixWorld(); v.project(GAME.cam); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
  baeume: () => (GBBEST.grundState() || []).filter(q => q[0] === 'neu'),
}; 0`);
if (!J('!!(window.GG && GG.on)')) E(`KERN.scenario('gartenbau').run(); 0`);
T.schritt(14);
ok('the planner is on', J('!!GG.on'));
const arten = J('Object.keys(GBBESTREIN.ARTEN)'),
  leer = J('GBBAUMART.zustand()');
ok('nothing is built and nothing drawn before the first one', leer.baeume === 0 && leer.gebaut === 0 && leer.netze === 0, JSON.stringify(leer));
// ---- each kind once
E(`window.IDX = {}; ${JSON.stringify(arten)}.forEach((a, i) => { const g = GBBESTREIN.ARTEN[a]; IDX[a] = GBBEST.baumNeu(a, 40 + (i % 10) * 14, 60 + Math.floor(i / 10) * 16, g.h, g.r); }); 0`);
const t0 = performance.now();
E('GBBAUMART.jetzt(); 0');
const Z = J('GBBAUMART.zustand()');
console.log(`     alle Formen gebaut in ${Math.round(performance.now() - t0)} ms, die langsamste ${Z.ms} ms, ${Z.gebaut} Formen, ${Z.netze} Netze`);
ok('every kind stands, each with its shape and colour', Z.baeume === arten.length && arten.every(a => { const g = Z.arten[a]; return g && g.H > 0 && g.R > 0 && g.farbe && g.farbe.every(v => v > 0.05 && v < 9); }),
  arten.filter(a => !Z.arten[a] || !(Z.arten[a].H > 0)).join(' '));
const jahr = d => (E(`LAUBJAHR.setze(${d}); GBBAUMART.jetzt(); 0`), J('GBBAUMART.zustand().arten')),
  winter = jahr(20),
  okt = jahr(290),
  juni = jahr(172),
  kahl = Object.keys(winter).filter(a => winter[a].phase === 'kahl');
ok('in January all broadleaf trees and the larch are bare, the other conifers green', kahl.length === arten.length - 6 && ['spruce', 'blaufichte', 'tanne', 'kiefer', 'thuja', 'eibe'].every(a => winter[a].anteil === 1), kahl.length);
ok('in October they turn, in June they are full', okt.linde.phase === 'herbst' && okt.birch.phase === 'herbst' && arten.every(a => juni[a].anteil === 1), JSON.stringify([okt.linde.phase, okt.eiche.phase]));
E('GBBEST.grund([]); LAUBJAHR.setze(); 0');
ok('taken out again nothing of them is drawn', (E('GBBAUMART.jetzt(); 0'), J('GBBAUMART.zustand()')).netze === 0 && J('ART.baeume().length') === 0);
// ---- set by clicks from above, one after the other
E(`GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0`);
T.schritt(6);
E(`GG.arm('heutebaum', 'birch'); GAME.orbit(200, 50, 90, [20, 20, 0]); 0`);
T.schritt(3);
const orte = [[30, 24], [36, 24], [42, 26], [70, 40]];
for (const [x, y] of orte) {
  const p = J(`ART.px(${x}, ${y})`);
  E(`ART.klick(${p[0]}, ${p[1]}); 0`);
  T.schritt(2);
}
let B = J('ART.baeume()');
ok('four clicks from above set four birches where one clicked, at the neighbours too', B.length === 4 && B.every((q, i) => q[4] === 'birch' && Math.hypot(q[2] - orte[i][0], q[3] - orte[i][1]) < 0.4), JSON.stringify(B));
ok('… and the birch is still in the hand', J(`GG.armiert`) && J(`GG.armiert.id`) === 'birch');
{
  const p = J('ART.px(50, 50)');
  E(`ART.rad(${p[0]}, ${p[1]}, -100); 0`);
  E(`ART.klick(${p[0]}, ${p[1]}); 0`);
  T.schritt(2);
  B = J('ART.baeume()');
  const alt = J(`GBBESTREIN.groesse('birch', 3)`);
  ok('the wheel makes the next one an old one', B.length === 5 && B[4][5] === alt[0] && Math.abs(B[4][6] - alt[1]) < 0.4, JSON.stringify(B[4]));
}
E(`GG.taste ? 0 : 0; document.querySelector('#stage canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' })); 0`);
T.schritt(2);
ok('Esc ends it', !J('GG.armiert'));
for (let i = 4; i >= 3; i--) {
  E('GG.verlauf.zurueck(); 0');
  T.schritt(1);
  ok(`„Rückgängig“ takes back one tree: ${i} stand`, J('ART.baeume().length') === i, J('ART.baeume().length'));
}
// ---- on foot
E(`GGANSICHT.geh('fuss', { sofort: true, x: 24, y: 24, yaw: 60 }); GAME.setView3 && GAME.setView3(false); 0`);
T.schritt(6);
E(`GG.arm('heutebaum', 'flieder'); GAME.view(24, 24, 1.62, 60, -14); 0`);
T.schritt(2);
{
  const r = J(`(r => [r.left + r.width / 2, r.top + r.height / 2])(ART.cv().getBoundingClientRect())`);
  E(`ART.klick(${r[0]}, ${r[1]}); 0`);
  T.schritt(2);
  B = J('ART.baeume()');
  const f = B[B.length - 1];
  ok('on foot a click sets it on the ground one looks at', f[4] === 'flieder' && Math.hypot(f[2] - 24, f[3] - 24) > 2 && Math.hypot(f[2] - 24, f[3] - 24) < 14, JSON.stringify(f));
}
E(`GG.arm(null); 0`);
// ---- in the plan
E(`GGANSICHT.geh('plan', { sofort: true }); 0`);
T.schritt(8);
E(`GG.arm('heutebaum', 'spruce'); 0`);
T.schritt(2);
{
  const n0 = J('ART.baeume().length'),
    p = J('ART.px(-6, 26)');
  E(`ART.klick(${p[0]}, ${p[1]}); 0`);
  T.schritt(2);
  B = J('ART.baeume()');
  ok('in the plan too', B.length === n0 + 1 && B[n0][4] === 'spruce' && Math.hypot(B[n0][2] + 6, B[n0][3] - 26) < 0.6, JSON.stringify(B[n0]));
}
E(`GG.arm(null); 0`);
// ---- not everywhere
ok('not in a building, not in the water, not a kilometre away', /Gebäude/.test(J(`GGBEST.setzGrund(...BUILD.bungalow.root.position.toArray().filter((_, i) => i !== 1).map((v, i) => (i ? -v : v)))`) || J(`(r => GGBEST.setzGrund(r.c[0], r.c[1]))(GBBEST.rechtecke('garage')[0])`) || '') &&
  /Wasser/.test(J(`GGBEST.setzGrund(...STREAM.wpt(20, STREAM.cOff(20)))`) || '') && /400 m/.test(J('GGBEST.setzGrund(900, 0)') || '') && J('GGBEST.setzGrund(30, 24)') === null,
  JSON.stringify([J(`GGBEST.setzGrund(...STREAM.wpt(20, STREAM.cOff(20)))`), J('GGBEST.setzGrund(900, 0)'), J('GGBEST.setzGrund(30, 24)')]));
// ---- another kind, one more like it
{
  const i = J('GBBESTREIN.baumLies(GBBEST.grundState(), []) && [...BAUMREG.keys()].filter(k => GBBEST.baum(k) && GBBEST.baum(k).neu)[0]');
  E(`GGBEST.artWandeln(${i}, 'eiche'); 0`);
  const b = J(`GBBEST.baum(${i})`);
  ok('an added tree becomes an oak and stays as high', b.name === 'Stieleiche' && b.h === J(`GBBESTREIN.ARTEN.birch.h`), JSON.stringify(b));
  E(`GGBEST.nochEiner(${i}); 0`);
  ok('„Noch einer wie dieser“ takes kind, height and crown into the hand', J('GG.armiert.id') === 'eiche' && J('GGBEST.SETZ.wie.h') === b.h, JSON.stringify(J('GGBEST.SETZ.wie')));
  E('GG.arm(null); 0');
  // a tree of the site: „steht nicht“ and a new one in its place, one step
  const s = J(`[...BAUMREG.keys()].filter(k => { const b = GBBEST.baum(k); return b && !b.neu && !b.fehlt; })[0]`),
    vor = J(`GBBEST.baum(${s})`),
    n0 = J('ART.baeume().length');
  E(`GGBEST.artWandeln(${s}, 'linde'); 0`);
  B = J('ART.baeume()');
  ok('a tree of the site turned into a lime: the old one does not stand, one step', J(`GBBEST.baum(${s}).fehlt`) && B.length === n0 + 1 && B[n0][4] === 'linde' && Math.abs(B[n0][2] - vor.x) < 0.02 && B[n0][5] === vor.h, JSON.stringify([vor, B[n0]]));
  E('GG.verlauf.zurueck(); 0');
  ok('… and one „Rückgängig“ brings it back', !J(`GBBEST.baum(${s}).fehlt`) && J('ART.baeume().length') === n0);
}
// ---- kept
{
  const vor = J('GBBEST.grundState()');
  E('SITEPLAN.applySite(JSON.parse(JSON.stringify(SITEPLAN.siteState()))); 0');
  ok('the plan of the site read again: the same trees', JSON.stringify(J('GBBEST.grundState()')) === JSON.stringify(vor), vor.length);
}
// ---- two hundred of them
E(`window.L200 = []; for (let i = 0; i < 200; i++) L200.push(['neu', 1000 + i, Math.cos(i * 2.4) * (60 + i * 1.3), Math.sin(i * 2.4) * (60 + i * 1.3), ${JSON.stringify(arten)}[i % 12], 12, 4]); 0`);
const laden = ms('GBBEST.grund(L200); GBBAUMART.jetzt(); 0'),
  Z2 = J('GBBAUMART.zustand()');
console.log(`     200 Bäume aus 12 Arten: ${laden} ms bis sie stehen, ${Z2.netze} Netze gezeichnet`);
ok('two hundred trees of twelve kinds: at most seventy nets', Z2.baeume === 200 && Z2.netze <= 72, Z2.netze);
const einer = ms(`GBBEST.baumNeu('birch', 200 + Math.random() * 50, 100, 12, 3); 0`, 10),
  gang = ms(`GAME.cam.position.x += 3; GBBAUMART.jetzt(); 0`, 20);
console.log(`     einer mehr dazu: ${einer} ms · ein Schritt weiter gegangen: ${gang} ms`);
ok('one more among two hundred takes less than 30 ms, a step of the walker less than 4', einer < 30 && gang < 4);
for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 400));
console.log(FUND.length ? 'ROT: ' + FUND.join(' | ') : 'alles gut');
process.exit(FUND.length ? 1 : 0);
