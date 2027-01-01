// A thing out of a picture with all its sides, from a free demo (src/grund/ideen/id_dienst.js). The demos are played here by a small server that speaks the protocol of Gradio as the
// real ones do; no test ever asks those. What the window makes of it is tried in the browser (test/planer_ideen_dienst.py).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { IDDIENST } from '../../src/grund/ideen/id_dienst.js';

const feld = (id, type, label, mehr = {}) => ({ id, type, props: { label, ...mehr } }),
  FELDER = [
    feld(1, 'image', 'Image Prompt'),
    feld(2, 'slider', 'Seed', { value: 0, minimum: 0, maximum: 2 }),
    feld(3, 'checkbox', 'Randomize Seed', { value: true }),
    feld(4, 'radio', 'Resolution', { value: '512', choices: [['512', '512'], ['1024', '1024']] }), // prettier-ignore
    feld(5, 'slider', 'Decimation Target', { value: 500000, minimum: 100000, maximum: 500000 }),
    feld(6, 'slider', 'Texture Size', { value: 2048, minimum: 1024, maximum: 4096 }),
    feld(7, 'textbox', 'Something new', { value: 'as it was' }),
    feld(8, 'state', undefined),
  ],
  plan = (ruf, mehr = []) => ({
    api_prefix: '/gradio_api',
    components: FELDER,
    dependencies: [...mehr, { id: 7, api_name: ruf, inputs: [1, 2, 3, 4, 5, 6, 7, 8] }],
  }),
  warte = ms => new Promise(r => setTimeout(r, ms));

// ---------------- what they say, and how they are asked ----------------
test('a refusal of theirs becomes one of ours: when it goes on is kept, what costs money is not passed on', () => {
  const z = IDDIENST.deute('You have exceeded your free GPU quota (45s requested vs. 0s left). Try again in 21:57:03 or subscribe to PRO'); // prettier-ignore
  assert.deepEqual([z.grund, z.wieder], ['zeit', 21 * 3600 + 57 * 60 + 3]);
  assert.ok(!/PRO|subscribe/.test(z.message + (z.text || '')));
  assert.deepEqual([IDDIENST.deute('You have reached your daily runs limit').grund, IDDIENST.deute('daily limit').wieder], ['zeit', 0]); // prettier-ignore
  assert.equal(IDDIENST.deute('No GPU was available after 60s').grund, 'voll');
  assert.equal(IDDIENST.deute('').grund, 'nichts');
});

test('the fields of a call are filled by what stands beside them, within their bounds; what is not known stays as it was', () => {
  const a = IDDIENST.anruf(plan('image_to_glb'), 'image_to_glb', { path: 'x' }, 9);
  assert.equal(a.fn_index, 7);
  assert.deepEqual(a.data, [{ path: 'x' }, 2, false, '1024', 100000, 1024, 'as it was', null]);
  const ohne = plan('image_to_glb');
  ohne.components = FELDER.map(k => (k.id === 4 ? { ...k, props: { ...k.props, choices: [['512', '512']] } } : k));
  assert.equal(IDDIENST.anruf(ohne, 'image_to_glb').data[3], '512', 'what one can only choose is never made up');
  assert.equal(IDDIENST.anruf(plan('image_to_glb'), 'generate'), null);
});

test('the model is found wherever it lies in the answer', () => {
  assert.equal(IDDIENST.glb([{ video: { path: '/tmp/a.mp4' } }, { value: { path: '/tmp/b.GLB' } }]), '/tmp/b.GLB');
  assert.equal(IDDIENST.glb([null, 'text', { path: '/tmp/a.png' }]), '');
});

// ---------------- one after the other, against a played demo ----------------
const LISTE = [...IDDIENST.LISTE],
  GLB = Buffer.concat([Buffer.from('glTF'), Buffer.alloc(200000, 7)]);
let S,
  ADR = '',
  ROLLE = {},
  RUFE = [];
