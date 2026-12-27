# the aerial photo in the 3D garden of any property („Vergleichen: Luftbild“, gg/gg_luftbild.js through planer/naht.py, src/grund/welt/luftbild.js): a property of one's own from the made-up map,
# opened in 3D. The photo is asked for when it is wanted and not before; it lies where it belongs, its source beside it; the border is put right against it and stays so; no photo: a sentence.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_3d       (needs the website's files in viz3/dist)
import sys, os, json, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['foto', 'ohne']
OUT = lib.out('planer_karte_3d'); ck = lib.Checks('planer_karte_3d'); errs = []; fremd = []
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
def seite(b, aus=()):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = M.route(ctx, aus); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('request', lambda r: '/luftbild/' in r.url and 'localhost' in r.url and fremd.append(r.url)); return ctx, pg, G
def garten(pg, url):
    pg.goto(url); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.GG && GG.on", timeout=120000); pg.wait_for_timeout(900)
def eigen(pg):
    pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000)
    pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3')
    return pg.evaluate("(async () => { const r = await PLANER.sichern(); return r; })()") if pg.evaluate('!!PLANER.sichern') else None
fotos = lambda G: [u for art, u in G if art == 'luftbild']
im_plan = lambda pg: pg.wait_for_function("GAME.P.mode === 'top' && !(window.GGANSICHT && GGANSICHT.fliegt)", timeout=30000)
# the picture's corners against the ground: SITEPLAN.ground of a corner on the page is that corner in the world
ECKEN = """(() => { const K = LUFTWELT.kasten, i = document.querySelector('.gg-luft-bild'), m = new DOMMatrix(getComputedStyle(i).transform), s = document.querySelector('#stage').getBoundingClientRect(), w = i.naturalWidth, h = i.naturalHeight;
  return [[0, 0, K.x0, K.y1], [w, 0, K.x1, K.y1], [0, h, K.x0, K.y0], [w, h, K.x1, K.y0]].map(([u, v, x, y]) => { const p = m.transformPoint(new DOMPoint(u, v)), g = SITEPLAN.ground({ clientX: s.left + p.x, clientY: s.top + p.y }); return +Math.hypot(g[0] - x, g[1] - y).toFixed(2); }); })()"""

