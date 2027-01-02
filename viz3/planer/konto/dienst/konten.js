// The accounts behind both websites of the garden planner (docs/planer/konten.md): log in, keep gardens, and who has which function. Runs on Cloudflare (…/functions/api/[[weg]].js) and,
// word for word the same, in the tests (tools/erprobung/server.mjs). Everything is JSON; who is logged in shows a cookie no script can read.
//   GET    /api/ich                              → { seite: 'test' | 'offen', an: [functions this visitor has], konto: { mail, seit, test, zusatz: [functions given to him] } | null }
//   POST   /api/konto/neu        { mail, schluessel, lang }        a new account, logged in at once          schluessel: made out of the password by the browser (konto/schluessel.js)
//   POST   /api/konto/an         { mail, schluessel, lang }        log in                                     lang: stay logged in
//   POST   /api/konto/ab         { ueberall }                      log out, here or everywhere
//   POST   /api/konto/aendere    { schluessel, mail, neu }         another address or another password: both are part of the key, so it is made anew; everybody else is logged out
//   POST   /api/konto/weg        { schluessel }                    the account and every garden in it are gone
//   POST   /api/konto/geraet                                       → { code }: logs in another device, once, within ten minutes
//   POST   /api/konto/einmal     { code } | { code, neu } | { code, schau: true }       such a code, or the link Falko sends to whom has forgotten the password ({ art, mail } | logged in)
//   GET    /api/garten                           → { L: [{ id, v, t, weg }] }                                 v: the version, t: when it was changed (on the clock of the device)
//   GET    /api/garten/<id>                      → { v, t, daten }          ?alt → { L: [{ v, da }] }: the earlier states kept          ?v=<version> → { v, daten }
//   PUT    /api/garten/<id>      { auf, t, daten }                 → { v } | 409 { v }: somebody has written meanwhile; auf: the version one goes on from, 0 for a new garden
//   DELETE /api/garten/<id>      { auf }                           → { v }: into the bin, gone after thirty days
//   GET    /api/platz                            → { warte }: ms until this visitor may ask the address search (all visitors of both sites together: once a second)
// For Falko, logged in to the administration of the test site (and in part for Claude, by signature: dienst.js `darf`):
//   GET    /api/verwaltung                       → { funktionen, zahlen, konten, einstellung, buch, fassung, adresse }          Claude gets the numbers, not the people
//   POST   /api/verwaltung       { tu: 'funktion', id, stand, probe } · { tu: 'recht', konto: id | 'tester', funktion, an, bis } · { tu: 'konto', id, was: 'passwort' | 'weg' }
//                                · { tu: 'einstellung', offen: 'ja' | 'nein', freigabe: 'falko' | 'claude' } · { tu: 'briefe', bis, ab } how many are invited by themselves, and from when on
//                                · { tu: 'briefe', probe: 'eintrag' | 'link', an } one of the mails to himself to look at, otherwise at the address of the imprint
// The service never opens a garden, and it keeps nothing about the caller: no address (IP), no name of the browser.
import { FUNKTIONEN } from '../../../src/grund/funktionen.js';
import { adresse } from '../schluessel.js';
import { BRIEFE } from './briefe.js';
import { LISTE, vorbei } from './liste.js';
import { RUHE, SCHEMA } from './schema.js';
import { TAG, antwort, ganz, gleich, lies, mitTabellen, nein, sha, zufall } from './kleines.js';
export const GRENZEN = {
  garten: 1.4e6, // characters of one packed garden (a row of the database holds 2 MB)
  gaerten: 60, // in one account
  alles: 25e6, // … together
  alte: 7, // earlier states of a garden: how each day's work ended
  neueJeTag: 400,
  falsch: 10, // wrong passwords for one account in a quarter of an hour
  falscheCodes: 100, // … codes, from everybody together
  schritt: 1100, // ms between two questions to the address search
  reif: 3, // days a function has to be tried out before Claude may release it (if Falko lets him)
};
const LANG = 180 * TAG,
  KURZ = TAG / 2,
  NACHT = TAG / 3,
  VIERTEL = 9e5,
  BUCHSTABEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // (nothing one reads as something else)
