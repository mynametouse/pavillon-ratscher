// How Claude shows who it is, without a secret lying anywhere (docs/planer/erprobung.md): a session makes a pair of keys for itself, keeps the private one in its own machine and puts
// the public one as <name>.json into the branch erprobung-zugang of the repository. Only who may write there – Falko's two Claude accounts – can do that, and it ends by itself after a
// few days. Every question to the service is signed; the service fetches the public key and looks whether it fits (tools/erprobung/feedback.mjs is the other side).
//   authorization: Claude <name> <time in ms> <signature>       over: METHOD \\n path?query \\n time \\n sha256 of the body in hex      (ECDSA, P-256, SHA-256)
export const REPO = 'mynametouse/pavillon-ratscher';
const hex = b => [...new Uint8Array(b)].map(z => z.toString(16).padStart(2, '0')).join('');
export const satz = async (art, weg, zeit, koerper) => new TextEncoder().encode([art, weg, zeit, hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(koerper || '')))].join('\n'));
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
async function hole(name) {
  const r = await fetch(`https://raw.githubusercontent.com/${REPO}/erprobung-zugang/${name}.json`, { cf: { cacheTtl: 60 } });
  return r.ok ? r.json() : null;
}
// → 'konto-1' | 'konto-2' | null
export async function claude(req, env, jetzt, koerper) {
  const m = /^Claude ([a-z0-9][a-z0-9-]{5,40}) (\d{13}) ([A-Za-z0-9_-]{80,100})$/.exec(req.headers.get('authorization') || '');
  if (!m || Math.abs(jetzt - +m[2]) > 3e5) return null;
  try {
    const z = await (env.ZUGANG || hole)(m[1]);
    if (!z || !z.schluessel || !/^konto-[12]$/.test(z.konto) || !(Date.parse(z.bis) > jetzt) || Date.parse(z.bis) - jetzt > 15 * 864e5) return null;
    const url = new URL(req.url),
      k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: z.schluessel.x, y: z.schluessel.y }, ALG, false, ['verify']),
      u = Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    return (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, u, await satz(req.method, url.pathname + url.search, m[2], koerper))) ? z.konto : null;
  } catch (e) {
    return null;
  }
}
