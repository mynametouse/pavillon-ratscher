// The little service behind the product test (docs/planer/erprobung.md): takes what a tester's browser sends and hands it to the evaluation. Runs on Cloudflare (functions/api/[[weg]].js)
// and, word for word the same, in the tests (tools/erprobung/server.mjs).
//   POST   /api/post        { id, von, L: [{ nr, art, t, d }] }      → { ok, n }          what is sent twice is kept once
//   DELETE /api/ich         { id }                                   → { ok, weg }        a tester deletes everything of his own; the random number is the key to it
//   GET    /api/platz                                                → { warte }          ms until this visitor may ask the address search (all of them together: once a second)
//   GET    /api/lebt                                                 → { ok, db }
//   GET    /api/neues       ?id=<random number>                      → { L: [{ titel, notiz }] }    what became of this tester's own messages
//   GET    /api/stand                                                → { frei: 'nein' | 'ja' | 'aus', eingerichtet }     may people take part?
// For Falko (logged in with his password: he sets it himself when he opens the evaluation for the first time) and for Claude (signature, zugang.js):
//   GET    /api/auswertung  ?ab=<rowid>                              → { leute?, post, weiter, themen?, einstellung? }       Claude gets no mail addresses
//   GET    /api/bild        ?id=…&nr=…                               → { daten }
//   POST   /api/thema       { id?, titel, was, art, schwere, stand, notiz, dazu: [[id, nr] …] }     → { ok, id }
// For Falko alone:
//   POST   /api/passwort { neu, lang } (free as long as there is none)      POST /api/anmelden { wort, lang }     → { marke }, from then on authorization: Bearer <marke>
//   POST   /api/einstellung { auto: 'aus' | 'fehler' | 'klein', frei: 'nein' | 'ja' | 'aus', impressum: 'line\nline …' }      POST /api/weg { id } or { alles: true }
// What is to be improved is Falko's word: Claude may begin with a subject only when it stands at „verbessern“ or when the setting `auto` covers it, and the service itself sees to that.
// Kept: nothing about the caller. The address (IP) is not read, the browser's name comes only from the page itself, after consent.
import { claude } from './zugang.js';
import { ENDE, SCHEMA } from './schema.js';
const ARTEN = new Set(['start', 'seite', 'schritt', 'aufgabe', 'meldung', 'fehler', 'schluss', 'tempo', 'weg']);
export const GRENZEN = {
  koerper: 420e3, // one request (characters): a picture of up to 300 kB and some text
  eintrag: 12e3,
  bild: 340e3,
  stapel: 60, // entries in one request
  jePerson: 1500, // entries altogether
  bilderJeTag: 200, // (the free database holds 500 MB)
  jeTag: 40e3,
  neueJeTag: 600,
  falsch: 40, // wrong passwords in an hour, from everybody together
  schritt: 1100, // ms between two questions to the address search
  seite: 400, // rows the evaluation gets at once
};
const TAG = 864e5,
  VORBEI = Date.parse(ENDE + 'T22:00:00Z'); // (midnight in Germany)
const antwort = (d, status = 200, kopf = {}) =>
  new Response(JSON.stringify(d), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...kopf },
  });
const nein = (status, grund) => antwort({ ok: false, grund }, status);
const istId = s => typeof s === 'string' && /^[a-z0-9]{16,32}$/.test(s);
const ganz = (z, von, bis) => Number.isSafeInteger(z) && z >= von && z <= bis;

// one entry as it may go into the database, or null
export function sauber(e, jetzt) {
  if (!e || typeof e !== 'object' || !ganz(e.nr, 1, 1e6) || !ARTEN.has(e.art)) return null;
  const d = e.d && typeof e.d === 'object' && !Array.isArray(e.d) ? { ...e.d } : {};
  let bild = null;
  if (typeof d.bild === 'string') {
    if (/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.bild) && d.bild.length <= GRENZEN.bild) bild = d.bild;
    d.bild = !!bild;
  }
  const daten = JSON.stringify(d);
  if (daten.length > GRENZEN.eintrag) return null;
  // (a clock that is wrong by more than a day is not believed)
  const t = ganz(e.t, jetzt - 40 * TAG, jetzt + TAG) ? e.t : jetzt;
  return { nr: e.nr, art: e.art, t, daten, bild };
}

const bytes = s => new TextEncoder().encode(String(s)),
  hex = b => [...new Uint8Array(b)].map(z => z.toString(16).padStart(2, '0')).join(''),
  sha = async s => hex(await crypto.subtle.digest('SHA-256', bytes(s))),
  zufall = n => hex(crypto.getRandomValues(new Uint8Array(n)));
