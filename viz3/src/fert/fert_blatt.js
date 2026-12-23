// ===================== V27c: what the router can take, and the sheet one takes to it (FBLATT, pure) =====================
// Falko, 23.12.2026: „Einfacher ist ein fester Anschlag in der Ecke, und ihr tippt die Brettmaße ein.“ The printed sheet for the shop. Its front: the blank as it
// comes from the saw, how it lies in the corner of the stop, the three measures to type in, what to look at before the start, who hangs where in the magazine; its
// back: every step with its time. And the limits of the machine in a sentence each: a board that is too large is never made smaller in silence.
//   FBLATT.grenze({ l, b, h })      null, or why the router cannot take it and what it could: { kurz, dann, satz, nimm: [l, b, h] } (mm)
//   FBLATT.blatt(B, { mass })       the page as HTML; mass: 'tippen' | 'taster' (the radio probe – it would need a program of its own, and the page says so)
//   FBLATT.tischbild(B, taster)     the table from above as one sees it standing before it (SVG)        .wzName(k, B)  .wzMass(k, B)  how a cutter is called for this board, its size
import { FBRETT } from './fert_brett.js';
import { FBAHN } from './fert_bahn.js';
import { FFORM } from './fert_form.js';
import { FMASS } from './fert_mass.js';
export const FBLATT = (() => {
  const { max, min, round, abs } = Math,
    de = (v, n = 0) => (+v).toLocaleString('de-DE', { maximumFractionDigits: n }),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    groesse = v => de(v / 10, 1),
    paar = (l, b) => `${groesse(l)} × ${groesse(b)}`;
  // ---------------------------------------------------------------- what the router can take ----------------------------------------------------------------
  // (what one may ask for; as wide as a panel the board does not stay, a millimetre is trimmed off all round)
  const KLEIN = { l: 200, b: 120, h: FBRETT.ok({ h: 1 }).h },
    GROSS = { l: FMASS.BRETT.l, b: FMASS.BRETT.b, h: FBRETT.ok({ h: 1e4 }).h };
  function grenze(W) {
    const zu = FMASS.passt(W.l, W.b),
      h = max(KLEIN.h, min(GROSS.h, W.h)),
      satz = (kurz, dann, l, b) => ({ kurz, dann, satz: `${kurz} ${dann}`, nimm: [l, b, h] });
    if (zu === 'drehen')
      return satz(
        `${paar(W.l, W.b)} cm passt nur gedreht.`,
        `Die lange Seite liegt nach hinten, dort ist Platz für ${groesse(FMASS.BRETT.l)} cm, quer für ${groesse(FMASS.BRETT.b)} cm.`,
        W.b,
        W.l
      );
    if (zu)
      return satz(
        `${paar(W.l, W.b)} cm ist zu groß für die Fräse.`,
        `Sie nimmt Bretter bis ${paar(FMASS.BRETT.l, FMASS.BRETT.b)} cm. Mehr ginge nur in zwei Lagen: eine Hälfte fräsen, verschieben, die andere fräsen. Dafür gibt es hier kein Programm.`,
        min(max(W.l, W.b), FMASS.BRETT.l),
        min(min(W.l, W.b), FMASS.BRETT.b)
      );
    if (W.l < KLEIN.l || W.b < KLEIN.b)
      return satz(
        `${paar(W.l, W.b)} cm ist zu klein.`,
        `Unter ${paar(KLEIN.l, KLEIN.b)} cm finden Anschlag und Spanner keinen Halt.`,
        max(W.l, KLEIN.l),
        max(W.b, KLEIN.b)
      );
    if (W.h !== h)
      return satz(
        `${groesse(W.h)} cm Dicke geht nicht.`,
        W.h > h
          ? `Bis ${groesse(GROSS.h)} cm fährt der Fräser sicher darüber.`
          : `Unter ${groesse(KLEIN.h)} cm stößt der Fräser für die untere Kante an die Spanner.`,
        W.l,
        W.b
      );
    return null;
  }
  // how a cutter is called for this board: the round-nose one by its radius, the bevelling one by its angle
  const wzName = (k, B) => (k === 'fase' && FBRETT.schraeg(B) !== 45 ? 'Winkelfräser' : FBAHN.WZ[k].name);
  const wzMass = (k, B) => (k === 'kehl' ? 'R ' + B.rr : k === 'fase' ? FBRETT.schraeg(B) + '°' : FBAHN.WZ[k].mass);
  // ---------------------------------------------------------------- one page for the shop ----------------------------------------------------------------
  // The table from above as one sees it standing before it (its front below, the left at the left): the blank in the corner of the stop, the side clamps where the
  // model has them (fert_mod_fraese_teile.js klemmen), the magazine at the back with the places this board needs, right of them the length sensor
  function tischbild(B, taster) {
    const T = FMASS.TAFEL,
      k = 250 / T.b,
      f1 = v => (Math.round(v * 10) / 10).toString(),
      X = x => (T.b / 2 - x) * k + 1,
      Y = y => (y + T.t / 2) * k + 1,
      kasten = (x0, x1, y0, y1, art) =>
        `<rect x="${f1(X(x1))}" y="${f1(Y(y0))}" width="${f1((x1 - x0) * k)}" height="${f1((y1 - y0) * k)}" class="${art}"/>`,
      wort = (x, y, t, art = '') =>
        `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle"${art ? ` class="${art}"` : ''}>${t}</text>`,
      [ex, ey] = FMASS.ECKE,
      R = FBRETT.roh(B),
      l = R.l / 1000,
      b = R.b / 1000,
      my = ey - l / 2,
      M = FMASS.MAG,
      an = belegt(B, taster),
      // the right clamps stand in slots, one before and one behind the middle of the edge, well apart
      nut = T.nuten.map(y => y - my).filter(y => abs(y) < l / 2 - 0.028),
      weit = y => (abs(y) < 0.106 ? 1 - abs(y) : abs(abs(y) - 0.36 * l)),
      best = L => L.slice().sort((p, q) => weit(p) - weit(q))[0],
      rechts = [best(nut.filter(y => y > 0)), best(nut.filter(y => y <= 0))].filter(y => y !== undefined),
      hinten = b < 0.26 ? [min(b / 2, 0.09)] : [0.065, 0.2],
      mitte = X(ex - b / 2),
      schmal = b < 0.24;
    return `<svg viewBox="0 0 252 ${f1(T.t * k + 20)}" width="220" role="img" aria-label="So liegt das Brett: vorn links in der Ecke am Anschlag">${kasten(-T.b / 2, T.b / 2, -T.t / 2, T.t / 2, 'tisch')}${T.nuten
      .slice(1)
      .map(y => `<path class="nut" d="M1 ${f1(Y(y))}H251"/>`)
      .join('')}${kasten(-T.b / 2, T.b / 2, M.platte[0], M.platte[1], 'mag')}${M.x
      .map((x, i) => {
        const da = an.includes(i + 1);
        return `<circle cx="${f1(X(x))}" cy="${f1(Y(M.y))}" r="${da ? 8 : 4}" class="halt${da ? ' an' : ''}"/>${da ? wort(X(x), Y(M.y) + 3.6, i + 1, 'nr') : ''}`;
      })
      .join(
        ''
      )}${kasten(M.sensor[0] - 0.012, M.sensor[0] + 0.012, M.y - 0.012, M.y + 0.012, 'spann')}${kasten(ex - b, ex, ey - l, ey, 'holz rand')}${
      // the fixed corner: two rails, 14 mm of it stay free so that no chip gets between
      kasten(ex, ex + 0.024, ey - min(0.186, l - 0.008), ey - 0.014, 'stopp') +
      kasten(ex - min(0.142, b - 0.008), ex - 0.014, ey, ey + 0.024, 'stopp')
    }${rechts.map(y => kasten(ex - b - 0.034, ex - b, my + y - 0.02, my + y + 0.02, 'spann')).join('')}${hinten
      .map(x => kasten(ex - x - 0.026, ex - x + 0.026, ey - l - 0.034, ey - l, 'spann'))
      .join(
        ''
      )}${wort(schmal ? X(ex - b - 0.17) : mitte, Y(my), `Länge ${groesse(R.l)} cm`)}${wort(schmal ? X(ex - b - 0.17) : mitte, Y(my) + 17, `Breite ${groesse(R.b)} cm`)}${wort(126, T.t * k + 16, 'vorn, hier stehst du')}</svg>`;
  }
  const plan = (B, mass) => FBAHN.programm(B, { mass });
  // the places of the magazine this board needs
  const belegt = (B, taster) => FBAHN.werkzeuge(plan(B, taster ? 'taster' : 'tippen')).map(k => FBAHN.WZ[k].nr);
  function blatt(B, { mass = 'tippen' } = {}) {
    const taster = mass === 'taster',
      Q = plan(B, taster ? 'taster' : 'tippen'),
      R = FBRETT.roh(B),
      mm = v => de(v, 1),
      zeit = s => (s >= 59.5 ? `${de(s / 60, 1)} min` : `${round(s)} s`),
      braucht = new Set(FBAHN.werkzeuge(Q)),
      W = Q.schritte.filter(s => s.art === 'wechsel');
    const wz = FBAHN.SLOT.filter(k => k !== 'taster' || taster)
      .map(k => {
        const w = FBAHN.WZ[k],
          an = braucht.has(k);
        return `<tr${an ? '' : ' class="aus"'}><td>${w.nr}</td><td>${esc(wzName(k, B))}</td><td>${esc(wzMass(k, B)).replace(' ', '&nbsp;')}</td><td>${w.schaft}&nbsp;mm</td><td>${w.schneiden || '–'}</td><td>${w.rpm ? de(w.rpm) : '–'}</td><td>${w.rpm ? de(w.vf / 1000, 1) : '–'}</td><td>${an ? esc(w.wofuer) : 'bleibt für dieses Brett im Magazin'}</td></tr>`;
      })
      .join('');
    let nr = 0;
    const lauf = Q.schritte
      .filter(s => s.hand || s.art === 'bahn')
      .map(
        s =>
          `<tr class="${s.hand ? 'mensch' : 'bahn'}"><td>${++nr}</td><td>${esc(s.text)}${s.hand && s.tun ? `<small>${esc(s.tun)}</small>` : ''}</td><td>${s.hand ? 'du' : esc(wzName(s.wz, B))}</td><td>${zeit(s.t)}</td></tr>`
      )
      .join('');
    const punkte = L => `<ul>${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Rüstblatt Stirnholzbrett</title><style>
@page{size:A4;margin:12mm 14mm}*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;padding:8mm 0;font:9.6pt/1.36 system-ui,sans-serif;color:#1c1d1a}
h1{font-size:16pt;margin:0 0 1mm}h2{font-size:11pt;margin:4.5mm 0 1.2mm;break-after:avoid}p{margin:0 0 1.2mm}.k{color:#5b5d55}
.o{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}.t{grid-template-columns:58mm 1fr;margin-top:4.5mm}.t h2:first-child{margin-top:0}svg{max-width:100%;height:auto;font:11px system-ui,sans-serif}.t svg{font-size:13px}
svg .holz{fill:#f3e7d2}svg .rand,svg .holz.rand{stroke:#1c1d1a;stroke-width:1.2;fill-opacity:1}svg path.rand:not(.holz){fill:none}svg .fuge{stroke:#c9b48f;stroke-width:.7}svg .rille{fill:none;stroke:#8a6a3a;stroke-width:.9}svg .verdeckt{fill:none;stroke:#5b5d55;stroke-width:.8;stroke-dasharray:4 3}svg .mass{fill:none;stroke:#5b5d55;stroke-width:.8}
svg .tisch{fill:#fbfbf9;stroke:#5b5d55}svg .nut{stroke:#c4c6bd;stroke-width:1.4;fill:none}svg .mag{fill:#dfe1db;stroke:#5b5d55;stroke-width:.8}svg .halt{fill:#fff;stroke:#8d8f86}svg .halt.an{fill:#1c1d1a;stroke:none}svg .nr{fill:#fff;font-size:10.5px;font-weight:700}svg .stopp{fill:#1c1d1a}svg .spann{fill:#9a9c92}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.75mm 2mm .75mm 0;border-bottom:.3mm solid #d9dad2;vertical-align:top}th{font-weight:600;font-size:8.6pt;color:#5b5d55}td:first-child{width:7mm}tr{break-inside:avoid}tr.aus{color:#9a9c92}tr.mensch td{font-weight:600}td small{display:block;font-weight:400;font-size:8.8pt;color:#5b5d55}
.m th{width:22mm;color:#1c1d1a;font-size:9.6pt}.m td{font-size:14pt;font-weight:700;padding:.6mm 2mm .6mm 0}.m td+td{font-size:9.6pt;font-weight:400;color:#5b5d55;vertical-align:bottom;width:auto}
ul{margin:0;padding:0;list-style:none}li{padding:.5mm 0 .5mm 6mm;position:relative}li::before{content:"";position:absolute;left:0;top:1.2mm;width:3.2mm;height:3.2mm;border:.35mm solid #1c1d1a;border-radius:.6mm}
.w{border:.4mm solid #a8591b;border-radius:2mm;padding:2mm 3.5mm;margin-top:4mm;break-inside:avoid}button{font:600 10.5pt system-ui;padding:2.2mm 5mm;border:0;border-radius:2mm;background:#1c1d1a;color:#fff;cursor:pointer}@media print{.nd{display:none}body{padding:0}.r{break-before:page;margin-top:0}}
</style></head><body><p class="nd"><button type="button" data-druck>Drucken</button></p>
<h1>Rüstblatt: Stirnholzbrett ${paar(B.l, B.b)} × ${groesse(B.h)} cm</h1>
<p class="k">${esc(FBRETT.HOLZ[B.holz].name)}, ${esc(FBRETT.MUSTER[B.muster])} · ${de(FBRETT.kilo(B), 1)} kg · ${de(Q.maschine / 60, 0)} Minuten Maschine, ${de(Q.mensch / 60, 1)} Minuten Hand</p>
<div class="o"><div>${FFORM.draufsicht(B, { w: 330 })}</div><div>${FFORM.querschnitt(B, { w: 330, h: 104 })}<p class="k">${B.rille ? `Rille R ${B.rr}, ${B.rt} mm tief, Mitte ${B.ra} mm vom Rand. ` : 'Ohne Rille. '}Ecken R ${B.ecke}. ${B.unten === 'schweizer' ? `Schweizer Kante ${B.winkel}°, ${B.tief} mm hoch.` : ''}</p></div></div>
<h2>Rohling: eine Scheibe vom Block</h2><p><b>${mm(R.l)} × ${mm(R.b)} × ${mm(R.h)} mm</b>, wie er von der Blockbandsäge kommt. Rundum besäumt die Fräse ihn selbst, an den Schmalseiten ${mm(R.rl)} mm, an den Längsseiten ${mm(R.rb)} mm. Oben nimmt sie ${mm(R.oben)} mm ab, unten ${mm(R.unter)} mm. Leimperlen vorher abstoßen, sonst liegt er nicht am Anschlag an.</p>
<div class="o t"><div>${tischbild(B, taster)}</div><div><h2>Einlegen</h2><p>Vorn links in die Ecke am Anschlag, die lange Seite nach hinten. Die Spanner drücken nur von der Seite, oben bleibt alles frei.</p>
<table class="m"><tbody>${[
      ['Länge', R.l],
      ['Breite', R.b],
      ['Dicke', R.h],
    ]
      .map(
        ([n, v]) =>
          `<tr><th>${n}</th><td>${mm(v)}&nbsp;mm</td><td>${taster ? 'zum Vergleich' : 'eintippen'}, gemessen: ____________</td></tr>`
      )
      .join('')}</tbody></table>
<p>${taster ? 'Der Funk-Taster misst das Brett ringsum und oben. <b>Dafür braucht die Fräse ein eigenes Messprogramm, von Haus aus hat sie keins.</b> Solange es fehlt: diese Maße eintippen.' : 'Mit dem Messschieber nachmessen und eintippen, was wirklich da liegt. Ist der Rohling an einer Seite kleiner als hier, bleibt dort eine raue Stelle.'}</p>
<h2>Vor dem Start</h2>${punkte([
      'Druckluft: Kompressor 9 bis 10 bar, am Wechsler 8 bar.',
      'Referenzfahrt gemacht. Not-Halt einmal gedrückt: Es steht wirklich alles. Dann wieder gelöst.',
      'Jedes Werkzeug steckt auf seinem Platz, der Kegel ist sauber. Die Länge misst die Fräse nach jedem Wechsel selbst.',
      'Kein Span unter dem Brett und keiner in der Ecke. Alle Spanner fest.',
      'Absaugung an, die Bürste liegt rundum auf dem Holz.',
      'Brille und Gehörschutz auf, keine Handschuhe, keine losen Ärmel. Die Fräse ist offen: Hände weg, solange sie läuft.',
    ])}</div></div>
<h2>Magazin</h2><table><thead><tr><th>Platz</th><th>Werkzeug</th><th>Maß</th><th>Schaft</th><th>Schneiden</th><th>Umdr./min</th><th>m/min</th><th>Wofür</th></tr></thead><tbody>${wz}</tbody></table>
<h2 class="r">Ablauf</h2><table><thead><tr><th></th><th>Schritt</th><th>Wer</th><th>Zeit</th></tr></thead><tbody>${lauf}</tbody></table>
<p class="k">Dazwischen wechselt die Fräse ${W.length} Mal das Werkzeug, zusammen ${zeit(W.reduce((n, s) => n + s.t, 0))}.</p>
<p class="w">Drehzahlen und Vorschübe sind angenommene Werte für Eiche. Beim ersten Mal mit halbem Vorschub an einem Reststück fahren, und jedes neue Programm zuerst ohne Holz in der Luft.</p>
</body></html>`;
  }
  return { KLEIN, GROSS, grenze, blatt, tischbild, wzName, wzMass, groesse, paar };
})();
if (typeof window !== 'undefined') window.FBLATT = FBLATT;
