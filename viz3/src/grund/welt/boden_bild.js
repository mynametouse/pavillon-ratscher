// ===================== planer: what the packet's ways, areas and waters look like from above (BODENBILD) =====================
// Painted into the picture of the near ground (garden/env.js, 240 m round the origin): the picture gets the colour, the mask says „no grass here“ (its red channel) – the
// shader lays a fine grain over it. Of the property itself and of the surroundings alike.
//   BODENBILD.male(g, toPx, mass)     the colours         BODENBILD.maske(g, toPx, mass)   the mask        mass: pixels per metre
//   BODENBILD.FARBE                   { surface: colour }  (grass, meadow and lawn have none: the ground's own shader draws them)
import { BAUGITTER } from '../bau/bau_boden_gitter.js';
import { BAUZUG } from '../bau/bau_boden_zug.js';
import { BELAGREIN } from './belag_rein.js';
export const BODENBILD = (() => {
  const P = window.GRUNDSTUECK,
    U = P.umgebung || {};
  const FARBE = {
    asphalt: '#6a6966', beton: '#96938c', pflaster: '#8b847a', platten: '#9f988e', kies: '#a59e8f', schotter: '#8a8884', erde: '#6f5c46', holz: '#8a7458',
    terrasse: '#9f988e', hof: '#8b847a', parkplatz: '#6a6966', sand: '#d8c79c', beet: '#6a5238', acker: '#9b8656', wald: '#4d5c36', wasser: '#55665c',
  }; // prettier-ignore
  const BREIT = { weg: 1.2, wasser: 1 },
    SAUM = 0.14; // metres: what lies on top hides the soft edge of the picture, the grass grows up to it
  const weich = { acker: 1, wald: 1, wiese: 1 }; // painted, but things grow there
  const LIEGT = new Set(BELAGREIN.dinge(P).map(q => q.von)); // … as slabs, gravel, asphalt on top of this picture (belag.js)
  const DINGE = [
    ...(U.flaechen || []).map(von => ({ von, d: { ...von, typ: 'flaeche' } })),
    ...(U.wasser || []).map(von => ({ von, d: { ...von, typ: 'wasser' } })),
    ...(U.wege || []).map(von => ({ von, d: { ...von, typ: 'weg' } })),
    ...P.bestand.filter(d => d.typ === 'flaeche' || d.typ === 'wasser' || d.typ === 'weg').map(d => ({ von: d, d })),
  ].map(({ von, d }) => ({ d, art: d.typ === 'weg' ? d.belag || 'kies' : d.typ === 'wasser' ? 'wasser' : (/^(hof|terrasse|parkplatz)$/.test(d.art) && d.belag) || d.art, schmal: LIEGT.has(von) ? SAUM : 0 })); // prettier-ignore
  // (the tone a yard has on the photo: baeume/boden_fund.js)
  const getoent = (f, ton) => {
    const c = Array.isArray(ton) && /^#[0-9a-f]{6}$/i.exec(f);
    return c ? `rgb(${[1, 3, 5].map((k, i) => Math.round(Math.min(255, parseInt(f.slice(k, k + 2), 16) * ton[i] ** (1 / 2.2))))})` : f; // prettier-ignore
  };
  // an outline a little further in (null: too narrow for it)
  const innen = (P, r) => BAUZUG.einzug(BAUGITTER.flaeche(P) < 0 ? P.slice().reverse() : P, r);
  function zug(g, toPx, L, zu) {
    g.beginPath();
    L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...toPx(q[0], q[1])));
    if (zu) g.closePath();
  }
  // (ufer: how much wider than its water a brook is painted, m)
  function alle(g, toPx, mass, farbe, ufer = 0) {
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    for (const { d, art, schmal } of DINGE) {
      const f = farbe(art, d);
      if (!f) continue;
      g.fillStyle = g.strokeStyle = f;
      if (d.umriss) {
        zug(g, toPx, (schmal && innen(d.umriss, schmal)) || d.umriss, true);
        g.fill();
      } else {
        g.lineWidth = Math.max(0.3, (d.breite || BREIT[d.typ] || 1) + (art === 'wasser' ? ufer : -2 * schmal)) * mass;
        zug(g, toPx, d.linie, false);
        g.stroke();
      }
    }
  }
  // the wet earth along a brook and round a pond, under the water itself
  function ufer(g, toPx, mass, farbe, breit) {
    g.strokeStyle = farbe;
    for (const { d, art } of DINGE) {
      if (art !== 'wasser' || d.art === 'becken') continue;
      g.lineWidth = (d.umriss ? breit : (d.breite || BREIT.wasser) + breit) * mass;
      zug(g, toPx, d.umriss || d.linie, !!d.umriss);
      g.stroke();
    }
  }
  // ---------------- the land around, where no aerial photo lies on it ----------------
  // One green for all of it is a painted board from above. So every lawn round about has a green of its own and the tracks of the mower, along the fence the grass it does not
  // reach; a meadow is drier; and what stands there has a dark foot, whatever the hour.
  const los = (x, y, k) => {
    const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  const GRUEN = {
    rasen: [79.5, 28, 40.5, 1],
    gras: [78, 27, 40, 1],
    wiese: [73, 27, 41, 0],
    weide: [77, 27, 42, 0],
    obstwiese: [76, 27, 40.5, 0],
  }; // hue, saturation, lightness; mown
  function rasen(g, toPx, mass) {
    for (const d of U.flaechen || []) {
      const G = d.umriss && GRUEN[d.art];
      if (!G) continue;
      const [x, y] = d.umriss[0],
        r = k => los(x, y, k) - 0.5;
      g.save();
      zug(g, toPx, d.umriss, true);
      g.fillStyle = `hsl(${G[0] + 9 * r(1)} ${G[1] + 9 * r(2)}% ${G[2] + 6 * r(3)}%)`;
      g.fill();
      if (G[3]) {
        const bahn = 0.012 + 0.034 * los(x, y, 4); // (one mows in lines, another as it comes)
        g.clip();
        // up and down along the longest side, half a metre at a time
        let l = 0,
          w = 0;
        d.umriss.forEach((a, i) => {
          const b = d.umriss[(i + 1) % d.umriss.length],
            q = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (q > l) [l, w] = [q, Math.atan2(b[1] - a[1], b[0] - a[0])];
        });
        const [px, py] = toPx(x, y),
          R = 1.6 * l * mass,
          s = 0.55 * mass;
        g.translate(px, py);
        g.rotate(-w);
        for (let i = -Math.ceil(R / s); i * s < R; i++) {
          g.fillStyle = i & 1 ? `rgba(236,240,190,${bahn})` : `rgba(24,44,6,${bahn})`;
          g.fillRect(-R, i * s, 2 * R, s);
        }
        g.rotate(w);
        g.translate(-px, -py);
        g.strokeStyle = 'rgba(52,68,26,0.13)';
        for (const b of [0.5, 1]) {
          g.lineWidth = b * mass;
          zug(g, toPx, d.umriss, true);
          g.stroke();
        }
      }
      g.restore();
    }
  }
  function fuss(g, toPx, mass) {
    const saum = (L, zu, breit, W, f) => {
      g.strokeStyle = f;
      for (const w of W) {
        g.lineWidth = (breit + 2 * w) * mass;
        zug(g, toPx, L, zu);
        g.stroke();
      }
    };
    g.save();
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    for (const d of U.haeuser || [])
      if (d.grundriss) saum(d.grundriss, true, 0, [0.25, 0.55, 0.95, 1.5], 'rgba(34,40,16,0.1)');
    for (const d of U.linien || [])
      if (d.linie && d.typ !== 'zaun') saum(d.linie, false, d.breite || 0.5, [0.15, 0.4, 0.75], 'rgba(34,40,16,0.13)');
    for (const [x, y, k] of U.baeume || []) {
      const [px, py] = toPx(x, y),
        r = 0.54 * (k || 5) * mass,
        v = g.createRadialGradient(px, py, 0, px, py, r);
      v.addColorStop(0, 'rgba(34,40,16,0.42)');
      v.addColorStop(0.55, 'rgba(34,40,16,0.26)');
      v.addColorStop(1, 'rgba(34,40,16,0)');
      g.fillStyle = v;
      g.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
    g.restore();
  }
  const male = (g, toPx, mass) => {
    rasen(g, toPx, mass);
    fuss(g, toPx, mass);
    ufer(g, toPx, mass, 'rgba(84,80,56,0.55)', 0.75);
    ufer(g, toPx, mass, '#4c4535', 0.4);
    alle(g, toPx, mass, (a, d) => getoent(FARBE[a], d.ton));
  };
  // red: bare; green stays (near detail)
  const kahl = a => (FARBE[a] && !weich[a] ? 'rgb(255,255,0)' : null);
  // the sheet's filter (env.js: the soft edge) goes over the whole sheet with every single shape – a village has a hundred of them, and that took twelve
  // seconds. So all shapes first go onto a sheet of their own, and that one through the filter
  function maske(g, toPx, mass) {
    if (!g.filter || g.filter === 'none') return alle(g, toPx, mass, kahl, 0.4);
    const c = document.createElement('canvas');
    c.width = g.canvas.width / 2;
    c.height = g.canvas.height / 2;
    const k = c.getContext('2d', { willReadFrequently: true });
    k.scale(0.5, 0.5);
    alle(k, toPx, mass, kahl, 0.4);
    g.save();
    g.filter = 'none';
    g.drawImage(c, 0, 0, g.canvas.width, g.canvas.height);
    g.restore();
    c.width = c.height = 1; // gives its memory back
  }
  return { FARBE, male, maske, DINGE };
})();
