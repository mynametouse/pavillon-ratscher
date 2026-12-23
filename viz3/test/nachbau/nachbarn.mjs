// v27-nachbarn: the neighbours' buildings and the houses round the garden put right – on the model without a browser (lauf.mjs, seite.mjs): Huberts Werkstatt
// pushed 2 m and turned by 5°, Ronalds Scheune, a house of the village and one of gebaeude/gebaeude.js: every corner stands where it should, the colliders, the
// outline and the walls the vehicles meet with it; found by a click where it stands now; never a change of the draft; „Rückgängig“; „Steht nicht (mehr)“ and
// „Steht doch“; and after a new start all of it stands as it was left.
//   PAV_MEHR=<a full dist> node viz3/test/nachbau/nachbarn.mjs                     (PAV_MEHR: the folder with geo/ – without it there are no houses round it)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starte } from './lauf.mjs';
const [, , teil = 'alles', datei = ''] = process.argv,
  speicher = datei ? JSON.parse(fs.readFileSync(datei, 'utf8')) : {};
const T = await starte({ suche: '?gg&bauphase=0&lage=echt', uhr: 'rechenzeit', speicher: speicher.ls || {} }),
  E = T.E,
  J = js => JSON.parse(E(`JSON.stringify(${js})`) ?? 'null'),
  FUND = [],
  soll = (ok, was) => {
    console.log((ok ? 'gut   ' : 'FUND  ') + was);
    if (!ok) FUND.push(was);
  };
// (the stand-in's own handlers keep the process alive: a slip in here ends it all the same)
for (const was of ['unhandledRejection', 'uncaughtException'])
  process.on(was, e => {
    console.log('FUND Ausnahme: ' + (e && e.stack ? e.stack : e));
    process.exit(1);
  });
