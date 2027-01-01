// V63: on a phone a recording is unpacked when it is wanted (src/audio/ton_lager.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tonLager, GLEICH } from '../../src/audio/ton_lager.js';

// (until it is so, and a breath more: on a machine with its hands full the unpacking came after any fixed time)
const ruhe = async (fertig = () => true) => {
  for (let i = 0; i < 800 && !fertig(); i++) await new Promise(r => setTimeout(r, 5));
  await new Promise(r => setTimeout(r, 5));
};
function welt({ tot = new Set() } = {}) {
  const geholt = [],
    gebaut = [];
  globalThis.fetch = async u => {
    geholt.push(u);
    if (tot.has(u)) return { ok: false };
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
  };
  globalThis.OfflineAudioContext = class {
    constructor(k, n, rate) {
      gebaut.push(rate);
    }
    decodeAudioData(ab, ja) {
      setTimeout(() => ja({ length: 1000, numberOfChannels: 1 }), 1);
    }
  };
  return { geholt, gebaut, tot };
}
const MAN = [
  { file: 'step_grass_01.mp3', kind: 'step_grass' },
  { file: 'step_grass_02.mp3', kind: 'step_grass' },
  { file: 'amb_wind.mp3', kind: 'amb_wind' },
  { file: 'owl_01.mp3', kind: 'owl' },
  { file: 'owl_02.mp3', kind: 'owl' },
];

test('Schritte und Türen gleich, alles andere erst, wenn es jemand hören will – und nur einmal', async () => {
  const w = welt(),
    BUF = {},
    L = tonLager({ ctx: {}, man: MAN, basis: 'snd/', da: (k, b) => (BUF[k] ||= []).push(b) });
  await ruhe(() => BUF.step_grass?.length === 2);
  assert.deepEqual(w.geholt, ['snd/step_grass_01.mp3', 'snd/step_grass_02.mp3']);
  assert.equal(BUF.step_grass.length, 2);
  assert.equal(BUF.owl, undefined);
  L.hole('owl');
  L.hole('owl');
  L.hole('gibt es nicht');
  await ruhe(() => BUF.owl?.length === 2);
  assert.equal(BUF.owl.length, 2);
  assert.equal(w.geholt.length, 4);
  assert.deepEqual(w.gebaut, [24000], 'ein einziger Auspacker, halb so fein');
  assert.equal(L.S.n, 4);
  assert.ok(GLEICH.test('door_open') && !GLEICH.test('amb_birds_day'));
});

test('ein Satz wird geholt, wenn ihn jemand sagt; die letzten vier bleiben, ein verpasster wird noch einmal versucht', async () => {
  const w = welt({ tot: new Set(['v/s1.mp3']) }),
    L = tonLager({ ctx: {}, man: [], saetze: [1, 2, 3, 4, 5, 6].map(i => ({ id: 's' + i, file: `v/s${i}.mp3` })) });
  assert.equal(w.geholt.length, 0);
  assert.ok(L.kennt('s1') && !L.kennt('s9'));
  assert.equal(await L.satz('s9'), null);
  assert.equal(await L.satz('s1'), null);
  w.tot.clear();
  assert.ok(await L.satz('s1'));
  for (const i of [2, 3, 4]) await L.satz('s' + i);
  const n = w.geholt.length;
  await L.satz('s1');
  assert.equal(w.geholt.length, n, 'noch da');
  await L.satz('s5'); // (s2 has not been said for the longest time)
  await L.satz('s2');
  assert.equal(w.geholt.length, n + 2);
});

test('ein Browser ohne eigenen Auspacker nimmt den, der spielt', async () => {
  welt();
  globalThis.OfflineAudioContext = class {
    constructor() {
      throw new Error('nein');
    }
  };
  let n = 0;
  const ctx = { decodeAudioData: (ab, ja) => (n++, ja({ length: 10, numberOfChannels: 2 })) },
    BUF = {};
  tonLager({ ctx, man: MAN, da: (k, b) => (BUF[k] ||= []).push(b) });
  await ruhe(() => BUF.step_grass?.length === 2);
  assert.equal(n, 2);
  assert.equal(BUF.step_grass.length, 2);
});

test('eine leichtere Fassung zuerst; was fehlt oder kaputt ist, kommt, wie es ist – und an einem Rechner in voller Feinheit', async () => {
  const w = welt({ tot: new Set(['leicht/owl_02.mp3']) }),
    BUF = {},
    L = tonLager({
      ctx: {},
      man: MAN,
      basis: 'snd/',
      rate: 48000,
      leicht: u => (/owl|wind/.test(u) ? u.replace('snd/', 'leicht/') : null),
      da: (k, b) => (BUF[k] ||= []).push(b),
    });
  L.hole('owl');
  await ruhe(() => BUF.owl?.length === 2);
  assert.deepEqual(w.geholt.slice(2), ['leicht/owl_01.mp3', 'leicht/owl_02.mp3', 'snd/owl_02.mp3']);
  assert.equal(BUF.owl.length, 2);
  assert.deepEqual(w.gebaut, [48000]);
  w.tot.add('leicht/amb_wind.mp3').add('snd/amb_wind.mp3');
  L.hole('amb_wind');
  await ruhe(() => w.geholt.length >= 7);
  assert.deepEqual(w.geholt.slice(5), ['leicht/amb_wind.mp3', 'snd/amb_wind.mp3'], 'gar nicht da: kein drittes Mal');
});
