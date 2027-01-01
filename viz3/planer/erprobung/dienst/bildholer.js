// A picture from another website (Falko, 1.1.2027, 13:17: „Also das muss flüssiger gehen, als dass ich es erst irgendwo zwischenspeichern muss oder aus einem Browserfenster in dieses
// Browserfenster zu ziehen“). A browser shows every picture of the web, but it lets a page read only its own and those whose website says yes: Pinterest said no to everybody at the end of 2026.
// What cannot be read cannot be cut out, and nothing can be built after it. So this service fetches the one picture somebody chose and hands it on, as the programs do that show a small
// picture beside a link. Nothing is kept of it, and the other website sees this service instead of the person.
//   GET /api/holebild?id=<the tester's random number>&u=<https address>      → the picture as it is, or { ok: false, grund }
//        u may be a page as well: then it is the picture that page names for itself (og:image), a shop's garden house for example
//        grund: 'wer' not a tester · 'adresse' no public https address · 'keinbild' nothing there to look at · 'weg' the other website does not give it · 'gross' too large ·
//               'heute' enough for today · 'alle' all of them together had enough
import { TAG, nein } from '../../konto/dienst/kleines.js';
export const HOLT = { jeTag: 400, alleJeTag: 8000, groesse: 15e6, seite: 400e3 };
const HAUS = 'https://mynametouse.github.io', // (Falko's own garden and the planner on GitHub: dienst/nachbau.js)
  EIGEN = /(^|\.)(gartenprobe|mein-gartenplaner)\.pages\.dev$/i,
  RASTER = /^image\/(jpeg|png|webp|avif|gif)\b/i, // (no SVG: that is a program)
  plus = (db, name) => db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, 1) ON CONFLICT (name) DO UPDATE SET wert = wert + 1 RETURNING wert').bind(name);
// a public address and no other: a name with a dot in it, no number, nothing of anybody's own network, not ourselves round in a circle
export function ziel(s, hier = '') {
  let u;
  try {
    u = new URL(String(s));
  } catch (e) {
    return null;
  }
  const h = u.hostname;
  if (u.protocol !== 'https:' || u.port || u.username || u.password || u.href.length > 2000) return null;
  if (!/^([a-z0-9_-]+\.)+[a-z][a-z0-9-]*[a-z0-9]$/i.test(h) || h === hier || EIGEN.test(h)) return null;
  return /\.(local|localhost|internal|intranet|lan|home|corp|test|example|invalid|arpa|onion)$/i.test(h) ? null : u;
}
// the picture a page names for itself
export function vorschau(html, seite) {
  for (const art of ['og:image:secure_url', 'og:image:url', 'og:image', 'twitter:image', 'twitter:image:src']) {
    const m = [...html.matchAll(/<meta\b[^>]*>/gi)].map(q => q[0]).find(q => new RegExp(`(property|name)\\s*=\\s*["']${art}["']`, 'i').test(q)),
      w = m && /\bcontent\s*=\s*("([^"]*)"|'([^']*)')/i.exec(m);
    if (w)
      try {
        return new URL((w[2] ?? w[3]).replace(/&amp;/g, '&').trim(), seite).href;
      } catch (e) {}
  }
  return '';
}
// (no more than so many bytes, whatever the other side says)
const hoechstens = (r, n) => {
  let da = 0;
  return r.body.pipeThrough(new TransformStream({ transform: (t, c) => ((da += t.byteLength) > n ? c.error(new Error('gross')) : c.enqueue(t)) }));
};
async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    woher = req.headers.get('origin'),
    id = url.searchParams.get('id') || '',
    db = env.DB;
  if (woher && woher !== url.origin && woher !== HAUS) return nein(403, 'fremd');
  if (req.method !== 'GET') return nein(405, 'so nicht');
  if (!/^[a-z0-9]{16,32}$/.test(id) || !(await db.prepare('SELECT von FROM leute WHERE id = ?1').bind(id).first())) return nein(403, 'wer');
  let u = ziel(url.searchParams.get('u'), url.hostname);
  if (!u) return nein(400, 'adresse');
  const tag = Math.floor(jetzt / TAG),
    [er, alle] = (await db.batch([plus(db, `bild-${tag}-${id}`), plus(db, `bild-${tag}`)])).map(z => z.results[0].wert);
  if (er > HOLT.jeTag || alle > HOLT.alleJeTag) return nein(429, er > HOLT.jeTag ? 'heute' : 'alle');
  for (let mal = 0; mal < 2; mal++) {
    const r = await (env.holen || fetch)(u.href, {
      headers: { accept: 'image/avif,image/webp,image/*,text/html;q=0.8', 'accept-language': 'de,en;q=0.6', 'user-agent': 'Gartenplaner/1.0 (+https://mein-gartenplaner.pages.dev/hilfe)' },
      redirect: 'follow',
    }).catch(() => null);
    if (!r || !r.ok || (r.url && !ziel(r.url, url.hostname))) return nein(502, 'weg');
    const art = r.headers.get('content-type') || '',
      gross = +r.headers.get('content-length') || 0;
    if (RASTER.test(art)) {
      if (gross > HOLT.groesse) return nein(413, 'gross');
      return new Response(gross ? r.body : hoechstens(r, HOLT.groesse), {
        headers: { 'content-type': art.split(';')[0].toLowerCase(), 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" },
      });
    }
    if (mal || !/^text\/html\b/i.test(art)) return nein(415, 'keinbild');
    // (a page: the head of it is enough)
    const leser = r.body.getReader(),
      D = new TextDecoder();
    let html = '';
    while (html.length < HOLT.seite) {
      const { done, value } = await leser.read();
      if (done) break;
      html += D.decode(value, { stream: true });
      if (/<\/head>/i.test(html)) break;
    }
    leser.cancel().catch(() => {});
    u = ziel(vorschau(html, r.url || u.href), url.hostname);
    if (!u) return nein(415, 'keinbild');
  }
}
export async function bildholer(req, env, jetzt = Date.now()) {
  const r = await antworte(req, env, jetzt).catch(() => nein(500, 'weg'));
  if (req.headers.get('origin') === HAUS) {
    r.headers.set('access-control-allow-origin', HAUS);
    r.headers.set('vary', 'origin');
  }
  return r;
}
