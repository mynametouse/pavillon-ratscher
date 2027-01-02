// The mails to those who want to test (docs/planer/landingpage.md „Die E-Mails“). They go out through Brevo GmbH, Berlin, on behalf of Falko, with the key env.BREVO_API_KEY, a secret both websites
// have (tools/erprobung/cloudflare.sh). Without it nothing here does anything: then he writes from his own mail program, as before. Nobody but he and Brevo sees an address, Claude neither.
//   BRIEFE.da(env)                            is there a key
//   BRIEFE.schick(env, db, L, jetzt)          → [those of L that did not go out, why]        L: [{ art: 'eintrag' | 'link' (../briefe_text.js), mail, von, ab }]
//   BRIEFE.lade(env, db, ids, jetzt)          lines of the list: each gets his link, and the day is remembered (once more, if he has it already) → [how many, why not all]
//   BRIEFE.dran(env, db, jetzt)               whoever waits gets it by himself, as many as Falko has set and from the day on he has set → how many
//   BRIEFE.stand(env, db, jetzt)              what the administration shows of it
// Kept in „einstellung“: brief-bis how many are invited by themselves, 0 none · brief-ab from when on (ms) · brief-grund why the last one did not go out · brief-zuletzt when the public site has
// last looked whose turn it is (tor.js). A question may ask the database fifty times at most: whatever is done to several is one question.
import { ABSENDER, NAME, brief } from '../briefe_text.js';
import { TAG } from './kleines.js';
const AN = 'https://api.brevo.com/v3/smtp/email';
export const JE_TAG = 280, // (Brevo gives 300 a day away)
  AUF_EINMAL = 20,
  BEGINN = Date.UTC(2027, 0, 4, 7); // Monday, 4 January, 8 o'clock: the trial run
const einst = async (db, ...N) =>
    Object.fromEntries(
      (
        await db
          .prepare(`SELECT name, wert FROM einstellung WHERE name IN (${N.map((_, i) => '?' + (i + 1))})`)
          .bind(...N)
          .all()
      ).results.map(z => [z.name, z.wert])
    ),
  setze = (db, name, wert) =>
    db
      .prepare('INSERT INTO einstellung (name, wert) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET wert = ?2')
      .bind(name, String(wert))
      .run(),
  // (answers go where the imprint says he can be reached)
  anschrift = imp => (/[^\s<>(),;:]+@[^\s<>(),;:]+\.[a-zäöü]{2,}/i.exec(imp || '') || [''])[0],
  plaetze = L => L.map((_, i) => '?' + (i + 2)),
  geladen = (db, L, t, wo = '') =>
    db
      .prepare(`UPDATE liste SET geladen = ?1 WHERE id IN (${plaetze(L)})${wo} RETURNING id`)
      .bind(t, ...L.map(l => l.id))
      .all();
