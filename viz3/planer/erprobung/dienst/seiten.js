// The two pages that carry the name and address of who runs the site (functions/impressum.js, datenschutz.js): they stand in the database, never in the public repository, and Falko writes
// them himself in the evaluation (auswertung.js „Einrichten“). The public site has them from the database of the accounts (konto/dienst/weiche.js puts them there)
const ohne = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
  MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
export const block = text => '<p>' + text.split('\n').map(z => ohne(z).replace(MAIL, m => `<a href="mailto:${m}">${m}</a>`)).join('<br>') + '</p>';
export async function mitImpressum(html, env) {
  let w = null;
  try {
    w = await (env.DB || env.KONTEN).prepare("SELECT wert FROM einstellung WHERE name = 'impressum'").first();
  } catch (e) {
    // (no database yet)
  }
  return w && w.wert ? html.replace(/<!--IMPRESSUM-->[\s\S]*?<!--\/IMPRESSUM-->/g, () => block(w.wert)) : html;
}
export async function seite({ next, env }) {
  const r = await next();
  if (r.status !== 200) return r;
  const k = new Headers(r.headers);
  for (const n of ['etag', 'content-length', 'last-modified']) k.delete(n);
  k.set('cache-control', 'no-cache');
  return new Response(await mitImpressum(await r.text(), env), { status: 200, headers: k });
}
