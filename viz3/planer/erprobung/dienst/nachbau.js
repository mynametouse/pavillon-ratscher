// „Genau nachbauen“ (Falko, 1.1.2027: „Mir geht es darum dass es im Planer richtig nachgebaut wird als Feature“): a tester's browser sends the picture of a thing, Claude looks at it and
// writes its building plan, and the planner builds it while it is being written (docs/planer/ideen-claude.md). The key is Falko's and lies at Cloudflare (ANTHROPIC_API_KEY): no page sees it.
//   GET  /api/nachbau?id=<the tester's random number>     → { ok, rest }      how often he may still today; ok: false where it is not to be had, and why
//   POST /api/nachbau?id=…&sprache=de&name=…&wo=0.46,0.45      the body: the picture, a JPEG in base64. For a second round two more lines: photograph and what was built side by side,
//                                                            and the plan it was built after      → the stream of the Messages API, untouched (text/event-stream), or { ok: false, grund }
//        grund: 'zu' not to be had just now · 'wer' not a tester · 'heute' enough for today · 'alle' all of them together had enough · 'bild' no picture · or as IDCLAUDE.deute says
// What is asked stands here and not in the browser: this door is good for building plans and nothing else. And it is counted, so that nobody can empty the purse: per tester and day, all of
// them per day and per month (about 10 US cents each; the limit Falko sets at Anthropic holds besides). Kept is the number of them, nothing of the picture.
import { IDAUFTRAG } from '../../../src/grund/ideen/id_auftrag.js';
import { IDCLAUDE } from '../../../src/grund/ideen/id_claude.js';
import { TAG, antwort, nein } from '../../konto/dienst/kleines.js';
import { SCHEMA } from './schema.js';
export const NACHBAU = {
  jeTag: 12, // one tester on one day
  ihm: 60, // … and Falko
  alleJeTag: 150,
  alleJeMonat: 600,
  bild: 2.2e6, // letters of a picture
  plan: 90e3, // … and of a plan
  laenge: 24000, // tokens an answer may have, thinking included
};
// Falko's own garden and the planner on GitHub have no service beside them: with the number he lets himself be given in the evaluation (dienst.js POST tuer) they ask here
const HAUS = 'https://mynametouse.github.io',
  BILD = /^\/9j\/[A-Za-z0-9+/]{200,}={0,2}$/, // (every JPEG begins like this)
  plus = (db, name, n) =>
    db.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET wert = wert + ?2 RETURNING wert').bind(name, n),
  // (what is not Falko's word to a tester: a key that does not count, a purse that is empty)
  AUSSEN = { schluessel: 'zu', sperre: 'zu', darf: 'zu', modell: 'zu', guthaben: 'alle', grenze: 'alle' };