// (10 000 rounds: what the free plan's ten milliseconds allow; guessing is held back by the counter below)
async function koche(wort, salz) {
  const k = await crypto.subtle.importKey('raw', bytes(wort), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salz), iterations: 10000 }, k, 256));
}
const lies = async (db, name) => ((await db.prepare('SELECT wert FROM einstellung WHERE name = ?1').bind(name).first()) || {}).wert ?? null,
  setze = (db, name, wert) => db.prepare('INSERT INTO einstellung (name, wert) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET wert = ?2').bind(name, wert).run();
async function marke(db, jetzt, lang) {
  const m = zufall(24);
  await db.batch([db.prepare('DELETE FROM marke WHERE bis < ?1').bind(jetzt), db.prepare('INSERT INTO marke (hash, bis) VALUES (?1, ?2)').bind(await sha(m), jetzt + (lang ? 60 : 0.5) * TAG)]);
  return antwort({ ok: true, marke: m });
}
// a counter goes up by n and says what it is now
const zaehle = async (db, name, n = 1) =>
  (await db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET wert = wert + ?2 RETURNING wert').bind(name, n).first()).wert;

// who asks for the evaluation: { wer: 'falko' | 'konto-1' … } or an answer that says no
async function darf(req, env, jetzt, koerper) {
  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Claude ')) {
    const k = await claude(req, env, jetzt, koerper);
    return k ? { wer: k } : nein(401, 'Die Unterschrift stimmt nicht.');
  }
  const m = /^Bearer ([0-9a-f]{48})$/.exec(auth),
    da = m && (await env.DB.prepare('SELECT bis FROM marke WHERE hash = ?1').bind(await sha(m[1])).first());
  return da && da.bis > jetzt ? { wer: 'falko' } : nein(401, 'Bitte melde dich an.');
}
// the password: set once by whoever opens the evaluation first (before the test begins), changed only by who is logged in
async function tuer(was, q, env, jetzt, drin) {
  const db = env.DB, da = await lies(db, 'passwort');
  if (was === 'POST passwort') {
    if (da && !drin) return nein(403, 'Es gibt schon ein Passwort.');
    if (typeof q.neu !== 'string' || q.neu.trim().length < 10 || q.neu.length > 200) return nein(400, 'Das Passwort braucht mindestens 10 Zeichen.');
    const salz = zufall(12);
    await setze(db, 'passwort', salz + '$' + (await koche(q.neu.trim(), salz)));
    await db.prepare('DELETE FROM marke').run();
    return marke(db, jetzt, q.lang === true);
  }
  if (!da) return nein(409, 'Es gibt noch kein Passwort.');
  const name = 'falsch-' + Math.floor(jetzt / 36e5),
    schon = await db.prepare('SELECT wert FROM zaehler WHERE name = ?1').bind(name).first();
  if (schon && schon.wert >= GRENZEN.falsch) return nein(429, 'Zu viele falsche Versuche. In einer Stunde geht es wieder.');
  const [salz, soll] = da.split('$'), ist = await koche(String(q.wort || '').trim(), salz);
  let u = ist.length ^ soll.length;
  for (let i = 0; i < soll.length; i++) u |= ist.charCodeAt(i) ^ soll.charCodeAt(i);
  if (u === 0) return marke(db, jetzt, q.lang === true);
  await zaehle(db, name);
  return nein(401, 'Das Passwort stimmt nicht.');
}

