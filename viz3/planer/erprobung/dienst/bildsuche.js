// The picture search of „Ideen“ asks Pixabay too (Falko, 1.1.2027, clicked: „Pixabay, kostenlos“): photographs of today, and it understands German, where the free collections (src/grund/ideen/
// id_suche.js) often have nothing but archives. Pixabay wants a key. It is Falko's and lies at Cloudflare (PIXABAY_API_KEY, tools/erprobung/cloudflare.sh), so the words go through here and no
// page knows it. What Pixabay asks for (pixabay.com/api/docs): the same question not twice within a day (kept in Cloudflare's own store meanwhile), the source named beside the pictures
// (id_quellen.js), and its addresses shown for the moment only, never built into a page.
//   GET /api/bildsuche?id=<the tester's random number>&q=<words>&sprache=de&seite=1      → { ok: true, L: [{ nr, klein, gross, b, h, worte, von, url }], alle } or { ok: false, grund }
//        alle: how many there are        grund: 'zu' no key here · 'wer' not a tester · 'wort' nothing to look for · 'heute' enough for today · 'alle' all of them together had enough ·
//        'weg' Pixabay does not answer
import { TAG, antwort, nein } from '../../konto/dienst/kleines.js';
export const SUCHT = { jeTag: 300, alleJeTag: 6000, je: 40, adr: 'https://pixabay.com/api/' };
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
      // (the picture of 640 points stands there as 180, 340 and 960 as well, its document says)
      klein: dort(String(h.webformatURL || '').replace(/_640(\.\w+)$/, '_340$1')),
      gross: dort(h.largeImageURL || h.webformatURL),
      b: +h.imageWidth || 0,
      h: +h.imageHeight || 0,
      worte: text(h.tags, 200),
      von: text(h.user, 60),
      url: dort(h.pageURL),
    }))
    .filter(e => e.nr && e.klein && e.gross && e.url);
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
  const lager = env.lager || (globalThis.caches && caches.default),
    schon = new Request(`https://bildsuche.gartenprobe.example/${sprache}/${seite}/${encodeURIComponent(wort)}`),
    da = lager && (await lager.match(schon).catch(() => null));
  if (da) return new Response(da.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  const tag = Math.floor(jetzt / TAG),
    [er, alle] = (await db.batch([plus(db, `suche-${tag}-${id}`), plus(db, `suche-${tag}`)])).map(z => z.results[0].wert);
  if (er > SUCHT.jeTag || alle > SUCHT.alleJeTag) return nein(429, er > SUCHT.jeTag ? 'heute' : 'alle');
  const r = await (env.holen || fetch)(
    SUCHT.adr + '?' + new URLSearchParams({ key: env.PIXABAY_API_KEY, q: wort, lang: sprache, image_type: 'photo', safesearch: 'true', per_page: String(SUCHT.je), page: String(seite) }),
    { headers: { accept: 'application/json' } }
  ).catch(() => null);
  // (behind its last page it answers 400)
  if (r && r.status === 400 && seite > 1) return antwort({ ok: true, L: [], alle: 0 });
  const j = r && r.ok ? await r.json().catch(() => null) : null;
  if (!j || !Array.isArray(j.hits)) return nein(502, 'weg');
  const aus = { ok: true, L: lies(j), alle: +j.totalHits || 0 };
  if (lager) await lager.put(schon, new Response(JSON.stringify(aus), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } })).catch(() => {});
  return antwort(aus);
}
export async function bildsuche(req, env, jetzt = Date.now()) {
  const r = await antworte(req, env, jetzt).catch(() => nein(500, 'weg'));
  if (req.headers.get('origin') === HAUS) {
    r.headers.set('access-control-allow-origin', HAUS);
    r.headers.set('vary', 'origin');
  }
  return r;
}