const istSchluessel = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s),
  istGarten = s => /^g-[a-z0-9-]{4,40}$/.test(s);

const einst = async (db, name) => ((await db.prepare('SELECT wert FROM einstellung WHERE name = ?1').bind(name).first()) || {}).wert ?? null,
  setze = (db, name, wert) => db.prepare('INSERT INTO einstellung (name, wert) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET wert = ?2').bind(name, wert),
  zaehle = async (db, name, bis) => (await db.prepare('INSERT INTO zaehler (name, wert, bis) VALUES (?1, 1, ?2) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name, bis).first()).wert,
  zahl = async (db, name) => ((await db.prepare('SELECT wert FROM zaehler WHERE name = ?1').bind(name).first()) || {}).wert || 0,
  buche = (db, jetzt, wer, was) => db.prepare('INSERT INTO buch (t, wer, was) VALUES (?1, ?2, ?3)').bind(jetzt, wer, was);

// ---------------- who is there ----------------
// (__Host-: only over https, only for this very address; on this machine there is no https)
const keksName = url => (url.protocol === 'https:' ? '__Host-sitzung' : 'sitzung'),
  keks = (url, wert, sek) => ({ 'set-cookie': `${keksName(url)}=${wert}; Path=/; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}${sek == null ? '' : `; Max-Age=${sek}`}` });
async function wer(req, db, jetzt, url) {
  const m = new RegExp(`(?:^|;\\s*)${keksName(url)}=([0-9a-f]{48})`).exec(req.headers.get('cookie') || '');
  if (!m) return null;
  const hash = await sha(m[1]),
    k = await db.prepare('SELECT s.bis, s.lang, k.* FROM sitzung s JOIN konto k ON k.id = s.konto WHERE s.hash = ?1').bind(hash).first();
  if (!k || k.bis < jetzt) return null;
  // (used: it lasts from today on again. Written once a day at most)
  if (jetzt - k.zuletzt > TAG) await db.batch([db.prepare('UPDATE konto SET zuletzt = ?2 WHERE id = ?1').bind(k.id, jetzt), ...(k.lang ? [db.prepare('UPDATE sitzung SET bis = ?2 WHERE hash = ?1').bind(hash, jetzt + LANG)] : [])]);
  return { ...k, sitzung: hash };
}
async function anmelden(db, konto, jetzt, url, lang) {
  const m = zufall(24);
  await db.prepare('INSERT INTO sitzung (hash, konto, bis, lang) VALUES (?1, ?2, ?3, ?4)').bind(await sha(m), konto, jetzt + (lang ? LANG : KURZ), lang ? 1 : 0).run();
  return antwort({ ok: true }, 200, keks(url, m, lang ? LANG / 1000 : null));
}
const neuerHash = async schluessel => {
  const salz = zufall(12);
  return [salz, await sha(salz + schluessel)];
};
// does the key open this account? A quarter of an hour to wait after ten wrong ones (counted by address, so that an address nobody has is answered just like one that has an account)
async function passt(db, k, schluessel, jetzt) {
  const name = `falsch-${(await sha(k.mail)).slice(0, 20)}-${Math.floor(jetzt / VIERTEL)}`;
  if ((await zahl(db, name)) >= GRENZEN.falsch) return nein(429, 'Zu viele falsche Versuche. In einer Viertelstunde geht es wieder.');
  if (gleich(await sha(k.salz + schluessel), k.hash)) return null;
  await zaehle(db, name, jetzt + 2 * VIERTEL);
  return nein(401, 'E-Mail und Passwort passen nicht zusammen.');
}
const rechte = async (db, konto, jetzt) => (await db.prepare('SELECT funktion FROM recht WHERE konto = ?1 AND (bis IS NULL OR bis > ?2)').bind(konto, jetzt).all()).results.map(r => r.funktion),
  schalter = async db => Object.fromEntries((await db.prepare('SELECT * FROM funktion').all()).results.map(f => [f.id, f]));

async function konto(was, req, env, jetzt, url) {
  const db = env.KONTEN,
    q = await lies(req, 4000);
  if (was === 'neu' || was === 'an') {
    const mail = adresse(q.mail);
    if (!mail) return nein(400, 'Diese E-Mail-Adresse stimmt nicht ganz.');
    if (!istSchluessel(q.schluessel)) return nein(400, 'falsche Form');
    const da = await db.prepare('SELECT * FROM konto WHERE mail = ?1').bind(mail).first();
    if (was === 'an') {
      // (an address nobody has: the same work, the same answer)
      const f = await passt(db, da || { mail, salz: '', hash: 'x' }, q.schluessel, jetzt);
      return f || anmelden(db, da.id, jetzt, url, q.lang !== false);
    }
    if (da) return nein(409, 'Zu dieser Adresse gibt es schon ein Konto. Melde dich damit an.');
    if ((await zaehle(db, 'neu-' + Math.floor(jetzt / TAG), jetzt + 2 * TAG)) > GRENZEN.neueJeTag) return nein(429, 'Heute kommen keine neuen Konten mehr dazu. Morgen geht es wieder.');
    const id = 'k' + zufall(9),
      [salz, hash] = await neuerHash(q.schluessel);
    // (two at the same moment: the second one is told so)
    const { meta } = await db.prepare('INSERT OR IGNORE INTO konto (id, mail, salz, hash, seit, zuletzt, test) VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6)').bind(id, mail, salz, hash, jetzt, env.SEITE === 'offen' ? 0 : 1).run();
    return meta.changes ? anmelden(db, id, jetzt, url, q.lang !== false) : nein(409, 'Zu dieser Adresse gibt es schon ein Konto. Melde dich damit an.');
  }
  if (was === 'einmal') {
    const code = String(q.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), // prettier-ignore
      name = 'codes-' + Math.floor(jetzt / VIERTEL);
    if ((await zahl(db, name)) >= GRENZEN.falscheCodes) return nein(429, 'Zu viele falsche Versuche. In einer Viertelstunde geht es wieder.');
    const hash = await sha('einmal ' + code),
      e = await db.prepare('SELECT e.art, k.id, k.mail FROM einmal e JOIN konto k ON k.id = e.konto WHERE e.hash = ?1 AND e.bis > ?2').bind(hash, jetzt).first();
    if (!e) {
      await zaehle(db, name, jetzt + 2 * VIERTEL);
      return nein(410, 'Dieser Code gilt nicht mehr. Hol dir einen neuen.');
    }
    if (q.schau) return antwort({ ok: true, art: e.art, mail: e.mail });
    const weg = db.prepare('DELETE FROM einmal WHERE hash = ?1').bind(hash);
    if (e.art === 'passwort') {
      if (!istSchluessel(q.neu)) return nein(400, 'falsche Form');
      const [salz, h] = await neuerHash(q.neu);
      await db.batch([weg, db.prepare('UPDATE konto SET salz = ?2, hash = ?3 WHERE id = ?1').bind(e.id, salz, h), db.prepare('DELETE FROM sitzung WHERE konto = ?1').bind(e.id)]);
    } else await weg.run();
    return anmelden(db, e.id, jetzt, url, true);
  }
  const k = await wer(req, db, jetzt, url);
  if (!k) return was === 'ab' ? antwort({ ok: true }, 200, keks(url, '', 0)) : nein(401, 'Bitte melde dich an.');
  if (was === 'ab') {
    await (q.ueberall ? db.prepare('DELETE FROM sitzung WHERE konto = ?1').bind(k.id) : db.prepare('DELETE FROM sitzung WHERE hash = ?1').bind(k.sitzung)).run();
    return antwort({ ok: true }, 200, keks(url, '', 0));
  }
  if (was === 'geraet') {
    const roh = [...crypto.getRandomValues(new Uint8Array(10))].map(z => BUCHSTABEN[z % BUCHSTABEN.length]).join('');
    await db.batch([db.prepare("DELETE FROM einmal WHERE konto = ?1 AND art = 'geraet'").bind(k.id), db.prepare("INSERT INTO einmal (hash, art, konto, bis) VALUES (?1, 'geraet', ?2, ?3)").bind(await sha('einmal ' + roh), k.id, jetzt + 6e5)]);
    return antwort({ ok: true, code: roh });
  }
  // (what follows changes the account itself: the password is asked for once more)
  if (was !== 'aendere' && was !== 'weg') return nein(404, 'Das gibt es hier nicht.');
  if (!istSchluessel(q.schluessel)) return nein(400, 'falsche Form');
  const f = await passt(db, k, q.schluessel, jetzt);
  if (f) return f.status === 401 ? nein(403, 'Das Passwort stimmt nicht.') : f;
  if (was === 'weg') {
    await loesche(db, k.id);
    return antwort({ ok: true }, 200, keks(url, '', 0));
  }
  const mail = adresse(q.mail);
  if (!mail) return nein(400, 'Diese E-Mail-Adresse stimmt nicht ganz.');
  if (!istSchluessel(q.neu)) return nein(400, 'falsche Form');
  const [salz, hash] = await neuerHash(q.neu),
    { meta } = await db.prepare('UPDATE OR IGNORE konto SET mail = ?2, salz = ?3, hash = ?4 WHERE id = ?1').bind(k.id, mail, salz, hash).run();
  if (!meta.changes) return nein(409, 'Zu dieser Adresse gibt es schon ein anderes Konto.');
  await db.prepare('DELETE FROM sitzung WHERE konto = ?1 AND hash <> ?2').bind(k.id, k.sitzung).run();
  return antwort({ ok: true });
}
const loesche = (db, id) => db.batch([...['garten', 'garten_alt', 'recht', 'sitzung', 'einmal'].map(t => db.prepare(`DELETE FROM ${t} WHERE konto = ?1`).bind(id)), db.prepare('DELETE FROM konto WHERE id = ?1').bind(id)]);

// ---------------- gardens ----------------
async function garten(req, env, jetzt, url, id) {
  const db = env.KONTEN,
    k = await wer(req, db, jetzt, url);
  if (!k) return nein(401, 'Bitte melde dich an.');
  if (!id) {
    if (req.method !== 'GET') return nein(404, 'Das gibt es hier nicht.');
    const { results: L } = await db.prepare('SELECT id, v, t, weg, da FROM garten WHERE konto = ?1').bind(k.id).all(),
      alt = L.filter(g => g.weg && jetzt - g.da > 30 * TAG);
    if (alt.length) await db.batch(alt.flatMap(g => ['garten', 'garten_alt'].map(t => db.prepare(`DELETE FROM ${t} WHERE konto = ?1 AND id = ?2`).bind(k.id, g.id))));
    return antwort({ L: L.filter(g => !alt.includes(g)).map(({ da, ...g }) => ({ ...g, weg: !!g.weg })) });
  }
  if (!istGarten(id)) return nein(400, 'falsche Form');
  if (req.method === 'GET') {
    if (url.searchParams.has('alt')) return antwort({ L: (await db.prepare('SELECT v, da FROM garten_alt WHERE konto = ?1 AND id = ?2 ORDER BY v DESC').bind(k.id, id).all()).results });
    const v = +url.searchParams.get('v') || 0,
      g = v ? await db.prepare('SELECT v, daten FROM garten_alt WHERE konto = ?1 AND id = ?2 AND v = ?3').bind(k.id, id, v).first() : await db.prepare('SELECT v, t, daten FROM garten WHERE konto = ?1 AND id = ?2 AND weg = 0').bind(k.id, id).first();
    return g ? antwort(g) : nein(404, 'Diesen Garten gibt es im Konto nicht.');
  }
  const q = await lies(req, GRENZEN.garten + 4000);
  if (!ganz(q.auf, 0, 1e9)) return nein(req.method === 'PUT' && !Object.keys(q).length ? 413 : 400, 'Dieser Garten ist zu groß für das Konto.');
  const jetziges = async () => ((await db.prepare('SELECT v FROM garten WHERE konto = ?1 AND id = ?2').bind(k.id, id).first()) || {}).v || 0;
  if (req.method === 'DELETE') {
    const r = await db.prepare('UPDATE garten SET v = v + 1, da = ?4, weg = 1 WHERE konto = ?1 AND id = ?2 AND v = ?3 RETURNING v').bind(k.id, id, q.auf, jetzt).first();
    return r ? antwort({ ok: true, v: r.v }) : nein(409, 'Dieser Garten wurde inzwischen geändert.', { v: await jetziges() });
  }
  if (req.method !== 'PUT') return nein(404, 'Das gibt es hier nicht.');
  if (typeof q.daten !== 'string' || !q.daten || q.daten.length > GRENZEN.garten) return nein(413, 'Dieser Garten ist zu groß für das Konto.');
  const t = ganz(q.t, 1, jetzt + TAG) ? Math.min(q.t, jetzt) : jetzt, // (a clock that is fast does not win for hours)
    s = await db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(daten)), 0) AS g FROM garten WHERE konto = ?1 AND id <> ?2').bind(k.id, id).first();
  if (s.n >= GRENZEN.gaerten || s.g + q.daten.length > GRENZEN.alles) return nein(507, 'Dein Konto ist voll. Lösch Gärten, die du nicht mehr brauchst.');
  if (!q.auf) {
    const { meta } = await db.prepare('INSERT OR IGNORE INTO garten (konto, id, v, t, da, daten) VALUES (?1, ?2, 1, ?3, ?4, ?5)').bind(k.id, id, t, jetzt, q.daten).run();
    return meta.changes ? antwort({ ok: true, v: 1 }) : nein(409, 'Diesen Garten gibt es im Konto schon.', { v: await jetziges() });
  }
  const [, r] = await db.batch([
    // what has stood for a night is kept before it is replaced, and something every other day in any case (a mistake in a new version of the program must not cost anybody his garden)
    db.prepare('INSERT OR IGNORE INTO garten_alt (konto, id, v, da, daten) SELECT konto, id, v, da, daten FROM garten g WHERE konto = ?1 AND id = ?2 AND v = ?3 AND weg = 0 AND (g.da < ?4 OR NOT EXISTS (SELECT 1 FROM garten_alt a WHERE a.konto = ?1 AND a.id = ?2 AND a.da > ?5))').bind(k.id, id, q.auf, jetzt - NACHT, jetzt - 2 * TAG),
    db.prepare('UPDATE garten SET v = v + 1, t = ?4, da = ?5, weg = 0, daten = ?6 WHERE konto = ?1 AND id = ?2 AND v = ?3 RETURNING v').bind(k.id, id, q.auf, t, jetzt, q.daten),
    db.prepare('DELETE FROM garten_alt WHERE konto = ?1 AND id = ?2 AND v NOT IN (SELECT v FROM garten_alt WHERE konto = ?1 AND id = ?2 ORDER BY v DESC LIMIT ?3)').bind(k.id, id, GRENZEN.alte),
  ]);
  return r.results.length ? antwort({ ok: true, v: r.results[0].v }) : nein(409, 'Dieser Garten wurde inzwischen auf einem anderen Gerät geändert.', { v: await jetziges() });
}

