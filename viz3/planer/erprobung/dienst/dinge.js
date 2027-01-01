// The library of rebuilt things (Falko, 1.1.2027, 19:22: „alle Objekte, die in 3D nachgebaut werden, sollen in einer extra Datenbank gespeichert werden, damit sie zukünftig auch in der
// Standardbibliothek einfach von Anfang an zur Verfügung stehen“). A database of its own, gartendinge (env.DINGE), apart from the answers of the test, which are deleted in March, and from the
// accounts. In it lies what a thing is made of, its building plan, with a name, its size and its place on the shelf. Never the picture it was built after, never who built it: not his number, not
// the hour, only the day. What the browser does with it: src/grund/ideen/id_regal.js; what both agree on: regal_rein.js.
//   GET  /api/dinge                     → { ok, L: [[nr, name, kat, was, w, h, d, farbe, turn, tilt, from, to, sprache, kenn] …] }      everything that is to be seen, the newest first; for anybody
//   GET  /api/dinge?nr=ab1cd,ef2gh      → { ok, P: { nr: { plan, view } } }      up to twelve plans at once
//   POST /api/ding?id=<random number>   { plan, name, kat, was, mass, farbe, view, sprache, statt?: [nr, key] }      → { ok, nr, z: its line, neu, key? | statt?: whose place it took }
//        for testers and, with the number for his own garden, Falko (dienst/nachbau.js). What is there already is not laid down twice: the same plan, or the same thing built once more
//        (regal_rein.js gleich), then the newer one takes its place, under a number of its own. statt: a better one of a thing of one's own, with the key that was given for it
//        frueher: true: built before its maker was told that it would stand here. Then only Falko's own is taken: by the number of his own garden, or from a browser that is let into the evaluation
//        grund: 'zu' no such database here · 'wer' not a tester · 'frueher' · 'plan' nothing one can build · 'heute', 'alle' enough for today
// For Falko in the evaluation (Bearer, dienst.js darf):
//   GET  /api/dinge?alle=1              → { ok, L: [{ nr, name, kat, mass, farbe, preis, tag, stand }] }      with what he has hidden      &nr=…: plans, those of the hidden ones, too
//   POST /api/dinge                     { nr, name?, kat?, stand?: 'da' | 'weg', loeschen?: true }      what he has named or placed himself stays so, whatever is built later
import { REGALREIN } from '../../../src/grund/ideen/regal_rein.js';
import { TAG, antwort, lies, nein, sha, zufall } from '../../konto/dienst/kleines.js';
import { darf } from './dienst.js';
import { SCHEMA } from './schema.js';
export const DINGE = { jeTag: 60, ihm: 400, alleJeTag: 1500, liste: 3000, plaene: 12 };
export const BRETTER = [
  "CREATE TABLE IF NOT EXISTS ding ( nr TEXT PRIMARY KEY, name TEXT NOT NULL, kat TEXT NOT NULL, was TEXT NOT NULL DEFAULT '', w REAL NOT NULL, h REAL NOT NULL, d REAL NOT NULL, farbe TEXT NOT NULL, turn INTEGER NOT NULL, tilt INTEGER NOT NULL, von INTEGER NOT NULL DEFAULT 0, bis INTEGER NOT NULL DEFAULT 0, sprache TEXT NOT NULL DEFAULT 'de', form TEXT NOT NULL, kenn TEXT NOT NULL, plan TEXT NOT NULL, tag INTEGER NOT NULL, lage INTEGER NOT NULL, stand TEXT NOT NULL DEFAULT 'da', hand INTEGER NOT NULL DEFAULT 0, schluessel TEXT NOT NULL DEFAULT '' )",
  'CREATE INDEX IF NOT EXISTS ding_kenn ON ding (kenn)',
  'CREATE INDEX IF NOT EXISTS ding_lage ON ding (lage)',
];
const HAUS = 'https://mynametouse.github.io', // (Falko's own garden and the planner on GitHub: dienst/nachbau.js)
  SPALTEN = 'nr, name, kat, was, w, h, d, farbe, turn, tilt, von, bis, sprache, kenn',
  zeile = r => [r.nr, r.name, r.kat, r.was, r.w, r.h, r.d, r.farbe, r.turn, r.tilt, r.von, r.bis, r.sprache, r.kenn],
  plus = (db, name) => db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, 1) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name);
// five letters nobody has yet
const nummer = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => (v % 36).toString(36)).join('');

// what came in, as it may lie there, or null
export function sauber(q) {
  if (!q || typeof q !== 'object') return null;
  const P = REGALREIN.plan(q.plan),
    mass = REGALREIN.masse(q.mass),
    name = REGALREIN.name(q.name),
    kat = REGALREIN.platz(q.kat),
    farbe = REGALREIN.farbe(String(q.farbe || '').toLowerCase());
  if (!P || !mass || !name || !kat || !farbe) return null;
  return {
    name,
    kat,
    was: /^[a-z0-9-]{1,30}$/.test(q.was) ? q.was : '',
    mass,
    farbe,
    view: REGALREIN.blick(q.view || P.view),
    preis: P.preis || [0, 0],
    sprache: q.sprache === 'en' ? 'en' : 'de',
    form: P.form,
    plan: P.text,
    kenn: REGALREIN.kenn(P.text),
  };
}
const alsDing = r => ({ was: r.was, name: r.name, mass: [r.w, r.h, r.d], farbe: r.farbe, form: r.form });

