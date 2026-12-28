// several wishes at once on many plots: what comes true, how good is the garden, how long does it take      viz3/extra/entwurf/werkzeug/lauf.sh wunsch.mjs <tag> plot[/theme]:wish,wish …   → $AUS/u-<tag>/*.svg
const Z = process.env.ENTW_KOPIE, i = f => import(Z + '/' + f), fs = await import('fs');
const { FELD } = await i('extra/entwurf/gelaende.mjs'), { ENTWURF } = await i('src/entwurf/entwurf.js'), { ENTWUNSCH } = await i('src/entwurf/entwurf_wuensche.js'), { ENTBILD } = await i('src/entwurf/entwurf_bild.js'), { ENTVORLAGEN } = await i('src/entwurf/entwurf_vorlagen.js');
const [tag, ...F] = process.argv.slice(2), dir = (process.env.AUS || '/tmp/entwurf') + '/u-' + tag;
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
let n = 0;
for (const f of F) {
  const [wo, ws, zus] = f.split(':'), [o, idee] = wo.split('/'), L = ENTWURF.lies(FELD[o](), {}), ant = { wuensche: ws.split(','), ...(zus ? JSON.parse(zus) : {}) };
  const A = ENTWURF.liste(L, ant), K = idee ? ENTVORLAGEN.fuer(L, ant).find(a => a.K.id === idee).K : A[0].K;
  let t = performance.now(), D = ENTWURF.zeichne(L, K, ant, { versuche: 6 });
  const ms = performance.now() - t, da = ant.wuensche.map(w => [w, ENTWUNSCH.da(D, w)]);
  console.log(o, L.typ.garten.toFixed(0) + ' m²', K.id, ms.toFixed(0) + ' ms', D.guete.punkte + ' P', 'da:', da.filter(q => q[1]).map(q => q[0]).join(' '), '| fehlt:', da.filter(q => !q[1]).map(q => q[0]).join(' ') || '–', '|', D.guete.maengel.join(' ').slice(0, 200));
  fs.writeFileSync(`${dir}/${String(++n).padStart(2, '0')}-${o}-${K.id}.svg`, ENTBILD.plan(D, { b: 900 }));
}
