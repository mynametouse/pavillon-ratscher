// The picture search of „Ideen“ asks two houses with photographs of today: Pixabay (Falko, 1.1.2027, clicked: „Pixabay, kostenlos“) and Pexels (the same evening, 19:34: better pictures, more of
// them, of more kinds, and as simple for everybody who tests). The free collections (src/grund/ideen/id_suche.js) often have nothing but archives. Both want a key. They are Falko's and lie at
// Cloudflare (PIXABAY_API_KEY, PEXELS_API_KEY, tools/erprobung/cloudflare.sh), so the words go through here and no page knows them. A house without a key is not asked, one that does not answer
// is left out: the other one's pictures come alone.
// What they ask for. Pixabay (pixabay.com/api/docs): the same question not twice within a day (kept in the table suche meanwhile, without a word about who asked), the source named beside the
// pictures (id_quellen.js), and its addresses shown for the moment only, never built into a page: they live for a day. Pexels (pexels.com/api/documentation, read on 1 January 2027): a link to
// it that is easy to see, the photographer named, 200 questions an hour and 20,000 a month for everybody together, which it does not raise at present. So it is asked once for a search, in
// English where we know the word (en), remembered for a day like the other one, and left alone for a while after a no.
// Measured on 1 January 2027 with the first key of Pixabay: of questions one after another only the first was answered, eight seconds apart all of them. So it is asked again after a breath, and
// the browser asks one question at a time (id_suche.js).
//   GET /api/bildsuche?id=<the tester's random number>&q=<words>&sprache=de&seite=1      → { ok: true, L: [{ nr, klein, gross, b, h, worte, von, url, bei }], alle } or { ok: false, grund }
//        &en=<the same in English, for Pexels>        bei: 'pexels' where it is from there
//        alle: how many there are        grund: 'zu' no key here · 'wer' not a tester · 'wort' nothing to look for · 'heute' enough for today · 'alle' all of them together had enough ·
//        'weg' nobody answers, with what the first one said instead (dort: the number, grenze: how often one may ask, how often still, in how many seconds again)
import { TAG, antwort, nein } from '../../konto/dienst/kleines.js';
import { SCHEMA } from './schema.js';
export const SUCHT = { jeTag: 300, alleJeTag: 6000, je: 40, adr: 'https://pixabay.com/api/', pausen: [1600, 3200], merkt: TAG - 6e5,
  // (a few of its 200 stay free: our hour is not quite its hour. ruhe: after a no; frist: who has the other house's pictures does not wait longer for these)
  pexels: { adr: 'https://api.pexels.com/v1/search', jeStunde: 180, ruhe: 9e5, frist: 5000 } };
const HAUS = 'https://mynametouse.github.io', // (Falko's own garden and the planner on GitHub: dienst/nachbau.js)
  WER = 'Gartenplaner/1.0 (+https://mein-gartenplaner.pages.dev/hilfe)',
  plus = (db, name) => db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, 1) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name);
// (only its own addresses come back, whatever it answers)
const dort = (u, wo = 'pixabay.com') => {
  try {
    const a = new URL(u);
    return a.protocol === 'https:' && ('.' + a.hostname).endsWith('.' + wo) ? a.href : '';
  } catch (e) {
    return '';
  }
};
const text = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n),
  ganz = e => e.nr && e.klein && e.gross && e.url;
export const lies = j =>
  ((j && j.hits) || [])
    .map(h => ({
      nr: +h.id || 0,
      // (a page full of tiles at once is too much for pixabay.com/get/…, after some thirty it says 429. The small ones lie in its store as well, where that is no trouble: the size for a tile,
      // and the one its document names, should the other be gone one day)
      klein: dort(String(h.previewURL || '').replace(/_150(\.\w+)$/, '__340$1')),
      winzig: dort(h.previewURL),
      gross: dort(h.largeImageURL || h.webformatURL),
      b: +h.imageWidth || 0,
      h: +h.imageHeight || 0,
      worte: text(h.tags, 200),
      von: text(h.user, 60),
      url: dort(h.pageURL),
    }))
    .filter(ganz);
