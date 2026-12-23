// v27: where the two halves of V27 meet, on the model without a browser (lauf.mjs, seite.mjs) – the trees that stand already (gbau/gb_bestand.js) and the forest
// garden (gplan/gp_waldgarten*.js, gg/gg_waldgarten.js, the islands, the finished garden „Waldgarten“):
//   · the window over the garden of today says something on all four pages, nothing of it „undefined“ or „NaN“; closed, the garden has its own year again
//   · an old apple set as „steht schon da“ is eaten from and chosen by the window; a walnut hinders what stands under it; a tree far out counts for nothing
//   · every island set, reckoned and taken back in one step; the finished garden stands, is reckoned, nothing in it starves in the dark unnoticed
//   · the first gap filled with one click is one step of „Rückgängig“; saved and loaded anew the same garden gives the same numbers
//   node viz3/test/nachbau/waldgarten.mjs klick                       (python3 …/v25_haerte.py <port> nachbau=waldgarten)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starte } from './lauf.mjs';
const [was = 'klick'] = process.argv.slice(2),
  WO = process.env.SPEICHER || path.join(os.tmpdir(), `pav_wald_${process.pid}.json`);
// one model in memory at a time: this process only waits
if (was === 'klick') {
  const teil = a => spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), a], { env: { ...process.env, SPEICHER: WO }, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 27 }),
    A = teil('lauf');
  process.stdout.write(A.stdout || '');
  const B = fs.existsSync(WO) ? teil('wieder') : { status: 1, stdout: 'kein Stand gespeichert' };
  process.stdout.write('\n' + (B.stdout || ''));
  const z = t => JSON.parse(((t || '').match(/^STAND (.*)$/m) || [0, '{"n":0,"funde":1}'])[1]),
    a = z(A.stdout),
    b = z(B.stdout),
    funde = a.funde + b.funde || (A.status || B.status ? 1 : 0);
  if (fs.existsSync(WO)) fs.unlinkSync(WO);
  console.log('ENDE ' + JSON.stringify({ n: a.n + b.n, funde }));
  process.exit(funde ? 1 : 0);
}
const G = was === 'wieder' ? JSON.parse(fs.readFileSync(WO, 'utf8')) : null,
  FUND = [];
let n = 0;
const T = await starte({ suche: '?gg&bauphase=0&lage=echt', uhr: 'rechenzeit', speicher: G ? G.speicher : {} }),
  E = js => {
    try {
      return T.E(js);
    } catch (e) {
      FUND.push(`${String(e).slice(0, 200)} bei ${js.slice(0, 120).replace(/\s+/g, ' ')}`);
      return undefined;
    }
  },
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null'),
  pr = (name, ok, info = '') => {
    n++;
    const t = typeof info === 'string' ? info : JSON.stringify(info) || '';
    console.log(`${ok ? 'ok  ' : 'NEIN'} ${name}${t ? ' – ' + t.slice(0, 260) : ''}`);
    if (!ok) FUND.push(`${name}${t ? ' – ' + t.slice(0, 500) : ''}`);
    return !!ok;
  },
  ruhe = async (k = 3) => {
    await T.ruhe(20);
    T.schritt(k, 0.04);
  },
  bis = async (js, mal = 80) => {
    for (let i = 0; i < mal; i++) {
      if (J(`!!(${js})`)) return true;
      await ruhe(2);
    }
    return false;
  },
  zurueck = async () => {
    T.taste('z', { ctrlKey: true });
    await ruhe();
  };