const fein = v => Math.round(v * 1000) / 1000;
E(`KERN.scenario('gartenbau').run(); 0`);
T.schritt(30);
E(`window.NB = {
  // the middle of a building's corners in its nets [x, y, z], how many, and how far the farthest is from where the change should have put it
  lage(k, d) {
    const H = HEUTE.get(k), L = GBHAUS.stuecke(k);
    if (!L) return null;
    let x = 0, y = 0, z = 0, n = 0, weit = 0;
    const t = ((d ? d.da : 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), [px, py] = H.c;
    for (const q of L) {
      const P = q.me.geometry.attributes.position.array;
      for (let i = 0; i < q.n; i++) {
        const a = (q.v0 + i) * 3, X = P[a], Y = -P[a + 2];
        x += X; y += Y; z += P[a + 1]; n++;
        if (!d) continue;
        const u = q.p[i * 3], v = -q.p[i * 3 + 2];
        weit = Math.max(weit, Math.hypot(X - (px + (u - px) * c - (v - py) * s + d.dx), Y - (py + (u - px) * s + (v - py) * c + d.dy)));
      }
    }
    return { m: [x / n, y / n, z / n], n, weit };
  },
  // its first collider: middle and heading
  kasten(k) {
    const H = HEUTE.get(k), e = GAME.COL[H.col[0]];
    if (H.col[1] === H.col[0]) return null;
    return e[9] ? [e[9].cx + ((e[0] + e[1]) / 2) * e[9].c - ((e[2] + e[3]) / 2) * e[9].s, e[9].cy + ((e[0] + e[1]) / 2) * e[9].s + ((e[2] + e[3]) / 2) * e[9].c, (Math.atan2(e[9].s, e[9].c) * 180) / Math.PI, e[7] ?? 0] : [(e[0] + e[1]) / 2, (e[2] + e[3]) / 2, 0, e[7] ?? 0];
  },
  // what a click from straight above at (x, y) means
  vonOben(x, y) {
    const rc = new THREE.Raycaster(new THREE.Vector3(x, 60, -y), new THREE.Vector3(0, -1, 0)), h = GBHAUS.treffer(rc);
    let best = h ? { k: h.id, d: h.distance } : null;
    for (const H of HEUTE.values()) {
      if (!H.nachbar || H.haus || !H.root.visible) continue;
      const q = rc.intersectObject(H.root, true)[0];
      if (q && (!best || q.distance < best.d)) best = { k: H.key, d: q.distance };
    }
    return best && best.k;
  },
  entwurf: () => JSON.stringify(GBAU.state.best || {}),
  heute: () => (SITEPLAN.siteState().heute || {}).ding || {},
}; 0`);
const da = k => J(`GBBEST.rechtecke('h:' + ${JSON.stringify(k)})[0]`);
// ---------------- after a new start: what the first one left (its storage in the file) ----------------
if (teil === 'nochmal') {
  for (const [k, d] of Object.entries(speicher.soll)) {
    E(`GBHAUS.stuecke(${JSON.stringify(k)}) || 0`);
    const q = J(`NB.lage(${JSON.stringify(k)}, ${JSON.stringify(d)})`);
    if (d.weg) soll(J(`GBBEST.fehlt('h:' + ${JSON.stringify(k)})`), `${k}: steht nach dem neuen Start weiter nicht`);
    else
      soll(
        !!q && q.n > 30 && q.weit < 0.002,
        `${k}: nach dem neuen Start an seinem Platz (${q ? q.n + ' Ecken, größte Abweichung ' + fein(q.weit) + ' m' : 'nicht gefunden'})`
      );
  }
  soll(
    J('GGBEST.liste().length') === Object.keys(speicher.soll).length,
    'die Liste „Richtiggestellt“ nennt sie alle: ' + J('GGBEST.liste().map(q => q.name + " – " + q.was)').join(' | ')
  );
  for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
  for (const f of FUND) console.log('\nFUND ' + f);
  console.log('ENDE ' + JSON.stringify({ funde: FUND.length }));
  process.exit(FUND.length ? 1 : 0);
}
// ---------------- the near ones are things of today, but nobody's to clear away ----------------
const nah = J(
  `GBBEST.dinge({ nachbar: true }).filter(d => d.nachbar && !d.haus).map(d => ({ k: d.key.slice(2), name: d.name, r: d.r }))`
);
soll(nah.length >= 19, `${nah.length} Gebäude der Nachbarn: ${nah.map(d => d.name).join(', ')}`);
soll(
  J(`GBBEST.dinge().filter(d => /^h:(nb-|haus:)/.test(d.key)).length`) === 0,
  'im Kleinen von heute, das Falko gehört, ist keines davon'
);
soll(J(`GBBEST.schluessel().filter(k => /^h:(nb-|haus:)/.test(k)).length`) === 0, 'kein Entwurf kennt sie');
soll(
  nah.every(d => !J(`GBBEST.wegOk('h:${d.k}')`) && J(`GBBEST.fehltOk('h:${d.k}')`)),
  '„Abreißen“ gibt es nicht, „Steht nicht (mehr)“ schon'
);
const entwurf0 = J('NB.entwurf()');
// a click in the plan and from above meets each of them
{
  const plan = [],
    oben = [];
  for (const d of nah) {
    if (J(`GBHAUS.bei(${d.r.c[0]}, ${d.r.c[1]})`) !== d.k) plan.push(d.name);
    if (J(`NB.vonOben(${d.r.c[0] + 0.21}, ${d.r.c[1] + 0.17})`) !== d.k)
      oben.push(d.name + ' → ' + J(`NB.vonOben(${d.r.c[0] + 0.21}, ${d.r.c[1] + 0.17})`));
  }
  soll(!plan.length, 'ein Tipp im Plan trifft jedes' + (plan.length ? ', nur nicht: ' + plan.join(', ') : ''));
  soll(!oben.length, 'ein Klick von oben trifft jedes' + (oben.length ? ', nur nicht: ' + oben.join(', ') : ''));
}
// ---------------- one building: pushed with the arrow keys' way, turned, found where it stands now, back again ----------------
function rueck(k, name, dx, dy, grad) {
  E(`GG.waehle('heute', ${JSON.stringify(k)}); 0`);
  soll(J(`GG.sel && GG.sel.id`) === k, `${name}: gewählt`);
  const r0 = da(k),
    k0 = J(`NB.kasten(${JSON.stringify(k)})`),
    n0 = J('GG.verlauf ? 1 : 0'),
    heute0 = JSON.stringify(J('NB.heute()'));
  E(`GGBEST.schiebe(GG.sel, [${dx}, ${dy}]); 0`);
  for (let i = 0; i < Math.abs(grad); i++) E(`GGBEST.drehe('h:' + ${JSON.stringify(k)}, ${grad > 0 ? 15 : -15}); 0`);
  T.schritt(3);
  const s = J(`NB.heute()[${JSON.stringify(k)}]`);
  soll(
    !!s && Math.abs(Math.hypot(s.dx, s.dy) - Math.hypot(dx, dy)) < 0.03 && s.da === grad,
    `${name}: gespeichert ${JSON.stringify(s)}`
  );
  if (!s) return null;
  const q = J(`NB.lage(${JSON.stringify(k)}, ${JSON.stringify(s)})`);
  soll(
    !!q && q.n > 30 && q.weit < 0.002,
    `${name}: ${q ? q.n : 0} Ecken stehen, wo sie sollen (größte Abweichung ${q ? fein(q.weit) : '–'} m)`
  );
  const r1 = da(k);
  soll(
    Math.hypot(r1.c[0] - r0.c[0] - s.dx, r1.c[1] - r0.c[1] - s.dy) < 0.03 &&
      Math.abs(((r0.az - r1.az - grad + 540) % 360) - 180) < 0.02,
    `${name}: der Grundriss ist mitgegangen`
  );
  const k1 = J(`NB.kasten(${JSON.stringify(k)})`);
  if (k0)
    soll(
      Math.abs(((k1[2] - k0[2] - grad + 540) % 360) - 180) < 0.02 && Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) > 0.5,
      `${name}: wogegen man läuft, ist mitgegangen`
    );
  soll(
    J(`NB.vonOben(${r1.c[0] + 0.21}, ${r1.c[1] + 0.17})`) === k,
    `${name}: ein Klick trifft es an seinem neuen Platz`
  );
  soll(J('NB.entwurf()') === entwurf0, `${name}: der Entwurf ist unverändert`);
  soll(
    J('GGBEST.liste().some(q => q.key === "h:" + ' + JSON.stringify(k) + ')'),
    `${name}: steht in der Liste „Richtiggestellt“`
  );
  return { s, heute0, n0 };
}
const tafel = () =>
  String(J(`[...document.querySelectorAll('.gg-eh')].map(e => e.parentElement.textContent).join(' ')`) || '');
