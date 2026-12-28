# planer/tempo-gross: gardens on a big plot (docs/planer/tempo.md, „Große Grundstücke“). On 28.12.2026 a garden took minutes on 7600 m², the picture stuttered meanwhile and nothing said how long it would
# take: the worker had been sent away after ten seconds and the page worked it all out itself. Counted, not timed: the plot is an invented one (tools/planer/tempo_dorf.py gross, 7900 m²), nothing is drawn.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_tempo_gross
import json, os, sys
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, tempo
port = int(sys.argv[1]); ck = lib.Checks('planer_tempo_gross'); errs = []
# what the page has to draw itself, what the line and the clicked card say meanwhile and how far their bars are
HORCHE = """() => { GLINFO.soft = false;
  const Z = window.__Z = { null: 0, T: [], K: [], N: [] };
  // (what was built ahead and is not found again is built a second time, on the page, in one piece)
  const v = GB3D.vorB; GB3D.vorB = k => { const B = v(k); if (!B) Z.N.push(k.split('|')[0]); return B; };
  // (null: the worker is no help, the page draws the templates itself)
  const f = GBENTWURF.vorschlaege; GBENTWURF.vorschlaege = async (...a) => { const r = await f(...a); if (r === null) Z.null++; return r; };
  // (D: the order they come in – by the time the first garden lies there a slow machine has drawn all of them)
  const D = window.__D = [], neu = () => { for (const i of ENTEIN.stand.karten) if (!D.includes(i)) D.push(i); }; neu();
  const merke = (L, t, e) => { const a = +(e.style.getPropertyValue('--fort') || -1), z = L[L.length - 1]; if (!z || z[0] !== t || z[1] !== a) L.push([t, a]); };
  new MutationObserver(() => { neu(); const w = document.getElementById('toast-fort'), k = document.querySelector('.gg-card.wird');
    if (w && !w.hidden) merke(Z.T, w.textContent, w); if (k) merke(Z.K, k.querySelector('b').textContent + '|' + k.querySelector('small').textContent, k);
  }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); }"""
steigt = lambda L: all(a <= b + 1e-6 for a, b in zip(L, L[1:]))
RESTE = lambda t: 'noch etwa' in t or 'gleich fertig' in t
def lege(pg, id):
    """a click on the template's card → what was said until it lay there"""
    pg.evaluate("Object.assign(__Z, { T: [], K: [], N: [] }); 0"); pg.locator(f'.gg-card:has([data-vorlage="{id}"])').first.click(timeout=20000)
    # (a notice that comes meanwhile: where the two stand)
    pg.wait_for_function("!(document.getElementById('toast-fort') || { hidden: true }).hidden", timeout=20000, polling=50)
    ort = pg.evaluate("""() => { Object.assign(document.getElementById('toast'), { textContent: 'Ein Hinweis, der dabei gelesen wird', hidden: false });
      return ['toast-fort', 'toast'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }); }""")
    pg.wait_for_function(f"ENTEIN.stand.gezeigt === '{id}' && !ENTEIN.stand.wird && !BLENDE.an", timeout=240000); pg.wait_for_timeout(500)
    z = pg.evaluate("({ ...__Z, dinge: GBAU.state.items.length, da: GB3D.LIVE.size, F: GBENTWURF.stand, E: ENTEIN.stand, zu: document.getElementById('toast-fort').hidden, sagt: document.getElementById('toast').textContent })")
    z['ort'] = ort; print('  ', id, json.dumps(z, ensure_ascii=False)[:1500], flush=True); return z
with lib.browser() as b:
    ctx, pg, netz = tempo.oeffne(b, port, 'gross', errs, frage='&gg')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.ENTEIN && window.GBENTWURF && window.BLENDE", timeout=120000); pg.evaluate(HORCHE)
    kopf = "((document.querySelector('.gg-entein .gg-fertig-hier') || {}).textContent || '')"
    pg.wait_for_function("ENTEIN.stand.karten.length > 0 && " + kopf + ".includes(' von ')", timeout=120000, polling=50); k = pg.evaluate(kopf); n = len(pg.evaluate('ENTEIN.stand.plaetze'))
    ck('the shelf says how many of the templates are drawn for this plot and how long the others take', f' von {n}' in k and RESTE(k) and n >= 12, k)
    # the last one of the shelf, while the first ones are being drawn: it goes before all the others
    id = pg.evaluate('ENTEIN.stand.plaetze.at(-1)'); z = lege(pg, id); T = z['T']; name = pg.evaluate(f"ENTEIN.karte('{id}').name")
    ck('a line of its own says from the first moment on how long it takes', len(T) >= 3 and all('entsteht' in q[0] and RESTE(q[0]) for q in T), str(T[:4])); ck('its bar only ever grows, up to the end', steigt([q[1] for q in T]) and T[0][1] < 0.3 and T[-1][1] > 0.75, str([q[1] for q in T]))
    ck('and in the end it goes, and a notice says what stands there', z['zu'] and name in z['sagt'], str([z['zu'], z['sagt']]))
    a, h = z['ort']; ck('a notice that comes meanwhile stands below it, not over it', a[3] <= h[1] and a[1] > 0 and h[3] < 400, str(z['ort']))
    K = [q for q in z['K'] if '|' in q[0]]; ck('the card that was clicked says the same', len(K) >= 3 and all(RESTE(q[0]) for q in K) and steigt([q[1] for q in K]), str(K[:3] + K[-1:]))
    F = z['F']; ck('the worker drew it, however long that takes, and the page nothing itself', F['faden'] and F['start'] == 1 and not F['fehler'] and z['null'] == 0, f"{F} given back to the page: {z['null']}")
    ck('the clicked one was drawn before those that stand before it on the shelf', id in pg.evaluate('__D')[:n // 2], str(pg.evaluate('__D'))); ck('all of it lies there', z['da'] == z['dinge'] > 40, f"{z['da']} of {z['dinge']}")
    # (the earth of level areas and steps is reckoned anew in the draft)
    N = [t for t in z['N'] if not t.startswith('boden-')]; ck('and nothing of it was built twice: what the worker built ahead is what stands there', not N, str(N))
    # one that is drawn already
    id = pg.evaluate('ENTEIN.stand.karten[0]'); z = lege(pg, id); ck('the next one: by the same worker, all of it', z['F']['start'] == 1 and not z['F']['fehler'] and z['null'] == 0 and z['da'] == z['dinge'] > 40, str([z['F'], z['null'], z['da'], z['dinge']]))
    pg.wait_for_function("ENTEIN.stand.karten.length === ENTEIN.stand.plaetze.length", timeout=240000); ck('all templates are drawn for this plot, by the worker', pg.evaluate('ENTEIN.stand.karten.length') >= 12 and pg.evaluate('__Z.null + GBENTWURF.stand.start') == 1, str(pg.evaluate('[ENTEIN.stand, GBENTWURF.stand]')))
    v = pg.evaluate('window.GP_WACHE ? GP_WACHE.verstoesse : []'); ck("the other garden's memory was not touched", not v, str(v)); ctx.close()
ck.errors(errs, ['404']); ck.done()
