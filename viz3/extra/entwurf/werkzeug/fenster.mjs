// the window of the wishes in a small page of its own, driven from the command line (from the root of the repo):
//   timeout 170 bash tools/browser_lock.sh node viz3/extra/entwurf/werkzeug/fenster.mjs <tag> <plot of gelaende.mjs> [WxH] ['{"auf":{"zeig":"selbstversorger"},"dunkel":true,"ruhig":false,"dpr":2}'] step …   → $AUS/f-<tag>-<name>.png (AUS: /tmp/entwurf)
//   steps: bild:name  klick:css  ueber:css  ruhig (wait until nothing is calculated)  warte:ms  js:expr (F = the window, F.S its state)  zieh:id@dx,dy[@halt] (metres)  los  taste:key  neuladen
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node-tools/')('playwright');
const VIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), OUT = process.env.AUS || '/tmp/entwurf';
fs.mkdirSync(OUT, { recursive: true });
let [tag, ort, ...ST] = process.argv.slice(2), W = 1280, H = 631, opt = {};
if (/^\d+x\d+$/.test(ST[0] || '')) [W, H] = ST.shift().split('x').map(Number);
if ((ST[0] || '')[0] === '{') opt = JSON.parse(ST.shift());
const ART = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', svg: 'image/svg+xml' };
const SEITE = `<!doctype html><html lang="de" ${opt.ruhig === false ? '' : 'data-look="ruhig"'}><meta charset="utf-8"><title>x</title><link rel="stylesheet" href="/shell/css/layout.css"><link rel="stylesheet" href="/shell/css/gestalten.css"><link rel="stylesheet" href="/shell/css/ruhig.css"><body style="margin:0"><script type="module">
import { ENTFENSTER } from '/src/entwurf/entwurf_fenster.js'; import { ENTWANDEL } from '/src/entwurf/entwurf_wandel.js'; import { ENTWUNSCH } from '/src/entwurf/entwurf_wuensche.js'; import { FELD } from '/extra/entwurf/gelaende.mjs';
Object.assign(window, { ENTWANDEL, ENTWUNSCH, pausen: [], letzte: performance.now() });
(function tick() { const t = performance.now(); if (t - letzte > 120) pausen.push(Math.round(t - letzte)); window.letzte = t; requestAnimationFrame(tick); })();
const gem = JSON.parse(localStorage.getItem('w') || '{}');
const OHNE = ['gewaechs', 'huehner', 'schafe', 'acker'];
window.auf = (mehr = {}) => window.F = ENTFENSTER.oeffne({ site: FELD['${ort}'](), ...gem, foto: (a, id, w) => a === 'wunsch' ? '' : '/planer/beispiele/bilder/' + (a === 'thema' ? 'v-' : 'ecke-') + id + '-' + w + '.webp', legen: D => (window.gelegt = D.K.id), merke: x => (window.gemerkt = x, localStorage.setItem('w', JSON.stringify(x))), ...mehr });
auf(${JSON.stringify(opt.auf || {})});
</script></body></html>`;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/x.html') return r.writeHead(200, { 'content-type': 'text/html' }).end(SEITE); const f = path.join(VIZ, u); fs.readFile(f, (e, d) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': ART[u.split('.').pop()] || 'application/octet-stream' }).end(d)); }).listen(0);
await new Promise(f => srv.on('listening', f));
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: opt.dpr || 1, colorScheme: opt.dunkel ? 'dark' : 'light' }), p = await ctx.newPage(), err = [];
p.on('pageerror', e => err.push('PAGE ' + String(e.stack || e).slice(0, 500))); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && err.push('CON ' + m.text().slice(0, 300)));
const ruhig = async (ms = 60000) => { await p.waitForFunction('window.F && F.S.L && (F.S.D || F.S.fehlt) && !F.S.rechnet && !F.S.wandelt', null, { timeout: ms }); await p.waitForTimeout(500); };
await p.goto(`http://127.0.0.1:${srv.address().port}/x.html`);
for (const s of ST) {
  const [k, ...r] = s.split(':'), a = r.join(':'), t = Date.now();
  try {
    if (k === 'bild') await p.screenshot({ path: `${OUT}/f-${tag}-${a}.png` });
    else if (k === 'klick') await p.locator(a).first().click({ timeout: 5000 });
    else if (k === 'ueber') await p.locator(a).first().hover({ timeout: 5000 });
    else if (k === 'ruhig') { await ruhig(); console.log('ruhig nach', Date.now() - t, 'ms'); }
    else if (k === 'warte') await p.waitForTimeout(+a);
    else if (k === 'js') console.log(a.slice(0, 60), '→', JSON.stringify(await p.evaluate(a)));
    else if (k === 'taste') await p.keyboard.press(a);
    else if (k === 'neuladen') await p.reload();
    else if (k === 'zieh') { const [id, d, x] = a.split('@'), [dx, dy] = d.split(',').map(Number); const q = await p.evaluate(([id, dx, dy]) => { const r = document.querySelector('.ew-plan').getBoundingClientRect(), P = ENTWANDEL.platz(F.S.D, id), a = F.tisch.hin(P.m), b = F.tisch.hin([P.m[0] + dx, P.m[1] + dy]); return [a[0] + r.left, a[1] + r.top, b[0] + r.left, b[1] + r.top]; }, [id, dx, dy]); await p.mouse.move(q[0], q[1]); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(q[0] + ((q[2] - q[0]) * i) / 8, q[1] + ((q[3] - q[1]) * i) / 8); if (x === 'halt') { await p.waitForTimeout(200); } else await p.mouse.up(); }
    else if (k === 'los') await p.mouse.up();
  } catch (e) { console.log('SCHRITT', s, String(e).slice(0, 300)); }
}
console.log('Pausen', JSON.stringify(await p.evaluate('pausen')).slice(0, 300)); if (err.length) console.log(err.slice(0, 6).join('\n'));
await b.close(); srv.close();