async function legHin(req, env, jetzt) {
  const url = new URL(req.url),
    woher = req.headers.get('origin'),
    id = url.searchParams.get('id') || '',
    db = env.DINGE;
  if (woher && woher !== url.origin && woher !== HAUS) return nein(403, 'fremd');
  const er = /^[a-z0-9]{16,32}$/.test(id) && (await env.DB.prepare('SELECT von FROM leute WHERE id = ?1').bind(id).first());
  if (!er) return nein(403, 'wer');
  const q = await lies(req, REGALREIN.ENDE.text + 4000);
  if (q.frueher && er.von !== 'falko' && (await darf(req, env, jetzt, '')).wer !== 'falko') return nein(403, 'frueher');
  const D = sauber(q);
  if (!D) return nein(400, 'plan');
  const tag = Math.floor(jetzt / TAG);
  // (the same plan once more: nothing to do, and it does not count)
  const schon = await db.prepare(`SELECT ${SPALTEN}, stand FROM ding WHERE kenn = ?1`).bind(D.kenn).first();
  if (schon) return antwort({ ok: true, neu: false, nr: schon.nr, ...(schon.stand === 'da' ? { z: zeile(schon) } : {}) });
  const [N, A] = (await env.DB.batch([plus(env.DB, `ding-${tag}-${id}`), plus(env.DB, `ding-${tag}`)])).map(z => z.results[0].wert);
  if (N > (er.von === 'falko' ? DINGE.ihm : DINGE.jeTag)) return nein(429, 'heute');
  if (A > DINGE.alleJeTag) return nein(429, 'alle');
  // whose place does it take? the one its maker has improved, or the same thing built by anybody
  let alt = null;
  if (Array.isArray(q.statt) && REGALREIN.NR.test(q.statt[0]) && typeof q.statt[1] === 'string' && q.statt[1].length === 32) {
    const r = await db.prepare('SELECT * FROM ding WHERE nr = ?1').bind(q.statt[0]).first();
    if (r && r.schluessel && r.schluessel === (await sha(q.statt[1]))) alt = r;
  }
  if (!alt) {
    const [w, h, d] = D.mass,
      um = v => [v * 0.87 - 0.02, v * 1.15 + 0.02],
      { results: L } = await db.prepare("SELECT nr, name, kat, was, w, h, d, farbe, form, hand FROM ding WHERE stand = 'da' AND w BETWEEN ?1 AND ?2 AND h BETWEEN ?3 AND ?4 AND d BETWEEN ?5 AND ?6 LIMIT 60").bind(...um(w), ...um(h), ...um(d)).all();
    alt = L.find(r => REGALREIN.gleich(D, alsDing(r))) || null;
  }
  const { name, kat } = alt && alt.hand ? alt : D,
    werte = [D.was, ...D.mass, D.farbe, D.view.turn, D.view.tilt, ...D.preis, D.sprache, D.form, D.kenn, D.plan, tag, name, kat],
    key = alt ? '' : zufall(16);
  for (let i = 0; i < 5; i++) {
    // (one number, one plan: what stands in somebody's garden under the old one stays what it is)
    const nr = nummer(),
      r = alt
        ? await db
            .prepare('UPDATE OR IGNORE ding SET was = ?1, w = ?2, h = ?3, d = ?4, farbe = ?5, turn = ?6, tilt = ?7, von = ?8, bis = ?9, sprache = ?10, form = ?11, kenn = ?12, plan = ?13, tag = ?14, name = ?15, kat = ?16, nr = ?17 WHERE nr = ?18')
            .bind(...werte, nr, alt.nr)
            .run()
        : await db
            .prepare('INSERT OR IGNORE INTO ding (was, w, h, d, farbe, turn, tilt, von, bis, sprache, form, kenn, plan, tag, name, kat, nr, schluessel, lage) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, coalesce(max(lage), 0) + 1 FROM ding')
            .bind(...werte, nr, await sha(key))
            .run();
    if (r.meta.changes) return antwort({ ok: true, neu: !alt, nr, ...(alt ? { statt: alt.nr } : { key }), z: [nr, name, kat, D.was, ...D.mass, D.farbe, D.view.turn, D.view.tilt, ...D.preis, D.sprache, D.kenn] });
  }
  return nein(500, 'weg');
}

