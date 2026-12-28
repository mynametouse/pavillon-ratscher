// probe: the land up to 15 km around a place, as it is laid onto the far ground: …/planer/probe/ferne.html        docs/planer/ferne.md
//   ?ort=weimar   one of the public places below, or a made-up one (muster=eben|hang|l-form)      ?lat=…&lon=…   any place      &tag=150   the day of the year
// Three squares, one inside the other: ± 512 m, ± 2.6 km, ± 16.4 km, lit from the north west. window.PROBE = { land, zeiten } once it is done (window.PROBE_FERTIG)
import { T } from '../../src/grund/grund_text.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { FERNEREIN } from '../../src/grund/ferne/ferne_rein.js';
import { FERNEDATEN } from '../../src/grund/ferne/ferne_daten.js';

const ORTE = {
  weimar: ['Park an der Ilm, Weimar', 50.9776, 11.3353],
  schwangau: ['Kurpark Schwangau', 47.5779, 10.7363, 790],
  potsdam: ['Park Sanssouci, Potsdam', 52.4037, 13.0386],
  eutin: ['Schlossgarten Eutin', 54.1374, 10.6183],
  muenchen: ['Hofgarten München', 48.1431, 11.5797],
  schwetzingen: ['Schlossgarten Schwetzingen', 49.3838, 8.5703],
};
const q = new URLSearchParams(location.search),
  tag = +q.get('tag') || 150;
document.head.appendChild(document.createElement('style')).textContent = `
  * { box-sizing: border-box } body { margin: 0; padding: 12px 16px; background: #f4f3ec; color: #23301f; font: 14px/1.45 system-ui, "Segoe UI", Roboto, sans-serif }
  h1 { font-size: 18px; margin: 0 0 8px } .drei { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px } canvas { width: 100%; display: block; border-radius: 6px } a { color: #3f6b3a; margin-right: 12px }`;
const el = (art, e, text) => Object.assign(e.appendChild(document.createElement(art)), { textContent: text || '' }),
  ganz = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
el('h1', document.body, T('Die weite Landschaft aus den offenen Karten'));
const wahl = el('p', document.body);
for (const [k, o] of Object.entries(ORTE)) el('a', wahl, o[0]).href = `?ort=${k}&tag=${tag}`;
const sagt = el('p', document.body, T('Die Karten werden geholt …')),
  drei = el('div', document.body);
drei.className = 'drei';

(async () => {
  const o = ORTE[q.get('ort')] || ORTE.weimar,
    ort = q.has('lat') ? { lat: +q.get('lat'), lon: +q.get('lon') } : { lat: o[1], lon: o[2] },
    netz = NETZ.mach({}),
    zeiten = {},
    miss = async (n, f) => {
      const t = performance.now(),
        r = await f();
      zeiten[n] = Math.round(performance.now() - t);
      return r;
    },
    land = await miss('holen', () => FERNEDATEN.hole(ort, { netz }));
  if (!land) throw Error(T('Kein Dienst antwortet.'));
  const h = FERNEREIN.hoehen({ nah: () => NaN, felder: land.hoehen });
  FERNEREIN.stelle({
    neigung: (x, y) => [(h(x + 60, y) - h(x - 60, y)) / 120, (h(x, y + 60) - h(x, y - 60)) / 120],
    gross: +q.get('gross') || 1,
  });
  for (const [n, halb] of [
    [1024, 512],
    [1024, 2560],
    [1024, 16384],
  ]) {
    // prettier-ignore
    const B = FERNEREIN.bild(n, halb),
      s = (2 * halb) / n;
    await miss(`legen ${halb}`, () => ganz(FERNEDATEN.lege(B, land, { hoehe: h, nn: +q.get('nn') || o[3] || 200 })));
    await miss(`streuen ${halb}`, () =>
      ganz(FERNEREIN.streue(B, { wiesen: land.wiesen, kiste: halb < 3000 ? land.kiste : null }))
    );
    const P = await miss(`malen ${halb}`, () => ganz(FERNEREIN.male(B, tag))),
      c = el('canvas', drei),
      g = c.getContext('2d'),
      I = g.createImageData((c.width = n), (c.height = n));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = ((n - 1 - j) * n + i) * 4,
          b = (j * n + i) * 4,
          x = (i + 0.5) * s - halb,
          y = halb - (j + 0.5) * s,
          d = Math.max(20, s * 2),
          l = Math.max(
            0.55,
            Math.min(1.45, 1 + (1.6 * (h(x + d, y) - h(x - d, y) - h(x, y + d) + h(x, y - d))) / (2 * d))
          );
        for (let k = 0; k < 3; k++) I.data[b + k] = P[a + k] * (l || 1);
        I.data[b + 3] = 255;
      }
    g.putImageData(I, 0, 0);
  }
  sagt.textContent = `${o[0]} · ${netz.zahl.anfragen} Kacheln · ${(netz.zahl.bytes / 1e6).toFixed(2)} MB · ${T('Wiesen')} ${Math.round(land.wiesen * 100)} %`;
  window.PROBE = { land, zeiten, zahl: netz.zahl };
})()
  .catch(e => {
    sagt.textContent = e.message;
    window.PROBE = { fehler: e.message };
  })
  .finally(() => (window.PROBE_FERTIG = true));
