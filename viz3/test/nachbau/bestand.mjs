// v27: what stands today put right – every tree one sees, the neighbours' buildings, the houses around, trees of any kind set as „steht schon da“ – with real
// presses of the mouse in the Vogelblick, in the plan and on foot, on the model without a browser (lauf.mjs, seite.mjs). Then the page is started anew with
// what the browser had stored: everything is still there. Falko, 23.12.2026: „bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den
// Nachbargrundstücken … auch die Gebäude auf den Nachbargrundstücken … Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“
//   node viz3/test/nachbau/bestand.mjs klick alles                                  (python3 …/v25_haerte.py <port> nachbau=bestand)
//   node viz3/test/nachbau/bestand.mjs klick baeume+plan+fuss+haeuser+setzen+arten   some of it
//   node viz3/test/nachbau/bestand.mjs netze                                         what the garden of today is made of (PAV_DIST: another build beside it)
// PAV_MEHR: a second folder with geo/trees.b64.json and geo/buildings.b64.json, when the build at hand has none (without them nothing measured stands around)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starte } from './lauf.mjs';
const [was = 'klick', wahl = 'alles'] = process.argv.slice(2),
  ALLE = 'baeume+plan+fuss+haeuser+setzen+arten',
  TEILE = (wahl === 'alles' ? ALLE : wahl).split('+'),
  WO = process.env.SPEICHER || path.join(os.tmpdir(), `pav_bestand_${process.pid}.json`),
  GEMERKT = was === 'wieder' ? JSON.parse(fs.readFileSync(WO, 'utf8')) : null;
// two models one after the other, never both in memory: this process only waits
if (was === 'klick') {
  const teil = a => spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...a], { env: { ...process.env, SPEICHER: WO }, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 27 }),
    A = teil(['lauf', wahl]);
  process.stdout.write(A.stdout || '');
  const B = fs.existsSync(WO) ? teil(['wieder']) : { status: 1, stdout: 'kein Stand gespeichert' };
  process.stdout.write('\n' + (B.stdout || ''));
  const z = t => JSON.parse(((t || '').match(/^STAND (.*)$/m) || [0, '{"n":0,"funde":1}'])[1]),
    a = z(A.stdout),
    b = z(B.stdout),
    funde = a.funde + b.funde || (A.status || B.status ? 1 : 0);
  if (process.env.LASS) console.log('Speicher: ' + WO);
  else if (fs.existsSync(WO)) fs.unlinkSync(WO);
  console.log('ENDE ' + JSON.stringify({ n: a.n + b.n, funde }));
  process.exit(funde ? 1 : 0);
}
const FUND = [];
let n = 0;
const T = await starte({
    suche: '?gg&bauphase=0&lage=echt',
    uhr: 'rechenzeit',
    speicher: GEMERKT ? GEMERKT.speicher : {},
  }),
  E = js => {
    try {
      return T.E(js);
    } catch (e) {
      FUND.push(`${String(e).slice(0, 200)} bei ${js.slice(0, 120).replace(/\s+/g, ' ')}`);
      return undefined;
    }
  },
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null');
// one thing looked at: what it says when it is wrong names what a person would see
const pr = (name, ok, info = '') => {
  n++;
  const t = typeof info === 'string' ? info : JSON.stringify(info);
  console.log(`${ok ? 'ok  ' : 'NEIN'} ${name}${t ? ' – ' + t.slice(0, 260) : ''}`);
  if (!ok) FUND.push(`${name}${t ? ' – ' + t.slice(0, 400) : ''}`);
  return !!ok;
};
const nah = (a, b, t = 0.16) => !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1]) <= t;

// (what is needed inside the page)
E(fs.readFileSync(new URL('./bestand_seite.js', import.meta.url), 'utf8') + ';0');
const ruhe = async (k = 2) => {
    await T.ruhe(8);
    T.schritt(k, 0.03);
  },
  klick = async p => {
    E(`BE.ev('pointerdown', ${JSON.stringify(p)}); 0`);
    E(`BE.ev('pointerup', ${JSON.stringify(p)}); 0`);
    await ruhe();
  },
  zieh = async (p, q) => {
    E(`BE.ev('pointerdown', ${JSON.stringify(p)}); 0`);
    for (let k = 1; k <= 8; k++) {
      E(`BE.ev('pointermove', ${JSON.stringify([p[0] + ((q[0] - p[0]) * k) / 8, p[1] + ((q[1] - p[1]) * k) / 8])}); 0`);
      T.schritt(1, 0.03);
    }
    E(`BE.ev('pointerup', ${JSON.stringify(q)}); 0`);
    await ruhe();
  },
  zurueck = async () => {
    T.taste('z', { ctrlKey: true });
    await ruhe();
  },
  vor = async () => {
    T.taste('y', { ctrlKey: true });
    await ruhe();
  },
  esc = async () => {
    T.taste('Escape');
    await ruhe();
  },
  frei = async () => {
    for (let i = 0; i < 4 && J(`!!(GG.sel || GG.armiert)`); i++) await esc();
  },
  // the properties say something a moment after the choice
  eig = async () => {
    for (let i = 0; i < 30; i++) {
      const t = J(`BE.eig()`);
      if (t) return t;
      await ruhe(1);
    }
    return '';
  },
  knopf = async (re, wo = '#ggeig') => {
    await eig();
    const ok = E(`(() => { const b = [...document.querySelectorAll('${wo} button')].find(b => ${re}.test((b.textContent + ' ' + (b.title || '')).trim()) && !b.disabled); if (!b) return false; b.click(); return true; })()`);
    await ruhe();
    return !!ok;
  };
