// The public site is there, but closed, until Falko opens it in the administration of the test site (docs/planer/konten.md). Whoever comes before that reads so (seiten/bald.html);
// ?ansehen lets one in all the same, for a day: nothing there is secret, it is only not announced yet.
// Three positions: „nein“ closed · „liste“ the landing page alone, where one puts oneself on the list of testers (docs/planer/landingpage.md), the planner closed · „ja“ everything
export async function tor({ request, env, next }) {
  const url = new URL(request.url);
  if (env.SEITE !== 'offen' || request.method !== 'GET' || /^\/(api\/|impressum|datenschutz|bald)/.test(url.pathname)) return next();
  const weg = url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
  let stand = 'nein';
  try {
    const w = await env.KONTEN.prepare("SELECT wert FROM einstellung WHERE name = 'offen'").first();
    if (w) stand = w.wert;
  } catch (e) {
    // (no database yet: closed)
  }
  if (stand === 'ja') return weg === '/mittesten' ? Response.redirect(new URL('/', url).href, 302) : next();
  if (stand === 'liste' && /^\/(index|mittesten)?$/.test(weg)) return env.ASSETS.fetch(new URL('/mittesten', url));
  if (stand === 'liste' && /^\/(hilfe|quellen)$/.test(weg)) return next();
  const will = url.searchParams.has('ansehen');
  if (!will && !/(?:^|;\s*)ansehen=1/.test(request.headers.get('cookie') || '')) return env.ASSETS.fetch(new URL('/bald', url));
  const r = await next();
  if (!will) return r;
  const k = new Headers(r.headers);
  k.append('set-cookie', 'ansehen=1; Path=/; SameSite=Lax; Max-Age=86400');
  return new Response(r.body, { status: r.status, headers: k });
}