with lib.browser() as b:
    if 'foto' in nur:
        ctx, pg, G = seite(b); eigen(pg); pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); n = len(fotos(G))
        garten(pg, pg.url + '&gg'); pg.evaluate("GG.bibliothek.zeige('bestand')"); pg.wait_for_selector('[data-heute=luft]', timeout=15000); pg.wait_for_timeout(600); bild(pg, '1-regal')
        ck('the photo is not asked for before it is wanted', len(fotos(G)) == n, fotos(G)[n:])
        ck('the shelf „Heute“ leads to it, with a small plan of this garden', pg.locator('[data-heute=luft] svg polygon').count() >= 1 and 'Stimmt hier alles?' in pg.locator('[data-heute=luft]').inner_text())
        pg.locator('[data-heute=luft]').click(); im_plan(pg); pg.wait_for_function('GGLUFT.zustand().zeigt', timeout=30000); pg.wait_for_timeout(900); z = pg.evaluate('GGLUFT.zustand()'); bild(pg, '2-foto')
        ck('one click: the plan with the photo under it', z['an'] and z['da'] and z['zeigt'] and z['panel'], json.dumps(z))
        F = fotos(G)[n:]; q = urllib.parse.parse_qs(urllib.parse.urlparse(F[0]).query)
        ck('asked once, of the state the property lies in', len(F) == 1 and 'geoportal-th' in F[0] and q['LAYERS'] == ['th_dop'], F)
        e = pg.evaluate(ECKEN); ck('it lies where it belongs: the corners within 60 cm', max(e) < 0.6, e)
        pg.evaluate('GAME.P.tx += 5; GAME.P.ty -= 4; GAME.P.th *= 0.75; 0'); pg.wait_for_timeout(500); e = pg.evaluate(ECKEN); ck('… and stays there when the plan is moved and zoomed', max(e) < 0.6, e)
        t = pg.locator('#ggluft'); ck('source and licence stand beside it', 'GDI-Th' in t.inner_text() and 'CC BY 4.0' in t.inner_text() and t.locator('a[href*=creativecommons]').count() == 1, t.inner_text())
        ck('nothing of the other garden in the words', not any(w in t.inner_text() + t.inner_html() for w in ('April 2024', 'Echten Platz', 'Alte Lage')), t.inner_text())
        r = t.locator('[data-luft-mix]'); r.evaluate("e => { e.value = 100; e.dispatchEvent(new Event('input', { bubbles: true })); }"); ck('the slider goes from the model to the photo', pg.evaluate("document.querySelector('.gg-luft-bild').style.opacity") == '1')
        ck('the cards of the shelf show the photo now', pg.evaluate("GGLUFT.linienBild('grenze')").count('<image href="blob:') == 1)
        # the border: a corner dragged by hand, kept when the page is opened again
        pg.evaluate("GGLUFT.was('grenze')"); pg.evaluate("GG.ansicht('plan', { ganz: true })"); im_plan(pg); pg.wait_for_timeout(700); alt = pg.evaluate('GBLAGE.garten.map(p => p.slice())')
        k = pg.evaluate("""(() => { const E = [...document.querySelectorAll('#topsvg .gg-luft-e')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); return E.find(p => document.elementFromPoint(...p)?.closest('#topsvg, canvas')) || E[0]; })()""")
        pg.mouse.move(*k); pg.mouse.down(); pg.mouse.move(k[0] + 14, k[1] + 9, steps=5); pg.mouse.up(); pg.wait_for_timeout(500); neu = pg.evaluate('GBLAGE.garten.map(p => p.slice())'); bild(pg, '3-grenze')
        d = [round(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** .5, 2) for p, q in zip(alt, neu)]; ck('one corner of the border was put right', len(alt) == len(neu) and sum(v > .2 for v in d) == 1, d)
        pg.wait_for_function('window.PLANER_GESICHERT', timeout=30000); garten(pg, pg.url); ck('… and is still there when the garden is opened again', pg.evaluate('GBLAGE.garten.map(p => p.slice())') == neu)
        ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); G.los(); ctx.close()
    if 'ohne' in nur:
        # no photo comes: a sentence, a second try, and the plan can be worked on
        ctx, pg, G = seite(b, aus=('luftbild',)); eigen(pg); pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); garten(pg, pg.url + '&gg'); n = len(fotos(G))
        pg.evaluate("GGLUFT.oeffne('grenze')"); im_plan(pg); pg.wait_for_function("(document.querySelector('.gg-luft-satz') || {}).textContent?.includes('antwortet')", timeout=30000); t = pg.locator('#ggluft').inner_text(); bild(pg, '4-kein-foto')
        ck('the service is down: it says so and offers another try', 'Das Luftbild in Thüringen antwortet gerade nicht.' in t and 'Noch einmal' in t and not pg.evaluate('GGLUFT.zustand().zeigt'), t)
        ck('the border can be put right all the same', pg.locator('#topsvg .gg-luft-e').count() >= 4)
        a = len(fotos(G)); pg.locator('[data-luft=nochmal]').click(); pg.wait_for_timeout(900); ck('… and the other try asks again', len(fotos(G)) > a > n, [n, a, len(fotos(G))])
        # an invented garden has none
        a = len(fotos(G)); garten(pg, f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg'); pg.evaluate("GGLUFT.oeffne('baum')"); im_plan(pg); pg.wait_for_selector('.gg-luft-satz', timeout=15000); pg.wait_for_timeout(500); bild(pg, '5-erfunden')
        ck('an invented garden has no photo and says so', 'erfunden' in pg.locator('.gg-luft-satz').inner_text() and len(fotos(G)) == a and pg.locator('[data-luft=nochmal]').count() == 0, pg.locator('#ggluft').inner_text())
        ck('its houses, those next door, its ways and its brook are drawn over the plan', all(pg.locator('#topsvg .gg-luft-' + k).count() for k in ('haus', 'nb', 'weg', 'bach', 'baum'))); G.los(); ctx.close()
ck('the photo of the other garden is never loaded', not fremd, fremd); ck.errors(errs); ck.done()