async function nimm(req, env, jetzt) {
  const roh = await req.text();
  if (roh.length > GRENZEN.koerper) return nein(413, 'zu groß');
  let q;
  try {
    q = JSON.parse(roh);
  } catch (e) {
    return nein(400, 'unlesbar');
  }
  if (!q || !istId(q.id) || !Array.isArray(q.L) || !q.L.length || q.L.length > GRENZEN.stapel) return nein(400, 'falsche Form');
  const von = typeof q.von === 'string' && /^[a-z0-9-]{1,20}$/.test(q.von) ? q.von : 'offen',
    L = q.L.map(e => sauber(e, jetzt)).filter(Boolean),
    db = env.DB,
    da = await db.prepare('SELECT n FROM leute WHERE id = ?1').bind(q.id).first(),
    tag = Math.floor(jetzt / TAG);
  // (it is over: whoever has begun may still send his last answers, nobody new comes in – the browser then stops asking, post.js)
  if (!da && (await lies(db, 'frei')) === 'aus') return nein(410, 'Der Test ist vorbei.');
  if (da && da.n + L.length > GRENZEN.jePerson) return nein(429, 'voll');
  if (!da && (await zaehle(db, 'neu-' + tag)) > GRENZEN.neueJeTag) return nein(429, 'heute kommt niemand mehr dazu');
  if ((await zaehle(db, 'post-' + tag, L.length)) > GRENZEN.jeTag) return nein(429, 'für heute voll');
  const S = [
    db.prepare('INSERT INTO leute (id, von, seit, zuletzt, n) VALUES (?1, ?2, ?3, ?3, ?4) ON CONFLICT (id) DO UPDATE SET zuletzt = ?3, n = n + ?4').bind(q.id, von, jetzt, L.length),
  ];
  let bilder = L.filter(e => e.bild).length;
  if (bilder && (await zaehle(db, 'bild-' + tag, bilder)) > GRENZEN.bilderJeTag) bilder = 0; // (too many today: the words are kept, the picture is not)
  for (const e of L) {
    if (e.bild && !bilder) Object.assign(e, { bild: null, daten: e.daten.replace('"bild":true', '"bild":false') });
    S.push(db.prepare('INSERT OR IGNORE INTO post (id, nr, art, t, da, daten) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(q.id, e.nr, e.art, e.t, jetzt, e.daten));
    if (e.bild) S.push(db.prepare('INSERT OR IGNORE INTO bild (id, nr, da, daten) VALUES (?1, ?2, ?3, ?4)').bind(q.id, e.nr, jetzt, e.bild));
  }
  await db.batch(S);
  return antwort({ ok: true, n: L.length });
}

const loesche = async (db, id) => {
  const R = await db.batch(['post', 'bild', 'leute', 'thema_post'].map(t => (id ? db.prepare(`DELETE FROM ${t} WHERE id = ?1`).bind(id) : db.prepare(`DELETE FROM ${t}`))));
  return R[0].meta.changes;
};
// ---------------- subjects ----------------
export const STAND = ['neu', 'frage', 'verbessern', 'laeuft', 'fertig', 'nein'];
const ART = ['fehler', 'bedienung', 'wunsch'];
// may somebody who is not Falko bring a subject from one state to the next?
export const darfStand = (von, nach, art, schwere, auto) =>
  nach === von || nach === 'frage' || (nach === 'neu' && (von === null || von === 'frage')) || (nach === 'fertig' && von === 'laeuft') ||
  (nach === 'laeuft' && (von === 'verbessern' || (['neu', null].includes(von) && ((auto === 'fehler' && art === 'fehler') || (auto === 'klein' && (art === 'fehler' || (art === 'bedienung' && schwere <= 2)))))));
const wort = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : undefined);
async function thema(db, q, wer, jetzt) {
  const alt = q.id == null ? null : ganz(q.id, 1, 1e9) ? await db.prepare('SELECT * FROM thema WHERE id = ?1').bind(q.id).first() : null;
  if (q.id != null && !alt) return nein(404, 'Dieses Thema gibt es nicht.');
  const n = {
    titel: wort(q.titel, 90) || (alt && alt.titel), was: wort(q.was, 1200) ?? (alt ? alt.was : ''), notiz: wort(q.notiz, 600) ?? (alt ? alt.notiz : ''),
    art: ART.includes(q.art) ? q.art : alt ? alt.art : 'bedienung', schwere: ganz(q.schwere, 1, 3) ? q.schwere : alt ? alt.schwere : 2, stand: STAND.includes(q.stand) ? q.stand : alt ? alt.stand : 'neu',
  };
  if (!n.titel) return nein(400, 'Ein Thema braucht einen Titel.');
  if (wer !== 'falko') {
    const auto = (await lies(db, 'auto')) || 'aus';
    // (nobody makes a wish into a mistake, or something big into something small, to get round the setting)
    if (alt && ((n.art === 'fehler' && alt.art !== 'fehler') || (n.art === 'bedienung' && alt.art === 'wunsch') || (n.schwere < alt.schwere && alt.art !== 'fehler'))) return nein(403, 'Ob es ein Fehler ist und wie schwer, ändert hier nur Falko.');
    if (!darfStand(alt ? alt.stand : null, n.stand, alt ? alt.art : n.art, alt ? alt.schwere : n.schwere, auto)) return nein(403, `Von „${alt ? alt.stand : 'nichts'}“ nach „${n.stand}“ führt nur Falkos Klick.`);
  }
  const { id } = alt
    ? await db.prepare('UPDATE thema SET titel = ?2, was = ?3, art = ?4, schwere = ?5, stand = ?6, notiz = ?7, wer = ?8, zuletzt = ?9 WHERE id = ?1 RETURNING id').bind(alt.id, n.titel, n.was, n.art, n.schwere, n.stand, n.notiz, wer, jetzt).first()
    : await db.prepare('INSERT INTO thema (titel, was, art, schwere, stand, notiz, wer, seit, zuletzt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8) RETURNING id').bind(n.titel, n.was, n.art, n.schwere, n.stand, n.notiz, wer, jetzt).first();
  const D = (Array.isArray(q.dazu) ? q.dazu : []).filter(p => Array.isArray(p) && istId(p[0]) && ganz(p[1], 1, 1e6)).slice(0, 200);
  if (D.length) await db.batch(D.map(p => db.prepare('INSERT INTO thema_post (id, nr, thema) VALUES (?1, ?2, ?3) ON CONFLICT (id, nr) DO UPDATE SET thema = ?3').bind(p[0], p[1], id)));
  return antwort({ ok: true, id });
}

const koerper = async req => {
  try {
    return JSON.parse((await req.text()).slice(0, 40e3)) || {};
  } catch (e) {
    return {};
  }
};
// (an empty database: the tables are made, then the question is asked once more)
export async function dienst(req, env, jetzt = Date.now()) {
  // (umlauts take two bytes, hence twice as much as characters; more than that is not even read)
  if (+req.headers.get('content-length') > 2 * GRENZEN.koerper) return nein(413, 'zu groß');
  const noch = req.clone();
  try {
    return await antworte(req, env, jetzt);
  } catch (e) {
    if (!/no such table/.test(String((e && e.message) || e) + String((e && e.cause) || ''))) return nein(500, 'Der Dienst hat sich verschluckt.');
  }
  try {
    await env.DB.batch(SCHEMA.map(z => env.DB.prepare(z)));
    return await antworte(noch, env, jetzt);
  } catch (e) {
    return nein(500, 'Der Dienst hat sich verschluckt.');
  }
}
async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    weg = url.pathname.replace(/^\/api\//, '').replace(/\/$/, ''),
    was = req.method + ' ' + weg,
    db = env.DB;
  // the day everything is to be gone by has passed
  if (jetzt >= VORBEI && (await lies(db, 'geloescht')) !== 'ja') {
    await loesche(db, '');
    await db.batch(['thema', 'zaehler'].map(t => db.prepare(`DELETE FROM ${t}`)));
    await setze(db, 'frei', 'aus');
    await setze(db, 'geloescht', 'ja');
  }
  // (only our own pages may write: another site cannot send anything in a visitor's name)
  const woher = req.headers.get('origin');
  if (req.method !== 'GET' && woher && woher !== url.origin) return nein(403, 'von einer fremden Seite');
  {
    if (was === 'POST post') return await nimm(req, env, jetzt);
    if (was === 'DELETE ich') {
      const { id } = await koerper(req);
      return istId(id) ? antwort({ ok: true, weg: await loesche(db, id) }) : nein(400, 'falsche Form');
    }
    if (was === 'GET platz') {
      // the next second nobody has taken yet; who would have to wait longer than twenty asks the other service at once (karte/suche.js)
      const z = await db
        .prepare("INSERT INTO zaehler (name, wert) VALUES ('suche', ?1) ON CONFLICT (name) DO UPDATE SET wert = MAX(wert + ?2, ?1) RETURNING wert")
        .bind(jetzt, GRENZEN.schritt)
        .first();
      return antwort({ warte: Math.max(0, z.wert - jetzt) });
    }
    if (was === 'GET stand') return antwort({ frei: (await lies(db, 'frei')) || 'nein', eingerichtet: !!(await lies(db, 'passwort')) });
    if (was === 'GET lebt') {
      const r = await db.prepare('SELECT COUNT(*) AS n FROM leute').first();
      return antwort({ ok: true, db: r.n >= 0 });
    }
    if (was === 'GET neues') {
      const id = url.searchParams.get('id') || '';
      if (!istId(id)) return nein(400, 'falsche Form');
      const { results: L } = await db.prepare("SELECT DISTINCT t.id AS nr, t.titel, t.notiz FROM thema_post p JOIN thema t ON t.id = p.thema WHERE p.id = ?1 AND t.stand = 'fertig' AND t.notiz <> '' ORDER BY t.zuletzt DESC LIMIT 5").bind(id).all();
      return antwort({ L });
    }
    if (['GET auswertung', 'GET bild', 'POST weg', 'POST thema', 'POST einstellung', 'POST passwort', 'POST anmelden'].includes(was)) {
      const roh = req.method === 'POST' ? await req.text() : '';
      let q = {};
      if (roh)
        try {
          q = JSON.parse(roh.slice(0, 40e3)) || {};
        } catch (e) {
          return nein(400, 'unlesbar');
        }
      const f = await darf(req, env, jetzt, roh),
        drin = !(f instanceof Response);
      if (was === 'POST anmelden' || was === 'POST passwort') return await tuer(was, q, env, jetzt, drin && f.wer === 'falko');
      if (!drin) return f;
      if (was === 'POST thema') return await thema(db, q, f.wer, jetzt);
      if (req.method === 'POST' && f.wer !== 'falko') return nein(403, 'Das darf nur Falko.');
      if (was === 'POST einstellung') {
        const n = {};
        if (q.auto !== undefined) n.auto = ['aus', 'fehler', 'klein'].includes(q.auto) ? q.auto : null;
        if (q.impressum !== undefined) {
          // (three lines at least and a mail address: name, street, town – without them nobody is asked to agree to anything)
          const Z = String(q.impressum).split('\n').map(z => z.trim()).filter(Boolean).slice(0, 12);
          if (Z.length < 3 || !/[\w.+-]+@[\w-]+\.[\w.-]+/.test(Z.join(' ')) || Z.join('\n').length > 800) return nein(400, 'Ins Impressum gehören Name, Straße, Ort und eine E-Mail-Adresse, jede in eine eigene Zeile.');
          n.impressum = Z.join('\n');
        }
        if (q.frei !== undefined) {
          n.frei = ['nein', 'ja', 'aus'].includes(q.frei) ? q.frei : null;
          if (n.frei === 'ja' && !(n.impressum || (await lies(db, 'impressum')))) return nein(400, 'Erst das Impressum, dann der Test.');
        }
        if (!Object.keys(n).length || Object.values(n).includes(null)) return nein(400, 'falsche Form');
        for (const [k, v] of Object.entries(n)) await setze(db, k, v);
        return antwort({ ok: true });
      }
      if (was === 'GET bild') {
        const b = await db.prepare('SELECT daten FROM bild WHERE id = ?1 AND nr = ?2').bind(url.searchParams.get('id') || '', +url.searchParams.get('nr') || 0).first();
        return b ? antwort({ daten: b.daten }) : nein(404, 'Dieses Bild gibt es nicht.');
      }
      if (was === 'POST weg') {
        if (q.alles === true) await db.batch(['thema', 'zaehler'].map(t => db.prepare(`DELETE FROM ${t}`)));
        return istId(q.id) || q.alles === true ? antwort({ ok: true, weg: await loesche(db, q.alles === true ? '' : q.id) }) : nein(400, 'falsche Form');
      }
      const ab = Math.max(0, +url.searchParams.get('ab') || 0),
        { results: P } = await db.prepare('SELECT rowid AS z, id, nr, art, t, daten FROM post WHERE rowid > ?1 ORDER BY rowid LIMIT ?2').bind(ab, GRENZEN.seite).all(),
        r = { post: P, weiter: P.length === GRENZEN.seite ? P[P.length - 1].z : null };
      if (!ab) {
        const alle = async sql => (await db.prepare(sql).all()).results;
        r.leute = await alle('SELECT id, von, seit, zuletzt, n FROM leute ORDER BY seit');
        r.themen = await alle('SELECT * FROM thema ORDER BY id');
        r.zu = await alle('SELECT id, nr, thema FROM thema_post');
        r.einstellung = Object.fromEntries((await alle("SELECT name, wert FROM einstellung WHERE name <> 'passwort'")).map(e => [e.name, e.wert]));
      }
      // (a mail address is for Falko, to ask somebody back; his own address is nobody's business either)
      if (f.wer !== 'falko' && r.einstellung) delete r.einstellung.impressum;
      if (f.wer !== 'falko')
        for (const p of P)
          if (p.art === 'schluss')
            try {
              const d = JSON.parse(p.daten);
              if (d.mail) p.daten = JSON.stringify({ ...d, mail: undefined });
            } catch (e) {
              p.daten = '{}';
            }
      return antwort(r);
    }
    return nein(404, 'Das gibt es hier nicht.');
  }
}