// what Brevo answers, in words Falko can do something with (and without the address it was about)
function grundVon(status, e, mail) {
  const t = [e.code, e.message].filter(Boolean).join(': ').split(mail).join('…');
  if (/\bIP\b/.test(t))
    return 'Brevo lässt den Server der Website noch nicht herein. In Brevo unter „Sicherheit“, „Autorisierte IPs“ das Blockieren für API-Schlüssel ausschalten.';
  if (/activat|permission_denied/i.test(t))
    return 'Brevo hat den Versand für dieses Konto noch nicht freigeschaltet. Das geht in Brevo oben über das Fragezeichen, „Support und Tickets“, und dauert einen bis zwei Werktage.';
  if (status === 401) return 'Brevo nimmt den Schlüssel nicht an. Er muss mit xkeysib- anfangen.';
  if (/sender/i.test(t))
    return `Brevo kennt den Absender ${ABSENDER} noch nicht. In Brevo unter „Absender, Domains, IPs“ muss die Domain als authentifiziert dastehen.`;
  return `Brevo sagt: ${status} ${t}`.slice(0, 240);
}
export const BRIEFE = {
  da: env => !!(env.BREVO_API_KEY && ABSENDER),
  async schick(env, db, L, jetzt = Date.now()) {
    if (!BRIEFE.da(env)) return [L, 'Der Schlüssel von Brevo fehlt noch.'];
    if (!L.length) return [L, ''];
    const { wert } = await db.prepare('INSERT INTO zaehler (name, wert, bis) VALUES (?1, ?2, ?3) ON CONFLICT (name) DO UPDATE SET wert = wert + ?2 RETURNING wert').bind('brief-' + Math.floor(jetzt / TAG), L.length, jetzt + 2 * TAG).first(), // prettier-ignore
      darf = L.slice(0, Math.max(0, L.length - Math.max(0, wert - JE_TAG))),
      zurueck = anschrift((await einst(db, 'impressum')).impressum);
    let grund =
      darf.length < L.length ? 'Für heute sind alle kostenlosen E-Mails verschickt. Morgen geht es weiter.' : '';
    const einer = async l => {
      const B = brief(l.art, { ab: l.ab > jetzt ? l.ab : 0, von: /^[a-z0-9-]{1,20}$/.test(l.von || '') ? l.von : '' });
      try {
        const r = await (env.briefkasten || fetch)(AN, {
          method: 'POST',
          headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
          // (contactPixelTrackingConsent: who opens it is not to be noted down, where the account can do that)
          body: JSON.stringify({ sender: { name: 'Falko von ' + NAME, email: ABSENDER }, ...(zurueck ? { replyTo: { email: zurueck } } : {}), to: [{ email: l.mail, contactPixelTrackingConsent: false }], subject: B.betreff, htmlContent: B.html, textContent: B.text, tags: [l.art] }), // prettier-ignore
          signal: AbortSignal.timeout(9000),
        });
        if (r.status === 201 || r.status === 202) return true;
        grund = grundVon(r.status, await r.json().catch(() => ({})), l.mail);
      } catch (e) {
        grund = 'Brevo antwortet gerade nicht.';
      }
      return false;
    };
    // (the first one alone: if that does not work, the others need not be tried)
    const ging = [darf.length ? await einer(darf[0]) : false];
    if (ging[0]) ging.push(...(await Promise.all(darf.slice(1).map(einer))));
    if (grund) await setze(db, 'brief-grund', jetzt + ' ' + grund);
    else await db.prepare("DELETE FROM einstellung WHERE name = 'brief-grund'").run();
    return [L.filter((l, i) => !ging[i]), grund];
  },
  async lade(env, db, ids, jetzt = Date.now()) {
    const L = ids.length
        ? (
            await db
              .prepare(
                `SELECT id, mail, von, geladen FROM liste WHERE id IN (${ids.map((_, i) => '?' + (i + 1))}) ORDER BY seit, rowid`
              )
              .bind(...ids)
              .all()
          ).results
        : [],
      neu = L.filter(l => !l.geladen),
      // (the day first: two who ask at the same moment must not write to him twice)
      mein = new Set(neu.length ? (await geladen(db, neu, jetzt, ' AND geladen = 0')).results.map(r => r.id) : []),
      dran = L.filter(l => l.geladen || mein.has(l.id)),
      [offen, grund] = await BRIEFE.schick(
        env,
        db,
        dran.map(l => ({ ...l, art: 'link' })),
        jetzt
      ),
      nicht = new Set(offen.map(l => l.id)),
      doch = dran.filter(l => !l.geladen && nicht.has(l.id)),
      nochmal = dran.filter(l => l.geladen && !nicht.has(l.id));
    if (doch.length) await geladen(db, doch, 0);
    if (nochmal.length) await geladen(db, nochmal, jetzt);
    return [dran.length - offen.length, grund];
  },
  async dran(env, db, jetzt = Date.now()) {
    if (!BRIEFE.da(env)) return 0;
    const E = await einst(db, 'brief-bis', 'brief-ab'),
      bis = +E['brief-bis'] || 0;
    if (!bis || jetzt < (+E['brief-ab'] || 0)) return 0;
    const frei = bis - (await db.prepare('SELECT COUNT(*) AS n FROM liste WHERE geladen > 0').first()).n;
    if (frei <= 0) return 0;
    const W = (
      await db
        .prepare('SELECT id FROM liste WHERE geladen = 0 ORDER BY seit, rowid LIMIT ?1')
        .bind(Math.min(frei, AUF_EINMAL))
        .all()
    ).results;
    return W.length ? (await BRIEFE.lade(env, db, W.map(l => l.id), jetzt))[0] : 0; // prettier-ignore
  },
  async stand(env, db, jetzt = Date.now()) {
    const E = await einst(db, 'brief-bis', 'brief-ab', 'brief-grund', 'impressum'),
      g = /^(\d+) (.*)$/s.exec(E['brief-grund'] || '');
    return {
      da: BRIEFE.da(env),
      absender: ABSENDER,
      antwort: anschrift(E.impressum),
      bis: +E['brief-bis'] || 0,
      ab: +E['brief-ab'] || BEGINN,
      heute:
        (
          (await db
            .prepare('SELECT wert FROM zaehler WHERE name = ?1')
            .bind('brief-' + Math.floor(jetzt / TAG))
            .first()) || {}
        ).wert || 0,
      grund: g ? { t: +g[1], was: g[2] } : null,
    };
  },
  merke: setze,
};