const namen = (id, jetzt) => {
  const tag = Math.floor(jetzt / TAG);
  return [`nachbau-${tag}-${id}`, `nachbau-${tag}`, `nachbau-${new Date(jetzt).toISOString().slice(0, 7)}`];
};
async function wieOft(db, id, jetzt) {
  const N = namen(id, jetzt),
    { results: L } = await db.prepare('SELECT name, wert FROM zaehler WHERE name IN (?1, ?2, ?3)').bind(...N).all(),
    W = Object.fromEntries(L.map(z => [z.name, z.wert]));
  return N.map(n => W[n] || 0);
}
// for the evaluation: how many today and this month, and how many there may be
export async function wieViele(db, jetzt) {
  const [, heute, monat] = await wieOft(db, '-', jetzt);
  return { heute, monat, alleJeTag: NACHBAU.alleJeTag, alleJeMonat: NACHBAU.alleJeMonat };
}
// may this one, and how often still?
async function darfEr(env, id, jetzt) {
  const db = env.DB;
  if (!env.ANTHROPIC_API_KEY) return { grund: 'zu' };
  const wer = /^[a-z0-9]{16,32}$/.test(id) && (await db.prepare('SELECT von FROM leute WHERE id = ?1').bind(id).first());
  if (!wer) return { grund: 'wer' };
  const aus = await db.prepare("SELECT wert FROM einstellung WHERE name = 'nachbau'").first();
  if (aus && aus.wert === 'aus') return { grund: 'zu' };
  const [er, heute, monat] = await wieOft(db, id, jetzt);
  if (heute >= NACHBAU.alleJeTag || monat >= NACHBAU.alleJeMonat) return { grund: 'alle' };
  const darf = wer.von === 'falko' ? NACHBAU.ihm : NACHBAU.jeTag;
  return er >= darf ? { grund: 'heute' } : { rest: darf - er };
}
// the whole question to Claude. (the pictures are put in last, as they are: a megabyte is not looked through for marks and turned over twice, the free plan has ten milliseconds for all)
export function frage([bild, zwei, plan], { sprache, name, wo }) {
  const R = [{ bild: '@1', text: IDAUFTRAG.text({ sprache, name, wo }) }];
  if (zwei) R.push(plan, { bild: '@2', text: IDAUFTRAG.besser({ sprache }) });
  return JSON.stringify({ ...IDCLAUDE.koerper(R), max_tokens: NACHBAU.laenge })
    .replace('"@1"', () => `"${bild}"`)
    .replace('"@2"', () => `"${zwei}"`);
}
async function antworte(req, env, jetzt) {
  const url = new URL(req.url),
    q = k => url.searchParams.get(k) || '',
    woher = req.headers.get('origin'),
    db = env.DB,
    id = q('id');
  // (only our own pages may ask: another site cannot build at a tester's expense)
  if (req.method !== 'GET' && woher && woher !== url.origin && woher !== HAUS) return nein(403, 'fremd');
  const d = await darfEr(env, id, jetzt);
  if (req.method === 'GET') return antwort(d.grund ? { ok: false, grund: d.grund } : { ok: true, rest: d.rest });
  if (req.method !== 'POST') return nein(405, 'so nicht');
  if (d.grund) return nein(d.grund === 'wer' ? 403 : d.grund === 'zu' ? 503 : 429, d.grund);
  if (+req.headers.get('content-length') > 2 * NACHBAU.bild + NACHBAU.plan) return nein(413, 'bild');
  const roh = await req.text(),
    i = roh.indexOf('\n'),
    k = i < 0 ? -1 : roh.indexOf('\n', i + 1),
    T = i < 0 ? [roh] : [roh.slice(0, i), roh.slice(i + 1, k < 0 ? undefined : k), k < 0 ? '' : roh.slice(k + 1)],
    gut = b => b.length <= NACHBAU.bild && BILD.test(b);
  if (!gut(T[0]) || (T.length > 1 && (!gut(T[1]) || !T[2].trim() || T[2].length > NACHBAU.plan))) return nein(400, 'bild');
  const wo = /^(0?\.\d{1,4}|[01]),(0?\.\d{1,4}|[01])$/.exec(q('wo')),
    N = namen(id, jetzt),
    zaehle = n => db.batch(N.map(name => plus(db, name, n)));
  await zaehle(1);
  let r, grund;
  try {
    r = await (env.holen || fetch)(IDCLAUDE.ADR + 'messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': IDCLAUDE.FASSUNG },
      body: frage(T, { sprache: /^[a-z]{2}/.test(q('sprache')) ? q('sprache').slice(0, 2) : 'de', name: q('name').slice(0, 80), wo: wo && [+wo[1], +wo[2]] }),
    });
    if (!r.ok) grund = IDCLAUDE.deute(r.status, (await r.json().catch(() => ({}))).error);
  } catch (e) {
    grund = 'voll';
  }
  if (grund) {
    // (it has not begun: nothing was spent)
    await zaehle(-1);
    const g = AUSSEN[grund] || grund;
    return nein(g === 'zu' ? 503 : g === 'nichts' ? 502 : 429, g, { dort: grund });
  }
  return new Response(r.body, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-rest': String(d.rest - 1) } });
}
export async function nachbau(req, env, jetzt = Date.now()) {
  // (an empty database: the tables are made first. Nothing of the body has been read before the first question to it)
  try {
    await env.DB.prepare('SELECT 1 FROM zaehler LIMIT 1').first();
  } catch (e) {
    await env.DB.batch(SCHEMA.map(z => env.DB.prepare(z)));
  }
  const r = await antworte(req, env, jetzt).catch(() => nein(500, 'nichts'));
  if (req.headers.get('origin') === HAUS) r.headers.set('access-control-allow-origin', HAUS);
  return r;
}
