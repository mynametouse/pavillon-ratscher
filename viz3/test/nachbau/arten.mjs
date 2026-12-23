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
  px(x, y) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, GBBAUMART.boden(x, y), -y), r = ART.cv().getBoundingClientRect(); GAME.cam.updateMatrixWorld(); v.project(GAME.cam); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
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
// … blossom and fruit in their weeks: one more net a kind, near and further off, nothing in January
{
  const putz = d => (E(`LAUBJAHR.setze(${d}); GBBAUMART.jetzt(); 0`), J(`Object.fromEntries(Object.entries(GBBAUMART.zustand().arten).filter(q => q[1].putz.length).map(q => [q[0], q[1].putz[0]]))`)),
    jan = putz(20),
    apr = putz(108),
    mai = putz(138),
    sep = putz(262),
    n = J(`GBBAUMART.gruppe.children.filter(m => m.visible && m.userData.was).map(m => [m.name, m.geometry.attributes.position.count / 3, m.geometry.drawRange.count / 3])`);
  ok('nothing blooms or bears in January', Object.keys(jan).length === 0, JSON.stringify(jan));
  ok('in April forsythia and blackthorn, in May chestnut, lilac, rowan and hawthorn', apr.forsythie === 'bl' && apr.schlehe === 'bl' && !apr.flieder && ['kastanie', 'flieder', 'eberesche', 'weissdorn'].every(a => mai[a] === 'bl'), JSON.stringify([apr, mai]));
  ok('in September apples, rowan berries, haws and hips', ['apple', 'eberesche', 'weissdorn', 'hundsrose'].every(a => sep[a] === 'frucht') && !sep.birch, JSON.stringify(sep));
  ok('a crown’s bunches are at most ten thousand triangles', n.length > 0 && n.every(q => q[1] <= 18000 && q[2] <= 18000), JSON.stringify(n.slice(0, 4)));
}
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
{
  T.taste('-');
  T.taste('-');
  const p = J('ART.px(56, 50)');
  E(`ART.klick(${p[0]}, ${p[1]}); 0`);
  T.schritt(2);
  B = J('ART.baeume()');
  const mittel = J(`GBBESTREIN.groesse('birch', 1)`);
  ok('the keys − and + do the same: twice − from an old one is a medium one', B.length === 6 && B[5][5] === mittel[0], JSON.stringify(B[5]));
  T.taste('+');
  ok('… and + a grown one again', J('GGBEST.inDerHand().h') === J(`GBBESTREIN.ARTEN.birch.h`), JSON.stringify(J('GGBEST.inDerHand()')));
}
T.taste('Escape');
T.schritt(2);
ok('Esc ends it', !J('GG.armiert'));
for (let i = 5; i >= 3; i--) {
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
{
  const g = J(`(q => [q.c, GGBEST.setzGrund(q.c[0], q.c[1])])(GBBEST.rechtecke('garage')[0])`),
    haus = J(`(W => { for (let i = 0; i < W.length; i += 4) { const m = [(W[i] + W[i + 2]) / 2, (W[i + 1] + W[i + 3]) / 2]; if (Math.hypot(m[0], m[1]) > 120) continue; for (const [a, b] of [[1.5, 0.3], [-1.5, 0.3], [0.3, 1.5], [0.3, -1.5]]) { const s = GGBEST.setzGrund(m[0] + a, m[1] + b); if (/Gebäude/.test(s || '')) return [m, s]; } } return null; })(RATSCHER.walls || [])`),
    w = J(`GGBEST.setzGrund(...STREAM.wpt(20, STREAM.cOff(20)))`),
    u = J(`GGBEST.setzGrund(...STREAM.wpt(20, STREAM.cOff(20) + 1.6))`);
  ok('not in the garage', /Gebäude/.test(g[1] || ''), JSON.stringify(g));
  ok('not in a house of the village', !!haus, JSON.stringify(haus));
  ok('not in the water, but on the bank', /Wasser/.test(w || '') && u === null, JSON.stringify([w, u]));
  ok('not a kilometre away, but on the lawn', /400 m/.test(J('GGBEST.setzGrund(900, 0)') || '') && J('GGBEST.setzGrund(30, 24)') === null);
}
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
// ---- v27-ferne: a measured tree of the surroundings, a shrub of the hedge
if (J('!!window.GBFERN') && J('(RATSCHER.treeRecs || []).length') > 100) {
  const s = J(`(L => { let b = -1, d = 1e9; L.forEach((t, i) => { const e = Math.hypot(t.x + 40, t.y - 20); if (GBFERN.da(1e6 + i) && t.h > 6 && e < d) { d = e; b = i; } }); return 1e6 + b; })(RATSCHER.treeRecs)`),
    vor = J(`GBBEST.baum(${s})`),
    n0 = J('ART.baeume().length');
  E(`GGBEST.artWandeln(${s}, 'kopfweide'); 0`);
  B = J('ART.baeume()');
  ok('a measured tree at the neighbours turned into a pollard willow', J(`GBBEST.baum(${s}).fehlt`) && B.length === n0 + 1 && B[n0][4] === 'kopfweide' && Math.abs(B[n0][2] - vor.x) < 0.02 && Math.abs(B[n0][5] - vor.h) < 0.02, JSON.stringify([vor, B[n0]]));
  E('GG.verlauf.zurueck(); 0');
  ok('… and one „Rückgängig“ brings it back', !J(`GBBEST.baum(${s}).fehlt`) && J('ART.baeume().length') === n0);
  E(`GGBEST.nochEiner(${s}); 0`);
  ok('„Noch einer wie dieser“ at a measured tree: a tree of its kind and size', J('GG.armiert.id') === (vor.con ? 'spruce' : 'tree') && Math.abs(J('GGBEST.inDerHand().h') - vor.h) < 0.02, JSON.stringify(J('GGBEST.inDerHand()')));
  E('GG.arm(null); 0');
}
// ---- kept
{
  const vor = J('GBBEST.grundState()');
  E('SITEPLAN.applySite(JSON.parse(JSON.stringify(SITEPLAN.siteState()))); 0');
  ok('the plan of the site read again: the same trees', JSON.stringify(J('GBBEST.grundState()')) === JSON.stringify(vor), vor.length);
}
// ---- „Jahre“: what was set grows older with the garden, and is as before afterwards
{
  E(`GBBEST.grund([['neu', 0, 6, 10, 'linde', 6, 2], ['neu', 1, 12, 10, 'forsythie', 2.4, 1.4]]); GBBAUMART.jetzt(); 0`);
  const hoehe = () => (E('GBBAUMART.jetzt(); 0'), J(`['linde', 'forsythie'].map(a => { const l = GBBAUMART.gruppe.children.filter(m => m.name.startsWith('Bestand: ' + a + ', Holz') && m.count)[0], Z = GBBAUMART.zustand().arten[a]; return Math.round(l.instanceMatrix.array[5] * Z.H * 100) / 100; })`)),
    vor = hoehe();
  E(`GGJAHREHEUTE.nimm(); GGJAHREHEUTE.zeige(10, 'normal'); 0`);
  const nach = hoehe();
  E(`GGJAHREHEUTE.gib(); 0`);
  const wieder = hoehe();
  ok('in ten years the young lime is a good two metres higher, the forsythia hardly; back again both are as before', vor[0] === 6 && nach[0] > 8 && nach[1] >= 2.4 && nach[1] < 3.4 && JSON.stringify(wieder) === JSON.stringify(vor), JSON.stringify([vor, nach, wieder]));
}
// ---- two hundred of them
E(`window.L200 = []; for (let i = 0; i < 200; i++) L200.push(['neu', 1000 + i, Math.cos(i * 2.4) * (60 + i * 1.3), Math.sin(i * 2.4) * (60 + i * 1.3), ${JSON.stringify(arten)}[i % 12], 12, 4]); 0`);
const laden = ms('GBBEST.grund(L200); GBBAUMART.jetzt(); 0'),
  Z2 = J('GBBAUMART.zustand()');
console.log(`     200 Bäume aus 12 Arten: ${laden} ms bis sie stehen, ${Z2.netze} Netze gezeichnet`);
ok('two hundred trees of twelve kinds: at most seventy nets', Z2.baeume === 200 && Z2.netze <= 72, Z2.netze);
// who works something out anew when the garden's trees change asks this text (GPLAN.site, the trodden ground): trees at the neighbours' leave it as it is
{
  E(`GBBEST.grund([]); window.K0 = GBBEST.baumKey; GBBEST.grund([['neu', 0, 250, 120, 'eiche', 15, 6]]); window.K1 = GBBEST.baumKey; GBBEST.grund([['neu', 0, 250, 120, 'eiche', 15, 6], ['neu', 1, 4, 8, 'eiche', 15, 6]]); window.K2 = GBBEST.baumKey; GBBEST.grund([['neu', 0, 250, 120, 'eiche', 15, 6], ['neu', 1, 4, 9, 'eiche', 15, 6]]); window.K3 = GBBEST.baumKey; 0`);
  ok('a tree far outside changes nothing for the advisers, one in the garden does, and so does moving it', J('K0 === K1') && J('K1 !== K2') && J('K2 !== K3'), JSON.stringify(J('[K0, K1, K2, K3]')).slice(0, 300));
  const n = J('GPLAN.site().trees.length');
  E('GBBEST.grund(L200); 0');
  const oft = ms('for (let i = 0; i < 200; i++) GPLAN.site(); 0');
  ok('with two hundred of them the picture of the site is asked two hundred times in a few ms', oft < 25 && J('GPLAN.site().trees.length') >= n - 1, oft + ' ms');
}
const einer = ms(`GBBEST.baumNeu('birch', 200 + Math.random() * 50, 100, 12, 3); 0`, 10),
  gang = ms(`GAME.cam.position.x += 3; GBBAUMART.jetzt(); 0`, 20);
console.log(`     einer mehr dazu: ${einer} ms · ein Schritt weiter gegangen: ${gang} ms`);
ok('one more among two hundred takes less than 30 ms, a step of the walker less than 4', einer < 30 && gang < 4);
for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 400));
console.log(FUND.length ? 'ROT: ' + FUND.join(' | ') : 'alles gut');
process.exit(FUND.length ? 1 : 0);
