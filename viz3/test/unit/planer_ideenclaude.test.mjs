// Claude asked straight from the page, with the key of whoever sits before it (src/grund/ideen/id_claude.js). Claude is played here by a small server that answers in the form of the
// Messages API (events of a stream, errors, headers); no test ever asks the real one. What the window makes of it is tried in the browser (test/planer_ideen_claude.py).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { IDCLAUDE } from '../../src/grund/ideen/id_claude.js';

const KEY = 'sk-ant-api03-' + 'nur-gespielt-'.repeat(4),
  PLAN =
    '{"v":1,"name":"Gartentür","size":[1,1,0.1],"parts":[{"is":"box","at":[0,0.5,0],"size":[1,1,0.04],"mat":"holz"}]}',
  ANTWORT = '```json\n' + PLAN + '\n```',
  RUNDE = [{ bild: '/9j/4AAQ', text: 'Bau das.' }];

// ---------------- Claude, played ----------------
const ereignisse = ({ text = ANTWORT, ende = 'end_turn', ein = 8000, aus = 6000, nach = [] } = {}) => [
  { type: 'message_start', message: { id: 'msg_1', role: 'assistant', content: [], usage: { input_tokens: ein, output_tokens: 1 } } }, // prettier-ignore
  { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } },
  { type: 'ping' },
  { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'EqQB{"text":"nicht das"}' } },
  { type: 'content_block_stop', index: 0 },
  { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } },
  ...(text.match(/[\s\S]{1,40}/g) || []).map(t => ({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: t } })), // prettier-ignore
  { type: 'content_block_stop', index: 1 },
  { type: 'etwas_neues', was: 'das es heute noch nicht gibt' },
  ...nach,
  { type: 'message_delta', delta: { stop_reason: ende, stop_sequence: null }, usage: { output_tokens: aus } },
  { type: 'message_stop' },
];
const fehler = (code, type, message, mehr = {}, kopf = {}) => ({ code, kopf, json: { type: 'error', error: { type, message, ...mehr }, request_id: 'req_1' } }); // prettier-ignore
let SERVER,
  ECHT,
  ROLLE = [], // what it answers, one after the other; the last one stays
  RUFE = [],
  ZU = 0; // how many left before the end
before(async () => {
  SERVER = http.createServer(async (q, a) => {
    const L = [];
    for await (const b of q) L.push(b);
    const r = ROLLE.length > 1 ? ROLLE.shift() : ROLLE[0];
    RUFE.push({ weg: q.method + ' ' + q.url, kopf: q.headers, text: Buffer.concat(L).toString() });
    a.on('close', () => !a.writableFinished && ZU++);
    if (r.json) return (a.writeHead(r.code || 200, { 'content-type': 'application/json', ...r.kopf }), a.end(JSON.stringify(r.json))); // prettier-ignore
    a.writeHead(200, { 'content-type': 'text/event-stream' });
    const alles = Buffer.from(r.strom.map(e => `event: ${e.type}\r\ndata: ${JSON.stringify(e)}\r\n\r\n`).join('')); // prettier-ignore
    // (in pieces that end anywhere, in the middle of an ü too)
    const n = r.stueck || 777,
      bis = r.bis ? Math.round(alles.length * r.bis) : alles.length;
    for (let i = 0; i < bis; i += n) {
      a.write(alles.subarray(i, Math.min(bis, i + n)));
      if (r.langsam) await new Promise(w => setTimeout(w, r.langsam));
    }
    if (r.bis && !r.weg) return; // (… and then nothing is heard any more)
    if (r.weg) return void a.destroy();
    a.end();
  });
  await new Promise(r => SERVER.listen(0, '127.0.0.1', r));
  ECHT = globalThis.fetch;
  const hier = `http://127.0.0.1:${SERVER.address().port}`;
  globalThis.fetch = (adr, o) => {
    assert.ok(String(adr).startsWith('https://api.anthropic.com/v1/'), 'nobody else is asked: ' + adr);
    GEFRAGT.push(o);
    return ECHT(String(adr).replace('https://api.anthropic.com', hier), o);
  };
});
after(() => {
  globalThis.fetch = ECHT;
  SERVER.closeAllConnections();
  SERVER.close();
});
const GEFRAGT = [];
beforeEach(() => {
  ROLLE = [{ strom: ereignisse() }];
  RUFE = [];
  ZU = 0;
  GEFRAGT.length = 0;
});
const schlaf = L => ms => (L.push(ms), Promise.resolve()),
  frag = (o = {}) => IDCLAUDE.frag({ schluessel: KEY, runden: RUNDE, schlaf: schlaf([]), ...o }),
  scheitert = async (o, grund) => {
    const e = await frag(o).then(
      r => assert.fail('it answered: ' + JSON.stringify(r)),
      e => e
    );
    assert.equal(e.grund, grund, String(e && e.stack));
    return e;
  };

