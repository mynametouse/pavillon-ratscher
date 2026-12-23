// v27-ferne: every tree and shrub of today one sees can be put right – chosen by a click, dragged, taken back, kept over a reload – on the model without a
// browser (lauf.mjs, seite.mjs). Needs the measured trees (viz3/dist/geo/trees.b64.json); where a folder lacks them: PAV_MEHR=<another dist or repo>.
//   node viz3/test/nachbau/fernbaum.mjs            all of it, then once more with what was saved            (python3 …/v25_haerte.py <port> nachbau=fernbaum)
import { starte } from './lauf.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const DATEI = process.argv[2] === 'neu' ? process.argv[3] : ''; // the second start: what the first one saved
const VOR = DATEI ? JSON.parse(fs.readFileSync(DATEI, 'utf8')) : null;
const T = await starte({
    suche: '?gg&bauphase=0&lage=echt',
    uhr: 'rechenzeit',
    speicher: VOR ? VOR.speicher : {},
  }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null');
const FUND = [];
const pruefe = (was, ok, mehr) => {
  const t = was + (mehr === undefined ? '' : ' – ' + JSON.stringify(mehr));
  console.log((ok ? '  ok    ' : '  FUND  ') + t);
  if (!ok) FUND.push(t);
  return ok;
};
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const nah = (a, b, e = 0.06) => Math.abs(a - b) <= e;
E(`window.FB = {
  cv: () => document.querySelector('#stage canvas'),
  // where a point of the site is on the page
  pix(x, y, z) {
    if (GAME.P.mode === 'orbit') GAME.orbit(GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt);
    else if (GAME.P.mode === 'top') SITEPLAN.ground({ clientX: 0, clientY: 0 }); // (applies the camera)
    GAME.cam.updateMatrixWorld();
    const r = FB.cv().getBoundingClientRect(), p = new THREE.Vector3(x, z, -y).project(GAME.cam);
    return p.z > 1 || Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95 ? null : [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
  },
  maus(t, x, y, b, k) {
    FB.cv().dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, button: k ?? 0, buttons: b, pointerType: 'mouse', isPrimary: true }));
  },
  klick(p) { FB.maus('pointermove', p[0], p[1], 0); FB.maus('pointerdown', p[0], p[1], 1); FB.maus('pointerup', p[0], p[1], 0); },
  satz: idx => (idx >= 2e6 ? STRAUCHREG[idx - 2e6] : RATSCHER.treeRecs[idx - 1e6]),
  // the instance as it is drawn (where it stands, how high it is scaled), its record, its collider, the trunk of the vehicles
  bild(idx) {
    const q = FB.satz(idx), m = new THREE.Matrix4(), [im, i] = q.inst[0];
    im.getMatrixAt(i, m);
    const e = m.elements, c = q.col >= 0 && q.col != null ? GAME.COL[q.col] : null, gemalt = [];
    // every mesh in the picture that draws this instance
    for (const g of im.parent ? [im.parent] : [TREEG, GAME.scene]) for (const n of g.children) if (n.isInstancedMesh && n.instanceMatrix === im.instanceMatrix) gemalt.push(n);
    return { x: +e[12].toFixed(2), y: +(-e[14]).toFixed(2), z: +e[13].toFixed(2), hoch: +Math.hypot(e[4], e[5], e[6]).toFixed(4), rec: [q.x, q.y, +q.h.toFixed(2), +q.r.toFixed(2)],
      col: c ? [+((c[0] + c[1]) / 2).toFixed(2), +((c[2] + c[3]) / 2).toFixed(2), c[7] === 1e9] : null,
      stamm: idx < 2e6 ? WCOL.treeAt(q.x, q.y, 0.1) >= 0 : null,
      // what a vehicle would drive against there (world/treehit.js): how high a tree it is
      auto: idx < 2e6 ? ((i, t) => (i >= 0 && (t = TREEHIT.info(i)) ? [+(t.x - q.x).toFixed(1), +(t.y - q.y).toFixed(1), +(t.H - q.h).toFixed(2)] : null))(WCOL.treeAt(q.x, q.y, 0.1)) : null,
      drin: gemalt.length > 0 && gemalt.every(n => !n.boundingSphere || n.boundingSphere.center.distanceTo(new THREE.Vector3(e[12], e[13] + q.h * 0.6, e[14])) <= n.boundingSphere.radius + 0.05) };
  },
  netze: () => { let n = 0; GAME.scene.traverse(o => o.isMesh && n++); return n; },
  // where the tree is met by a click in the picture as it is now – null: not seen, or something stands before it
  punkt(idx) {
    const b = GBBEST.baum(idx);
    for (const f of [0.62, 0.5, 0.75, 0.3]) for (const s of [0, 0.3, -0.3]) {
      const c = GAME.cam.position, w = Math.atan2(b.y + c.z, b.x - c.x) + Math.PI / 2, p = FB.pix(b.x + Math.cos(w) * b.r * s, b.y + Math.sin(w) * b.r * s, (b.z || 0) + b.h * f);
      if (!p) continue;
      const g = GGBEST.treffer({ target: FB.cv(), clientX: p[0], clientY: p[1] });
      if (g && g.art === 'baum' && g.id === idx) return p;
    }
    return null;
  },
  liste: () => (SITEPLAN.siteState().heute || {}).baum || [],
}; 0`);
const warte = async (js, n = 60) => {
  for (let i = 0; i < n; i++) {
    if (E(js)) return true;
    T.schritt(3);
    await T.ruhe(6);
  }
  return false;
};
async function lauf() {
  E(`GG.on || KERN.scenario('gartenbau').run(); 0`);
  await warte('GG.on && GPLAN.ready');
  const flug = () => warte(`!(window.GGANSICHT && GGANSICHT.fliegt) && !document.body.dataset.ggFlug`, 120);
  await flug();
  E(`window.GGNEU && GGNEU.zu && GGNEU.zu(); 0`);
  const ende = () => {
    for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
    for (const f of FUND) console.log('\nFUND ' + f);
    console.log('ENDE ' + JSON.stringify({ lauf: VOR ? 'neu geladen' : 'erster', funde: FUND.length }));
  };
  console.log(
    `gemessene Bäume ${J('(RATSCHER.treeRecs || []).length')}, Sträucher ${J('STRAUCHREG.length')}, Garten gestalten ${J('GG.on')}, Sicht ${J('GG.ansichtNow()')}`
  );
  pruefe('die gemessenen Bäume sind da', J('(RATSCHER.treeRecs || []).length') > 1000);
  if (VOR) {
    // ---------------- the second start ----------------
    pruefe('die Liste im Grundstücksplan ist dieselbe', gleich(J('FB.liste()'), VOR.liste), J('FB.liste()'));
    for (const [idx, soll] of Object.entries(VOR.bilder))
      pruefe(`Nr. ${idx} steht wie vor dem Neuladen`, gleich(J(`FB.bild(${idx})`), soll), J(`FB.bild(${idx})`));
    for (const idx of VOR.weg)
      pruefe(`Nr. ${idx} steht nicht`, J(`GBBEST.fehlt('b:${idx}')`) && J(`FB.bild(${idx})`).hoch === 0);
    if (VOR.wild) {
      E(`GG.ansicht('vogel'); GAME.orbit(20, 40, 18, [${VOR.wild[1]}, ${VOR.wild[2]}, 1]); 0`);
      await warte(
        'window.BWSTRAUCH && BWSTRAUCH.G && [...BWKARTE.cells.values()].some(c => c.shrubs && c.shrubs.length)',
        60
      );
      pruefe(
        'der weggenommene gestreute Strauch steht auch jetzt nicht da',
        J(`(() => { let n = 0; BWSTRAUCH.umkreis(${VOR.wild[1]}, ${VOR.wild[2]}, 0.24, () => n++); return n; })()`) ===
          0
      );
    }
    ende();
    process.exit(FUND.length ? 1 : 0);
  }
  // ---------------- three to try: one at the neighbours', one by the lane, one shrub – each where it can be seen from the Vogelblick ----------------
  E(`GG.ansicht('vogel'); 0`);
  await flug();
  T.schritt(5);
  const WAHL = {};
  const suche = async (name, filter) => {
    // the camera goes round the garden until one of them is met by a click
    for (const az of [null, 200, 250, 300, 350, 40, 90, 140]) {
      if (az != null) {
        E(`GAME.orbit(${az}, 24, 70, GAME.P.tgt); 0`);
        T.schritt(3);
      }
      const k = J(
        `(() => { const L = ${filter}; for (const idx of L) { const p = FB.punkt(idx); if (p) return { idx, p, az: GAME.P.az }; } return null; })()`
      );
      if (k) return (WAHL[name] = k);
    }
    return null;
  };
  const Z = [
    ['Nachbar', `GBFERN.imBild(-75, -45, -16, 45).filter(b => b.idx < 2e6 && b.wo === 'nachbar').map(b => b.idx)`],
    [
      'Weg',
      `GBFERN.imBild(-90, -30, 90, 110).filter(b => b.idx < 2e6 && b.wo !== 'garten').filter(b => { const [t, o] = STREAM.loc(b.x, b.y); return Math.abs(o - STREAM.pathOff(t)) < 14; }).map(b => b.idx)`,
    ],
    ['Strauch', `STRAUCHREG.map((s, i) => 2000000 + i)`],
  ];
  const BILDER = {};
  let WILD = null;
  for (const [name, filter] of Z) {
    const k = await suche(name, filter);
    if (!pruefe(`${name}: einer ist zu sehen und unter dem Zeiger`, !!k)) continue;
    const { idx } = k,
      vor = J(`FB.bild(${idx})`),
      b = J(`GBBEST.baum(${idx})`);
    console.log(`  Nr. ${idx}: ${b.name}, ${b.h} m hoch, ${b.wo}, bei ${b.x} / ${b.y} – ${b.woher}`);
    // a click chooses it and moves nothing
    E(`GG.waehle(null); FB.klick(${JSON.stringify(k.p)}); 0`);
    await T.ruhe(20);
    T.schritt(2);
    pruefe(`${name}: ein Klick wählt ihn`, gleich(J('GG.sel && [GG.sel.art, GG.sel.id]'), ['baum', idx]), J('GG.sel'));
    pruefe(
      `${name}: der Klick allein verschiebt nichts`,
      gleich(J(`FB.bild(${idx})`), vor) && J('FB.liste().length') === J('GBFERN.liste().length')
    );
    await warte(`GG.el.eig.textContent.includes('Richtigstellen')`, 20);
    const html = J(`GG.el.eig.textContent`);
    pruefe(
      `${name}: die Eigenschaften sagen, woher er kommt, und bieten „Steht nicht (mehr)“`,
      html.includes(b.woher) && html.includes('Steht nicht (mehr)'),
      html.slice(0, 160)
    );
    pruefe(`${name}: „Fällen“ gibt es nur für die eigenen`, !/Fällen/.test(html));
    // (within one breath – the page goes on building other things meanwhile)
    const nz = J(
      `(() => { const a = FB.netze(); GGBEST.richte(${idx}, { dx: 1, dy: 0 }); const n = FB.netze(); GG.verlauf.zurueck(); return [a, n]; })()`
    );
    pruefe(`${name}: kein Netz mehr als vorher`, nz[0] === nz[1] && gleich(J(`FB.bild(${idx})`), vor), nz);
    // a drag moves it
    const n0 = J('GG.verlauf ? 1 : 0'),
      p = k.p;
    E(`FB.maus('pointermove', ${p[0]}, ${p[1]}, 0); FB.maus('pointerdown', ${p[0]}, ${p[1]}, 1); 0`);
    for (let i = 1; i <= 6; i++) E(`FB.maus('pointermove', ${p[0] + i * 12}, ${p[1] + i * 5}, 1); 0`);
    T.schritt(2);
    E(`FB.maus('pointerup', ${p[0] + 72}, ${p[1] + 30}, 0); 0`);
    await T.ruhe(20);
    T.schritt(2);
    const nach = J(`FB.bild(${idx})`),
      c = J(`GBBEST.grundVon(${idx})`),
      weit = c ? Math.hypot(c.dx, c.dy) : 0;
    pruefe(`${name}: ein Zug versetzt ihn (${weit.toFixed(2)} m)`, weit > 0.5 && weit < 60, c);
    pruefe(
      `${name}: er wird dort gezeichnet, wo er eingetragen ist`,
      nah(nach.x - vor.x, c?.dx ?? 0) && nah(nach.y - vor.y, c?.dy ?? 0) && nach.drin,
      nach
    );
    pruefe(
      `${name}: Kollider und Stamm sind mitgegangen`,
      (!nach.col || (nah(nach.col[0], nach.rec[0]) && nah(nach.col[1], nach.rec[1]) && !nach.col[2])) &&
        nach.stamm !== false &&
        (idx >= 2e6 || J(`WCOL.treeAt(${vor.rec[0]}, ${vor.rec[1]}, 0.1)`) < 0),
      nach
    );
    pruefe(
      `${name}: er steht im Grundstücksplan`,
      J('FB.liste()').some(
        e => e[0] === (idx >= 2e6 ? 'strauch' : 'fern') && nah(e[1], vor.rec[0], 0.006) && nah(e[2], vor.rec[1], 0.006)
      ),
      J('GBFERN.liste()')
    );
    // … under the pointer again where it stands now, and one step takes it back
    let p2 = J(`FB.punkt(${idx})`);
    const blick = J('[GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt]');
    for (let az = 0; az < 360 && !p2; az += 45)
      p2 = J(`(GAME.orbit(${az}, 50, 22, [${nach.x}, ${nach.y}, 1]), FB.punkt(${idx}))`);
    E(`GAME.orbit(...${JSON.stringify(blick)}); 0`);
    pruefe(`${name}: am neuen Platz ist er wieder unter dem Zeiger`, !!p2);
    E('GG.verlauf.zurueck(); 0');
    T.schritt(2);
    pruefe(
      `${name}: ein Schritt „Rückgängig“ stellt alles zurück`,
      gleich(J(`FB.bild(${idx})`), vor) &&
        !J('GBFERN.liste()').some(e => nah(e[1], vor.rec[0], 0.006) && nah(e[2], vor.rec[1], 0.006)),
      J(`FB.bild(${idx})`)
    );
    E('GG.verlauf.vor(); 0');
    T.schritt(2);
    pruefe(`${name}: „Wiederholen“ versetzt ihn wieder`, gleich(J(`FB.bild(${idx})`), nach));
    // the arrows, the size, not there – there again
    const w0 = J(`GBBEST.grundVon(${idx})`);
    E(`GGBEST.schiebe(GG.sel, [0.1, 0]); 0`);
    const w1 = J(`GBBEST.grundVon(${idx})`);
    pruefe(`${name}: die Pfeiltaste schiebt ihn um 10 cm`, nah(Math.hypot(w1.dx - w0.dx, w1.dy - w0.dy), 0.1, 0.03), [
      w0,
      w1,
    ]);
    const h0 = J(`GBBEST.baum(${idx})`);
    E(`GGBEST.groesse(${idx}, 'h', 1); 0`);
    const h1 = J(`GBBEST.baum(${idx})`),
      g1 = J(`FB.bild(${idx})`);
    if (idx < 2e6) pruefe(`${name}: ein Auto träfe dort genau diesen Baum`, gleich(g1.auto, [0, 0, 0]), g1.auto);
    pruefe(`${name}: „+“ macht ihn höher`, h1.h > h0.h && nah(g1.hoch / vor.hoch, h1.h / h0.h0, 0.01), [h0.h, h1.h]);
    E(`GGBEST.stehtNicht('b:${idx}', true); 0`);
    T.schritt(2);
    const f = J(`FB.bild(${idx})`);
    pruefe(
      `${name}: „Steht nicht (mehr)“ nimmt ihn weg, mit Kollider und Stamm`,
      f.hoch === 0 && (!f.col || f.col[2]) && f.stamm !== true && J('GG.sel && GG.sel.art') === 'fehlt',
      f
    );
    E(`GGBEST.stehtNicht('b:${idx}', false); 0`);
    T.schritt(2);
    pruefe(
      `${name}: „Steht doch“ holt ihn zurück`,
      gleich(J(`FB.bild(${idx})`), g1) && gleich(J('[GG.sel.art, GG.sel.id]'), ['baum', idx])
    );
    BILDER[idx] = g1;
  }
  // ---------------- a shrub the map's growth has strewn: „Steht nicht (mehr)“ takes it out of the picture and out of the way, undo brings it back ----------------
  const wild = J(`(() => {
    if (!window.BWSTRAUCH || !BWSTRAUCH.G) return null;
    const L = [];
    BWSTRAUCH.umkreis(GAME.cam.position.x, -GAME.cam.position.z, 140, (x, y, h, w) => h > 1.2 && L.push([x, y, h, w]));
    return { n: L.length, L: L.slice(0, 40) };
  })()`);
  if (!wild || !wild.n)
    console.log(
      '  (hier streut der Bewuchs keine Sträucher: ' +
        JSON.stringify(J('window.BWSTRAUCH ? BWSTRAUCH.state() : null')) +
        ')'
    );
  else {
    const g = J(`(() => {
      for (const [x, y, h] of ${JSON.stringify(wild.L)}) {
        GAME.orbit(20, 40, 18, [x, y, 1]);
        const p = FB.pix(x, y, (KERN.ground(x, y) || 0) + h * 0.5), t = p && GGBEST.treffer({ target: FB.cv(), clientX: p[0], clientY: p[1] });
        if (t && t.art === 'baum' && t.id >= 3e6) return { id: t.id, p, x, y };
      }
      return null;
    })()`);
    if (pruefe('ein gestreuter Strauch ist unter dem Zeiger', !!g, wild.n)) {
      const da = `(() => { let n = 0; BWSTRAUCH.umkreis(${g.x}, ${g.y}, 0.3, () => n++); return n; })()`,
        b = J(`GBBEST.baum(${g.id})`);
      E(`GG.waehle('baum', ${g.id}); 0`);
      await warte(`GG.el.eig.textContent.includes('Steht nicht')`, 20);
      const t = J('GG.el.eig.textContent');
      pruefe(
        '… und sagt, dass er sich nur wegnehmen lässt',
        t.includes('nur wegnehmen') && !t.includes('Verschieben') && !J(`GGBEST.schiebe(GG.sel, [1, 0])`),
        [b, t.slice(0, 200)]
      );
      const n0 = J(da);
      E(`GGBEST.stehtNicht('b:${g.id}', true); 0`);
      const n1 = J(da);
      pruefe('„Steht nicht (mehr)“ nimmt ihn weg', n0 >= 1 && n1 === 0 && J('GG.sel.art') === 'fehlt', [
        n0,
        n1,
        J('GBFERN.liste()'),
      ]);
      E('GG.verlauf.zurueck(); 0');
      pruefe('… und „Rückgängig“ holt ihn zurück', J(da) === n0 && !J('GBFERN.liste()').some(e => e[0] === 'wild'));
      E('GG.verlauf.vor(); 0');
      WILD = J('GBFERN.liste()').find(e => e[0] === 'wild');
    }
  }
  // ---------------- Entf at the neighbours' says that it does not stand there – it never fells it in a draft ----------------
  const WEG = [];
  if (WAHL.Nachbar) {
    const idx = J(
      `GBFERN.imBild(-75, -45, -16, 45).filter(b => b.idx < 2e6 && b.wo === 'nachbar' && !${JSON.stringify(Object.keys(BILDER).map(Number))}.includes(b.idx))[0].idx`
    );
    E(`GG.waehle('baum', ${idx}); GGBEST.entferne('baum', ${idx}); 0`);
    pruefe(
      'Entf bei den Nachbarn: steht nicht (mehr), kein Fällen im Entwurf',
      J(`GBBEST.fehlt('b:${idx}')`) &&
        !J('GBAU.state.baeume || []').length &&
        !JSON.stringify(J('GBAU.state.best || {}')).includes('b:')
    );
    WEG.push(idx);
  }
  // ---------------- the plan: a tap at a trunk ----------------
  E(`GG.ansicht('plan'); 0`);
  await flug();
  T.schritt(5);
  if (WAHL.Nachbar) {
    const b = J(`GBBEST.baum(${WAHL.Nachbar.idx})`);
    E(`GG.waehle(null); GAME.P.tx = ${b.x}; GAME.P.ty = ${b.y}; GAME.P.th = 50; GAME.render(); 0`);
    T.schritt(4);
    const p = J(`FB.pix(${b.x}, ${b.y}, 0.05)`);
    E(`FB.klick(${JSON.stringify(p)}); 0`);
    await T.ruhe(20);
    T.schritt(2);
    pruefe(
      'Plan: ein Tipp auf den Stamm beim Nachbarn wählt ihn',
      gleich(J('GG.sel && [GG.sel.art, GG.sel.id]'), ['baum', b.idx]),
      J('GG.sel')
    );
    pruefe('Plan: in der Krone gefunden', J(`GGBEST.baumBei(${b.x + b.r * 0.6}, ${b.y}, { krone: true })`) != null);
    pruefe(
      'Plan: alle Bäume in einem Kasten',
      J(
        `GGBEST.baeume({ kasten: [${b.x - 20}, ${b.x + 20}, ${b.y - 20}, ${b.y + 20}] }).some(q => q.idx === ${b.idx} && q.wo === 'nachbar')`
      )
    );
    const v = J(`GBBEST.grundVon(${b.idx})`) || { dx: 0, dy: 0 };
    E(`FB.maus('pointerdown', ${p[0]}, ${p[1]}, 1); 0`);
    for (let i = 1; i <= 5; i++) E(`FB.maus('pointermove', ${p[0] + i * 10}, ${p[1]}, 1); 0`);
    E(`FB.maus('pointerup', ${p[0] + 50}, ${p[1]}, 0); 0`);
    T.schritt(2);
    const n = J(`GBBEST.grundVon(${b.idx})`) || { dx: 0, dy: 0 };
    pruefe('Plan: ziehen versetzt ihn', Math.hypot(n.dx - v.dx, n.dy - v.dy) > 0.5, [v, n]);
    BILDER[b.idx] = J(`FB.bild(${b.idx})`);
  }
  // ---------------- on foot: a click chooses, E takes it along, a click sets it down, Q leaves it ----------------
  E(`GG.waehle(null); GG.ansicht('fuss'); 0`);
  await flug();
  T.schritt(5);
  {
    const idx = J(
        `GBFERN.imBild(-60, -60, 60, 60).filter(b => b.idx < 2e6 && !${JSON.stringify(Object.keys(BILDER).map(Number).concat(WEG))}.includes(b.idx) && b.h < 16).map(b => b.idx)[0]`
      ),
      b = J(`GBBEST.baum(${idx})`);
    // from eight metres away, looking at the trunk
    E(`GAME.setView3(false, true); GAME.view(${b.x - 9}, ${b.y}, 1.62, 90, 8); HUD.LOCK.want = false; 0`);
    T.schritt(4);
    const p = J(`FB.punkt(${idx})`);
    if (pruefe('zu Fuß: der Baum ist unter dem Zeiger', !!p, [b.x, b.y, b.h])) {
      const vor = J(`FB.bild(${idx})`);
      E(`HUD.LOCK.want = false; FB.klick(${JSON.stringify(p)}); 0`);
      await T.ruhe(20);
      pruefe('zu Fuß: ein Klick wählt ihn', gleich(J('GG.sel && [GG.sel.art, GG.sel.id]'), ['baum', idx]), J('GG.sel'));
      E(`GGBEST.nimmMit(${idx}); 0`);
      pruefe('zu Fuß: „Umsetzen“ nimmt ihn mit', !!J('GGBEST.S.traegt'));
      // the ground four metres ahead and to the left
      const q = J(`FB.pix(${b.x - 4}, ${b.y + 1.5}, 0)`) || [500, 600];
      E(`FB.maus('pointermove', ${q[0]}, ${q[1]}, 0); 0`);
      T.schritt(3);
      const unter = J(`FB.bild(${idx})`);
      pruefe(
        'zu Fuß: er steht, wohin man auf den Boden schaut',
        Math.hypot(unter.x - (b.x - 4), unter.y - (b.y + 1.5)) < 0.6,
        unter
      );
      E(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true })); 0`);
      T.schritt(2);
      pruefe(
        'zu Fuß: Q lässt ihn, wo er war',
        gleich(J(`FB.bild(${idx})`), vor) && !J('GGBEST.S.traegt'),
        J(`FB.bild(${idx})`)
      );
      E(`GGBEST.nimmMit(${idx}); FB.maus('pointermove', ${q[0]}, ${q[1]}, 0); 0`);
      T.schritt(3);
      E(`FB.maus('pointerdown', ${q[0]}, ${q[1]}, 1); FB.maus('pointerup', ${q[0]}, ${q[1]}, 0); 0`);
      T.schritt(2);
      const nach = J(`FB.bild(${idx})`);
      pruefe(
        'zu Fuß: ein Klick setzt ihn ab, und er bleibt dort',
        !J('GGBEST.S.traegt') &&
          Math.hypot(nach.x - (b.x - 4), nach.y - (b.y + 1.5)) < 0.6 &&
          J('GBFERN.liste()').some(e => nah(e[1], vor.rec[0], 0.006) && nah(e[2], vor.rec[1], 0.006)),
        nach
      );
      BILDER[idx] = nach;
    }
  }
  // … and one of the garden's own, taken along and set down two metres further: one step back
  {
    const b = J(`GGBEST.baeume().filter(b => b.h < 14 && !b.neu)[0]`);
    E(`GAME.setView3(false, true); GAME.view(${b.x - 8}, ${b.y}, 1.62, 90, -6); GG.waehle('baum', ${b.idx}); 0`);
    T.schritt(3);
    const q = J(`FB.pix(${b.x - 2}, ${b.y}, 0)`),
      ja = J(`GGBEST.nimmMit(${b.idx})`);
    E(`FB.maus('pointermove', ${q[0]}, ${q[1]}, 0); 0`);
    T.schritt(3);
    E(`FB.maus('pointerdown', ${q[0]}, ${q[1]}, 1); FB.maus('pointerup', ${q[0]}, ${q[1]}, 0); 0`);
    T.schritt(2);
    const n = J(`GBBEST.baum(${b.idx})`);
    pruefe(
      'zu Fuß: auch ein Baum im eigenen Garten lässt sich umsetzen',
      ja && Math.hypot(n.x - b.x + 2, n.y - b.y) < 0.6 && n.richtig,
      [b.x, b.y, n.x, n.y]
    );
    E('GG.verlauf.zurueck(); 0');
    const z = J(`GBBEST.baum(${b.idx})`);
    pruefe('… ein Schritt „Rückgängig“ stellt ihn zurück', z.x === b.x && z.y === b.y && z.richtig === b.richtig, [
      z.x,
      z.y,
    ]);
  }
  // ---------------- how long the search under the pointer takes ----------------
  E(`GG.ansicht('vogel'); 0`);
  await flug();
  const ms = J(
    `(() => { const o = [GAME.cam.position.x, -GAME.cam.position.z, GAME.cam.position.y], t = performance.now(); for (let i = 0; i < 50; i++) GBFERN.treffer(o, [Math.sin(i) * 0.9, Math.cos(i) * 0.9, -0.3], 300); return (performance.now() - t) / 50; })()`
  );
  pruefe('die Suche nach dem Baum im Strahl dauert unter 5 ms', ms < 5, +ms.toFixed(2));
  ende();
  // ---------------- the second start with what was saved ----------------
  const datei = path.join(os.tmpdir(), `fernbaum_${process.pid}.json`);
  fs.writeFileSync(
    datei,
    JSON.stringify({
      speicher: J(
        `Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map(k => [k, localStorage.getItem(k)]))`
      ),
      liste: J('FB.liste()'),
      bilder: BILDER,
      weg: WEG,
      wild: WILD,
    })
  );
  const z = spawnSync(
    process.execPath,
    [
      '--no-warnings',
      ...process.execArgv.filter(a => a !== '--no-warnings'),
      fileURLToPath(import.meta.url),
      'neu',
      datei,
    ],
    { stdio: 'inherit' }
  );
  fs.rmSync(datei, { force: true });
  process.exit(FUND.length || z.status ? 1 : 0);
}
// (the replica hands every uncaught error to the page's list and would wait for ever)
lauf().catch(e => {
  console.log('\nFUND Abbruch: ' + (e.stack || e));
  process.exit(1);
});