const kaputt = t => (/undefined|NaN|\[object|Infinity|null(?![a-zäöü])/.exec(t || '') || [])[0];
lauf().catch(e => {
  FUND.push('der Test selbst: ' + (e.stack || e).toString().slice(0, 500));
  schluss();
});
async function lauf() {
  E(`KERN.scenario('gartenbau').run(); 0`);
  await bis(`GG.on && GPLAN.ready && RATSCHER.ready`);
  // „Was ist neu?“ comes by itself a moment later and would take the first Esc: seen and closed
  E(`if (window.GGNEU) { if (!GGNEU.offen) GGNEU.zeige(); GGNEU.zu(); } 0`);
  await ruhe(4);
  const seite = async s => {
      E(`GGWALD.zeige('${s}'); 0`);
      await bis(`GGWALD.U.D`);
      await ruhe(6);
      return J(`((document.getElementById('ggwaldgarten') || {}).textContent || '').replace(/\\s+/g, ' ').trim()`) || '';
    },
    // what the window works with now
    zahl = () => J(`(D => D && { kg: Math.round(D.essen.kg * 10) / 10, paare: D.paare.length, tiere: D.tiere.filter(t => t.stand === 'wohnt').length, keys: Object.keys(D.je) })(GGWALD.U.D)`),
    planz = () => J(`[GPLAN.state.items.length, GBAU.state.items.length]`);
  if (was === 'wieder') {
    await seite('essen');
    const z = zahl();
    pr('neu geladen: derselbe Garten, dieselben Zahlen', z && G.z && Math.abs(z.kg - G.z.kg) < 0.2 && z.paare === G.z.paare && z.keys.length === G.z.keys.length, { war: { ...G.z, keys: G.z.keys.length }, ist: z && { ...z, keys: z.keys.length } });
    pr('neu geladen: so viele Pflanzen und Dinge wie vorher', JSON.stringify(planz()) === JSON.stringify(G.planz), [G.planz, planz()]);
    return schluss();
  }
  // ---------------- the garden of today ----------------
  const jahr0 = J(`GPLAN.state.age`),
    best0 = J(`JSON.stringify(GBAU.state.best)`);
  for (const s of ['miteinander', 'essen', 'tiere', 'aufbau']) {
    const t = await seite(s);
    pr(`heute, ${s}: das Fenster sagt etwas`, t.length > 60, t.slice(0, 200));
    pr(`heute, ${s}: nichts davon ist kaputt`, !kaputt(t), kaputt(t) ? t.slice(Math.max(0, t.search(/undefined|NaN|\[object|Infinity/) - 60)).slice(0, 160) : '');
  }
  const heute = zahl();
  console.log('heute:', JSON.stringify({ ...heute, keys: heute && heute.keys.length }));
  // ---------------- a tree that stands already ----------------
  const setz = (art, x, y, h, r) => J(`GGBEST.ergaenze('${art}', ${x}, ${y}, ${h}, ${r})`);
  const frei = J(`(() => { const g = GBLAGE.garten, R = GPLAN.RULES, S = GPLAN.site(), out = []; for (let y = -40; y < 30; y += 2) for (let x = -30; x < 20; x += 2) if (R.inPoly(x, y, g) && R.edgeDist(x, y, g) > 5 && !S.buildings.some(b => R.inPoly(x, y, b.foot)) && !S.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < t[2] + 4) && S.brook(x, y) > 5) out.push([x, y]); return out; })()`) || [];
  if (pr('im Garten ist Platz für einen alten Apfel', frei.length > 0, frei.length)) {
    const [x, y] = frei[frei.length >> 1],
      a = setz('apple', x, y, 7, 4);
    await ruhe();
    await seite('essen');
    E(`GGWALD.neu(true); 0`);
    await ruhe(6);
    const m = zahl();
    pr('ein alter Apfel, der schon dasteht, wird mitgegessen', a >= 0 && m && m.keys.includes('b:' + a) && m.kg > heute.kg + 5, { vorher: heute.kg, nachher: m && m.kg, wo: [x, y] });
    E(`GG.waehle('baum', ${a}); 0`);
    const t = await seite('miteinander');
    pr('gewählt sagt „Miteinander“ etwas über ihn', /Apfel/.test(t) && !kaputt(t), t.slice(0, 220));
    E(`GG.waehle(null); 0`);
    const f = setz('walnuss', -140, 60, 14, 6);
    await ruhe();
    E(`GGWALD.neu(true); 0`);
    await ruhe(6);
    pr('ein Baum weit draußen zählt nicht mit', f >= 0 && !(zahl() || { keys: ['b:' + f] }).keys.includes('b:' + f));
    await zurueck();
    await zurueck();
    E(`GGWALD.neu(true); 0`);
    await ruhe(6);
    pr('beide zurückgenommen: wie vorher', Math.abs((zahl() || {}).kg - heute.kg) < 0.05, (zahl() || {}).kg);
  }
  // ---------------- filled with one click ----------------
  await seite('miteinander');
  const p0 = planz(),
    knoepfe = J(`[...document.querySelectorAll('#ggwaldgarten [data-setz]')].map(b => b.dataset.setz)`) || [];
  if (pr('das Fenster bietet etwas zum Setzen an', knoepfe.length > 0, knoepfe)) {
    E(`document.querySelector('#ggwaldgarten [data-setz]').click(); 0`);
    await bis(`GPLAN.state.items.length + GBAU.state.items.length > ${p0[0] + p0[1]}`, 60);
    await ruhe(8);
    const p1 = planz();
    pr('ein Klick auf „Setzen“ stellt es hin', p1[0] + p1[1] > p0[0] + p0[1], [p0, p1]);
    await zurueck();
    pr('… und ist ein Schritt „Rückgängig“', JSON.stringify(planz()) === JSON.stringify(p0), [p0, planz()]);
  }
  E(`GGWALD.zeige(false); 0`);
  await ruhe(4);
  pr('geschlossen hat der Garten wieder sein eigenes Jahr', J(`GPLAN.state.age`) === jahr0 && !J(`GGWALD.an`), [jahr0, J(`GPLAN.state.age`)]);
  // ---------------- every island ----------------
  const INSELN = J(`GBSZENEN.LISTE.filter(z => z.gruppe === 'insel').map(z => [z.id, z.name])`) || [];
  pr('acht Pflanzinseln', INSELN.length === 8, INSELN.map(a => a[1]).join(', '));
  for (const [id, name] of INSELN) {
    const v = planz();
    // (as the window sets it: „Setzen“ at a gap)
    await seite('miteinander');
    const ok = J(`(r => (r == null ? null : true))(GGWALD.setze('szene:${id}'))`);
    await bis(`GPLAN.state.items.length + GBAU.state.items.length > ${v[0] + v[1]}`, 40);
    await ruhe(4);
    const w = planz();
    if (!pr(`${name}: ein Klick setzt sie`, w[0] + w[1] >= v[0] + v[1] + 3, [ok, v, w])) continue;
    const t = await seite('miteinander'),
      z = zahl();
    pr(`${name}: sie leben miteinander, und das Fenster sagt es`, z && z.paare > 0 && !kaputt(t), { paare: z && z.paare, kg: z && z.kg, t: t.slice(0, 120) });
    const giftig = J(`(D => (D.essen.vorsicht || []).map(q => q.was))(GGWALD.U.D)`);
    if (giftig && giftig.length) console.log('    Vorsicht:', giftig.join(', '));
    E(`GGWALD.zeige(false); 0`);
    await ruhe(2);
    await zurueck();
    pr(`${name}: ein Schritt „Rückgängig“ nimmt sie ganz weg`, JSON.stringify(planz()) === JSON.stringify(v), [v, planz()]);
  }
  // ---------------- the finished garden ----------------
  E(`GGFERTIG.zeige('waldgarten'); 0`);
  await bis(`!GGIDEEN.laeuft && GBAU.state.items.length > 10`, 300);
  await ruhe(20);
  const g = planz();
  pr('der fertige Waldgarten steht', g[0] >= 20 && g[1] >= 10, g);
  for (const s of ['miteinander', 'essen', 'tiere', 'aufbau']) {
    const t = await seite(s);
    pr(`Waldgarten, ${s}: das Fenster sagt etwas Ganzes`, t.length > 80 && !kaputt(t), t.slice(0, 240));
  }
  const z = zahl();
  console.log('Waldgarten im fünften Jahr:', JSON.stringify({ ...z, keys: z && z.keys.length }));
  pr('der Waldgarten: mehr als 100 kg, mehr als 20 Paare, mehr als 10 Tiere', z && z.kg > 100 && z.paare > 20 && z.tiere > 10, { kg: z && z.kg, paare: z && z.paare, tiere: z && z.tiere });
  const D = J(`Object.entries(GGWALD.U.D.je).filter(([k, v]) => k[0] === 'p' && (v.licht === 'dunkel' || v.naehr === 'hungert')).map(([k, v]) => [v.name, v.licht, v.naehr])`) || [];
  pr('keine seiner Pflanzen steht im Dunkeln oder hungert', D.length === 0, D);
  pr('Huberts und Ronalds Gebäude und Bäume rührt er nicht an', !J(`Object.keys(GBAU.state.best || {}).some(k => /^h:(nb-|haus:)|^b:[123]\\d{6}/.test(k))`), J(`Object.keys(GBAU.state.best || {})`));
  // ---------------- stored ----------------
  await seite('essen');
  const zE = zahl();
  E(`GGWALD.zeige(false); 0`);
  await T.ruhe(1500);
  T.schritt(4);
  fs.writeFileSync(WO, JSON.stringify({ z: zE, planz: planz(), best0, speicher: J(`(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; })()`) }));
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