// ---------------- what is asked ----------------
test('the picture goes before the order, in the form the service wants', async () => {
  await frag();
  const b = JSON.parse(RUFE[0].text);
  assert.equal(RUFE[0].weg, 'POST /v1/messages');
  assert.deepEqual(Object.keys(b).sort(), ['max_tokens', 'messages', 'model', 'output_config', 'stream']);
  assert.deepEqual([b.model, b.stream, b.output_config], ['claude-sonnet-5-6', true, { effort: 'medium' }]);
  assert.deepEqual(b.messages, [
    {
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: '/9j/4AAQ' } },
        { type: 'text', text: 'Bau das.' },
      ],
    },
  ]);
});

test('a second round carries the first picture, the plan it wrote, and what was built of it', async () => {
  await frag({ runden: [RUNDE[0], ANTWORT, { bild: '/9j/BBBB', text: 'Vergleiche.' }] });
  const { messages: m } = JSON.parse(RUFE[0].text);
  assert.deepEqual(m.map(q => q.role), ['user', 'assistant', 'user']); // prettier-ignore
  assert.deepEqual(m[1].content, [{ type: 'text', text: ANTWORT }]);
  assert.equal(m[2].content[0].source.data, '/9j/BBBB');
});

test('the key stands in its header and nowhere else, and no cookie goes along', async () => {
  await frag();
  const { kopf, weg, text } = RUFE[0];
  assert.equal(kopf['x-api-key'], KEY);
  assert.equal(kopf['anthropic-dangerous-direct-browser-access'], 'true');
  assert.match(kopf['anthropic-version'], /^\d{4}-\d\d-\d\d$/);
  assert.ok(!weg.includes('sk-ant') && !text.includes('sk-ant'));
  assert.deepEqual([GEFRAGT[0].credentials, GEFRAGT[0].referrerPolicy], ['omit', 'no-referrer']);
});

test('without a key nobody is asked', async () => {
  for (const schluessel of ['', undefined, '   ']) await scheitert({ schluessel }, 'schluessel');
  assert.equal(RUFE.length, 0);
});

// ---------------- what it answers ----------------
test('the answer is put together from pieces that end anywhere; what it thought and what is new to us stays out', async () => {
  for (const stueck of [1, 5, 64, 1e6]) {
    ROLLE = [{ strom: ereignisse(), stueck }];
    const r = await frag();
    assert.equal(r.text, ANTWORT, 'in pieces of ' + stueck);
    assert.equal(r.ganz, true);
  }
});

test('one hears how far it is: sent, thinking, writing, with what stands there so far', async () => {
  const L = [];
  await frag({ sag: q => L.push(q) });
  assert.deepEqual([...new Set(L.map(q => q.was))], ['hin', 'denkt', 'schreibt']); // prettier-ignore
  const T = L.filter(q => q.was === 'schreibt').map(q => q.text);
  assert.ok(T.length > 2 && T.every((t, i) => !i || t.startsWith(T[i - 1])));
  assert.equal(T.at(-1), ANTWORT);
});

test('what it cost is worked out from the tokens the answer names', async () => {
  // (8,000 in at 2 dollars, 6,000 out at 10 dollars a million: 1.6 + 6 cents)
  const r = await frag();
  assert.ok(Math.abs(r.cent - 7.6) < 1e-9, String(r.cent));
});

test('an answer that became too long is given back as far as it goes, and says so', async () => {
  ROLLE = [{ strom: ereignisse({ text: ANTWORT.slice(0, 70), ende: 'max_tokens' }) }];
  const r = await frag();
  assert.deepEqual([r.text, r.ganz], [ANTWORT.slice(0, 70), false]);
});

test('a picture it does not want to describe is no plan; what that cost is said all the same', async () => {
  ROLLE = [{ strom: ereignisse({ text: 'Das', ende: 'refusal', aus: 100 }) }];
  const e = await scheitert({}, 'nein');
  assert.ok(Math.abs(e.cent - 1.7) < 1e-9, String(e.cent));
});

