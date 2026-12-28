// timeout 170 bash tools/browser_lock.sh node viz3/extra/entwurf/werkzeug/bogen.cjs out.png zellbreite zellhoehe spalten datei.svg … : plans side by side in cells of one size
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [aus, b, h, spalten, ...S] = process.argv.slice(2);
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: (+b + 6) * +spalten + 14, height: 400 }, deviceScaleFactor: 1 });
  await pg.setContent(`<body style="margin:6px;background:#f3f4ee;font:14px sans-serif"><style>svg{width:${b}px;height:${h}px;display:block}</style><div style="display:grid;grid-template-columns:repeat(${spalten},${b}px);gap:4px">` + S.map(f => `<div><b>${path.basename(f, '.svg')}</b>${fs.readFileSync(f, 'utf8')}</div>`).join('') + '</div>');
  await pg.screenshot({ path: aus, fullPage: true });
  await br.close();
})();