// ---------------- what Falko switches ----------------
const HEISST = { test: 'Im Test', frei: 'Für alle', zusatz: 'Nur bestimmte Konten', aus: 'Aus' };
async function verwaltung(req, env, jetzt, darf) {
  const db = env.KONTEN,
    roh = req.method === 'POST' ? await req.text() : '',
    f = darf ? await darf(req, env, jetzt, roh) : nein(404, 'Das gibt es hier nicht.');
  if (f instanceof Response) return f;
  const falko = f.wer === 'falko',
    S = await schalter(db);
  if (req.method === 'GET') {
    // (who is to be invited by himself and still waits: looked at whenever Falko looks)
    if (falko) await (env.spaeter || (p => p))(BRIEFE.dran(env, db, jetzt).catch(() => 0));
    const alle = async sql => (await db.prepare(sql).all()).results,
      K = await alle('SELECT k.id, k.mail, k.seit, k.zuletzt, k.test, (SELECT COUNT(*) FROM garten g WHERE g.konto = k.id AND g.weg = 0) AS gaerten FROM konto k ORDER BY k.seit DESC'),
      R = (await alle('SELECT konto, funktion, woher, bis FROM recht')).filter(r => r.bis === null || r.bis > jetzt);
    return antwort({
      funktionen: FUNKTIONEN.LISTE.map(({ id, name, was, seit }) => ({ id, name, was, ...FUNKTIONEN.wie(FUNKTIONEN.da(id), S), seit: S[id] ? S[id].seit : Date.parse(seit), haben: R.filter(r => r.funktion === id).length })),
      zahlen: { konten: K.length, tester: K.filter(k => k.test).length, gaerten: K.reduce((s, k) => s + k.gaerten, 0), liste: await LISTE.zahl(db) },
      // (Claude sees whether the mails go out, not to whom)
      briefe: (({ antwort, absender, ...b }) => (falko ? { ...b, antwort, absender } : b))(await BRIEFE.stand(env, db, jetzt)),
      ...(falko ? { liste: await LISTE.alle(db), konten: K.map(k => ({ ...k, test: !!k.test, rechte: R.filter(r => r.konto === k.id).map(({ konto, ...r }) => r) })) } : {}),
      einstellung: { offen: (await einst(db, 'offen')) || 'nein', freigabe: (await einst(db, 'freigabe')) || 'falko' },
      fassung: { test: env.FASSUNG || '', offen: (await einst(db, 'fassung-offen')) || '' },
      adresse: (await einst(db, 'adresse-offen')) || '',
      buch: await alle('SELECT t, wer, was FROM buch ORDER BY t DESC, rowid DESC LIMIT 40'),
    });
  }
  let q = {};
  try {
    q = JSON.parse(roh.slice(0, 4000)) || {};
  } catch (e) {
    return nein(400, 'unlesbar');
  }
  if (q.tu === 'funktion') {
    const F = FUNKTIONEN.da(q.id),
      alt = F && FUNKTIONEN.wie(F, S),
      stand = q.stand === undefined ? alt && alt.stand : q.stand,
      probe = q.probe === undefined ? alt && alt.probe : q.probe;
    if (!F || !FUNKTIONEN.STAND.includes(stand) || !FUNKTIONEN.PROBE.includes(probe)) return nein(400, 'falsche Form');
    const seit = S[F.id] ? S[F.id].seit : Date.parse(F.seit);
    // Claude: only with Falko's leave, only „Im Test“ ↔ „Für alle“, and not before it has been tried out for a while
    if (!falko) {
      if ((await einst(db, 'freigabe')) !== 'claude') return nein(403, 'Freigeben darf hier nur Falko.');
      if (probe !== alt.probe || !(alt.stand === 'test' && stand === 'frei') && !(alt.stand === 'frei' && stand === 'test')) return nein(403, 'Claude darf nur vom Test für alle freigeben und zurück.');
      if (stand === 'frei' && jetzt - seit < GRENZEN.reif * TAG) return nein(403, `Erst nach ${GRENZEN.reif} Tagen im Test.`);
    }
    if (stand === alt.stand && probe === alt.probe) return antwort({ ok: true });
    await db.batch([
      db.prepare('INSERT INTO funktion (id, stand, probe, seit) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET stand = ?2, probe = ?3, seit = ?4').bind(F.id, stand, probe, stand === alt.stand ? seit : jetzt),
      buche(db, jetzt, f.wer, `${F.name}: ${stand !== alt.stand ? `${HEISST[alt.stand]} → ${HEISST[stand]}` : probe === 'alle' ? 'auf der Testseite für alle' : 'auf der Testseite nur für einzelne Konten'}`),
    ]);
    return antwort({ ok: true });
  }
  if (!falko) return nein(403, 'Das darf nur Falko.');
  if (q.tu === 'liste') return LISTE.tu(db, q, jetzt, env);
  if (q.tu === 'briefe') {
    if (!BRIEFE.da(env)) return nein(400, 'Der Schlüssel von Brevo fehlt noch.');
    if (q.probe) {
      const { antwort: imp, ab } = await BRIEFE.stand(env, db, jetzt),
        an = adresse(q.an || imp);
      if (!['eintrag', 'link'].includes(q.probe) || !an) return nein(400, an ? 'falsche Form' : 'Diese E-Mail-Adresse stimmt nicht.');
      const [, grund] = await BRIEFE.schick(env, db, [{ art: q.probe, mail: an, ab }], jetzt);
      return grund ? nein(502, grund) : antwort({ ok: true });
    }
    if (!ganz(q.bis, 0, 500) || !ganz(q.ab, Date.UTC(2026, 11, 1), jetzt + 365 * TAG)) return nein(400, 'falsche Form');
    const wann = new Date(q.ab).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    await db.batch([setze(db, 'brief-bis', String(q.bis)), setze(db, 'brief-ab', String(q.ab)), buche(db, jetzt, 'falko', q.bis ? `Einladungen gehen von selbst hinaus, bis ${q.bis} Leute, ab ${wann} Uhr` : 'Einladungen gehen nur noch auf Klick hinaus')]);
    return antwort({ ok: true, n: await BRIEFE.dran(env, db, jetzt) });
  }
  if (q.tu === 'recht') {
    const F = FUNKTIONEN.da(q.funktion),
      bis = q.bis == null ? null : ganz(q.bis, jetzt, jetzt + 3660 * TAG) ? q.bis : 0;
    if (!F || bis === 0 || typeof q.konto !== 'string') return nein(400, 'falsche Form');
    const alle = q.konto === 'tester',
      wo = alle ? 'k.test = 1' : 'k.id = ?1',
      vorn = alle ? [] : [q.konto];
    const r = await (q.an
      ? db.prepare(`INSERT INTO recht (konto, funktion, woher, seit, bis) SELECT k.id, ?${vorn.length + 1}, 'geschenkt', ?${vorn.length + 2}, ?${vorn.length + 3} FROM konto k WHERE ${wo} ON CONFLICT (konto, funktion) DO UPDATE SET bis = excluded.bis`).bind(...vorn, F.id, jetzt, bis)
      : db.prepare(`DELETE FROM recht WHERE funktion = ?${vorn.length + 1} AND konto IN (SELECT k.id FROM konto k WHERE ${wo})`).bind(...vorn, F.id)
    ).run();
    if (!r.meta.changes && !alle) return nein(404, 'Dieses Konto gibt es nicht.');
    await buche(db, jetzt, 'falko', `${F.name}: ${alle ? 'allen Testern' : 'einem Konto'} ${q.an ? 'gegeben' : 'genommen'}`).run();
    return antwort({ ok: true, n: r.meta.changes });
  }
  if (q.tu === 'konto') {
    const k = await db.prepare('SELECT id FROM konto WHERE id = ?1').bind(String(q.id || '')).first();
    if (!k) return nein(404, 'Dieses Konto gibt es nicht.');
    if (q.was === 'weg') {
      await loesche(db, k.id);
      await buche(db, jetzt, 'falko', 'Ein Konto gelöscht').run();
      return antwort({ ok: true });
    }
    if (q.was !== 'passwort') return nein(400, 'falsche Form');
    const code = zufall(16).toUpperCase();
    await db.batch([db.prepare("DELETE FROM einmal WHERE konto = ?1 AND art = 'passwort'").bind(k.id), db.prepare("INSERT INTO einmal (hash, art, konto, bis) VALUES (?1, 'passwort', ?2, ?3)").bind(await sha('einmal ' + code), k.id, jetzt + 7 * TAG)]);
    return antwort({ ok: true, code });
  }
  if (q.tu === 'einstellung') {
    const n = {};
    if (q.offen !== undefined) n.offen = ['ja', 'liste', 'nein'].includes(q.offen) ? q.offen : null;
    if (q.freigabe !== undefined) n.freigabe = ['falko', 'claude'].includes(q.freigabe) ? q.freigabe : null;
    if (!Object.keys(n).length || Object.values(n).includes(null)) return nein(400, 'falsche Form');
    if (['ja', 'liste'].includes(n.offen) && !(await einst(db, 'impressum'))) return nein(400, 'Erst das Impressum, dann die öffentliche Seite.');
    const WORT = { 'offen ja': 'Öffentliche Seite geöffnet', 'offen liste': 'Landingpage mit Anmeldung geöffnet, der Planer bleibt zu', 'offen nein': 'Öffentliche Seite geschlossen', 'freigabe falko': 'Freigeben darf nur Falko', 'freigabe claude': 'Freigeben darf auch Claude' };
    await db.batch(Object.entries(n).flatMap(([a, b]) => [setze(db, a, b), buche(db, jetzt, 'falko', WORT[`${a} ${b}`])]));
    return antwort({ ok: true });
  }
  return nein(400, 'falsche Form');
}

