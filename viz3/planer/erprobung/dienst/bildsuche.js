// The picture search of „Ideen“ asks Pixabay too (Falko, 1.1.2027, clicked: „Pixabay, kostenlos“): photographs of today, and it understands German, where the free collections (src/grund/ideen/
// id_suche.js) often have nothing but archives. Pixabay wants a key. It is Falko's and lies at Cloudflare (PIXABAY_API_KEY, tools/erprobung/cloudflare.sh), so the words go through here and no
// page knows it. What Pixabay asks for (pixabay.com/api/docs): the same question not twice within a day (kept in the table suche meanwhile, without a word about who asked), the source named
// beside the pictures (id_quellen.js), and its addresses shown for the moment only, never built into a page: they live for a day.
// Measured on 1 January 2027 with the first key: of questions one after another only the first was answered, eight seconds apart all of them. So it is asked again after a breath, and the browser
// asks one question at a time (id_suche.js).
//   GET /api/bildsuche?id=<the tester's random number>&q=<words>&sprache=de&seite=1      → { ok: true, L: [{ nr, klein, gross, b, h, worte, von, url }], alle } or { ok: false, grund }
//        alle: how many there are        grund: 'zu' no key here · 'wer' not a tester · 'wort' nothing to look for · 'heute' enough for today · 'alle' all of them together had enough ·
//        'weg' Pixabay does not answer, with what it said instead (dort: the number, grenze: how often one may ask, how often still, in how many seconds again)
import { TAG, antwort, nein } from '../../konto/dienst/kleines.js';
import { SCHEMA } from './schema.js';
export const SUCHT = { jeTag: 300, alleJeTag: 6000, je: 40, adr: 'https://pixabay.com/api/', pausen: [1600, 3200], merkt: TAG - 6e5 };
const HAUS = 'https://mynametouse.github.io', // (Falko's own garden and the planner on GitHub: dienst/nachbau.js)
  plus = (db, name) => db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, 1) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name);
// (only its own addresses come back, whatever it answers)
const dort = (u, h) => {
  try {
    const a = new URL(u);
    return a.protocol === 'https:' && (h ? a.hostname === h : /(^|\.)pixabay\.com$/.test(a.hostname)) ? a.href : '';
  } catch (e) {
    return '';
  }
};
const text = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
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
    .filter(e => e.nr && e.klein && e.gross && e.url);
// (too many at once, or a hiccup: after a breath once more)
async function frage(env, adr) {
  for (let mal = 0; ; mal++) {
    const r = await (env.holen || fetch)(adr, { headers: { accept: 'application/json', 'user-agent': 'Gartenplaner/1.0 (+https://mein-gartenplaner.pages.dev/hilfe)' } }).catch(() => null);
    if ((r && r.status !== 429 && r.status < 500) || mal >= SUCHT.pausen.length) return r;
    await (env.warte || (ms => new Promise(g => setTimeout(g, ms))))(SUCHT.pausen[mal]);
  }
}
async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    q = k => url.searchParams.get(k) || '',
    woher = req.headers.get('origin'),
    id = q('id'),
    db = env.DB;
  if (woher && woher !== url.origin && woher !== HAUS) return nein(403, 'fremd');
  if (req.method !== 'GET') return nein(405, 'so nicht');
  if (!env.PIXABAY_API_KEY) return nein(503, 'zu');
  if (!/^[a-z0-9]{16,32}$/.test(id) || !(await db.prepare('SELECT von FROM leute WHERE id = ?1').bind(id).first())) return nein(403, 'wer');
  const wort = text(q('q').normalize('NFC').toLowerCase(), 100),
    sprache = q('sprache') === 'en' ? 'en' : 'de',
    seite = Math.min(12, Math.max(1, Math.floor(+q('seite')) || 1));
  if (!/\p{L}/u.test(wort)) return nein(400, 'wort');
  // (the same words of anybody: for a day the answer of the first time)
  const schon = `${sprache} ${seite} ${wort}`,
    da = await db.prepare('SELECT daten FROM suche WHERE wort = ?1 AND t > ?2').bind(schon, jetzt - SUCHT.merkt).first();
  if (da) return antwort(JSON.parse(da.daten));
  const tag = Math.floor(jetzt / TAG),
    [er, alle] = (await db.batch([plus(db, `suche-${tag}-${id}`), plus(db, `suche-${tag}`)])).map(z => z.results[0].wert);
  if (er > SUCHT.jeTag || alle > SUCHT.alleJeTag) return nein(429, er > SUCHT.jeTag ? 'heute' : 'alle');
  const r = await frage(env, SUCHT.adr + '?' + new URLSearchParams({ key: env.PIXABAY_API_KEY, q: wort, lang: sprache, image_type: 'photo', safesearch: 'true', per_page: String(SUCHT.je), page: String(seite) }));
  // (behind its last page it answers 400)
  if (r && r.status === 400 && seite > 1) return antwort({ ok: true, L: [], alle: 0 });
  const j = r && r.ok ? await r.json().catch(() => null) : null;
  if (!j || !Array.isArray(j.hits)) return nein(502, 'weg', { dort: r ? r.status : 0, grenze: ['limit', 'remaining', 'reset'].map(k => (r && r.headers.get('x-ratelimit-' + k)) || '').join(' ') });
  const aus = { ok: true, L: lies(j), alle: +j.totalHits || 0 };
  await db.batch([
    db.prepare('DELETE FROM suche WHERE t <= ?1').bind(jetzt - SUCHT.merkt),
    db.prepare('INSERT INTO suche (wort, t, daten) VALUES (?1, ?2, ?3) ON CONFLICT (wort) DO UPDATE SET t = ?2, daten = ?3').bind(schon, jetzt, JSON.stringify(aus)),
  ]);
  return antwort(aus);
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
