// What the program's own heap is made of in Safari's engine (V60, .github/workflows/handy.yml): Playwright's WebKit as an iPhone 12 mini loads the page, waits until the garden has stood for
// half a minute, tidies up and counts every object by its kind. On a phone Safari closes a page that takes too much: this says whom to ask for less.
//   node tools/handy/haufen.mjs <Playwright's own folder, driver/package of the Python package> <address> [seconds to wait]
import { createRequire } from 'node:module';
const pw = createRequire(import.meta.url)(process.argv[2]),
  url = process.argv[3],
  warte = +(process.argv[4] || 30),
  b = await pw.webkit.launch(),
  c = await b.newContext({ ...pw.devices['iPhone 12 Mini'], locale: 'de-DE' });
await c.addInitScript("Object.defineProperty(navigator, 'webdriver', { get: () => false })");
const g = await c.newPage(),
  sitzung = g._connection.toImpl(g).delegate._session; // (Playwright's own line to the engine's inspector)
await g.goto(url, { waitUntil: 'commit', timeout: 60000 });
await g.waitForFunction('window.GAME && GAME.loaded && GAME.loaded()', null, { timeout: 900000, polling: 2000 });
await g.waitForTimeout(warte * 1000);
await sitzung.send('Heap.enable').catch(() => {});
await sitzung.send('Heap.gc').catch(() => {});
const { snapshotData } = await sitzung.send('Heap.snapshot'),
  S = JSON.parse(snapshotData),
  N = S.nodes,
  je = S.version >= 2 ? 4 : 3, // number, size, kind (, marks)
  L = new Map();
let mb = 0;
for (let i = 0; i < N.length; i += je) {
  const k = S.nodeClassNames[N[i + 2]],
    q = L.get(k) || L.set(k, [0, 0]).get(k);
  q[0] += N[i + 1];
  q[1]++;
  mb += N[i + 1];
}
console.log('kinds', L.size, 'objects', N.length / je, 'MB', (mb / 1e6).toFixed(1));
for (const [k, q] of [...L].sort((x, y) => y[1][0] - x[1][0]).slice(0, 45))
  console.log((q[0] / 1e6).toFixed(1).padStart(8), String(q[1]).padStart(8), k);
console.log(
  await g.evaluate('JSON.stringify({ netze: window.NETZLEICHT && NETZLEICHT.S, bilder: window.TEX2 && TEX2.leicht })')
);
await b.close();
