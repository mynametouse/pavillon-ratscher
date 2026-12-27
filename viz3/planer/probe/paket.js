// probe: a packet as a drawing from above, without any service – to see at a glance what is in it. …/planer/probe/paket.html?b=hang (one of beispiele/)
import { GRUND } from '../../src/grund/grund_schema.js';
import { T } from '../../src/grund/grund_text.js';
const FARBE = { haus: '#b9654a', baum: '#5b8a4a88', strauch: '#7aa35c88', hecke: '#3f6b3a', zaun: '#7d6a4c', mauer: '#8a8780', weg: '#cbb893', wasser: '#5d95b8', flaeche: '#ddd2b4' };
const b = new URLSearchParams(location.search).get('b') || 'eben';
const r = GRUND.lies(await (await fetch(`../beispiele/${b.replace(/[^a-z-]/g, '')}.json`)).text());
const c = document.body.appendChild(document.createElement('canvas')),
  g = c.getContext('2d');
c.width = innerWidth;
c.height = innerHeight;
c.style.display = 'block';
if (!r.paket) document.body.textContent = r.fehler.join(' ');
else {
  const p = r.paket,
    h = GRUND.hoehe(p),
    s = Math.min(c.width / 120, c.height / 80),
    X = x => c.width / 2 + x * s,
    Y = y => c.height / 2 - y * s;
  // the ground: lighter is higher
  const z = [];
  for (let y = -40; y < 40; y += 2) for (let x = -60; x < 60; x += 2) z.push([x, y, h(x, y)]);
  const lo = Math.min(...z.map(q => q[2])),
    hi = Math.max(...z.map(q => q[2]), lo + 0.5);
  for (const [x, y, v] of z) {
    g.fillStyle = `hsl(88 26% ${(72 + (18 * (v - lo)) / (hi - lo)).toFixed(1)}%)`;
    g.fillRect(X(x) - 0.5, Y(y + 2) - 0.5, 2 * s + 1, 2 * s + 1);
  }
  const zug = (L, zu) => {
    g.beginPath();
    L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])));
    if (zu) g.closePath();
  };
  const male = (d, blass) => {
    g.globalAlpha = blass ? 0.45 : 1;
    g.fillStyle = g.strokeStyle = FARBE[d.typ];
    if (d.x !== undefined) (g.beginPath(), g.arc(X(d.x), Y(d.y), (d.krone / 2) * s, 0, 7), g.fill());
    else if (d.grundriss || d.umriss) (zug(d.grundriss || d.umriss, true), g.fill());
    else ((g.lineWidth = Math.max(1.5, (d.breite || 0.15) * s)), zug(d.linie), g.stroke());
  };
  const U = p.umgebung || {};
  for (const [k, typ] of [['wege', 'weg'], ['wasser', 'wasser'], ['haeuser', 'haus']]) for (const d of U[k] || []) male({ ...d, typ }, true); // prettier-ignore
  for (const [x, y, krone] of U.baeume || []) male({ typ: 'baum', x, y, krone }, true);
  const REIHE = ['flaeche', 'weg', 'wasser', 'mauer', 'zaun', 'hecke', 'haus', 'strauch', 'baum'];
  for (const d of [...p.bestand].sort((a, q) => REIHE.indexOf(a.typ) - REIHE.indexOf(q.typ))) male(d);
  g.globalAlpha = 1;
  g.strokeStyle = '#c33';
  g.lineWidth = 2;
  zug(p.grenze, true);
  g.stroke();
  g.fillStyle = '#23301f';
  g.font = '600 17px system-ui, sans-serif';
  g.fillText(`${p.name} · ${T('{f} m², Umfang {u} m', { f: Math.round(GRUND.inhalt(p.grenze)), u: Math.round(GRUND.umfang(p.grenze)) })}`, 16, 28);
}
window.PROBE_FERTIG = true;
