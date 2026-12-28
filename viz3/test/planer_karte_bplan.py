# which development plan holds for a property (grund/karte/bplan.js), as the third step says it: a made-up property in a public park in Berlin, made-up plans out of planer_karte_muster.py
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_bplan
import sys, os, re, json, base64, datetime, pathlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_bild import bild as foto
port = sys.argv[1]; nur = sys.argv[2:] or ['da', 'zwei', 'fehlt', 'woanders', 'stadt', 'englisch']
OUT = lib.out('planer_karte_bplan'); ck = lib.Checks('planer_karte_bplan'); errs = []
def bild(pg, name): foto(pg, OUT, name)
# (the English page with the words this package hands over; the main thread takes them into the tables)
WORTE = json.loads((pathlib.Path(__file__).resolve().parents[1] / 'extra/planer-karte/en.json').read_text(encoding='utf8'))
def schritt3(b, aus=(), lat=52.4856, lon=13.328, en=False):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = M.route(ctx, aus); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
    if en: ctx.route('**/sprache/en-klein-*.json', lambda r: r.fulfill(json={**r.fetch().json(), **WORTE}))
    pg.goto(f'http://localhost:{port}/planer/neu.html{"?sprache=en" if en else ""}#ort={lat},{lon},18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()', timeout=20000)
    pg.evaluate("o => PLANER.grenze.setze({ P: [[-15, -20], [15, -20], [15, 20], [-15, 20]], zu: true, S: [], hand: true, o })", {'lat': lat, 'lon': lon}); pg.get_by_role('button', name='This is my plot' if en else 'Das ist mein Grundstück').click()
    pg.wait_for_function('PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000); pg.wait_for_timeout(400); return ctx, pg, G
LILA = """async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data;
  let n = 0; for (let k = 0; k < d.length; k += 4) n += d[k] > d[k + 1] + 15 && d[k + 2] > d[k + 1] + 15; return n / (d.length / 4); }"""
def lila(pg, w, s, o, n):
    """how much of a box on the map (metres) is violet: the made-up photo is all green"""
    a, c = pg.evaluate("K => { const r = PLANER.karte.el.getBoundingClientRect(), Z = PLANER.teil.funde.zustand(); return K.map(p => { const [x, y] = Z.auf(...p); return [x + r.left, y + r.top]; }); }", [[w, n], [o, s]])
    return round(pg.evaluate(LILA, base64.b64encode(pg.screenshot(clip={'x': a[0], 'y': a[1], 'width': c[0] - a[0], 'height': c[1] - a[1]})).decode()), 3)

with lib.browser() as b:
    if 'da' in nur:
        ctx, pg, G = schritt3(b); z = pg.locator('.gp-schutz .plan'); z.wait_for(timeout=20000); bild(pg, '1-zeile'); t = z.locator('summary').inner_text(); F = [u for a, u in G if a == 'bplan']
        ck('step 3 says which development plan holds, in one line', t == 'Zum Teil im Bebauungsplan IX-7' and not z.locator('p').first.is_visible(), t)
        ck('the state is asked once for what holds and once for what is being made', len(F) == 2 and sum('b_bp_fs' in u for u in F) == 1 and sum('a_bp_iv' in u for u in F) == 1, F)
        nah = lambda: [lila(pg, -12, 7, 12, 18), lila(pg, -12, 4, 12, 6), lila(pg, -12, -18, 12, 3), lila(pg, 17, 6, 24, 18)]; w = nah(); ck('its edge is on the photo, and nothing else as long as the box is closed', w[1] > .03 and w[0] == w[2] == w[3] == 0, w)
        z.locator('summary').click(); pg.wait_for_timeout(250); w = nah(); t = z.inner_text(); bild(pg, '2-offen')
        ck('a click says what that means, and that the map knows nothing but the outline', re.search(r'Etwa 3[78] % deines Grundstücks gehören dazu', t) and 'was gepflanzt werden muss' in t and 'Die Karte kennt nur seinen Umriss' in t, t)
        L = z.locator('a').evaluate_all("A => A.map(a => [a.textContent, a.href, a.target, a.rel])"); ck('… with the way to the plan itself and to its reasons', L[:2] == [['Plan ansehen', M.BLATT + 'IX-7.pdf', '_blank', 'noopener'], ['Begründung', M.BLATT + 'IX-7-grund.pdf', '_blank', 'noopener']], L)
        ck('… whose map it is, and its licence', len(L) == 3 and L[2][0] == 'Geoportal Berlin / Bebauungspläne, dl-de/zero-2-0' and 'Quelle: Geoportal' in t, [L, t])
        ck('… the one in the making is named, with its year', 'Bebauungsplan IX-7, gilt seit 1968: Plan ansehen' in t and 'Solange ein neuer Plan in Arbeit ist' in t and 'Bebauungsplan 4-61, in Arbeit seit 2024' in t, t)
        ck('… and that part is hatched, the rest and the neighbour’s land are not', w[0] > .08 and w[2] == w[3] == 0, w); z.locator('summary').click(); pg.wait_for_timeout(250); ck('… until the box is closed again', nah()[0] == 0)
        P = pg.evaluate('PLANER.teil.paket()'); pg.get_by_role('button', name='Name ändern oder als Datei speichern').click(); pg.wait_for_function('PLANER.S.schritt === 4'); P = pg.evaluate('PLANER.S.paket'); B = (P.get('bplan') or {}).get('plaene') or [{}, {}]
        ck('the packet carries both, where the first one lies, and the source', [(p.get('nr'), p.get('jahr'), p.get('neu', False), round(p.get('anteil', 0), 1)) for p in B] == [('IX-7', 1968, False, .4), ('4-61', 2024, True, 1)] and len(B[0]['flaechen']) == 1 and [(q['von'], q['lizenz']) for q in P['quellen'] if q['was'] == 'Bebauungspläne'] == [('Geoportal Berlin / Bebauungspläne', 'dl-de/zero-2-0')], [B, P['quellen']])
        pg.get_by_role('button', name='Zurück').first.click(); pg.wait_for_function('PLANER.S.schritt === 3'); z = pg.locator('.gp-schutz .plan'); z.wait_for(timeout=20000); ck('back again it is said without asking a second time', sum(a == 'bplan' for a, _ in G) == 2, [a for a, _ in G]); G.los(); ctx.close()
    if 'zwei' in nur:
        # the line between two plans runs through the property and leans: each is hatched when the mouse points at it in the list
        ctx, pg, G = schritt3(b, lat=52.527, lon=13.436); z = pg.locator('.gp-schutz .plan'); z.wait_for(timeout=20000); t = z.locator('summary').inner_text(); z.locator('summary').click(); pg.wait_for_timeout(250); nah = lambda: [lila(pg, -12, 7, 12, 18), lila(pg, -12, -18, 12, -7)]; w = [nah()]
        L = z.locator('p').all_inner_texts(); ck('two plans: both by name, and how to see where each of them holds', t == 'Bebauungspläne V-2 und V-1' and 'Zeig in der Liste auf einen Plan' in L[0] and [s.split(':')[0] for s in L[1:-1]] == ['Bebauungsplan V-2, gilt seit 1994', 'Bebauungsplan V-1, gilt seit 1993', 'Bebauungsplan 4-61, in Arbeit seit 2024'], [t, L])
        for i in (1, 2, 3): z.locator('p').nth(i).hover(); pg.wait_for_timeout(200); w.append(nah()); i == 2 and bild(pg, '3-zwei')
        pg.mouse.move(700, 400); pg.wait_for_timeout(200); w.append(nah()); n = [[a > .08 for a in q] for q in w]
        ck('… the one the mouse points at is hatched, the one in the making everywhere', n == [[False, False], [False, True], [True, False], [True, True], [False, False]], w)
        z.locator('a').first.focus(); pg.wait_for_timeout(200); ck('… and with the keys as well', [a > .08 for a in nah()] == [False, True]); G.los(); ctx.close()
    if 'fehlt' in nur:
        ctx, pg, G = schritt3(b, aus=('bplan',)); ck('the service is down: no word about it, and the step goes on', pg.locator('.gp-schutz .plan').count() == 0 and pg.get_by_role('button', name='Passt so, in 3D öffnen').is_enabled() and any(a == 'bplan' for a, _ in G)); G.los(); ctx.close()
    if 'woanders' in nur:
        ctx, pg, G = schritt3(b, lat=50.9836, lon=11.0276); ck('a state without such a service is not asked', not any(a == 'bplan' for a, _ in G) and pg.locator('.gp-schutz .plan').count() == 0, [a for a, _ in G]); G.los(); ctx.close()
    if 'stadt' in nur:
        # North Rhine-Westphalia: its towns keep their plans themselves, on machines the planner does not know
        ctx, pg, G = schritt3(b, lat=M.NRW[1], lon=M.NRW[0]); z = pg.locator('.gp-schutz .plan'); z.wait_for(timeout=20000); z.locator('summary').click(); pg.wait_for_timeout(250); bild(pg, '5-stadt'); t = z.inner_text().replace('\u00a0', ' '); F = [u for a, u in G if a == 'bplan']
        ck('a list whose plans lie with the towns: asked once, the plan by its number and its name', len(F) == 1 and t.startswith('Zum Teil im Bebauungsplan 67 „Musterstraße“') and re.search(r'Etwa 3[78] % deines', t), [t, F])
        L = z.locator('a').evaluate_all('A => A.map(a => [a.textContent, a.href])'); ck('… beside the link stands where it leads, once', L[:2] == [['Plan ansehen', M.STADT + '.pdf'], ['Text zum Plan', M.STADT + '_Text.pdf']] and 'gilt seit 1965: Plan ansehen (stadt-muster.de) · Text zum Plan' in t and t.count('stadt-muster.de') == 1, [t, L])
        d = datetime.date.today(); ck('… whose list it is, with the day it was asked', f'Quelle: Land NRW, {d.day}.{d.month}.{d.year}, dl-de/by-2-0' in t and L[-1][1].startswith('https://ogc-api.nrw.de/'), t); G.los(); ctx.close()
    if 'englisch' in nur:
        # the boxes about protected areas and plans on the English page: every sentence has its English, the name of a plan with its number and the authorities, too
        for wo, lat, lon, von in (('plan', 52.4856, 13.328, 'Geoportal Berlin / development plans, '), ('natur', 50.9836, 11.0276, 'Federal Agency for Nature Conservation (BfN) (data modified), ')):
            ctx, pg, G = schritt3(b, lat=lat, lon=lon, en=True); z = pg.locator('.gp-schutz .' + wo); z.wait_for(timeout=20000); z.evaluate('d => (d.open = true)'); pg.wait_for_timeout(300); bild(pg, '4-englisch-' + wo); t = z.inner_text(); L = z.locator('.gp-quelle').all_inner_texts()
            ck(f'in English ({wo}): whose map it is, and what has been done to it', len(L) == 1 and L[0].startswith('Source: ' + von) and 'bearbeitet' not in t, t); ck('… and not one sentence waits for its English', not pg.evaluate('[...SPRACHE.offen]'), pg.evaluate('[...SPRACHE.offen]')); G.los(); ctx.close()
ck.errors(errs); ck.done()