// ---------------- when it does not work ----------------
test('every refusal becomes one of ours', async () => {
  const L = [
    [fehler(401, 'authentication_error', 'invalid x-api-key'), 'schluessel'],
    [fehler(401, 'authentication_error', 'CORS requests are not allowed for this Organization because of its settings.'), 'sperre'], // prettier-ignore
    [fehler(402, 'billing_error', 'There is an issue with your billing.'), 'guthaben'],
    [fehler(400, 'invalid_request_error', 'Your credit balance is too low to access the Claude API.'), 'guthaben'],
    [fehler(400, 'invalid_request_error', 'You have reached your specified API usage limits. You will regain access on 2027-02-01.'), 'grenze'], // prettier-ignore
    [fehler(400, 'invalid_request_error', 'You have reached your specified workspace API usage limits.'), 'grenze'],
    [fehler(429, 'rate_limit_error', 'Spend cap', { details: { error_code: 'enforced_spend_limit_reached' } }), 'grenze'], // prettier-ignore
    [fehler(403, 'permission_error', 'Your API key does not have permission'), 'darf'],
    [fehler(404, 'not_found_error', 'model: claude-sonnet-5-6'), 'modell'],
    [fehler(400, 'invalid_request_error', 'messages.0.content.0.image: Could not process image'), 'nichts'],
  ];
  for (const [antwort, grund] of L) {
    ROLLE = [antwort];
    RUFE = [];
    await scheitert({}, grund);
    assert.equal(RUFE.length, 1, grund + ': asking again changes nothing');
  }
});

test('where too much is going on it asks twice more, and waits as long as it is told', async () => {
  const L = [];
  ROLLE = [fehler(529, 'overloaded_error', 'Overloaded'), fehler(429, 'rate_limit_error', 'Slow down', {}, { 'retry-after': '3' }), { strom: ereignisse() }]; // prettier-ignore
  const r = await frag({ schlaf: schlaf(L) });
  assert.equal(r.text, ANTWORT);
  assert.equal(RUFE.length, 3);
  assert.ok(L[0] >= 400 && L[0] <= 1000, String(L));
  assert.equal(L[1], 3000);
});

test('… not a third time, not when it has to wait for long, and not when it is told not to', async () => {
  ROLLE = [fehler(529, 'overloaded_error', 'Overloaded')];
  await scheitert({}, 'voll');
  assert.equal(RUFE.length, 3);
  RUFE = [];
  ROLLE = [fehler(429, 'rate_limit_error', 'Slow down', {}, { 'retry-after': '240' })];
  assert.equal((await scheitert({}, 'voll')).wieder, 240);
  assert.equal(RUFE.length, 1);
  RUFE = [];
  ROLLE = [fehler(500, 'api_error', 'Internal', {}, { 'x-should-retry': 'false' })];
  await scheitert({}, 'voll');
  assert.equal(RUFE.length, 1);
});

test('an answer that has begun is never asked for again: that would cost twice', async () => {
  const halb = ereignisse().slice(0, 7);
  ROLLE = [{ strom: [...halb, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }], bis: 1 }];
  assert.equal((await scheitert({}, 'voll')).begonnen, true);
  await new Promise(r => setTimeout(r, 60));
  assert.equal(ZU, 1, 'the line is closed from here, whatever they do with it');
  ROLLE = [{ strom: ereignisse(), bis: 0.6, weg: true }];
  await scheitert({}, 'netz');
  assert.equal(RUFE.length, 2);
});

test('whoever stops leaves at once, while it writes and while it waits', async () => {
  const k = new AbortController();
  ROLLE = [{ strom: ereignisse(), stueck: 60, langsam: 15 }];
  // (it had begun, so they may charge what it had worked out by then …)
  assert.equal((await scheitert({ aus: k.signal, sag: q => q.was === 'schreibt' && k.abort() }, 'ab')).begonnen, true);
  await new Promise(r => setTimeout(r, 60));
  assert.equal(ZU, 1, 'the line is closed, so that it writes no further');
  const w = new AbortController();
  ROLLE = [fehler(529, 'overloaded_error', 'Overloaded')];
  RUFE = [];
  // (… and nothing where it was turned away)
  assert.equal((await scheitert({ aus: w.signal, schlaf: () => (w.abort(), new Promise(() => {})) }, 'ab')).begonnen, false); // prettier-ignore
  assert.equal(RUFE.length, 1);
  await scheitert({ aus: w.signal }, 'ab');
  assert.equal(RUFE.length, 1, 'stopped before it began: nobody is asked');
});

test('when nothing is heard any more it gives up', async () => {
  ROLLE = [{ strom: ereignisse(), bis: 0.5 }];
  await scheitert({ still: 0.15 }, 'netz');
});

