// ===================== planer-pruefer: a page to print (GBBLATT, pure) =====================
// The garden plan (gg/gg_gartenplan.js), the plan with measures (gbau/gb_modus.js) and the lists open in windows of their own and go to the printer or into a PDF from there. They were four
// kinds of page – typewriter lines beside a designed document. One sheet for all of them: A4, a heading with garden, draft and date, tables that do not break in a row, a button that prints.
// 2.1.2027: on a phone it is a page to read, not a sheet a third as large – with the list for the nursery in his hand somebody stands between the plants. Its typefaces are those of the garden plan
//   GBBLATT.seite({ titel, kopf, unter, rechts, inhalt, css, quer })   → the whole page as HTML     (kopf: its heading, else titel; unter: the line below; quer: A4 lying)
//   GBBLATT.zeilen(text, cls)                                          the lines of a list as HTML, indented as its blanks say; what does not fit hangs below its beginning
//   GBBLATT.text(titel, text)                                          a list as such a page; what it says first – what it is, whose garden – is the heading, once
//   GBBLATT.zoom(breit) · GBBLATT.passend(w)                            whole sheets of A4 on a screen narrower than they are: how small they are drawn (--gp-z), and that they stay so when it is turned
//   GBBLATT.CSS                                                         the styles, class names gp-… and gb-…
//   GBBLATT.garten() · GBBLATT.amt() · GBBLATT.recht(…)                whose garden it is, who decides about building there: values of the garden (window.SITE.titel, .bauamt; without: the first garden's)
export const GBBLATT = (() => {
  const CSS = `@page{size:A4;margin:13mm 12mm 14mm}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{margin:0 auto;max-width:186mm;padding:10mm 0;font:10.5pt/1.45 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#1f2420;background:#fff;print-color-adjust:exact;-webkit-print-color-adjust:exact}
h1{margin:0;font:700 22pt/1.15 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif;letter-spacing:-.005em}h2{margin:16pt 0 6pt;font:700 14pt/1.2 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif;border-bottom:1.5pt solid #1f2420;padding-bottom:3pt;break-after:avoid}
h3{margin:10pt 0 4pt;font:600 11pt/1.2 'IBM Plex Sans',system-ui,sans-serif;break-after:avoid}p{margin:3pt 0}.gp-leise{color:#5d645f}.gp-kopf{display:flex;justify-content:space-between;align-items:flex-end;gap:12pt;border-bottom:3pt solid #1f2420;padding-bottom:6pt}
.gp-kopf .gp-mono{font-size:9pt;line-height:1.35;color:#5d645f;text-align:right}
table{width:100%;border-collapse:collapse;margin:6pt 0;font-size:9pt}td,th{border-bottom:.6pt solid #c9c9c2;padding:3pt 5pt;text-align:left;vertical-align:top}th{font-weight:600;background:#f1f0ea}tr{break-inside:avoid}
td.z,th.z{text-align:right;white-space:nowrap}td.n{white-space:nowrap}.gb-tab{font-size:8.6pt}.gb-tab td,.gb-tab th{padding:2.6pt 3.5pt}.gb-tab th.z{white-space:normal}.gb-tab th{vertical-align:bottom}.gb-tab.eng{font-size:7.8pt}.gb-tab.eng td,.gb-tab.eng th{padding:2.6pt 2.4pt}td small{display:block;color:#5d645f;font-size:8pt}
.gb-ek td{padding:2pt 5pt}.gb-ek tbody{break-inside:auto}.gb-ek-g td{padding-top:8pt;border-bottom:1pt solid #1f2420;font-weight:600;break-after:avoid}.gb-ek-g b{font:700 11pt/1.2 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif;margin-right:4pt}.gb-ek-g span{color:#5d645f;font-size:8.5pt;font-weight:400}.gb-ek-g{break-after:avoid}
.gb-ek td.z small{white-space:nowrap}.gb-ek-f{color:#5d645f;font-size:8.5pt}.gb-ek-s td{font-weight:700;border-top:1.2pt solid #1f2420;border-bottom:0;font-size:10pt;padding-top:4pt}.gb-ek-w{color:#5d645f;font-size:9pt}.gb-ek-t td{border-bottom:0;break-after:avoid}.gb-sorten{columns:4;column-gap:5mm;font-size:8.5pt;line-height:1.45}.gb-sorten span{display:block;break-inside:avoid;padding-left:8mm;text-indent:-8mm}.gb-sorten b{display:inline-block;min-width:7mm;text-align:right;margin-right:1mm}
.gb-su td{font-weight:700;border-top:1.2pt solid #1f2420;border-bottom:0}.gp-neu{break-before:page}.gb-ganz{break-inside:avoid}.gb-pf{font-size:9pt;line-height:1.5}
.gb-zl{margin:4pt 0;font-size:9.5pt;line-height:1.4;font-variant-numeric:tabular-nums}.gb-zl p{margin:0;text-indent:-2ch;orphans:2;widows:2}.gb-zl p.k{font-weight:600;break-after:avoid}.gb-zl p.l{height:.7em}.gb-spalten{columns:2;column-gap:8mm;font-size:8pt;line-height:1.35}
.gp-recht{margin-top:14pt;padding:7pt 9pt;border:1pt solid #1f2420;border-radius:5pt;font-size:9pt}
.gp-druck,.gp-zu{position:fixed;top:12px;right:12px;z-index:2;font:600 13px 'IBM Plex Sans',system-ui,sans-serif;padding:9px 15px;border-radius:8px;border:0;background:#1f2420;color:#fff;cursor:pointer}.gp-zu{display:none}:is(.gp-druck,.gp-zu):focus-visible{outline:3px solid #f2a65a;outline-offset:2px}
@media screen{html{background:#eceee8}body{padding:12mm 12mm 16mm;margin:14px auto;max-width:210mm;box-shadow:0 1px 14px #0002}}
@media print{.gp-druck,.gp-zu{display:none}body{padding:0;max-width:none}}`;
  // a phone: as wide as the screen, letters one can read, the two buttons at the thumb. A row of the shopping list is two lines: what and what it costs, below it how much and what for. A table with
  // many columns goes sideways under the finger, by itself
  const SCHMAL = `@media screen and (max-width:700px){html{background:#fff}body{margin:0;max-width:none;padding:20px 16px calc(96px + env(safe-area-inset-bottom));box-shadow:none;font-size:15px}
h1{font-size:25px}h2{margin-top:28px;font-size:19px}h3{font-size:16px}.gp-kopf{display:block}.gp-kopf .gp-mono{margin-top:4px;font-size:13px;text-align:left}
table,.gb-tab,.gb-tab.eng{font-size:14px}td small,.gb-ek-w,.gp-recht,.gp-lg{font-size:13px!important}.gb-zl,.gb-spalten,.gb-pf{font-size:14.5px;line-height:1.5}.gb-spalten{columns:1}.gb-sorten{columns:2;font-size:13.5px;line-height:1.5}
.gb-tab{display:block;overflow-x:auto}.gb-tab :is(td,th){padding:7px 10px 7px 0;white-space:nowrap}
.gb-ek,.gb-ek tbody{display:block}.gb-ek thead,.gb-ek td:empty{display:none}.gb-ek tr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;padding:9px 0;border-bottom:1px solid #dcdfd5}.gb-ek td{order:3;padding:0!important;border:0!important;color:#5d645f;font-size:13px;text-align:left}
.gb-ek td:first-child{order:0;flex:1 0 calc(100% - 92px);color:inherit;font-size:15px}.gb-ek td:nth-last-child(2){order:1;flex:0 0 80px;color:inherit;font-size:15px;text-align:right}.gb-ek td.z small{display:inline;margin-left:8px}.gb-ek .gb-ek-g{margin-top:16px;border-bottom:1.5px solid #1f2420}.gb-ek .gb-ek-g b{font-size:16px}.gb-ek .gb-ek-g span{font-size:13px}.gb-ek .gb-ek-s{border-bottom:0;font-size:16px}
.gp-druck,.gp-zu{display:block;top:auto;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));height:50px;padding:0 18px;border-radius:12px;font-size:16px;box-shadow:0 6px 20px #0003}.gp-zu{right:auto;left:16px;background:#fff;color:#1f2420;border:1px solid #cfd3c8}}`;
  // lying: the same with the paper turned
  const QUER =
    '@page{size:A4 landscape;margin:12mm}@media screen{body{max-width:297mm}}body{max-width:273mm}@media print{body{max-width:none}}';
  const ort = () => (typeof window !== 'undefined' && window.SITE) || {},
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const roh = () => ort().titel || 'Garten bei Ratscher',
    garten = () => esc(roh()),
    amt = () => esc(ort().bauamt || 'das Bauamt des Landkreises Hildburghausen'),
    recht = () =>
      `<p class="gp-recht"><b>Unverbindlich, keine Rechtsberatung.</b> Eine Planungsskizze aus dem Modell, kein Lageplan eines Vermessers; die Hinweise zum Baurecht sind mit Quelle geprüft, verbindlich antwortet ${amt()}.</p>`;
  // (a line is a heading when others hang below it)
  const zeilen = (t, cls = '') =>
    `<div class="gb-zl${cls ? ' ' + cls : ''}">${String(t)
      .split('\n')
      .map((z, i, A) => {
        const n = z.search(/\S/),
          k = !n && !z.startsWith('- ') && /^(\s+\S|- )/.test(A[i + 1] || '');
        return n < 0 ? '<p class="l"></p>' : `<p${k ? ' class="k"' : ''} style="padding-left:${n + 2}ch">${esc(z.slice(n))}</p>`; // prettier-ignore
      })
      .join('')}</div>`;
  // (the typefaces of the page it is opened from; without them the system's)
  const schrift = () => {
    const h = typeof document !== 'undefined' && [...document.styleSheets].map(s => s.href).find(u => /schrift\.css/.test(u || '')); // prettier-ignore
    return h ? `<link rel="stylesheet" href="${esc(h)}">` : '';
  };
  function seite({ titel, kopf = titel, unter = '', rechts = '', inhalt = '', css = '', quer = false }) {
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${titel}</title>${schrift()}<style>${CSS}\n${css}${quer ? '\n' + QUER : ''}\n${SCHMAL}</style></head><body><button type="button" class="gp-zu" onclick="close()">Zurück</button><button type="button" class="gp-druck" onclick="print()">Drucken / als PDF sichern</button><header class="gp-kopf"><div><h1>${kopf}</h1>${unter ? `<p>${unter}</p>` : ''}</div>${rechts ? `<div class="gp-mono">${rechts}</div>` : ''}</header>${inhalt}</body></html>`;
  }
  function text(titel, t, unter = garten()) {
    const Z = String(t).split('\n');
    // (the day at its end stands beside the heading anyway, in either language)
    if (Z[0].startsWith(titel))
      titel = Z.shift()
        .replace(/\s*[–,][^–,]*\d[./]\d+[./]\d+$/, '')
        .replace(' – ' + roh(), '');
    while (Z.length && (!Z[0].trim() || Z[0].trim() === roh())) Z.shift();
    return seite({
      titel: esc(titel),
      unter,
      rechts: 'Stand ' + new Date().toLocaleDateString('de-DE'),
      inhalt: zeilen(Z.join('\n')),
    });
  }
  // the garden plan, the building booklet and the diary are made of whole sheets. Their pages say zoom:var(--gp-z,1) for a sheet on a screen; on paper they are what they are.
  // breit: a window just opened on a phone still says 980 – the page it was opened from knows better (GERAET.finger ? window.innerWidth : w.innerWidth)
  const A4 = (210 * 96) / 25.4,
    zoom = breit => (breit > 0 && breit < A4 + 16 ? Math.round(((breit - 16) / A4) * 1000) / 1000 : 1);
  function passend(w) {
    w.addEventListener('resize', () => w.document.documentElement.style.setProperty('--gp-z', zoom(w.innerWidth)));
  }
  return { seite, zeilen, text, garten, amt, recht, zoom, passend, CSS };
})();