const W = rueck('nb-werkstatt', 'Huberts Werkstatt', 1.6, -1.2, 5);
soll(
  /Richtigstellen/.test(tafel()) &&
    /Zurück zum Grundstand/.test(tafel()) &&
    !/Entwurf verändern|Entfernen|€/.test(tafel()),
  'ihre Tafel sagt „Richtigstellen“, nichts von Entwurf, Entfernen oder Kosten'
);
{
  // the models that stand in it
  const g = J(
    `HEUTE.get('nb-werkstatt').glb.map(it => ({ x: it.x, y: it.y, w: HEUTE.get('nb-werkstatt') && it.nb0 ? [it.nb0.x, it.nb0.y] : null }))`
  );
  soll(
    g.length >= 5 && g.every(q => q.w && Math.hypot(q.x - q.w[0], q.y - q.w[1]) > 0.8),
    `Huberts Werkstatt: ${g.length} Modelle darin sind mitgegangen`
  );
  // undone: turns and pushes that followed at once are one step
  E('GG.verlauf.zurueck(); 0');
  T.schritt(3);
  const q = J(`NB.lage('nb-werkstatt', { dx: 0, dy: 0, da: 0 })`);
  soll(
    q.weit === 0 && !J(`NB.heute()['nb-werkstatt'] || null`),
    `Rückgängig: Huberts Werkstatt steht wieder wie zuvor (Abweichung ${q.weit} m)`
  );
  E('GG.verlauf.vor(); 0');
  T.schritt(3);
  soll(
    J(`NB.lage('nb-werkstatt', ${JSON.stringify(W.s)})`).weit < 0.002,
    'Wiederherstellen: sie steht wieder richtiggestellt'
  );
}
const R = rueck('nb-scheune', 'Ronalds lange Scheune', -1, 0.6, -3);
rueck('nb-ziegendach', 'Ziegendach', 0.5, 0.5, 2);
rueck('nb-huetten', 'Huberts Trockenhütten', 0.7, 0, 0);
// „Steht nicht (mehr)“ and back
{
  const k = 'nb-grauschuppen';
  E(`GG.waehle('heute', '${k}'); GGBEST.stehtNicht('h:${k}', true); 0`);
  T.schritt(3);
  const e = J(
    `(() => { const L = GBHAUS.stuecke('${k}'); let n = 0; for (const q of L) { const P = q.me.geometry.attributes.position.array; for (let i = 1; i < q.n; i++) if (P[(q.v0 + i) * 3] !== P[q.v0 * 3]) n++; } return n; })()`
  );
  soll(
    e === 0 && J(`GBBEST.fehlt('h:${k}')`) && J(`NB.kasten('${k}')[3]`) > 1e8,
    'Ronalds grauer Schuppen steht nicht (mehr): nichts mehr zu sehen, nichts mehr im Weg'
  );
  soll(J('GG.sel && GG.sel.art') === 'fehlt', '… und die Tafel bietet „Steht doch“ an');
  E(`GGBEST.stehtNicht('h:${k}', false); 0`);
  T.schritt(3);
  soll(
    J(`NB.lage('${k}', { dx: 0, dy: 0, da: 0 })`).weit === 0 &&
      !J(`GBBEST.fehlt('h:${k}')`) &&
      J(`NB.kasten('${k}')[3]`) < 1e8,
    'Steht doch: er steht wieder wie zuvor'
  );
}
// ---------------- the houses round the garden ----------------
const HAUS = J(
  `(() => { const L = [...GBHAUS.haeuser().values()].sort((a, b) => Math.hypot(a.c[0] - 2, a.c[1] - 2) - Math.hypot(b.c[0] - 2, b.c[1] - 2)); const d = L.find(T => !T.geb), g = L.find(T => T.geb); return { n: L.length, dorf: d && { n: d.n, c: d.c }, geb: g && { n: g.n, c: g.c } }; })()`
);
soll(HAUS.n > 20, `${HAUS.n} Häuser bis 250 m um den Garten lassen sich richtigstellen`);
const DREI = {};
if (W) DREI['nb-werkstatt'] = W.s;
if (R) DREI['nb-scheune'] = R.s;
for (const [wo, q] of [
  ['ein Haus im Dorf', HAUS.dorf],
  ['ein Gebäude daneben', HAUS.geb],
]) {
  if (!q) continue;
  const k = J(`NB.vonOben(${q.c[0]}, ${q.c[1]})`) || J(`GBHAUS.bei(${q.c[0]}, ${q.c[1]})`);
  soll(k === 'haus:' + q.n, `${wo}: ein Klick von oben trifft es (${k})`);
  if (k !== 'haus:' + q.n) continue;
  const wand0 = J(
      `(() => { let n = 0; const r = HEUTE.get('${k}').r0, w = Math.hypot(r.hx, r.hy) + 1; WCOL.each(r.c[0] - w, r.c[1] - w, r.c[0] + w, r.c[1] + w, () => n++); return n; })()`
    ),
    s = rueck(k, J(`GBBEST.name('h:${k}')`), 2, -1, 4);
  if (!s) continue;
  const w = J(`(() => { const H = HEUTE.get('${k}'); return H.wand ? H.wand.length : 0; })()`);
  soll(w >= 3, `${wo}: ${w} Wände, an die ein Auto stößt, sind mitgegangen (${wand0} in der Nähe)`);
  DREI[k] = s.s;
}
T.schritt(20);
soll(J('GBHAUS.S.offen') === 0 && !J('GBHAUS.S.err'), 'nichts wartet mehr');
// ---------------- a new start with what is stored now ----------------
if (teil === 'alles') {
  E(
    `GGBEST.grundZurueck('h:nb-ziegendach'); GGBEST.grundZurueck('h:nb-huetten'); GG.waehle('heute', 'nb-weissdach'); GGBEST.stehtNicht('h:nb-weissdach', true); 0`
  );
  T.schritt(3);
  DREI['nb-weissdach'] = { dx: 0, dy: 0, da: 0, weg: true };
  const ls = J(
      `(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; })()`
    ),
    f = path.join(os.tmpdir(), `nachbarn_${process.pid}.json`);
  fs.writeFileSync(f, JSON.stringify({ ls, soll: DREI }));
  const p = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'nochmal', f], {
    encoding: 'utf8',
    env: process.env,
    timeout: 400000,
  });
  fs.unlinkSync(f);
  console.log('---- neuer Start\n' + p.stdout.trim() + (p.stderr ? '\n' + p.stderr.slice(-600) : ''));
  if (p.status !== 0) FUND.push('nach dem neuen Start stimmt etwas nicht (siehe oben)');
}
for (const f of T.FEHLER) FUND.push('Fehler der Seite: ' + String(f).slice(0, 300));
for (const f of FUND) console.log('\nFUND ' + f);
console.log('ENDE ' + JSON.stringify({ funde: FUND.length, nah: nah.length, haeuser: HAUS.n }));
process.exit(FUND.length ? 1 : 0);