before(async () => {
  S = http.createServer(async (q, a) => {
    const [, demo, ...r] = q.url.split('?')[0].split('/'),
      was = r.join('/'),
      wie = ROLLE[demo] || {},
      L = [];
    for await (const b of q) L.push(b);
    RUFE.push({ demo, was, auth: q.headers.authorization || '', keks: q.headers.cookie || '', b: Buffer.concat(L) });
    const json = (o, code = 200) => (a.writeHead(code, { 'content-type': 'application/json' }), a.end(JSON.stringify(o))); // prettier-ignore
    if (wie.zu) return json({ detail: 'asleep' }, 503);
    if (was === 'config') return json(wie.plan || plan(LISTE.find(d => d.id === demo).ruf));
    if (was === 'gradio_api/upload') return json(['/tmp/gradio/ab/ding.png']);
    if (was === 'gradio_api/queue/join') {
      if (wie.fremd && q.headers.authorization) return json({ detail: 'Unauthorized' }, 401);
      return wie.voll ? json({ detail: 'Queue is full' }, 503) : json({ event_id: 'e1' });
    }
    if (was === 'gradio_api/queue/data') {
      a.writeHead(200, { 'content-type': 'text/event-stream' });
      const sag = o => a.write('data: ' + JSON.stringify(o) + '\n\n');
      sag({ msg: 'estimation', event_id: 'e1', rank: 2 });
      // (somebody else's message, and one that arrives in two pieces)
      sag({ msg: 'process_completed', event_id: 'anders', success: true, output: { data: [] } });
      const s = 'data: ' + JSON.stringify({ msg: 'process_starts', event_id: 'e1', eta: 12 }) + '\n\n';
      a.write(s.slice(0, 25));
      await warte(15);
      a.write(s.slice(25));
      if (wie.haengt) return;
      const ende = wie.nein
        ? { success: false, output: { error: wie.nein } }
        : { success: true, output: { data: [{ path: '/tmp/gradio/cd/modell.glb' }] } };
      sag({ msg: 'process_completed', event_id: 'e1', ...ende });
      return a.end();
    }
    if (was.startsWith('gradio_api/file=')) {
      const b = wie.murks ? Buffer.from('<html>') : GLB;
      a.writeHead(200, { 'content-length': b.length });
      return a.end(b);
    }
    json({});
  });
  await new Promise(r => S.listen(0, '127.0.0.1', r));
  ADR = 'http://127.0.0.1:' + S.address().port + '/';
  IDDIENST.LISTE.forEach((d, i) => (IDDIENST.LISTE[i] = { ...d, host: ADR + d.id }));
});
after(() => {
  LISTE.forEach((d, i) => (IDDIENST.LISTE[i] = d));
  S.closeAllConnections();
  S.close();
});
const bild = new Blob([Buffer.from('png')], { type: 'image/png' }),
  geh = (rolle, mehr = {}) => ((ROLLE = rolle), (RUFE = []), IDDIENST.mache({ bild, ...mehr })),
  gefragt = () => [...new Set(RUFE.map(r => r.demo))],
  nein = (rolle, mehr) => geh(rolle, mehr).then(() => 'ein Modell', e => e); // prettier-ignore

test('the addresses are those of the demos, each with its page to read about it', () => {
  for (const d of LISTE) assert.ok(/^https:\/\/[a-z0-9-]+\.hf\.space$/.test(d.host) && d.seite.startsWith('https://huggingface.co/spaces/'), d.id); // prettier-ignore
});

test('a picture goes there, a model comes back, and one hears how far it is', async () => {
  const S = [],
    r = await geh({}, { samen: 1, sag: s => S.push(s) });
  assert.equal(r.von.id, 'upsampler');
  assert.equal(r.datei.size, GLB.length);
  assert.deepEqual([...new Set(S.map(s => s.was))], ['hin', 'wartet', 'rechnet', 'holt']);
  assert.deepEqual([S.find(s => s.was === 'wartet').vor, S.find(s => s.was === 'rechnet').rest], [2, 12]);
  assert.equal(S.at(-1).teil, 1);
  assert.deepEqual(gefragt(), ['upsampler']);
  assert.equal(JSON.parse(RUFE.find(q => q.was.endsWith('join')).b).data[1], 1, 'another number for another try');
  assert.ok(RUFE.every(q => !q.keks && !q.auth));
});

test('the key of who is signed in goes to the one call it is for', async () => {
  await geh({}, { konto: 'hf_x' });
  assert.deepEqual(RUFE.filter(q => q.auth).map(q => [q.was, q.auth]), [['gradio_api/queue/join', 'Bearer hf_x']]); // prettier-ignore
  assert.equal((await nein({ upsampler: { fremd: true } }, { konto: 'hf_alt' })).grund, 'konto');
});

test('one that is closed, full or made nothing is followed by the next; no time left ends it', async () => {
  for (const wie of [
    { zu: true },
    { voll: true },
    { murks: true },
    { nein: 'RuntimeError' },
    { plan: plan('something_else') },
  ]) {
    // prettier-ignore
    const r = await geh({ upsampler: wie });
    assert.equal(r.von.id, 'turbo', JSON.stringify(Object.keys(wie)));
  }
  const e = await nein({ upsampler: { nein: 'exceeded your GPU quota. Try again in 1:00:00' } });
  assert.deepEqual([e.grund, e.wieder, gefragt()], ['zeit', 3600, ['upsampler']]);
  // (the one that says when it goes on is worth more than one that is merely closed)
  const f = await nein({ upsampler: { voll: true }, turbo: { zu: true }, trellis: { zu: true } });
  assert.deepEqual([f.grund, gefragt()], ['voll', ['upsampler', 'turbo', 'trellis']]);
});

test('whoever stops is let go at once, and the machine there is told', async () => {
  const k = new AbortController(),
    t = Date.now();
  setTimeout(() => k.abort(), 120);
  const e = await nein({ upsampler: { haengt: true } }, { aus: k.signal });
  assert.equal(e.grund, 'ab');
  assert.ok(Date.now() - t < 1500);
  for (let i = 0; i < 40 && !RUFE.some(q => q.was.endsWith('cancel')); i++) await warte(25);
  const c = RUFE.find(q => q.was.endsWith('cancel'));
  assert.equal(JSON.parse(c.b).event_id, 'e1');
  assert.deepEqual(gefragt(), ['upsampler']);
  assert.equal((await nein({}, { aus: AbortSignal.abort() })).grund, 'ab');
});
