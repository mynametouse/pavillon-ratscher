# planer/ladegewicht: a whole garden is taken back („Rückgängig“), and brought again („Wiederholen“) – counted, not timed (docs/planer/tempo.md). Nothing that stood there a moment ago is
# worked out a second time, and thing by thing the same stands there: its corners, the walls one bumps into, the floors one walks on.
# (A house, a loose thing and what stands in a brook are put up for the garden as ever, gb_3d.js TEILT: they are not counted.)
#   planer   the general planner on a slope, two templates of the library
#   eigen    Falko's own garden, two of its ready gardens
import sys, os, json
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = int(sys.argv[1]); nur = lib.parts(('planer', 'eigen')); ck = lib.Checks('garten_zurueck'); errs = []; ZAEHLER = open(os.path.join(HIER, '..', '..', 'tools', 'planer', 'tempo_zaehler.js'), encoding='utf8').read()
RUHIG = 'GBAU.state.items.length > 5 && !GB3D.steigt() && !GGIDEEN.laeuft && !BLENDE.an && !(window.ENTEIN && ENTEIN.stand.wird) && !(window.GGFERTIG && GGFERTIG.stand.laeuft) && BILDER.offen() === 0 && GBKARTEN.bereit'
# what stands there, thing by thing (corners to a tenth of a millimetre; a loose thing for itself: gg/gg_innen.js puts its model in); what was worked out since the last time
HILFE = '''(() => { const r = v => Math.round(v * 1e4), rund = (A, n) => { let h = 2166136261; for (let i = 0; i < A.length; i += n) for (let j = 0; j < Math.min(n, 3); j++) h = Math.imul(h ^ r(A[i + j]), 16777619); return h >>> 0; };
  window.ABDRUCK = () => { const A = {}; for (const L of GB3D.LIVE.values()) { const t = L.group, S = []; for (const m of t.children) if (m.isMesh && m.geometry && m.geometry.attributes.position && m.userData.gbau) { const g = m.geometry.attributes; S.push([m.geometry.index ? m.geometry.index.count : g.position.count, rund(g.position.array, 3), g.color ? rund(g.color.array, g.color.itemSize === 4 ? 4 : 3) : 0, m.castShadow ? 1 : 0].join('/')); }
      A[L.it.id] = [L.it.typ, r(t.position.x), r(t.position.y), r(t.position.z), r(t.rotation.y), Math.round(L.tris), L.doors.length, ...S].join(' '); }
    const B = (L, n) => L.filter(e => e.includes('gbau') || n).map(e => e.slice(0, 6).map(v => (typeof v === 'number' ? r(v) : v)).join(',')).sort();
    return { A, col: B(GAME.COL.filter(c => c[6] === 'gbau' && c[5] > c[4]), 1), weg: B(GAME.WALK.filter(w => w[4] > -49 && w[9]), 1) }; };
  const b = GBBAU.build; window.GEBAUT = []; GBBAU.build = (t, o) => { const T = GBKAT.typ(t); if (T && T.kind === 'klein' && !T.ufer && t !== 'ding' && !/^ufer/.test(t)) GEBAUT.push(t); return b(t, o); }; })(); 0'''
def gleich(a, b):
    """→ what differs, by things"""
    return [f"{k}: {a['A'].get(k, '–')[:90]} | {b['A'].get(k, '–')[:90]}" for k in sorted(set(a['A']) | set(b['A']), key=int) if a['A'].get(k) != b['A'].get(k)] + [n for n in ('col', 'weg') if a[n] != b[n]]
def weg(b, name, adresse, lege):
    ctx = b.new_context(viewport=dict(width=1280, height=631)); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.add_init_script("window.TEMPO_OPT = { leer: true, programmMs: 1 }; try { localStorage.setItem('gp-willkommen', '1'); } catch (e) {}\n" + ZAEHLER)
    pg.goto(f'http://localhost:{port}/{adresse}', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.GBAU && window.GGIDEEN', timeout=200000, polling=200); lege(pg, None); pg.evaluate(HILFE)
    def ruhig():
        pg.wait_for_timeout(700); pg.wait_for_function(RUHIG, timeout=120000, polling=200); pg.wait_for_timeout(900)
    S = []
    for i in (0, 1): lege(pg, i); ruhig(); S.append(pg.evaluate('ABDRUCK()'))
    ck(f'{name}: two gardens, one after the other', len(S[0]['A']) > 15 and len(S[1]['A']) > 15 and len(gleich(*S)) > 15, [len(s['A']) for s in S])
    for knopf, wort, soll in (('undo', 'taken back', S[0]), ('redo', 'brought again', S[1]), ('undo', 'and back once more', S[0])):
        pg.evaluate('void (GEBAUT.length = 0)'); pg.locator(f'#ggtop [data-gg={knopf}]').first.click(); ruhig(); g = pg.evaluate('GEBAUT'); d = gleich(soll, pg.evaluate('ABDRUCK()'))
        ck(f'{name}: {wort}: nothing is worked out again', not g, f'{len(g)}: {sorted(set(g))[:12]}'); ck(f'… thing by thing the same garden', not d, f'{len(d)} differ: {d[:3]}')
    ctx.close()
with lib.browser() as b:
    if 'planer' in nur:
        def lege(pg, i):
            if i is None: pg.wait_for_function('window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length', timeout=200000, polling=200)
            else: pg.locator('.gg-card', has_text=('Modern', 'Waldgarten')[i]).first.click()
        weg(b, 'planner', 'planer/garten.html?beispiel=hang&gg&novoegel', lege)
    if 'eigen' in nur:
        def lege(pg, i): pg.evaluate("KERN.scenario('gartenbau').run(); 0" if i is None else f"void GGFERTIG.zeige('{('familiengarten', 'rosenbogen')[i]}')"); i is None and pg.wait_for_timeout(3000)
        weg(b, "Falko's garden", '?bauphase=0&lage=echt&tex2=0&gg=1&novoegel', lege)
ck.errors(errs); ck.done()
