// The list of those who want to test (docs/planer/landingpage.md): the landing page puts an e-mail address on it, Falko reads it in the evaluation and invites – with a click, by itself up to as
// many as he has set (briefe.js), or from his own mail program.
// It lies in the database of the accounts, in a table of its own: nobody but him reads it, not Claude either; nothing about the caller is kept, no address on the net (IP), no name of a browser;
// and on the day after the test it is emptied. Nobody is put on it unless the public site stands at „liste“ (tor.js): the landing page alone.
import { ENDE } from '../../erprobung/dienst/schema.js';
import { FRAGEN } from '../../erprobung/startseite/fragen.js';
import { adresse } from '../schluessel.js';
import { AUF_EINMAL, BEGINN, BRIEFE } from './briefe.js';
import { TAG, antwort, lies, mitTabellen, nein, sha, zufall } from './kleines.js';
import { SCHEMA } from './schema.js';
export const JE_TAG = 300; // new ones a day, at most
export const vorbei = jetzt => jetzt >= Date.parse(ENDE) + TAG;
const wort = (w, n) => (typeof w === 'string' ? w.replace(/\s+/g, ' ').trim().slice(0, n) : '');

// POST /api/dabei { mail, von } → { ok, token } and brief: true where a mail goes out · POST /api/dabei/mehr { token, garten, geraet, vor } → { ok } · otherwise { ok: false, grund: 'zu' | 'mail' | 'voll' }
export async function dabei(req, env, jetzt = Date.now()) {
  const url = new URL(req.url),
    was = url.pathname.replace(/^\/api\/dabei\/?/, ''),
    woher = req.headers.get('origin');
  if (req.method !== 'POST' || (was && was !== 'mehr')) return nein(404, 'Das gibt es hier nicht.');
  if (woher && woher !== url.origin) return nein(403, 'von einer fremden Seite');
  return mitTabellen(req, env.KONTEN, SCHEMA, async r => {
    const db = env.KONTEN,
      offen = await db.prepare("SELECT wert FROM einstellung WHERE name = 'offen'").first();
    if (vorbei(jetzt) || !offen || offen.wert !== 'liste') return nein(403, 'zu');
    const q = await lies(r, 2000);
    if (was) {
      if (!/^[0-9a-f]{32}$/.test(wort(q.token, 33))) return nein(400, 'falsche Form');
      const wahl = k => (FRAGEN[k].some(([id]) => id === q[k]) ? q[k] : '');
      // (the key opens one line, once; a key that opens none is not told so)
      await db
        .prepare("UPDATE liste SET garten = ?2, geraet = ?3, vor = ?4, hash = '' WHERE hash = ?1")
        .bind(await sha(q.token), wahl('garten'), wahl('geraet'), wort(q.vor, 200))
        .run();
      return antwort({ ok: true });
    }
    const mail = adresse(q.mail),
      von = wort(q.von, 21),
      token = zufall(16);
    if (!mail) return nein(400, 'mail');
    // (who is on the list already hears the same as everybody, and gets a key that opens nothing)
    if (!(await db.prepare('SELECT 1 AS da FROM liste WHERE mail = ?1').bind(mail).first())) {
      const { wert } = await db.prepare('INSERT INTO zaehler (name, wert, bis) VALUES (?1, 1, ?2) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind('liste-' + Math.floor(jetzt / TAG), jetzt + 2 * TAG).first(); // prettier-ignore
      if (wert > JE_TAG) return nein(429, 'voll');
      await db.prepare('INSERT OR IGNORE INTO liste (id, mail, seit, von, hash) VALUES (?1, ?2, ?3, ?4, ?5)').bind(zufall(8), mail, jetzt, /^[a-z0-9-]{1,20}$/.test(von) ? von : '', await sha(token)).run(); // prettier-ignore
    }
    // (after the answer)
    if (BRIEFE.da(env)) await (env.spaeter || (p => p))(begruesse(env, db, mail, jetzt));
    return antwort({ ok: true, token, ...(BRIEFE.da(env) ? { brief: true } : {}) });
  });
}

// A mail to who has just signed up: his link, if there is room, otherwise that he is on the list and when it begins. Who was on it already gets one all the same – perhaps the first one never
// reached him, and so the page tells nobody who is on the list – but no address gets more than one in a day this way
async function begruesse(env, db, mail, jetzt) {
  try {
    const name = `post-${(await sha(mail)).slice(0, 24)}-${Math.floor(jetzt / TAG)}`,
      { wert } = await db.prepare('INSERT INTO zaehler (name, wert, bis) VALUES (?1, 1, ?2) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name, jetzt + 2 * TAG).first(); // prettier-ignore
    await BRIEFE.dran(env, db, jetzt);
    const l = await db.prepare('SELECT id, geladen FROM liste WHERE mail = ?1').bind(mail).first();
    if (!l || wert > 1 || l.geladen === jetzt) return; // (… or his link has just gone out)
    if (l.geladen) return void (await BRIEFE.lade(env, db, [l.id], jetzt));
    const ab = await db.prepare("SELECT wert FROM einstellung WHERE name = 'brief-ab'").first();
    await BRIEFE.schick(env, db, [{ art: 'eintrag', mail, ab: ab ? +ab.wert : BEGINN }], jetzt);
  } catch (e) {
    // (he is on the list all the same)
  }
}

// for the administration (konten.js), where it has been asked already whether it is Falko
export const LISTE = {
  zahl: async db => (await db.prepare('SELECT COUNT(*) AS n FROM liste').first()).n,
  alle: async db =>
    (await db.prepare('SELECT id, mail, seit, von, garten, geraet, vor, geladen FROM liste ORDER BY seit, rowid').all())
      .results,
  // { id: one or several, was: 'geladen' | 'nicht' | 'weg' | 'schick' (his link goes out to him, once more to whom has it already) }
  async tu(db, { id, was }, jetzt, env = {}) {
    const L = []
        .concat(id ?? [])
        .filter(i => typeof i === 'string' && /^[0-9a-f]{16}$/.test(i))
        .slice(0, 60),
      satz = {
        geladen: ['UPDATE liste SET geladen = ?2 WHERE id = ?1', jetzt],
        nicht: ['UPDATE liste SET geladen = ?2 WHERE id = ?1', 0],
        weg: ['DELETE FROM liste WHERE id = ?1'],
      }[was];
    if (L.length && was === 'schick') {
      const [n, grund] = await BRIEFE.lade(env, db, L.slice(0, AUF_EINMAL), jetzt);
      return grund
        ? nein(502, (n ? `${n} gingen hinaus, der Rest nicht. ` : '') + grund)
        : n
          ? antwort({ ok: true, n })
          : nein(404, 'Diese Anmeldung gibt es nicht.');
    }
    if (!L.length || !satz) return nein(400, 'falsche Form');
    const R = await db.batch(L.map(i => db.prepare(satz[0]).bind(i, ...satz.slice(1))));
    return R.some(r => r.meta.changes) ? antwort({ ok: true }) : nein(404, 'Diese Anmeldung gibt es nicht.');
  },
};