async function gibHer(req, env, alle = false) {
  const q = new URL(req.url).searchParams,
    db = env.DINGE;
  if (!q.has('nr')) {
    const { results: L } = await db.prepare(`SELECT ${SPALTEN} FROM ding WHERE stand = 'da' ORDER BY lage DESC LIMIT ?1`).bind(DINGE.liste).all();
    return antwort({ ok: true, L: L.map(zeile) }, 200, { 'cache-control': 'public, max-age=60' });
  }
  const N = [...new Set(q.get('nr').split(','))].filter(n => REGALREIN.NR.test(n)).slice(0, DINGE.plaene);
  if (!N.length) return nein(400, 'nr');
  const frage = (sql, W) => db.prepare(sql.replace('??', W.map((_, i) => '?' + (i + 1)).join(', '))).bind(...W).all(),
    { results: L } = await frage(`SELECT nr, plan, turn, tilt FROM ding WHERE ${alle ? '' : "stand = 'da' AND "}nr IN (??)`, N),
    P = Object.fromEntries(L.map(r => [r.nr, { plan: r.plan, view: { turn: r.turn, tilt: r.tilt } }]));
  return antwort({ ok: true, P }, 200, alle ? {} : { 'cache-control': 'public, max-age=300' });
}

// ---------------- Falko's hand ----------------
async function verwalte(req, env, jetzt) {
  const text = req.method === 'POST' ? await req.clone().text() : '',
    wer = await darf(req, env, jetzt, text);
  if (wer instanceof Response) return wer;
  if (req.method === 'POST' && wer.wer !== 'falko') return nein(403, 'Das darf nur Falko.');
  const db = env.DINGE;
  if (req.method === 'GET' && new URL(req.url).searchParams.has('nr')) return gibHer(req, env, true);
  if (req.method === 'GET') {
    const { results: L } = await db.prepare('SELECT nr, name, kat, w, h, d, farbe, von, bis, tag, stand FROM ding ORDER BY lage DESC LIMIT ?1').bind(DINGE.liste).all();
    return antwort({ ok: true, L: L.map(r => ({ nr: r.nr, name: r.name, kat: r.kat, mass: [r.w, r.h, r.d], farbe: r.farbe, preis: r.von ? [r.von, r.bis] : null, tag: r.tag * TAG, stand: r.stand })) });
  }
  const q = await lies(req, 4000);
  if (!REGALREIN.NR.test(q.nr) || !(await db.prepare('SELECT nr FROM ding WHERE nr = ?1').bind(q.nr).first())) return nein(404, 'Dieses Ding gibt es nicht mehr.');
  if (q.loeschen === true) {
    await db.prepare('DELETE FROM ding WHERE nr = ?1').bind(q.nr).run();
    return antwort({ ok: true });
  }
  if (q.name !== undefined) {
    const n = REGALREIN.name(q.name);
    if (!n) return nein(400, 'So kann es nicht heißen: Ein Name braucht mindestens drei Buchstaben und keine Marke.');
    await db.prepare('UPDATE ding SET name = ?1, hand = 1 WHERE nr = ?2').bind(n, q.nr).run();
  }
  if (q.kat !== undefined) {
    if (!REGALREIN.platz(q.kat)) return nein(400, 'Diese Kategorie gibt es nicht.');
    await db.prepare('UPDATE ding SET kat = ?1, hand = 1 WHERE nr = ?2').bind(q.kat, q.nr).run();
  }
  if (q.stand === 'da' || q.stand === 'weg') await db.prepare('UPDATE ding SET stand = ?1 WHERE nr = ?2').bind(q.stand, q.nr).run();
  return antwort({ ok: true });
}

async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    ding = url.pathname === '/api/ding';
  if (!env.DINGE) return nein(503, 'zu');
  if (ding) return req.method === 'POST' ? legHin(req, env, jetzt) : nein(405, 'so nicht');
  if (req.method === 'POST' || (req.method === 'GET' && url.searchParams.has('alle'))) return verwalte(req, env, jetzt);
  return req.method === 'GET' ? gibHer(req, env) : nein(405, 'so nicht');
}
export async function dinge(req, env, jetzt = Date.now()) {
  const noch = req.clone();
  // (an empty database: its tables are made first, and those of the counters beside it)
  const r = await antworte(req, env, jetzt)
    .catch(async e => {
      if (!/no such table/.test(String((e && e.message) || e) + String((e && e.cause) || ''))) throw e;
      await env.DINGE.batch(BRETTER.map(z => env.DINGE.prepare(z)));
      await env.DB.batch(SCHEMA.map(z => env.DB.prepare(z)));
      return antworte(noch, env, jetzt);
    })
    .catch(() => nein(500, 'weg'));
  // (what stands on the shelf is for everybody, whatever page asks; laying down only from our own)
  const woher = req.headers.get('origin'),
    offen = req.method === 'GET' && !new URL(req.url).searchParams.has('alle');
  if (offen) r.headers.set('access-control-allow-origin', '*');
  else if (woher === HAUS) {
    r.headers.set('access-control-allow-origin', HAUS);
    r.headers.set('vary', 'origin');
  }
  return r;
}