// (it has no keywords but a sentence about what is to be seen)
export const liesPexels = j =>
  ((j && j.photos) || [])
    .map(h => ({
      bei: 'pexels',
      nr: +h.id || 0,
      klein: dort(h.src && h.src.medium, 'pexels.com'),
      winzig: dort(h.src && h.src.tiny, 'pexels.com'),
      gross: dort(h.src && (h.src.large2x || h.src.large), 'pexels.com'),
      b: +h.width || 0,
      h: +h.height || 0,
      worte: text(h.alt, 200),
      von: text(h.photographer, 60),
      url: dort(h.url, 'pexels.com'),
    }))
    .filter(ganz);

// ---------------- the two houses: each answers { L, alle }, or { dort, grenze } where it does not ----------------
const hole = (env, adr, mehr, kopf) => (env.holen || fetch)(adr, { ...mehr, headers: { accept: 'application/json', 'user-agent': WER, ...kopf } }).catch(() => null);
async function pixabay(env, { wort, sprache, seite }) {
  const adr = SUCHT.adr + '?' + new URLSearchParams({ key: env.PIXABAY_API_KEY, q: wort, lang: sprache, image_type: 'photo', safesearch: 'true', per_page: String(SUCHT.je), page: String(seite) });
  let r;
  // (too many at once, or a hiccup: after a breath once more)
  for (let mal = 0; ; mal++) {
    r = await hole(env, adr);
    if ((r && r.status !== 429 && r.status < 500) || mal >= SUCHT.pausen.length) break;
    await (env.warte || (ms => new Promise(g => setTimeout(g, ms))))(SUCHT.pausen[mal]);
  }
  // (behind its last page it answers 400)
  if (r && r.status === 400 && seite > 1) return { L: [], alle: 0 };
  const j = r && r.ok ? await r.json().catch(() => null) : null;
  return j && Array.isArray(j.hits)
    ? { L: lies(j), alle: +j.totalHits || 0 }
    : { dort: r ? r.status : 0, grenze: ['limit', 'remaining', 'reset'].map(k => (r && r.headers.get('x-ratelimit-' + k)) || '').join(' ') };
}
async function pexels(env, { wort, sprache, seite }, jetzt) {
  const P = SUCHT.pexels,
    db = env.DB,
    stunde = `pexels-h-${Math.floor(jetzt / 36e5)}`,
    bis = async t => void (await db.prepare("INSERT INTO zaehler (name, wert) VALUES ('pexels-ruhe', ?1) ON CONFLICT (name) DO UPDATE SET wert = ?1").bind(Math.floor(t)).run()),
    ruhe = await db.prepare("SELECT wert FROM zaehler WHERE name = 'pexels-ruhe'").first();
  if (ruhe && ruhe.wert > jetzt) return { dort: 429, grenze: '' };
  const [, n] = await db.batch([db.prepare("DELETE FROM zaehler WHERE name LIKE 'pexels-h-%' AND name <> ?1").bind(stunde), plus(db, stunde)]);
  if (n.results[0].wert > P.jeStunde) return { dort: 429, grenze: '' };
  const r = await hole(env, P.adr + '?' + new URLSearchParams({ query: wort, locale: sprache === 'en' ? 'en-US' : 'de-DE', per_page: String(SUCHT.je), page: String(seite) }), { signal: AbortSignal.timeout(P.frist) }, { authorization: env.PEXELS_API_KEY.trim() });
  // (too often, or the key is not good: not again at once)
  if (r && r.status >= 400 && r.status < 500) await bis(jetzt + P.ruhe);
  const j = r && r.ok ? await r.json().catch(() => null) : null;
  if (!j || !Array.isArray(j.photos)) return { dort: r ? r.status : 0, grenze: '' };
  // (with a good answer it says how many are left of this month, and when the next one begins)
  const [rest, neu] = ['remaining', 'reset'].map(k => r.headers.get('x-ratelimit-' + k));
  if (rest !== null && +rest < 20 && +neu * 1000 > jetzt) await bis(Math.min(+neu * 1000, jetzt + 31 * TAG));
  return { L: liesPexels(j), alle: +j.total_results || 0 };
}
// one of each in turn
const reihum = (A, B) => Array.from({ length: Math.max(A.length, B.length) }, (_, i) => [A[i], B[i]]).flat().filter(Boolean);

