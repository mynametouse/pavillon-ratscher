# the huts of a colony of allotments, read from the aerial photo (docs/planer/schreber.md): in step 3 that of the garden is there by itself, in 3D those of the neighbours stand round it. All made up (planer_schreber_muster.py)
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_schreber_laube
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_schreber_muster import FARBEN, GAERTEN, GIEBEL, LAUBEN, ort
port = sys.argv[1]; OUT = lib.out('planer_schreber_laube'); ck = lib.Checks('planer_schreber_laube'); errs = []; LON, LAT = M.KOLONIE; K = math.cos(math.radians(LAT))
mitte = lambda P: (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
bild = lambda pg, n: pg.screenshot(path=os.path.join(OUT, n + '.png'))
AUF = '(([x, y]) => { const m = 111319.49079, o = PLANER.S.paket.ort, r = PLANER.karte.el.getBoundingClientRect(), [a, b] = PLANER.karte.aufBild([o.lon + x / (m * Math.cos(o.lat * Math.PI / 180)), o.lat + y / m]); return [a + r.left, b + r.top]; })'
M.EIN_STUECK[:] = [(LON, LAT, 120)]; M.BELAG[:] = [(LAT, LON, FARBEN)]; M.OSM = []
AMT = (2, 0); M.HAUS[:] = [(LAT, LON, LAUBEN[AMT])] # (one of the huts is on the federal map: as a dwelling)
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx); pg = ctx.new_page(); pg.set_default_timeout(60000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    ich = (0, 0); x, y = mitte(GAERTEN[ich]); pg.goto(f'http://localhost:{port}/planer/neu.html#ort={LAT},{LON},19.6', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()'); pg.wait_for_timeout(500)
    p = pg.evaluate("p => { const q = PLANER.karte.aufBild(p), r = PLANER.karte.el.getBoundingClientRect(); return [q[0] + r.left, q[1] + r.top]; }", list(ort(x, y))); pg.mouse.click(*p)
    pg.wait_for_function('(g => !g.sucht && !g.wartet && g.garten)(PLANER.grenze.stand())'); pg.wait_for_timeout(800); pg.get_by_role('button', name='Das ist mein Garten').click()
    pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht'); pg.wait_for_timeout(1500); bild(pg, '1-gefunden')
    P = json.loads(pg.evaluate('JSON.stringify(PLANER.teil.paket())')); o = P['ort']; um = lambda q: ((o['lon'] - LON) * M.R * K * math.pi / 180 + q[0], (o['lat'] - LAT) * M.R * math.pi / 180 + q[1]) # (metres round the colony’s middle)
    H = [d for d in P['bestand'] if d['typ'] == 'haus']; m = um(mitte(H[0]['grundriss'])) if H else (999, 999); s = mitte(LAUBEN[ich]); q = H[0]['grundriss'] if H else [(0, 0)] * 4; l = sorted(math.dist(q[i], q[i + 1]) for i in (0, 1))
    ck('step 3 has found the hut of the garden, where it stands and about as large as it is', len(H) == 1 and H[0].get('funktion') == 'laube' and math.dist(m, s) < 1 and 3 < l[0] < 5 and 3.4 < l[1] < 6, [len(H), round(math.dist(m, s), 2), [round(v, 1) for v in l], H[:1]])
    t = pg.inner_text('#tafel'); ck('nobody is asked to draw the hut that is there already', 'Schrebergarten in der Anlage' in t and 'Meine Laube einzeichnen' not in t, t[:700])
    h = [d for d in P['bestand'] if d['typ'] == 'hecke']; f = pg.evaluate('PLANER.teil.funde.zustand().fragen'); ck('every hedge that is ticked at the border is on the list, as tall as it may be in an allotment', len(h) >= len(f['foto']) >= 3 and all(d['hoehe'] <= 1.25 for d in h), [len(h), f, [d.get('hoehe') for d in h]])
    # ---- put right by hand: chosen with a click, pulled, taken back ----
    haus = lambda: [d for d in json.loads(pg.evaluate('JSON.stringify(PLANER.teil.paket())'))['bestand'] if d['typ'] == 'haus']; w = mitte(H[0]['grundriss']); z = [pg.evaluate(AUF, list(q)) for q in (w, (w[0] + 2, w[1] - 3))]
    pg.mouse.move(z[0][0] - 3, z[0][1]); pg.mouse.move(*z[0]); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(200); t = pg.inner_text('#tafel'); bild(pg, '2-gewaehlt')
    ck('a click on it says what it is and where from, with its size to be put right', 'Laube' in t and 'Im Luftbild gefunden' in t and pg.input_value('[data-feld=funktion]') == 'laube' and pg.locator('[data-feld=mass0]').count() == 1, t[:500])
    pg.mouse.move(*z[0]); pg.mouse.down(); [pg.mouse.move(z[0][0] + (z[1][0] - z[0][0]) * i / 6, z[0][1] + (z[1][1] - z[0][1]) * i / 6) for i in range(1, 7)]; pg.mouse.up(); pg.wait_for_timeout(200); N = haus(); d = mitte(N[0]['grundriss'])
    ck('pulled, it goes along and is theirs', len(N) == 1 and N[0]['quelle'] == 'hand' and math.dist(d, (w[0] + 2, w[1] - 3)) < .6, [N[0]['quelle'], [round(d[i] - w[i], 2) for i in (0, 1)]]); pg.keyboard.press('Control+z'); pg.wait_for_timeout(200)
    N = haus(); ck('… and taken back it is where the photo has it', N == H, N)
    pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.GRUNDSTUECK', timeout=60000)
    N = json.loads(pg.evaluate('JSON.stringify((GRUNDSTUECK.umgebung || {}).haeuser || [])')); w = [min(math.dist(um(mitte(h['grundriss'])), mitte(L)) for L in LAUBEN.values()) for h in N]
    ck('the huts of the whole colony stand round it, each where the photo has one', len(N) >= 80 and sorted(w)[int(len(w) * .95)] < 1.5, [len(N), [round(v, 1) for v in sorted(w)[-9:]]])
    A = [h for h in N if math.dist(um(mitte(h['grundriss'])), mitte(LAUBEN[AMT])) < 1.5]; ck('… the one the federal map takes for a dwelling among them, as low as a hut', len(A) == 1 and A[0]['quelle'] == 'basemap' and A[0]['funktion'] == 'laube' and A[0]['traufe'] < 2.6, A)
    D = [(h['dach'] != 'flach') == (min(LAUBEN, key=lambda k: math.dist(um(mitte(h['grundriss'])), mitte(LAUBEN[k]))) in GIEBEL) for h in N if h.get('dachGeschaetzt')]; ck('… the near ones with the roof it has there, flat or a gable', len(D) >= 70 and sum(D) > .8 * len(D), [len(D), sum(D)])
    L = json.loads(pg.evaluate('JSON.stringify((GRUNDSTUECK.umgebung || {}).linien || [])')); lang = sum(math.dist(p, q) for d in L if d['typ'] == 'hecke' for p, q in zip(d['linie'], d['linie'][1:])); ck('… and the hedges between the neighbours', lang > 50 and all(d['hoehe'] <= 1.25 for d in L if d['typ'] == 'hecke'), [len(L), round(lang), L[:3]])
    T = pg.evaluate('GRUNDSTUECK.tor') or [99, 99]; g = GAERTEN[ich]; weg = ((g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2); ck('one comes in from the way of the colony, in the middle of that side', math.dist(um(T), weg) < 2, [T, [round(v, 1) for v in um(T)], weg])
    ck('… and it is said where they are from', any('Lauben' in q['was'] for q in pg.evaluate('GRUNDSTUECK.quellen')), pg.evaluate('GRUNDSTUECK.quellen.map(q => q.was)'))
    # ---- „Haus, Bäume, Wege ändern“ later on: still the one hut, and nobody is asked to draw another ----
    da = pg.url; pg.goto(da.replace('garten.html', 'neu.html')); pg.wait_for_function('window.PLANER && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht'); pg.wait_for_timeout(1500)
    P = json.loads(pg.evaluate('JSON.stringify(PLANER.teil.paket())')); t = pg.inner_text('#tafel')
    ck('later on it is still the one hut, among as many neighbours', len([d for d in P['bestand'] if d['typ'] == 'haus']) == 1 and len(P['umgebung']['haeuser']) == len(N) and 'Meine Laube einzeichnen' not in t, [len(P['bestand']), len(P['umgebung']['haeuser']), t[:400]])
    pg.goto(da + '&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=150000); pg.wait_for_timeout(2500); bild(pg, '3-in-3d')
    A = pg.evaluate('SITE.ankunft'); ck('… in 3D as well, and steps out on it', math.dist(A['tor'], T) < .6 and math.dist(um(A['vor']), weg) < 3 and math.dist(um(A['vor']), mitte(g)) > math.dist(um(A['tor']), mitte(g)), [A['tor'], A['vor'], T])
    O = pg.evaluate("LINIEN.tore().map(g => ({ typ: GRUNDSTUECK.bestand.find(d => d.id === g.id).typ, m: [(g.p[0] + g.q[0]) / 2, (g.p[1] + g.q[1]) / 2], licht: g.licht, innen: g.fluegel.map(f => GBFORM.drin(GRUNDSTUECK.grenze, ...f.bis)) }))")
    ck('… through an open gate in the hedge at the way: two posts, one leaf, open into the garden', len(O) == 1 and O[0]['typ'] == 'hecke' and math.dist(O[0]['m'], A['tor']) < .4 and .8 < O[0]['licht'] < 1.4 and O[0]['innen'] == [True], O)
    v, t = A['vor'], A['tor']; pg.evaluate("([x, y, a]) => { GAME.view(x, y, KERN.ground(x, y) + 1.62, a, -12, 60); GAME.shot(); }", [v[0] + (v[0] - t[0]) * .9 + 1.2, v[1] + (v[1] - t[1]) * .9, math.degrees(math.atan2(t[0] - v[0] - 1.2, t[1] - v[1]))]); bild(pg, '4-tor')
    L = pg.evaluate("LINIEN.tore()[0].fluegel.map(f => [(f.von[0] + f.bis[0]) / 2, (f.von[1] + f.bis[1]) / 2])"); S = pg.evaluate("p => GAME.COL.filter(c => c[6] === 'fence' && c[5] > c[4] && c[9] && Math.hypot(c[9].cx - p[0], c[9].cy - p[1]) < .05).map(c => [+(c[1] - c[0]).toFixed(2), +(c[5] - c[4]).toFixed(2)])", L[0])
    ck('… and a walker stops at its leaf', len(S) == 1 and .7 < S[0][0] < 1.2 and S[0][1] > .8, [L, S])
    pg.evaluate("GG.ansicht('plan')"); pg.wait_for_function("document.body.dataset.ggv === 'plan' && GAME.P.mode === 'top' && !GGANSICHT.fliegt"); pg.evaluate("([x, y]) => { Object.assign(GAME.P, { tx: x, ty: y, th: 14 }); GAME.step(0.05); }", t); pg.wait_for_timeout(900); bild(pg, '5-plan'); ck('the plan draws it as every garden plan does: the leaf and the arc it swings along', pg.locator('#topsvg .tor').count() == 2, pg.evaluate("document.querySelector('#topsvg').innerHTML.slice(0, 900)"))
    ck('nothing of the other garden in the store', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
ck.errors(errs); ck.done()
