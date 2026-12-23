// ===================== natur-hirnholz 4: what a trunk gives (GBSTAMM, pure) =====================
// „Was wird aus diesem Stamm?“ – a log of so many centimetres at its middle (without bark) and so many metres: laid on the band saw as the game's mill does it
// (werk/holz_saw.js: first the slab on top, then board after board through and through, 2 mm of kerf, the last slab stays), or cut across into slices, or
// squared into one timber. What comes out in cubic metres, pieces, square metres, what is left as firewood and dust, and how long it has to dry.
//   GBSTAMM.fm(d, l)                      solid cubic metres of a log (d cm, l m)
//   GBSTAMM.schnitt({ art, d, l, ziel, dicke })   ziel: 'bretter' | 'bohlen' | 'scheiben' | 'balken' | 'kloetze' → the plan
//   GBSTAMM.trocken(art, cm)              months of air drying for a board so thick (rule of thumb)
//   GBSTAMM.svg(plan, bild)               the plan as a drawing (bild: address of a picture of the slice, or '')
import { GBHIRNBILD } from './gb_hirn_bild.js';
export const GBSTAMM = (() => {
  const FUGE = 0.2, // kerf of the band saw, cm
    KETTE = 0.8; // … of a chain saw
  const r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000,
    de = (v, n = 1) => (+v).toLocaleString('de-DE', { maximumFractionDigits: n });
  const fm = (d, l) => r3((Math.PI / 4) * (d / 100) ** 2 * l);
  // a year for the first inch, more than in proportion for thicker ones; dense wood takes longer
  const LANGSAM = { eiche: 1.5, robinie: 1.4, nuss: 1.1, buche: 1, esche: 1, laerche: 0.65 };
  const trocken = (art, cm) => Math.max(3, Math.round(10 * (cm / 2.5) ** 1.35 * (LANGSAM[art] || 1)));
  const sehne = (R, h) => 2 * Math.sqrt(Math.max(0, R * R - h * h));
  const ZIELE = [
    { id: 'bretter', name: 'Bretter', dicke: 3, text: '3 cm, für Möbel und Verkleidung' },
    { id: 'bohlen', name: 'Bohlen', dicke: 6, text: '6 cm, für Tische, Bänke, Arbeitsplatten' },
    { id: 'scheiben', name: 'Scheiben', dicke: 12, text: '12 cm, für Wege und Plätze' },
    { id: 'balken', name: 'Balken', dicke: 0, text: 'ein Kantholz, ringsum Bretter' },
    { id: 'kloetze', name: 'Klötze', dicke: 4, text: 'Hirnholz fürs Schneidebrett' },
  ];
  // boards through and through: [height above the pith of their lower and upper face, narrow width, wide width] in cm
  function durch(R, t) {
    const L = [],
      schwarte = Math.max(2, R * 0.12);
    let z = R - schwarte;
    while (z - t > -R + schwarte - 0.01) {
      const a = sehne(R, z),
        b = sehne(R, z - t);
      // (the pith goes into the middle of a board, where the mill's operator puts it)
      L.push({ z0: z - t, z1: z, schmal: Math.min(a, b), breit: Math.max(a, b), kern: z > 0 && z - t < 0 });
      z -= t + FUGE;
    }
    return L;
  }
  function schnitt(o = {}) {
    const art = GBHIRNBILD.ARTEN[o.art] ? o.art : 'laerche',
      A = GBHIRNBILD.ARTEN[art],
      d = Math.max(10, Math.min(120, +o.d || 40)),
      l = Math.max(0.3, Math.min(12, +o.l || 3)),
      Z = ZIELE.find(e => e.id === o.ziel) || ZIELE[0],
      t = +o.dicke || Z.dicke,
      R = d / 2,
      V = fm(d, l),
      P = {
        art,
        d,
        l,
        ziel: Z.id,
        dicke: t,
        fm: V,
        kg: Math.round(V * A.kg * 1.5),
        stuecke: [],
        gut: 0,
        brenn: 0,
        staub: 0,
        zeilen: [],
      };
    // boards across a table of l metres: usable width once the bark edges are off
    if (Z.id === 'scheiben') {
      const n = Math.floor((l * 100 + KETTE) / (t + KETTE));
      P.n = n;
      P.gut = fm(d, (n * t) / 100);
      P.staub = fm(d, ((n - 1) * KETTE) / 100);
      P.m2 = r2((n * Math.PI * R * R) / 1e4);
      P.belegt = r2(P.m2 / 0.8);
      P.zeilen = [
        `${n} Scheiben, ${de(t)} cm dick, ${de(d)} cm im Durchmesser`,
        `reichen für ${de(P.belegt)} m² Weg oder Platz (ein Fünftel ist Fuge)`,
      ];
      P.monate = 0;
      P.rat = 'Frisch legen: So reißen sie erst im Boden, und der Riss steht eng.';
    } else if (Z.id === 'balken') {
      const a = Math.floor((d * Math.SQRT1_2 * 0.97) / 1) || 1,
        rest = (R - a / 2) * 0.6;
      P.balken = a;
      P.gut = r3((a / 100) ** 2 * l);
      const nb = Math.floor(rest / (2.4 + FUGE));
      for (const s of [1, -1])
        for (let i = 0; i < nb; i++) {
          const z = s * (a / 2 + FUGE + i * (2.4 + FUGE)),
            b = sehne(R, Math.abs(z) + 2.4);
          if (b > 8)
            P.stuecke.push({ z0: Math.min(z, z + s * 2.4), z1: Math.max(z, z + s * 2.4), schmal: b, breit: b });
        }
      const seite = P.stuecke.reduce((s, q) => s + (q.schmal / 100) * 0.024 * l, 0);
      P.zeilen = [`1 Kantholz ${a} × ${a} cm, ${de(l)} m lang`];
      if (P.stuecke.length)
        P.zeilen.push(
          `${P.stuecke.length} Seitenbretter 2,4 cm, ${de(P.stuecke.reduce((s, q) => s + (q.schmal / 100) * l, 0))} m²`
        );
      P.gut = r3(P.gut + seite);
      P.staub = r3(V * 0.06);
      P.monate = trocken(art, Math.min(12, a * 0.6));
      P.rat =
        'Ein Balken mit dem Kern in der Mitte reißt auf einer Seite. Eine Nut dort, wo man sie nicht sieht, lenkt den Riss.';
    } else {
      const T = Z.id === 'kloetze' ? 5 : t;
      P.stuecke = durch(R, T);
      const m2 = P.stuecke.reduce((s, q) => s + ((q.schmal * 0.97) / 100) * l, 0);
      P.gut = r3((m2 * T) / 100);
      P.staub = r3(((P.stuecke.length + 1) * FUGE * d * 0.8 * l) / 1e4);
      P.m2 = r2(m2);
      if (Z.id === 'kloetze') {
        // glued to staves, cut into strips of 4 cm: a board of 40 × 30 cm, 4 cm thick, with a tenth lost to cuts and planing
        P.n = Math.floor((P.gut * 0.62) / (0.4 * 0.3 * 0.04));
        P.zeilen = [
          `${P.stuecke.length} Bohlen 5 cm, daraus verleimte Leisten`,
          `${P.n} Schneidebretter aus Hirnholz, 40 × 30 × 4 cm`,
        ];
        P.monate = trocken(art, 5);
        P.rat =
          'Erst unter 10 % Feuchte verleimen. Zu nasses Holz öffnet jede Leimfuge im ersten Winter an der Heizung.';
      } else {
        const br = P.stuecke[Math.floor(P.stuecke.length / 2)];
        P.zeilen = [
          `${P.stuecke.length} ${Z.id === 'bohlen' ? 'Bohlen' : 'Bretter'}, ${de(T)} cm dick, zusammen ${de(P.m2)} m²`,
          br ? `die breiteste ${de(br.breit, 0)} cm mit Baumkante` : 'der Stamm ist dafür zu dünn',
        ];
        P.monate = trocken(art, T);
        P.rat = 'Mit Leisten stapeln, Hirnenden streichen, oben ein Dach, an den Seiten Wind.';
      }
    }
    P.brenn = r3(Math.max(0, V - P.gut - P.staub));
    // a split cubic metre solid is about 1.4 stacked ones
    P.rm = r1(P.brenn * 1.4);
    P.ausbeute = Math.round((P.gut / V) * 100);
    P.zeilen.push(`${de(P.rm)} Raummeter Brennholz aus Schwarten und Resten`);
    return P;
  }
  // ---------------- the drawing: the end of the log with its cuts, beside it the log from the side ----------------
  function svg(P, bild = '') {
    const W = 300,
      H = 146,
      cx = 66,
      cy = 66,
      R = 56,
      s = R / (P.d / 2),
      z = v => (cy - v * s).toFixed(1),
      out = [];
    out.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schnittplan" class="gg-stamm-svg">`);
    if (bild)
      out.push(
        `<clipPath id="ggstammrund"><circle cx="${cx}" cy="${cy}" r="${R * 1.07}"/></clipPath><image href="${bild}" x="${cx - R * 1.075}" y="${cy - R * 1.075}" width="${R * 2.15}" height="${R * 2.15}" clip-path="url(#ggstammrund)"/>`
      );
    else out.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="#c79a63" stroke="#5f4a38" stroke-width="4"/>`);
    const li = (x0, y0, x1, y1, c = '') =>
        `<line x1="${(+x0).toFixed(1)}" y1="${(+y0).toFixed(1)}" x2="${(+x1).toFixed(1)}" y2="${(+y1).toFixed(1)}"${c}/>`,
      L0 = 138,
      L1 = 292,
      px = (L1 - L0) / P.l;
    out.push('<g class="cut">');
    if (P.ziel === 'balken') {
      const a = (P.balken / 2) * s;
      out.push(
        `<rect x="${(cx - a).toFixed(1)}" y="${(cy - a).toFixed(1)}" width="${(2 * a).toFixed(1)}" height="${(2 * a).toFixed(1)}"/>`
      );
    }
    if (P.ziel !== 'scheiben')
      for (const q of P.stuecke)
        for (const h of [q.z0, q.z1]) {
          const b = (Math.sqrt(Math.max(0, (P.d / 2) ** 2 - h * h)) + 1) * s;
          out.push(li(cx - b, z(h), cx + b, z(h)));
        }
    if (P.ziel === 'kloetze')
      for (let x = -P.d / 2 + 5; x < P.d / 2; x += 5) {
        const h = Math.sqrt(Math.max(0, (P.d / 2) ** 2 - x * x)) * 0.86 * s;
        out.push(li(cx + x * s, cy - h, cx + x * s, cy + h));
      }
    out.push('</g>');
    // the log from the side
    const hh = Math.min(44, Math.max(12, (P.d / 100) * px * 0.5)),
      y0 = 62 - hh,
      y1 = 62 + hh;
    out.push(
      `<path class="stamm" d="M${L0} ${y0} H${L1} V${y1} H${L0} Z"/><ellipse class="ende" cx="${L0}" cy="62" rx="${(hh * 0.24).toFixed(1)}" ry="${hh}"/>`
    );
    out.push('<g class="cut">');
    if (P.ziel === 'scheiben') {
      const st = ((P.dicke + KETTE) / 100) * px;
      for (let i = 1; i <= P.n && i < 90; i++) out.push(li(L0 + i * st, y0, L0 + i * st, y1));
    } else for (const q of P.stuecke) out.push(li(L0, 62 - (q.z0 / (P.d / 2)) * hh, L1, 62 - (q.z0 / (P.d / 2)) * hh));
    out.push('</g>');
    out.push(
      `<text x="${cx}" y="143" text-anchor="middle">${de(P.d)} cm</text><text x="${(L0 + L1) / 2}" y="${Math.min(131, y1 + 16)}" text-anchor="middle">${de(P.l)} m</text></svg>`
    );
    return out.join('');
  }
  return { fm, schnitt, trocken, svg, ZIELE, FUGE, r2 };
})();
if (typeof window !== 'undefined') window.GBSTAMM = GBSTAMM;