async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    q = k => url.searchParams.get(k) || '',
    woher = req.headers.get('origin'),
    id = q('id'),
    db = env.DB;
  if (woher && woher !== url.origin && woher !== HAUS) return nein(403, 'fremd');
  if (req.method !== 'GET') return nein(405, 'so nicht');
  if (!env.PIXABAY_API_KEY && !env.PEXELS_API_KEY) return nein(503, 'zu');
  if (!/^[a-z0-9]{16,32}$/.test(id) || !(await db.prepare('SELECT von FROM leute WHERE id = ?1').bind(id).first())) return nein(403, 'wer');
  const wort = text(q('q').normalize('NFC').toLowerCase(), 100),
    en = text(q('en').normalize('NFC').toLowerCase(), 100),
    sprache = q('sprache') === 'en' ? 'en' : 'de',
    seite = Math.min(12, Math.max(1, Math.floor(+q('seite')) || 1));
  if (!/\p{L}/u.test(wort)) return nein(400, 'wort');
  const F = [
    { ask: pixabay, da: env.PIXABAY_API_KEY, vor: '', wort, sprache, seite },
    { ask: pexels, da: env.PEXELS_API_KEY, vor: 'px ', wort: en || wort, sprache: en ? 'en' : sprache, seite },
  ].filter(f => f.da);
  // (the same words of anybody: for a day the answer of the first time)
  const schon = f => `${f.vor}${f.sprache} ${f.seite} ${f.wort}`;
  for (const f of F) {
    const z = await db.prepare('SELECT daten FROM suche WHERE wort = ?1 AND t > ?2').bind(schon(f), jetzt - SUCHT.merkt).first();
    if (z) f.aus = JSON.parse(z.daten);
  }
  const offen = F.filter(f => !f.aus);
  if (offen.length) {
    const tag = Math.floor(jetzt / TAG),
      [er, alle] = (await db.batch([plus(db, `suche-${tag}-${id}`), plus(db, `suche-${tag}`)])).map(z => z.results[0].wert);
    if (er > SUCHT.jeTag || alle > SUCHT.alleJeTag) {
      // (what one of them said before is still good)
      if (offen.length === F.length) return nein(429, er > SUCHT.jeTag ? 'heute' : 'alle');
      for (const f of offen) f.aus = {};
    }
    // (both at once; whoever stumbles is one that did not answer)
    await Promise.all(offen.filter(f => !f.aus).map(async f => void (f.aus = await f.ask(env, f, jetzt).catch(() => ({ dort: 0, grenze: '' })))));
    const neu = offen.filter(f => f.aus.L);
    if (neu.length)
      await db.batch([
        db.prepare('DELETE FROM suche WHERE t <= ?1').bind(jetzt - SUCHT.merkt),
        ...neu.map(f => db.prepare('INSERT INTO suche (wort, t, daten) VALUES (?1, ?2, ?3) ON CONFLICT (wort) DO UPDATE SET t = ?2, daten = ?3').bind(schon(f), jetzt, JSON.stringify(f.aus))),
      ]);
  }
  const da = F.filter(f => f.aus.L);
  if (!da.length) return nein(502, 'weg', { dort: F[0].aus.dort, grenze: F[0].aus.grenze });
  return antwort({ ok: true, L: reihum(da[0].aus.L, da[1] ? da[1].aus.L : []), alle: da.reduce((n, f) => n + f.aus.alle, 0) });
}
export async function bildsuche(req, env, jetzt = Date.now()) {
  // (a database of before there was this table: it is made first)
  const r = await antworte(req, env, jetzt)
    .catch(async e => {
      if (!/no such table/.test(String((e && e.message) || e) + String((e && e.cause) || ''))) throw e;
      await env.DB.batch(SCHEMA.map(z => env.DB.prepare(z)));
      return antworte(req, env, jetzt);
    })
    .catch(() => nein(500, 'weg'));
  if (req.headers.get('origin') === HAUS) {
    r.headers.set('access-control-allow-origin', HAUS);
    r.headers.set('vary', 'origin');
  }
  return r;
}
