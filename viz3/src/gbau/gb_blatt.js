// ===================== planer-pruefer: a page to print (GBBLATT, pure) =====================
// The garden plan (gg/gg_gartenplan.js), the plan with measures (gbau/gb_modus.js) and the lists open in windows of their own and go to the printer or into a PDF from there. They were four
// kinds of page – typewriter lines beside a designed document. One sheet for all of them: A4, a heading with garden, draft and date, tables that do not break in a row, a button that prints.
//   GBBLATT.seite({ titel, kopf, unter, rechts, inhalt, css, quer })   → the whole page as HTML     (kopf: its heading, else titel; unter: the line below; quer: A4 lying)
//   GBBLATT.zeilen(text, cls)                                          the lines of a list as HTML, indented as its blanks say; what does not fit hangs below its beginning
//   GBBLATT.CSS                                                         the styles, class names gp-… and gb-…
//   GBBLATT.garten() · GBBLATT.amt() · GBBLATT.recht(…)                whose garden it is, who decides about building there: values of the garden (window.SITE.titel, .bauamt; without: the first garden's)
export const GBBLATT = (() => {
  const CSS = `@page{size:A4;margin:13mm 12mm 14mm}
*{box-sizing:border-box}body{margin:0 auto;max-width:186mm;padding:10mm 0;font:10.5pt/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;color:#1f2420;background:#fff;print-color-adjust:exact;-webkit-print-color-adjust:exact}
h1{margin:0;font:700 21pt/1.15 Georgia,'Times New Roman',serif}h2{margin:16pt 0 6pt;font:700 14pt/1.2 Georgia,'Times New Roman',serif;border-bottom:1.5pt solid #1f2420;padding-bottom:3pt;break-after:avoid}
h3{margin:10pt 0 4pt;font:600 11pt/1.2 system-ui,sans-serif;break-after:avoid}p{margin:3pt 0}.gp-leise{color:#5d645f}.gp-kopf{display:flex;justify-content:space-between;align-items:flex-end;gap:12pt;border-bottom:3pt solid #1f2420;padding-bottom:6pt}
.gp-kopf .gp-mono{font:500 8.5pt/1.3 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:#5d645f;text-align:right}
table{width:100%;border-collapse:collapse;margin:6pt 0;font-size:9pt}td,th{border-bottom:.6pt solid #c9c9c2;padding:3pt 5pt;text-align:left;vertical-align:top}th{font-weight:600;background:#f1f0ea}tr{break-inside:avoid}
td.z,th.z{text-align:right;white-space:nowrap}td.n{white-space:nowrap}.gb-tab{font-size:8.6pt}.gb-tab td,.gb-tab th{padding:2.6pt 3.5pt}.gb-tab th.z{white-space:normal}.gb-tab th{vertical-align:bottom}.gb-tab.eng{font-size:7.8pt}.gb-tab.eng td,.gb-tab.eng th{padding:2.6pt 2.4pt}td small{display:block;color:#5d645f;font-size:8pt}
.gb-ek td{padding:2pt 5pt}.gb-ek tbody{break-inside:auto}.gb-ek-g td{padding-top:8pt;border-bottom:1pt solid #1f2420;font-weight:600;break-after:avoid}.gb-ek-g b{font:700 11pt/1.2 Georgia,serif;margin-right:4pt}.gb-ek-g span{color:#5d645f;font-size:8.5pt;font-weight:400}.gb-ek-g{break-after:avoid}
.gb-ek td.z small{white-space:nowrap}.gb-ek-f{color:#5d645f;font-size:8.5pt}.gb-ek-s td{font-weight:700;border-top:1.2pt solid #1f2420;border-bottom:0;font-size:10pt;padding-top:4pt}.gb-ek-w{color:#5d645f;font-size:9pt}.gb-ek-t td{border-bottom:0;break-after:avoid}.gb-sorten{columns:4;column-gap:5mm;font-size:8.5pt;line-height:1.45}.gb-sorten span{display:block;break-inside:avoid;padding-left:8mm;text-indent:-8mm}.gb-sorten b{display:inline-block;min-width:7mm;text-align:right;margin-right:1mm}
.gb-su td{font-weight:700;border-top:1.2pt solid #1f2420;border-bottom:0}.gp-neu{break-before:page}.gb-ganz{break-inside:avoid}.gb-pf{font-size:9pt;line-height:1.5}
.gb-zl{margin:4pt 0;font-size:9.5pt;line-height:1.4;font-variant-numeric:tabular-nums}.gb-zl p{margin:0;text-indent:-2ch;orphans:2;widows:2}.gb-zl p.k{font-weight:600;break-after:avoid}.gb-zl p.l{height:.7em}.gb-spalten{columns:2;column-gap:8mm;font-size:8pt;line-height:1.35}
.gp-recht{margin-top:14pt;padding:7pt 9pt;border:1pt solid #1f2420;border-radius:5pt;font-size:9pt}
.gp-druck{position:fixed;top:12px;right:12px;z-index:2;font:600 13px system-ui;padding:9px 15px;border-radius:8px;border:0;background:#1f2420;color:#fff;cursor:pointer}.gp-druck:focus-visible{outline:3px solid #f2a65a;outline-offset:2px}
@media screen{html{background:#e7e5df}body{padding:12mm 12mm 16mm;margin:14px auto;max-width:210mm;box-shadow:0 1px 14px #0002}}
@media print{.gp-druck{display:none}body{padding:0;max-width:none}}`;
  // lying: the same with the paper turned
  const QUER =
    '@page{size:A4 landscape;margin:12mm}@media screen{body{max-width:297mm}}body{max-width:273mm}@media print{body{max-width:none}}';
  const ort = () => (typeof window !== 'undefined' && window.SITE) || {},
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const garten = () => esc(ort().titel || 'Garten bei Ratscher'),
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
  function seite({ titel, kopf = titel, unter = '', rechts = '', inhalt = '', css = '', quer = false }) {
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${titel}</title><style>${CSS}\n${css}${quer ? '\n' + QUER : ''}</style></head><body><button type="button" class="gp-druck" onclick="print()">Drucken / als PDF sichern</button><header class="gp-kopf"><div><h1>${kopf}</h1>${unter ? `<p>${unter}</p>` : ''}</div>${rechts ? `<div class="gp-mono">${rechts}</div>` : ''}</header>${inhalt}</body></html>`;
  }
  return { seite, zeilen, garten, amt, recht, CSS };
})();
