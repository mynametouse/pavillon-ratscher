// Small things both services share: the one of the product test (erprobung/dienst/dienst.js) and the one of the accounts (konten.js)
export const TAG = 864e5;
export const antwort = (d, status = 200, kopf = {}) =>
  new Response(JSON.stringify(d), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...kopf },
  });
export const nein = (status, grund, mehr) => antwort({ ok: false, grund, ...mehr }, status);
export const bytes = s => new TextEncoder().encode(String(s));
export const hex = b => [...new Uint8Array(b)].map(z => z.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', bytes(s)));
export const zufall = n => hex(crypto.getRandomValues(new Uint8Array(n)));
export const ganz = (z, von, bis) => Number.isSafeInteger(z) && z >= von && z <= bis;
// two texts, compared in the same time wherever they differ
export function gleich(a, b) {
  let u = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) u |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return u === 0;
}
// the body of a request as an object; more than `n` characters are not read as one
export async function lies(req, n = 40e3) {
  try {
    const t = await req.text();
    return (t.length <= n && JSON.parse(t)) || {};
  } catch (e) {
    return {};
  }
}
// an empty database: the tables are made, then the question is asked once more
export async function mitTabellen(req, db, SCHEMA, tu) {
  const noch = req.clone();
  try {
    return await tu(req);
  } catch (e) {
    if (!/no such table/.test(String((e && e.message) || e) + String((e && e.cause) || ''))) return nein(500, 'Der Dienst hat sich verschluckt.');
  }
  try {
    await db.batch(SCHEMA.map(z => db.prepare(z)));
    return await tu(noch);
  } catch (e) {
    return nein(500, 'Der Dienst hat sich verschluckt.');
  }
}
