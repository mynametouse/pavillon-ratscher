// ===================== planer: where on the photo a protected area or a development plan lies (SCHUTZBILD) =====================
// „Zum Teil im Überschwemmungsgebiet“ asks for the next word: where? Its edge runs across the photo, dashed as in the garden's plan (welt/schutz.js), and while its box in the panel is open
// the part that lies in it is hatched in the colour of the box. Where the whole property lies in one there is nothing to show.
//   const s = SCHUTZBILD.baue(karte, { ort, grenze })     a layer of the map: hang it in before whatever shall lie on top
//   s.zeige([{ flaechen: as ANTEIL.lies gives them | null: all of it, farbe: 'natur' | 'wasser' | 'plan', offen: hatched? } …])   s.weg()
import { GRUNDGEO } from '../grund_geo.js';
export const SCHUTZBILD = (() => {
  const FARBE = { natur: ['#8fe07f', '#2f6b34'], wasser: ['#7cc8ff', '#1f5f96'], plan: ['#dcb3ff', '#6d4fa0'] }, // [on the photo, on the light map]
    WEIT = 11; // px from line to line

  function baue(karte, { ort, grenze }) {
    // (the way to the middle of the world is reckoned once, the way to the pixel each time)
    const welt = R => R.map(([x, y]) => karte.welt(GRUNDGEO.grad(ort, x, y))),
      RAND = [welt(grenze)];
    let L = [];

    function male(g) {
      if (!L.length) return;
      const hell = karte.modus() === 'karte' ? 1 : 0,
        punkte = RR => RR.map(R => R.map(w => karte.ausWelt(w))),
        zug = RR => {
          g.beginPath();
          for (const R of RR) {
            R.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.closePath();
          }
        },
        rand = punkte(RAND),
        [X, Y] = [0, 1].map(k => rand[0].map(p => p[k])),
        [w, o] = [Math.max(0, Math.min(...X)), Math.min(karte.el.clientWidth, Math.max(...X))],
        [n, s] = [Math.max(0, Math.min(...Y)), Math.min(karte.el.clientHeight, Math.max(...Y))];
      if (w >= o || n >= s) return;
      g.save();
      (zug(rand), g.clip());
      for (const { ringe, farbe, offen } of L) {
        const Q = punkte(ringe),
          strich = (breite, art) => ((g.lineWidth = breite), (g.strokeStyle = art), g.stroke());
        if (offen) {
          // lines from the lower left to the upper right, which stay on the ground while the map slides
          const c = (((rand[0][0][0] + rand[0][0][1]) % WEIT) + WEIT) % WEIT;
          g.save();
          (zug(Q), g.clip('evenodd'));
          g.beginPath();
          for (let k = Math.floor((w + n - c) / WEIT) * WEIT + c; k < o + s; k += WEIT)
            (g.moveTo(k - s, s), g.lineTo(k - n, n));
          g.globalAlpha = 0.7;
          strich(1.5, farbe[hell]);
          g.restore();
        }
        zug(Q);
        g.lineJoin = 'round';
        strich(4.5, hell ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.45)');
        g.setLineDash([9, 4]);
        strich(2, farbe[hell]);
        g.setLineDash([]);
      }
      g.restore();
    }

    const schicht = karte.schicht({ male });
    return {
      zeige(G) {
        L = G.map(q => ({ ringe: q.flaechen ? q.flaechen.flatMap(f => [f.umriss, ...f.loecher]).map(welt) : RAND, farbe: FARBE[q.farbe], offen: q.offen })); // prettier-ignore
        schicht.neu();
      },
      weg: () => schicht.weg(),
    };
  }
  return { baue };
})();
