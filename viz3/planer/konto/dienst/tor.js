// The public site is there, but closed, until Falko opens it in the administration of the test site (docs/planer/konten.md). Whoever comes before that reads so (seiten/bald.html);
// ?ansehen lets one in all the same, for a day: nothing there is secret, it is only not announced yet.
// Three positions: „nein“ closed · „liste“ the landing page alone, where one puts oneself on the list of testers (docs/planer/landingpage.md), the planner closed · „ja“ everything
// One address for everybody, because accounts and the gardens a browser keeps hang on it: env.ADRESSE, out of erprobung/startseite/marke.json. From the moment somebody has seen the site under
// it, every other name (www., a second ending, Cloudflare's own) leads there; until then it may stand there already, and nobody is sent into nowhere.
// /los, /los/<where he had the address from>: the short address in the mail to a tester (../briefe_text.js) leads to the test, whatever the position
import { BRIEFE } from './briefe.js';
const TEST = 'https://gartenprobe.pages.dev/'; // (where the test is: docs/planer/erprobung.md)
export async function tor({ request, env, next, waitUntil }) {
  const url = new URL(request.url);
  if (env.SEITE !== 'offen' || request.method !== 'GET' || url.pathname.startsWith('/api/')) return next();
  const weg = url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
  if (weg === '/video') return Response.redirect(new URL('/#film', url).href, 302); // (the film had a page of its own for an hour, and some have its address)
  const los = /^\/los(?:\/([a-z0-9-]{1,20}))?$/.exec(weg);
  if (los) return Response.redirect((env.TESTSEITE || TEST) + '?von=' + (los[1] || 'landung'), 302);
  let stand = 'nein';
  try {
    const W = Object.fromEntries(
      (
        await env.KONTEN.prepare(
          "SELECT name, wert FROM einstellung WHERE name IN ('offen', 'adresse-offen', 'brief-bis', 'brief-zuletzt')"
        ).all()
      ).results.map(z => [z.name, z.wert])
    );
    stand = W.offen || stand;
    const bekannt = !!env.ADRESSE && W['adresse-offen'] === env.ADRESSE;
    if (bekannt && url.origin !== env.ADRESSE) return Response.redirect(env.ADRESSE + url.pathname + url.search, 302);
    // (a clock there is none here: whoever visits the page sees to it, every five minutes at most, that those who are to be invited by themselves get their link)
    if (BRIEFE.da(env) && stand !== 'nein' && +W['brief-bis'] && Date.now() - (+W['brief-zuletzt'] || 0) > 3e5) {
      const p = BRIEFE.merke(env.KONTEN, 'brief-zuletzt', Date.now())
        .then(() => BRIEFE.dran(env, env.KONTEN))
        .catch(() => 0);
      if (waitUntil) waitUntil(p);
      else await p;
    }
    if (!bekannt && url.origin === env.ADRESSE)
      await env.KONTEN.prepare(
        "INSERT INTO einstellung (name, wert) VALUES ('adresse-offen', ?1) ON CONFLICT (name) DO UPDATE SET wert = ?1"
      )
        .bind(env.ADRESSE)
        .run();
  } catch (e) {
    // (no database yet: closed)
  }
  if (/^\/(impressum|datenschutz|bald)/.test(url.pathname)) return next();
  if (stand === 'ja') return weg === '/mittesten' ? Response.redirect(new URL('/', url).href, 302) : next();
  if (stand === 'liste' && /^\/(index|mittesten)?$/.test(weg)) return env.ASSETS.fetch(new URL('/mittesten', url));
  if (stand === 'liste' && /^\/(hilfe|quellen)$/.test(weg)) return next();
  const will = url.searchParams.has('ansehen');
  if (!will && !/(?:^|;\s*)ansehen=1/.test(request.headers.get('cookie') || ''))
    return env.ASSETS.fetch(new URL('/bald', url));
  const r = await next();
  if (!will) return r;
  const k = new Headers(r.headers);
  k.append('set-cookie', 'ansehen=1; Path=/; SameSite=Lax; Max-Age=86400');
  return new Response(r.body, { status: r.status, headers: k });
}