// name and address of who runs the sites: Falko writes them into the evaluation of the test (dienst.js), the public site shows the same
export const merkeImpressum = (env, text) => mitTabellen(new Request('https://hier/'), env.KONTEN, SCHEMA, async () => (await setze(env.KONTEN, 'impressum', text).run(), antwort({ ok: true })));

// ---------------- the whole ----------------
// what this visitor has, asked by every page (never an error: without an answer the planner works as it does without a service)
async function ich(req, env, jetzt, url) {
  const db = env.KONTEN,
    seite = env.SEITE === 'offen' ? 'offen' : 'test',
    k = await wer(req, db, jetzt, url),
    zusatz = k ? await rechte(db, k.id, jetzt) : [];
  // once a day what has run out is thrown away: log-ins, links, counters, and accounts nobody has used for two years
  const tag = String(Math.floor(jetzt / TAG));
  if ((await einst(db, 'geputzt')) !== tag) {
    await db.batch([setze(db, 'geputzt', tag), ...['sitzung', 'einmal', 'zaehler'].map(t => db.prepare(`DELETE FROM ${t} WHERE bis > 0 AND bis < ?1`).bind(jetzt)), ...(vorbei(jetzt) ? [db.prepare('DELETE FROM liste')] : [])]);
    for (const a of (await db.prepare('SELECT id FROM konto WHERE zuletzt < ?1 LIMIT 20').bind(jetzt - RUHE * TAG).all()).results) await loesche(db, a.id);
  }
  // (which version runs on the public site, and where: the administration stands on the other one. Its own address stays, once it has been seen there: tor.js)
  if (seite === 'offen' && env.FASSUNG && (await einst(db, 'fassung-offen')) !== env.FASSUNG) {
    const bleibt = !!env.ADRESSE && (await einst(db, 'adresse-offen')) === env.ADRESSE;
    await db.batch([setze(db, 'fassung-offen', env.FASSUNG), ...(bleibt ? [] : [setze(db, 'adresse-offen', url.origin)])]);
  }
  return antwort({ seite, an: FUNKTIONEN.an({ seite, schalter: await schalter(db), rechte: zusatz }), konto: k ? { mail: k.mail, seit: k.seit, test: !!k.test, zusatz } : null });
}
export async function konten(req, env, jetzt = Date.now(), darf = null) {
  const url = new URL(req.url),
    [was, zwei, ...mehr] = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '').split('/'), // prettier-ignore
    woher = req.headers.get('origin');
  if (+req.headers.get('content-length') > 2 * GRENZEN.garten) return nein(413, 'Dieser Garten ist zu groß für das Konto.');
  // (only our own pages may write)
  if (req.method !== 'GET' && woher && woher !== url.origin) return nein(403, 'von einer fremden Seite');
  if (mehr.length) return nein(404, 'Das gibt es hier nicht.');
  return mitTabellen(req, env.KONTEN, SCHEMA, async r => {
    if (was === 'ich' && r.method === 'GET') return ich(r, env, jetzt, url);
    if (was === 'konto' && r.method === 'POST') return konto(zwei, r, env, jetzt, url);
    if (was === 'garten') return garten(r, env, jetzt, url, zwei);
    if (was === 'verwaltung') return verwaltung(r, env, jetzt, darf);
    if (was === 'platz' && r.method === 'GET') {
      // the next second nobody has taken yet; who would have to wait longer than six asks the other service at once (karte/suche.js)
      const z = await env.KONTEN.prepare("INSERT INTO zaehler (name, wert) VALUES ('suche', ?1) ON CONFLICT (name) DO UPDATE SET wert = MAX(wert + ?2, ?1) RETURNING wert").bind(jetzt, GRENZEN.schritt).first();
      return antwort({ warte: Math.max(0, z.wert - jetzt) });
    }
    return nein(404, 'Das gibt es hier nicht.');
  });
}