// ---------------- the key ----------------
test('what is no key is told from one, before anybody is asked', () => {
  assert.equal(IDCLAUDE.ist(KEY), '');
  assert.equal(IDCLAUDE.ist('  ' + KEY + '\n'), '');
  assert.equal(IDCLAUDE.ist(''), 'leer');
  for (const t of ['meinpasswort', 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789', KEY.slice(0, 16), KEY + ' ' + KEY]) assert.equal(IDCLAUDE.ist(t), 'form', t); // prettier-ignore
  // (keys for the administration and the sign-in of other programs are none for this)
  for (const t of ['sk-ant-admin01-' + 'x'.repeat(60), 'sk-ant-oat01-' + 'x'.repeat(60)]) assert.equal(IDCLAUDE.ist(t), 'andere', t); // prettier-ignore
});

test('a key is tried without a picture and without a question, so it costs nothing', async () => {
  ROLLE = [{ json: { type: 'model', id: 'claude-sonnet-5-6' } }];
  assert.equal(await IDCLAUDE.prueft(KEY), '');
  assert.deepEqual([RUFE[0].weg, RUFE[0].text, RUFE[0].kopf['x-api-key']], ['GET /v1/models/claude-sonnet-5-6', '', KEY]); // prettier-ignore
  ROLLE = [fehler(401, 'authentication_error', 'invalid x-api-key')];
  assert.equal(await IDCLAUDE.prueft(KEY), 'schluessel');
  ROLLE = [fehler(404, 'not_found_error', 'model')];
  assert.equal(await IDCLAUDE.prueft(KEY), 'modell');
  // (what says nothing about the key is no reason to refuse it)
  ROLLE = [fehler(529, 'overloaded_error', 'Overloaded')];
  assert.equal(await IDCLAUDE.prueft(KEY), '');
});

// ---------------- a plan that is still being written stands there already (grund/lazy/bauen.js, asked as id_bau.js asks it) ----------------
test('a plan half written is built as far as it goes, and what stands there does not move when more of it comes', async () => {
  const P = { v: 1, name: 'Tor', size: [2, 1.5, 0.4], view: { turn: 20, tilt: 8 }, mats: { h: { kind: 'wood', color: '#8a5a30' }, s: { kind: 'brick', color: '#9c5a44' } } }, // prettier-ignore
    teil = (x, mat) => ({ is: 'box', at: [x, 0.5, 0.1], size: [0.2, 1, 0.2], mat }),
    text = '```json\n' + JSON.stringify({ ...P, parts: [teil(-0.9, 'h'), teil(0.9, 's'), teil(0, 'h')] }),
    nach = (was, n) => text.split(was).slice(0, n + 1).join(was), // prettier-ignore
    rufe = q =>
      new Promise(gut => {
        globalThis.self.postMessage = gut;
        globalThis.self.onmessage({ data: { nr: 1, op: 'baue', ...structuredClone(q) } });
      }),
    links = K => Math.min(...K.L.filter(t => t.mat === 'h').flatMap(t => [...t.pos].filter((_, i) => i % 3 === 0)));
  globalThis.self = globalThis.self || {};
  await import('../../src/grund/lazy/bauen.js');
  assert.ok((await rufe({ plan: nach('{"is"', 0), halb: [] })).fehler, 'before its first part there is nothing');
  const eins = await rufe({ plan: nach('{"is"', 1) + '{"is":"bo', halb: [] }),
    zwei = await rufe({ plan: nach('{"is"', 2) + '{"is', halb: Object.keys(eins.B) });
  assert.deepEqual([eins.stuecke, zwei.stuecke], [1, 2]);
  // (its front looks to −z in the garden: what is on the left in the plan is on the right there)
  assert.ok(Math.abs(Math.max(...eins.L[0].pos.filter((_, i) => i % 3 === 0)) - 1) < 0.02, 'where the plan says, not in the middle'); // prettier-ignore
  assert.equal(links(eins), links(zwei));
  assert.deepEqual([eins.mass, zwei.mass], [P.size, P.size], 'as large as it is going to be');
  assert.ok('s' in zwei.B, 'a new surface is drawn');
  const drei = await rufe({ plan: text, halb: Object.keys(zwei.B) });
  assert.deepEqual(Object.keys(drei.B), [], 'one that was drawn before is not drawn again');
  // (whole, it stands in the middle as it always did)
  const X = (await rufe({ plan: text })).L.flatMap(t => [...t.pos].filter((_, i) => i % 3 === 0));
  assert.ok(Math.abs(Math.min(...X) + Math.max(...X)) < 1e-4);
});