async function anfang() {
  E(`KERN.scenario('gartenbau').run(); 0`);
  for (let i = 0; i < 80 && !J(`!!(GG.on && GPLAN.ready && RATSCHER.ready)`); i++) {
    T.schritt(2);
    await T.ruhe(30);
  }
  // „Was ist neu?“ comes by itself a moment later and would take the first Esc: seen and closed
  E(`if (window.GGNEU) { if (!GGNEU.offen) GGNEU.zeige(); GGNEU.zu(); } 0`);
  await ruhe(4);
}
await anfang();
const da = J(`{ baeume: (RATSCHER.treeRecs || []).length, straeucher: STRAUCHREG.length, nachbarn: [...HEUTE].filter(a => /^nb-/.test(a[0])).length, netze: BE.netze() }`);
console.log('steht da:', JSON.stringify(da));
if (was === 'netze') process.exit(0);
// (something that throws in here would leave the model waiting for its next frame for ever)
lauf().catch(e => {
  FUND.push('der Test selbst: ' + (e.stack || e).toString().slice(0, 500));
  schluss();
});
async function lauf() {
// ---------------------------------------------------------------- the page started anew ----------------------------------------------------------------
if (was === 'wieder') {
  for (const s of GEMERKT.soll) {
    const b = s.baum != null ? J(`BE.baum(${s.baum})`) : s.ding ? J(`(d => d && { fehlt: !!GBBEST.fehlt('h:' + ${JSON.stringify(s.ding)}), ...BE.mitte(${JSON.stringify(s.ding)}) })(HEUTE.get(${JSON.stringify(s.ding)}))`) : null;
    if (s.baum != null)
      pr(
        `neu geladen: ${s.name}`,
        b && !!b.fehlt === !!s.fehlt && (s.fehlt || (nah([b.x, b.y], [s.x, s.y], 0.03) && Math.abs(b.h - s.h) < 0.06 && (!b.bild || nah(b.bild, s.bild || [s.x, s.y], 0.5)))),
        { soll: s, ist: b }
      );
    else if (s.ding) pr(`neu geladen: ${s.name}`, b && nah(b.m, s.m, 0.12) && !!b.fehlt === !!s.fehlt, { soll: s, ist: b });
    else if (s.haus != null) pr(`neu geladen: ${s.name}`, JSON.stringify(J(`(BE.heute().ding || {})['haus:' + ${JSON.stringify(s.haus)}] || null`)) === JSON.stringify(s.ding0), s);
  }
  pr('neu geladen: so viele gesetzte Bäume wie vorher', J(`GBBEST.grundState().filter(e => e[0] === 'neu').length`) === GEMERKT.neu, GEMERKT.neu);
  pr('neu geladen: der Entwurf weiß nichts davon', J(`BE.best()`) === GEMERKT.best, J(`BE.best()`));
  if (GEMERKT.waende) pr('neu geladen: die Wände der Häuser stehen, wo sie standen', J(`BE.anders(BE.waende(), ${JSON.stringify(GEMERKT.waende)})`) === 0);
  schluss();
}

const SOLL = [],
  best0 = J(`BE.best()`);
const entwurf = name => pr(`${name}: keine Änderung am Entwurf`, J(`BE.best()`) === best0, J(`BE.best()`));
// ---------------------------------------------------------------- trees ----------------------------------------------------------------
// a tree by where it stands: the measured one nearest to a point
const fernBei = (x, y, h = 5) =>
  J(`(() => { let b = -1, d = 1e9; (RATSCHER.treeRecs || []).forEach((t, i) => { const e = Math.hypot(t.x - ${x}, t.y - ${y}); if (t.h >= ${h} && e < d) { d = e; b = i; } }); return b < 0 ? null : 1e6 + b; })()`);
const strauchBei = (x, y) =>
  J(`(() => { let b = -1, d = 1e9; STRAUCHREG.forEach((t, i) => { const e = Math.hypot(t.x - ${x}, t.y - ${y}); if (t.h > 1.4 && e < d) { d = e; b = i; } }); return b < 0 ? null : 2e6 + b; })()`);
const BAEUME = [
  { name: 'Baum bei Hubert', i: fernBei(-50, -20), d: [5, 3] },
  { name: 'Baum am Weg', i: fernBei(60, -40), d: [-4, 2.5] },
  { name: 'Baum hinter dem Weg, über 100 m weit', i: fernBei(90, 54, 9), d: [6, -5] },
  { name: 'Baum an der Grenze (Liste des Grundstücks)', i: 14, d: [-3, 2] },
  { name: 'Strauch in der Hecke', i: strauchBei(12.3, 16), d: [-2, -1.5] },
];
if (TEILE.includes('baeume')) {
  E(`GG.ansicht('vogel'); 0`);
  await ruhe(6);
  for (const b of BAEUME) {
    if (!pr(`${b.name}: ist da`, b.i != null && J(`!!GBBEST.baum(${b.i})`), b.i)) continue;
    await frei();
    const vorher = J(`BE.baum(${b.i})`),
      kol0 = J(`BE.kol()`);
    console.log('    ' + JSON.stringify(vorher));
    const p = J(`BE.sicht('baum', ${b.i}, ${vorher.x}, ${vorher.y}, ${vorher.h})`);
    if (!pr(`${b.name}: im Vogelblick liegt er unter dem Zeiger`, !!p)) continue;
    await klick(p);
    if (!pr(`${b.name}: ein Klick wählt ihn`, J(`(s => !!s && s.art === 'baum' && s.id === ${b.i})(BE.sel())`), J(`BE.sel()`))) continue;
    pr(`${b.name}: ein Klick allein verschiebt nichts`, nah([J(`BE.baum(${b.i})`).x, J(`BE.baum(${b.i})`).y], [vorher.x, vorher.y], 0.001));
    const txt = await eig();
    console.log('    ' + txt.slice(0, 240));
    pr(`${b.name}: „Steht nicht (mehr)“ steht in den Eigenschaften`, /Steht nicht/.test(txt), txt.slice(0, 200));
    if (b.i >= 1e6 && b.i < 2e6) pr(`${b.name}: kein „Fällen“ bei einem Baum, der nicht Falko gehört`, !/Fällen/.test(txt));
    // dragged
    const g = J(`SITEPLAN.ground(BE.wie(${JSON.stringify(p)}))`),
      q = J(`BE.boden(${g[0] + b.d[0]}, ${g[1] + b.d[1]})`);
    if (!pr(`${b.name}: das Ziel des Zugs ist im Bild`, !!q)) continue;
    await zieh(p, q);
    const m = J(`BE.baum(${b.i})`),
      soll = [vorher.x + b.d[0], vorher.y + b.d[1]];
    // (taken high in its crown the way is shorter than on the ground, by as much as the point is nearer to the eye: what one took stays under the pointer –
    // unless another crown stands before it there)
    const u = J(`BE.treffer(${JSON.stringify(q)})`);
    pr(`${b.name}: gezogen steht er dort`, nah([m.x, m.y], soll, 0.42 * Math.hypot(...b.d)) && Math.hypot(m.x - vorher.x, m.y - vorher.y) > 0.5 * Math.hypot(...b.d), { soll, ist: [m.x, m.y] });
    if (b.i < 2e6) pr(`${b.name}: … und bleibt unter dem Zeiger`, !!u && u.art === 'baum' && u.id === b.i, u);
    pr(`${b.name}: … und wird dort gezeichnet`, m.bild && nah([m.bild[0] - vorher.bild[0], m.bild[1] - vorher.bild[1]], [m.x - vorher.x, m.y - vorher.y], 0.1), { vorher: vorher.bild, ist: m.bild });
    if (vorher.kol) pr(`${b.name}: … und man läuft dort dagegen`, m.kol && nah([m.kol[0] - vorher.kol[0], m.kol[1] - vorher.kol[1]], [m.x - vorher.x, m.y - vorher.y], 0.1), { vorher: vorher.kol, ist: m.kol });
    if (vorher.stamm) {
      pr(`${b.name}: … auch mit dem Traktor`, m.stamm);
      pr(`${b.name}: … und nicht mehr am alten Platz`, J(`WCOL.treeAt(${vorher.x}, ${vorher.y}, 0.4)`) < 0);
    }
    entwurf(b.name);
    await zurueck();
    const z = J(`BE.baum(${b.i})`);
    pr(`${b.name}: ein Schritt „Rückgängig“ bringt ihn zurück`, nah([z.x, z.y], [vorher.x, vorher.y], 0.006) && nah(z.bild, vorher.bild, 0.006), { ist: z, war: vorher });
    pr(`${b.name}: … und alles, woran man stößt, steht wieder wie davor`, J(`BE.anders(BE.kol(), ${JSON.stringify(kol0)})`) <= (b.i >= 2e6 ? 1 : 0), J(`BE.welche(BE.kol(), ${JSON.stringify(kol0)})`));
    await vor();
    pr(`${b.name}: „Wiederholen“ stellt ihn wieder um`, nah([J(`BE.baum(${b.i})`).x, J(`BE.baum(${b.i})`).y], [m.x, m.y], 0.001));
    // the arrow keys, the size
    if (!J(`!!BE.sel()`)) E(`GG.waehle('baum', ${b.i}); 0`);
    await ruhe();
    T.taste('ArrowRight');
    await ruhe();
    const a = J(`BE.baum(${b.i})`);
    pr(`${b.name}: eine Pfeiltaste schiebt 10 cm`, Math.abs(Math.hypot(a.x - m.x, a.y - m.y) - 0.1) < 0.03, [a.x - m.x, a.y - m.y]);
    const gr = J(`(() => { const a = GBBEST.baum(${b.i}).h; const ok = GGBEST.groesse(${b.i}, 'h', 1); return [ok, a, GBBEST.baum(${b.i}).h, BE.baum(${b.i}).hoch]; })()`);
    pr(`${b.name}: lässt sich höher machen und wird höher gezeichnet`, gr && gr[0] && gr[2] > gr[1] && (!(vorher.hoch > 0) || gr[3] > vorher.hoch * 1.001), { gr, vorher: vorher.hoch });
    await ruhe();
    const e = J(`BE.baum(${b.i})`);
    SOLL.push({ name: b.name, baum: b.i, x: e.x, y: e.y, h: e.h, bild: e.bild });
  }
  // one that does not stand any more, and does after all
  const w = fernBei(24, -66);
  if (w != null) {
    await frei();
    const v = J(`BE.baum(${w})`),
      p = J(`BE.sicht('baum', ${w}, ${v.x}, ${v.y}, ${v.h})`);
    if (pr('Baum bei den Nachbarn im Süden: zu sehen', !!p)) {
      await klick(p);
      pr('„Steht nicht (mehr)“ ist ein Knopf', await knopf('/Steht nicht/'));
      const f = J(`BE.baum(${w})`);
      pr('… er ist weg und wird nicht mehr gezeichnet', f && f.fehlt && !(f.breit > 0.001), f);
      if (v.stamm) pr('… und niemand stößt dort an', J(`WCOL.treeAt(${v.x}, ${v.y}, 0.4)`) < 0);
      pr('… und gewählt bleibt, was fehlt („Steht doch“)', /Steht doch/.test(await eig()), J(`BE.sel()`));
      await knopf('/Steht doch/');
      const d = J(`BE.baum(${w})`);
      pr('„Steht doch“ bringt ihn wieder', d && !d.fehlt && d.breit > 0.01, d);
      // Entf on a tree of the neighbours means „steht nicht“, never felling in the draft
      E(`GG.waehle('baum', ${w}); 0`);
      await ruhe();
      T.taste('Delete');
      await ruhe();
      pr('Entf auf Nachbars Baum: „steht nicht“ oder gar nichts, nie gefällt im Entwurf', J(`BE.best()`) === best0 && !(J(`GBAU.state.best['b:${w}'] || null`) || {}).weg, J(`BE.best()`));
      if (!J(`BE.baum(${w}).fehlt`)) E(`GGBEST.stehtNicht('b:${w}', true); 0`);
      await ruhe();
      SOLL.push({ name: 'Baum im Süden, der nicht mehr steht', baum: w, fehlt: true });
    }
  }
  // how long the pointer needs to know what it is on
  const ms = J(`(() => { GAME.orbit(20, 35, 70, [0, 0, 0]); GAME.step(0.02); const L = []; for (let x = 200; x < 1100; x += 90) for (let y = 150; y < 560; y += 80) { const t = performance.now(); BE.treffer([x, y]); L.push(performance.now() - t); } L.sort((a, b) => a - b); return [L[L.length >> 1], L[L.length - 1]]; })()`);
  console.log(`Treffen: Mitte ${ms && ms[0].toFixed(1)} ms, längstes ${ms && ms[1].toFixed(1)} ms Rechenzeit (${J(`(RATSCHER.treeRecs || []).length`)} Bäume)`);
}
// ---------------------------------------------------------------- the plan ----------------------------------------------------------------
if (TEILE.includes('plan')) {
  await frei();
  E(`GG.ansicht('plan'); 0`);
  for (let i = 0; i < 60 && (i < 3 || J(`!!(window.GGANSICHT && GGANSICHT.fliegt) || GAME.P.mode !== 'top'`)); i++) await ruhe(3);
  for (const b of [BAEUME[0], BAEUME[4]]) {
    if (b.i == null || !J(`!!GBBEST.baum(${b.i})`)) continue;
    await frei();
    const v = J(`BE.baum(${b.i})`);
    E(`GAME.P.tx = ${v.x}; GAME.P.ty = ${v.y}; GAME.P.th = 40; 0`);
    await ruhe(4);
    const p = J(`BE.boden(${v.x}, ${v.y})`);
    if (!pr(`Plan, ${b.name}: sein Stamm ist im Bild`, !!p)) continue;
    await klick(p);
    if (!pr(`Plan, ${b.name}: am Stamm angetippt ist er gewählt`, J(`(s => !!s && s.art === 'baum' && s.id === ${b.i})(BE.sel())`), J(`BE.sel()`))) continue;
    const q = J(`BE.boden(${v.x + 2}, ${v.y - 1})`);
    await zieh(p, q);
    const m = J(`BE.baum(${b.i})`);
    pr(`Plan, ${b.name}: gezogen steht er dort`, nah([m.x, m.y], [v.x + 2, v.y - 1], 0.2), [m.x - v.x, m.y - v.y]);
    await zurueck();
    pr(`Plan, ${b.name}: „Rückgängig“`, nah([J(`BE.baum(${b.i})`).x, J(`BE.baum(${b.i})`).y], [v.x, v.y], 0.006));
  }
  entwurf('Plan');
}
// ---------------------------------------------------------------- on foot ----------------------------------------------------------------
if (TEILE.includes('fuss')) {
  await frei();
  for (const b of [BAEUME[3], { name: 'Baum im Garten', i: 9 }]) {
    if (b.i == null || !J(`!!GBBEST.baum(${b.i})`)) continue;
    const v = J(`BE.baum(${b.i})`);
    let p = null;
    for (const [dx, dy] of [
      [0, -7],
      [7, 0],
      [0, 7],
      [-7, 0],
      [5, 5],
      [-5, -5],
    ]) {
      const yaw = (Math.atan2(-dx, -dy) * 180) / Math.PI;
      E(`GG.ansicht('fuss'); GAME.setView3 && GAME.setView3(false, true); GAME.view(${v.x + dx}, ${v.y + dy}, 1.65, ${yaw}, 4); 0`);
      await ruhe(4);
      p = J(`BE.wo('baum', ${b.i}, ${v.x}, ${v.y}, 1.7, 90)`);
      if (p) break;
    }
    if (!pr(`zu Fuß, ${b.name}: liegt unter dem Zeiger`, !!p)) continue;
    await klick(p);
    T.schritt(6);
    if (!pr(`zu Fuß, ${b.name}: ein Klick wählt ihn`, J(`(s => !!s && s.art === 'baum' && s.id === ${b.i})(BE.sel())`), J(`BE.sel()`))) continue;
    pr(`zu Fuß, ${b.name}: „Umsetzen“ steht bereit`, J(`[...document.querySelectorAll('button')].some(b => /Umsetzen/.test(b.textContent) && b.getClientRects().length > 0)`));
    // taken along, looked elsewhere, put down
    const P0 = J(`[GAME.P.x, GAME.P.y, GAME.P.yaw]`);
    if (!(await knopf('/Umsetzen/', 'body'))) {
      T.taste('e');
      await ruhe(4);
    }
    E(`GAME.view(${P0[0]}, ${P0[1]}, 1.65, ${P0[2]} + 40, -14); 0`);
    await ruhe(6);
    const mitte = J(`(r => [r.left + r.width / 2, r.top + r.height / 2])(BE.cv().getBoundingClientRect())`);
    E(`BE.ev('pointermove', ${JSON.stringify(mitte)}, { buttons: 0 }); 0`);
    await ruhe(3);
    await klick(mitte);
    T.schritt(6);
    const m = J(`BE.baum(${b.i})`);
    pr(`zu Fuß, ${b.name}: abgesetzt steht er dort, wohin man schaut`, Math.hypot(m.x - v.x, m.y - v.y) > 1.5 && Math.hypot(m.x - v.x, m.y - v.y) < 40, [m.x - v.x, m.y - v.y]);
    entwurf(`zu Fuß, ${b.name}`);
    await zurueck();
    pr(`zu Fuß, ${b.name}: „Rückgängig“`, nah([J(`BE.baum(${b.i})`).x, J(`BE.baum(${b.i})`).y], [v.x, v.y], 0.001));
    // Esc leaves it where it was
    E(`GG.waehle('baum', ${b.i}); 0`);
    await ruhe(3);
    if (!(await knopf('/Umsetzen/', 'body'))) T.taste('e');
    await ruhe(4);
    E(`GAME.view(${P0[0]}, ${P0[1]}, 1.65, ${P0[2]} - 40, -14); 0`);
    await ruhe(4);
    await esc();
    pr(`zu Fuß, ${b.name}: Esc lässt ihn, wo er war`, nah([J(`BE.baum(${b.i})`).x, J(`BE.baum(${b.i})`).y], [v.x, v.y], 0.001) && nah(J(`BE.baum(${b.i})`).bild, v.bild, 0.001));
  }
  await frei();
}
// ---------------------------------------------------------------- the neighbours' buildings, the houses around ----------------------------------------------------------------
if (TEILE.includes('haeuser')) {
  await frei();
  E(`GG.ansicht('vogel'); 0`);
  await ruhe(6);
  const NB = J(`[...HEUTE].filter(a => /^nb-/.test(a[0])).map(a => [a[0], a[1].name])`) || [];
  pr('Gebäude der Nachbarn sind da (Hubert und Ronald, wenigstens sechs)', NB.length >= 6, NB.map(a => a[1]).join(', '));
  pr('… ihre Namen sagen, was sie sind', NB.every(a => /[a-zäöüß]{4}/i.test(a[1]) && !/\d{3}/.test(a[1])), NB.map(a => a[1]).join(', '));
  pr('… sie gehören nicht zu Falkos Dingen (Berater, „Bestand darf weichen“)', J(`GBBEST.dinge().filter(d => d.nachbar || /^h:nb-/.test(d.key)).length`) === 0);
  for (const [id, name] of NB) {
    const k = JSON.stringify(id),
      v = J(`BE.mitte(${k})`),
      kol0 = J(`BE.kol()`),
      wand0 = J(`BE.waende()`);
    if (!v || !Number.isFinite(v.m[0])) {
      pr(`${name}: hat eine Gestalt`, false, v);
      continue;
    }
    await frei();
    const gross = Math.max(v.b[1] - v.b[0], v.b[3] - v.b[2]),
      p = J(`BE.sicht('heute', ${k}, ${v.m[0]}, ${v.m[1]}, ${v.h}, ${Math.max(36, gross * 2.6)})`);
    if (!pr(`${name}: liegt im Vogelblick unter dem Zeiger`, !!p, v)) continue;
    await klick(p);
    if (!pr(`${name}: ein Klick wählt es`, J(`(s => !!s && s.art === 'heute' && s.id === ${k})(BE.sel())`), J(`BE.sel()`))) continue;
    const t = await eig();
    pr(`${name}: kein Abreißen, Umbauen, Preis`, !/Abreißen|Ersetzen|Entfernen\b|Umbauen|€/.test(t), t.slice(0, 220));
    const g = J(`SITEPLAN.ground(BE.wie(${JSON.stringify(p)}))`),
      q = J(`BE.boden(${g[0] + 1.6}, ${g[1] - 1.2})`);
    if (!pr(`${name}: das Ziel des Zugs ist im Bild`, !!q)) continue;
    await zieh(p, q);
    const m = J(`BE.mitte(${k})`);
    // (taken at its roof the way is a little shorter than on the ground)
    pr(`${name}: 2 m gezogen steht es dort`, nah([m.m[0] - v.m[0], m.m[1] - v.m[1]], [1.6, -1.2], 0.7), [m.m[0] - v.m[0], m.m[1] - v.m[1]]);
    pr(`${name}: … und wird dort gezeichnet`, m.bild && nah(m.bild, [m.m[0] - v.m[0], m.m[1] - v.m[1]], 0.02), { bild: m.bild });
    // (the near ones have posts and walls of their own, the larger ones the walls of the village's houses)
    const kn = [J(`BE.anders(BE.kol(), ${JSON.stringify(kol0)})`), J(`BE.anders(BE.waende(), ${JSON.stringify(wand0)})`)];
    pr(`${name}: was man anstößt, geht mit`, kn[0] + kn[1] > 0, kn.join(' Stützen und Möbel, ') + ' Wände');
    pr(`${name}: gespeichert als Heute`, J(`!!(BE.heute().ding || {})[${k}]`), J(`BE.heute().ding || {}`));
    entwurf(name);
    E(`GGBEST.drehe('h:' + ${k}, 5); 0`);
    await ruhe();
    const da5 = J(`((BE.heute().ding || {})[${k}] || {}).da`);
    pr(`${name}: lässt sich drehen`, Math.abs(Math.abs(da5) - 5) < 0.5, da5);
    entwurf(`${name}, gedreht`);
    T.taste('Delete');
    await ruhe();
    entwurf(`${name}, Entf`);
    // (until nothing of this building is left, not a fixed number of presses: pulled and turned one after the other is one step, a press more took back what was
    // done before it – the trees of the part before, with „klick alles“)
    const offen = () => J(`!!((BE.heute().ding || {})[${k}] || GBBEST.fehlt('h:' + ${k}))`);
    let druck = 0;
    while (offen() && druck < 6) {
      await zurueck();
      druck++;
    }
    pr(`${name}: ein bis drei Schritte „Rückgängig“`, druck >= 1 && druck <= 3, druck);
    pr(
      `${name}: „Rückgängig“ bringt alles zurück`,
      nah(J(`BE.mitte(${k})`).m, v.m, 0.005) && J(`BE.anders(BE.ort(BE.kol()), BE.ort(${JSON.stringify(kol0)}))`) === 0 && J(`BE.anders(BE.waende(), ${JSON.stringify(wand0)})`) === 0,
      { ist: J(`BE.mitte(${k})`).m, soll: v.m, kanten: J(`BE.welche(BE.ort(BE.kol()), BE.ort(${JSON.stringify(kol0)}))`), waende: J(`BE.welche(BE.waende(), ${JSON.stringify(wand0)})`), ding: J(`BE.heute().ding || {}`) }
    );
  }
  // two of them stay put right for the start anew
  const W = NB.find(a => /Werkstatt/.test(a[1])) || NB[0],
    S = NB.find(a => /[Ss]cheune/.test(a[1]) && a !== W);
  for (const [a, dx, dy, da, weg] of [
    [W, 2, 0.5, 5],
    [S, -1, 1.5, 0],
  ].filter(q => q[0])) {
    await frei();
    E(`GG.waehle('heute', ${JSON.stringify(a[0])}); GGBEST.schiebe(GG.sel, [${dx}, ${dy}]); 0`);
    await ruhe();
    if (da) E(`GGBEST.drehe('h:${a[0]}', ${da}); 0`);
    await ruhe();
    pr(`${a[1]}: geschoben${da ? ' und gedreht' : ''}`, J(`(d => !!d && Math.abs(d.dx - ${dx}) < 0.11 && Math.abs(d.dy - ${dy}) < 0.11)((BE.heute().ding || {})['${a[0]}'])`), J(`BE.heute().ding || {}`));
    SOLL.push({ name: a[1], ding: a[0], m: J(`BE.mitte('${a[0]}')`).m });
  }
  // a house of the village: whichever the pointer finds from above
  if (J(`!!window.GBHAUS`)) {
    await frei();
    const H = J(`(() => { for (const [x, y] of [[-60, 30], [60, 40], [-70, -40], [0, 90], [90, 0], [-100, 0], [0, -110]]) for (const el of [60, 40]) { GAME.orbit(20, el, 90, [x, y, 0]); GAME.step(0.02);
      for (let py = 170; py < 520; py += 14) for (let px = 330; px < 950; px += 14) { const g = BE.treffer([px, py]); if (g && /^haus:/.test(g.id)) return { g, p: [px, py] }; } } return null; })()`);
    if (pr('ein Haus ringsum liegt unter dem Zeiger', !!H, H)) {
      const w0 = J(`BE.waende()`);
      await klick(H.p);
      const s = J(`BE.sel()`);
      if (pr('ein Haus ringsum: ein Klick wählt es', !!s && s.art === H.g.art && String(s.id) === String(H.g.id), s)) {
        console.log('    ' + (await eig()).slice(0, 240));
        const id = String(H.g.id).replace(/^haus:/, ''),
          g = J(`SITEPLAN.ground(BE.wie(${JSON.stringify(H.p)}))`),
          q = J(`BE.boden(${g[0] + 2}, ${g[1] + 1})`);
        await zieh(H.p, q);
        const d = J(`(BE.heute().ding || {})['haus:${id}'] || null`);
        pr('ein Haus ringsum: 2 m gezogen, gespeichert als Heute', d && nah([d.dx, d.dy], [2, 1], 0.25), d);
        const w1 = J(`BE.waende()`);
        pr('ein Haus ringsum: seine Wände gehen mit (Kollider)', J(`BE.anders(${JSON.stringify(w0)}, ${JSON.stringify(w1)})`) > 3);
        entwurf('ein Haus ringsum');
        await zurueck();
        pr('ein Haus ringsum: „Rückgängig“', J(`BE.anders(BE.waende(), ${JSON.stringify(w0)})`) === 0 && !J(`(BE.heute().ding || {})['haus:${id}'] || null`));
        await vor();
        SOLL.push({ name: 'ein Haus ringsum', haus: id, ding0: J(`(BE.heute().ding || {})['haus:${id}'] || null`) });
      }
    }
  } else pr('Häuser ringsum lassen sich greifen (GBHAUS)', false, 'fehlt');
}
// ---------------------------------------------------------------- trees set as „steht schon da“ ----------------------------------------------------------------
if (TEILE.includes('setzen')) {
  await frei();
  E(`GG.ansicht('vogel'); 0`);
  await ruhe(6);
  const N = () => J(`GBBEST.grundState().filter(e => e[0] === 'neu')`),
    n0 = N().length;
  E(`GG.arm('heutebaum', 'birch'); 0`);
  await ruhe();
  const ORTE = [
    ['im eigenen Garten', -6, -22],
    ['auf Huberts Wiese', -44, -8],
    ['am Weg', 46, -34],
  ];
  let k = 0;
  for (const [wo, x, y] of ORTE) {
    E(`GAME.orbit(20, 55, 45, [${x}, ${y}, 0]); 0`);
    await ruhe(3);
    const p = J(`BE.boden(${x}, ${y})`);
    if (!pr(`Birke ${wo}: der Platz ist im Bild`, !!p)) continue;
    await klick(p);
    const L = N(),
      t = L[L.length - 1];
    k++;
    if (!pr(`Birke ${wo}: ein Klick setzt sie`, L.length === n0 + k && t && t[4] === 'birch' && nah([t[2], t[3]], [x, y], 0.2), L.slice(-1))) k = L.length - n0;
    pr(`Birke ${wo}: die Art bleibt in der Hand`, J(`(a => !!a && a.art === 'heutebaum' && a.id === 'birch')(GG.armiert)`), J(`GG.armiert || null`));
    if (t) {
      const b = J(`BE.baum(GBBEST.N0 + ${t[1]})`);
      pr(`Birke ${wo}: steht im Bild`, b && b.name === 'Birke' && (!b.bild || nah(b.bild, [x, y], 0.6)), b);
      // (V26: in the garden at its real place the program looked for an added tree ten metres beside where it stood)
      pr(`Birke ${wo}: das Programm weiß, wo sie steht`, b && nah([b.x, b.y], [x, y], 0.2), [b && b.x, b && b.y, x, y]);
    }
  }
  // larger before it is set
  const h1 = (N().slice(-1)[0] || [])[5];
  T.taste('+');
  await ruhe();
  E(`GAME.orbit(20, 55, 45, [-52, -6, 0]); 0`);
  await ruhe(3);
  await klick(J(`BE.boden(-52, -6)`));
  const g = N().slice(-1)[0] || [];
  pr('mit + wird die nächste größer', g[5] > h1 + 1, [h1, g[5]]);
  if (N().length > n0 + k) k = N().length - n0;
  await esc();
  pr('Esc legt die Art weg', !J(`GG.armiert || null`), J(`GG.armiert || null`));
  entwurf('gesetzte Birken');
  const alle = JSON.stringify(N());
  for (let i = 1; i <= k; i++) {
    await zurueck();
    pr(`„Rückgängig“ ${i}: jeder Baum ist ein Schritt`, N().length === n0 + k - i, N().length);
  }
  for (let i = 0; i < k; i++) await vor();
  pr('„Wiederholen“ setzt sie wieder', JSON.stringify(N()) === alle, N());
  // one more like this one
  const idx = J(`GBBEST.N0 + ${(N().slice(-1)[0] || [0, 0])[1]}`);
  E(`GG.waehle('baum', ${idx}); 0`);
  await ruhe(3);
  pr('„Noch einer wie dieser“ steht am gewählten Baum', await knopf('/Noch einer wie dies/'), (await eig()).slice(0, 240));
  pr('… und nimmt die Art in die Hand', J(`(a => !!a && a.art === 'heutebaum' && a.id === 'birch')(GG.armiert)`), J(`GG.armiert || null`));
  await frei();
  // not into a building, not into the brook
  const vorher = N().length;
  E(`GG.arm('heutebaum', 'eiche'); 0`);
  await ruhe();
  for (const [wo, x, y] of [['ins Holzhaus', ...J(`GEOH.bldRects(BUILD.holzhaus)[0].c`)], ['in den Bach', ...J(`STREAM.at ? STREAM.at((STREAM.L0 + STREAM.L1) / 2).slice(0, 2) : [1e9, 1e9]`)]]) {
    if (!(Math.abs(x) < 1e3)) continue;
    E(`GAME.orbit(20, 70, 40, [${x}, ${y}, 0]); 0`);
    await ruhe(3);
    const p = J(`BE.boden(${x}, ${y})`);
    if (p) await klick(p);
    pr(`eine Eiche ${wo}: geht nicht`, N().length === vorher, N().slice(-1));
  }
  await frei();
  for (const t of N()) {
    const i = J(`GBBEST.N0 + ${t[1]}`),
      b = J(`BE.baum(${i})`);
    if (b) SOLL.push({ name: `gesetzter Baum (${t[4]})`, baum: i, x: b.x, y: b.y, h: b.h, bild: b.bild });
  }
}
// ---------------------------------------------------------------- every kind once, and two hundred of one ----------------------------------------------------------------
if (TEILE.includes('arten')) {
  await frei();
  const alt = J(`SITEPLAN.siteState()`),
    ARTEN = J(`Object.keys(GBBESTREIN.ARTEN)`),
    netze0 = J(`BE.netze()`);
  pr('rund vierzig Arten', ARTEN.length >= 40, ARTEN.length);
  const R = J(`(() => { const L = [], t0 = performance.now(); Object.keys(GBBESTREIN.ARTEN).forEach((a, i) => { const x = -70 - (i % 8) * 7, y = 70 + Math.floor(i / 8) * 7, k = GGBEST.ergaenze(a, x, y), b = k >= 0 ? GBBEST.baum(k) : null; L.push([a, k >= 0 && !!b && Math.hypot(b.x - x, b.y - y) < 0.2]); }); return { L, ms: performance.now() - t0 }; })()`);
  await ruhe(4);
  pr('jede Art lässt sich setzen', R && R.L.every(a => a[1]), R && R.L.filter(a => !a[1]).map(a => a[0]).join(' '));
  const netze1 = J(`BE.netze()`);
  console.log(`alle Arten: ${R && Math.round(R.ms)} ms Rechenzeit, Netze ${netze0.da} → ${netze1.da}`);
  E(`SITEPLAN.applySite(${JSON.stringify(alt)}); 0`);
  await ruhe(3);
  const B = J(`(() => { const L = []; for (let i = 0; i < 200; i++) { const t = performance.now(); GGBEST.ergaenze('birch', -60 - (i % 20) * 4, -70 - Math.floor(i / 20) * 5); L.push(performance.now() - t); } const s = L.slice().sort((a, b) => a - b); return { da: GBBEST.grundState().filter(e => e[0] === 'neu').length, mitte: s[100], letzte: L[199], max: s[199] }; })()`);
  await ruhe(3);
  console.log(`zweihundert Birken: ${JSON.stringify(B)}, Netze ${J(`BE.netze().da`)}`);
  pr('zweihundert Birken stehen', B && B.da >= 200, B);
  pr('… und die letzte braucht nicht länger als ein Bild (unter 120 ms Rechenzeit)', B && B.mitte < 120, B);
  E(`SITEPLAN.applySite(${JSON.stringify(alt)}); 0`);
  await ruhe(3);
  pr('alles wieder wie davor', JSON.stringify(J(`SITEPLAN.siteState().heute || {}`)) === JSON.stringify(alt.heute || {}));
}
// ---------------------------------------------------------------- stored, for the page started anew ----------------------------------------------------------------
await frei();
E(`SITEPLAN.sichere(); 0`);
await T.ruhe(400);
fs.writeFileSync(
  WO,
  JSON.stringify({
    speicher: J(`(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; })()`),
    soll: SOLL,
    neu: J(`GBBEST.grundState().filter(e => e[0] === 'neu').length`),
    best: J(`BE.best()`),
    waende: SOLL.some(s => s.haus != null) ? J(`BE.waende()`) : null,
  })
);
schluss();
}
function schluss() {
  for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
  const laut = T.KONSOLE.filter(e => e.art === 'error').map(e => e.t.slice(0, 200));
  if (laut.length) FUND.push('Konsole: ' + laut.slice(0, 3).join(' | '));
  for (const f of FUND) console.log('\nFUND ' + (was === 'wieder' ? 'nach dem Neustart: ' : '') + f);
  console.log('STAND ' + JSON.stringify({ n, funde: FUND.length }));
  process.exit(FUND.length ? 1 : 0);
}
