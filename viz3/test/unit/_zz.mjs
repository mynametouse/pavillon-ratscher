globalThis.window = globalThis; globalThis.addEventListener ||= () => {};
const { GBBAU } = await import('../../src/gbau/gb_bau.js'), { GBKAT } = await import('../../src/gbau/gb_katalog.js'), { VSWORT } = await import('../../src/vs/vs_waerme_ort.js'), { GBFORM } = await import('../../src/gbau/gb_form.js');
const C = new Map(), built = it => { const k = it.typ + JSON.stringify(it.o); if (!C.has(k)) C.set(k, GBBAU.build(it.typ, it.o)); return C.get(k); };
let t0 = performance.now();
for (const typ of GBKAT.TYPEN.filter(T => T.kind === 'haus').map(T => T.id)) for (const o of [{}, { first: 'traufe' }, { dach: 'pult' }, { dach: 'flach' }]) {
  const T = GBKAT.typ(typ); if (T.ganz && Object.keys(o).length) continue;
  const h = { id: 1, typ, x: 10, y: 5, az: 30, o: { ...o } }, O = GBKAT.opts(typ, h.o), q = GBFORM.welt(h, [[-O.w / 2 + 0.65, 0]])[0];
  const s = { id: 2, typ: 'vs-ofen', x: q[0], y: q[1], az: 120, o: {} }, L = [h, s];
  const form = VSWORT.dach(L, null, q[0], q[1]);
  VSWORT.passe(L, null, built);
  const B = built(h), r = VSWORT.ruecken(s, L, built);
  console.log(typ, JSON.stringify(o), 'Formel zd', form.zd.toFixed(2), '→', JSON.stringify(s.o), r ? 'Sparren im Weg, rücken ' + r.map(v => v.toFixed(2)) : 'frei');
}
