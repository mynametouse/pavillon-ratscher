# planer/tempo-gross: gardens on a big plot (docs/planer/tempo.md, „Große Grundstücke“). On 28.12.2026 a garden took minutes on 7600 m², the picture stuttered meanwhile and nothing said how long it would
# take: the worker had been sent away after ten seconds and the page worked it all out itself. Counted, not timed: the plot is an invented one (tools/planer/tempo_dorf.py gross, 7900 m²), nothing is drawn.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_tempo_gross
import json, os, sys
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, tempo
port = int(sys.argv[1]); ck = lib.Checks('planer_tempo_gross'); errs = []
# what the page works out itself, what the notice and the clicked card say meanwhile and how far their bars are
HORCHE = """() => { GLINFO.soft = false;
  const Z = window.__Z = { seite: 0, T: [], K: [], N: [] };
  // (what was built ahead and is not found again is built a second time, on the page, in one piece)
  const v = GB3D.vorB; GB3D.vorB = k => { const B = v(k); if (!B) Z.N.push(k.split('|')[0]); return B; };
  // (it asks the worker first; its pauses are made only where it works a garden out itself)
  const f = GBIDEEN.erzeugeLangsam, g = GBIDEEN.erzeuge; GBIDEEN.erzeugeLangsam = (o, pause) => f(o, async v => { Z.seite++; return pause && pause(v); }); GBIDEEN.erzeuge = o => { Z.seite++; return g(o); };
  const merke = (L, t, e) => { const a = +(e.style.getPropertyValue('--fort') || -1), z = L[L.length - 1]; if (!z || z[0] !== t || z[1] !== a) L.push([t, a]); };
  new MutationObserver(() => { const w = document.getElementById('toast-fort'), k = document.querySelector('.gg-card.wird');
    if (w && !w.hidden) merke(Z.T, w.textContent, w); if (k) merke(Z.K, k.querySelector('b').textContent + '|' + k.querySelector('small').textContent, k);
  }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); }"""
steigt = lambda L: all(a <= b + 1e-6 for a, b in zip(L, L[1:]))
RESTE = lambda t: 'noch etwa' in t or 'gleich fertig' in t
def lege(pg, name, id):
    """a click on the garden's card → what was said until it lay there"""
    pg.evaluate('Object.assign(__Z, { seite: 0, T: [], K: [], N: [] }); 0'); pg.locator('.gg-card', has=pg.locator('b', has_text=name)).first.click(timeout=20000)
    # (a notice that comes meanwhile: where the two stand)
    pg.wait_for_function("!(document.getElementById('toast-fort') || { hidden: true }).hidden", timeout=20000, polling=50)
    ort = pg.evaluate("""() => { Object.assign(document.getElementById('toast'), { textContent: 'Ein Hinweis, der dabei gelesen wird', hidden: false });
      return ['toast-fort', 'toast'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }); }""")
    pg.wait_for_function(f"GGFERTIG.stand.gezeigt === '{id}' && !GGFERTIG.stand.laeuft && !BLENDE.an", timeout=240000); pg.wait_for_timeout(500)
    z = pg.evaluate("({ ...__Z, dinge: GBAU.state.items.length, da: GB3D.LIVE.size, F: GBENTWURF.stand, zu: document.getElementById('toast-fort').hidden, sagt: document.getElementById('toast').textContent })")
    z['ort'] = ort; print('  ', name, json.dumps(z, ensure_ascii=False)[:1400], flush=True); return z
with lib.browser() as b:
    ctx, pg, netz = tempo.oeffne(b, port, 'gross', errs, frage='&gg')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GGFERTIG && window.ENTEIN && window.GBENTWURF && window.BLENDE", timeout=120000); pg.evaluate(HORCHE)
    kopf = "((document.querySelector('.gg-entein .gg-fertig-hier') || {}).textContent || '')"
    pg.wait_for_function(kopf + ".includes(' von 7')", timeout=120000, polling=50); k = pg.evaluate(kopf); ck('the shelf says how many of the seven gardens for this plot are there and how long the others take', RESTE(k), k)
    # while they are still being worked out
    z = lege(pg, 'Bienenwiese', 'bienenwiese'); T = z['T']
    ck('a line of its own says from the first moment on how long it takes', len(T) >= 3 and all('entsteht' in q[0] and RESTE(q[0]) for q in T), str(T[:4])); ck('its bar only ever grows, up to the end', steigt([q[1] for q in T]) and T[0][1] < 0.3 and T[-1][1] > 0.75, str([q[1] for q in T]))
    ck('and in the end it goes, and a notice says what stands there', z['zu'] and 'Bienenwiese' in z['sagt'], str([z['zu'], z['sagt']]))
    a, h = z['ort']; ck('a notice that comes meanwhile stands below it, not over it', a[3] <= h[1] and a[1] > 0 and h[3] < 400, str(z['ort']))
    K = [q for q in z['K'] if q[0].startswith('Bienenwiese|')]; ck('the card that was clicked says the same', len(K) >= 3 and all(RESTE(q[0]) for q in K) and steigt([q[1] for q in K]), str(K[:3] + K[-1:]))
    F = z['F']; ck('the worker drew it, however long that takes, and the page worked out nothing itself', F['faden'] and F['start'] == 1 and not F['fehler'] and z['seite'] == 0, f"{F} page: {z['seite']}")
    ck('all of it lies there', z['da'] == z['dinge'] > 40, f"{z['da']} of {z['dinge']}")
    # (the earth of level areas and steps is reckoned anew in the draft)
    N = [t for t in z['N'] if not t.startswith('boden-')]; ck('and nothing of it was built twice: what the worker built ahead is what stands there', not N, str(N))
    g = pg.evaluate("""async () => { const i = await GGFERTIG.idee('bienenwiese'), k = i.karte; return [(k || '').length, k === GBIDEEN.skizze(i, i.site0 || GGIDEEN.site0(), { b: 300, quer: true })]; }"""); ck("the plan on the card comes from the worker, too, and is the one the page would draw", g[0] > 2000 and g[1], str(g))
    z = lege(pg, 'Abendgarten', 'abendgarten'); ck('the next one: by the same worker, all of it', z['F']['start'] == 1 and not z['F']['fehler'] and z['seite'] == 0 and z['da'] == z['dinge'] > 20, str([z['F'], z['seite'], z['da'], z['dinge']]))
    pg.wait_for_function(kopf + ".includes('sind da')", timeout=240000); ck('all seven gardens for this plot are there', pg.evaluate('ENTEIN.stand.karten.length') == 7, pg.evaluate(kopf))
    v = pg.evaluate('window.GP_WACHE ? GP_WACHE.verstoesse : []'); ck("the other garden's memory was not touched", not v, str(v)); ctx.close()
ck.errors(errs, ['404']); ck.done()
