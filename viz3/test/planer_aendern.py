# „Grundstück ändern“ (docs/planer/aendern.md): a garden that is planned in already goes onto the map once more. Its border, what stands there: put right; what was planned stays, and the plan
# follows the trees. Every service is made up (planer_karte_muster.py: an invented village in Thuringia), nothing is asked on the net.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_aendern[:karte,neu,zweiter,3d]       (3d needs the website's files in viz3/dist)
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = lib.parts(['karte', 'neu', 'zweiter', '3d'])
OUT = lib.out('planer_aendern'); ck = lib.Checks('planer_aendern'); errs = []
HIER = f'http://localhost:{port}/planer/'
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
def seite(b, leer=True, **kw):
    ctx = b.new_context(**{'viewport': {'width': 1280, 'height': 631}, 'bypass_csp': True, **kw}); G = M.route(ctx)
    # (the garden in 3D is somebody else's test: an empty page in its place)
    # (its planning side opens by itself only to somebody who is no machine)
    if not leer: lib.preset(ctx); ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
    if leer: ctx.route('**/planer/garten.html*', lambda r: r.fulfill(status=200, body='<!doctype html><title>3D</title>', content_type='text/html'))
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    return ctx, pg, G
def ruhe(pg): pg.wait_for_function('PLANER.karte.fertig() && !PLANER.sammler.laedt() && !PLANER.namen.laedt()', timeout=20000); pg.wait_for_timeout(250)
def gesucht(pg): pg.wait_for_function('window.PLANER && PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.alles && !PLANER.teil.funde.zustand().sucht', timeout=60000); ruhe(pg)
paket = lambda pg: json.loads(pg.evaluate('JSON.stringify(PLANER.teil.paket())'))
stand = lambda pg: json.loads(pg.evaluate('JSON.stringify(PLANER.grenze.stand())'))
sagt = lambda pg: pg.inner_text('#tafel').replace('\u00a0', ' ')
# metres round the garden's origin → the window
def auf(pg, x, y): return pg.evaluate("([x, y]) => { const r = PLANER.karte.el.getBoundingClientRect(), o = (PLANER.S.alt || PLANER.S.paket).ort, p = PLANER.karte.aufBild(PLANER.GRUNDGEO.grad(o, x, y)); return [p[0] + r.left, p[1] + r.top]; }", [x, y])
def klick(pg, x, y): p = auf(pg, x, y); pg.mouse.move(p[0] - 3, p[1] - 2); pg.mouse.move(*p); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(80)
def zieh(pg, a, z):
    p, q = auf(pg, *a), auf(pg, *z); pg.mouse.move(*p); pg.mouse.down()
    for i in range(1, 9): pg.mouse.move(p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8)
    pg.mouse.up(); pg.wait_for_timeout(80)
# what is wider than the window or the panel, empty when all is well
weit = lambda pg: pg.evaluate("(() => { const t = document.querySelector('.rolle').getBoundingClientRect(); return [...document.querySelectorAll('#tafel *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > t.right + .5 || r.left < t.left - .5 || (e.scrollWidth > e.clientWidth + 1 && e.clientWidth)); }).map(e => e.tagName + '.' + e.className + ' ' + e.scrollWidth + '/' + e.clientWidth + ' ' + e.innerText.slice(0, 20)).concat(document.documentElement.scrollWidth > innerWidth ? ['page'] : []).join(' | '); })()")
# a point on the border's side that lies furthest east (1) or west (-1), not its middle: there the plus waits for a new corner
def seitenpunkt(P, wo): a, b = max(zip(P, P[1:] + P[:1]), key=lambda s: wo * (s[0][0] + s[1][0])); return (a[0] * .7 + b[0] * .3, a[1] * .7 + b[1] * .3)

# a click near the middle of the map
def mitte(pg): r = pg.evaluate('(() => { const r = PLANER.karte.el.getBoundingClientRect(); return [r.left + r.width / 2 + 20, r.top + r.height / 2 - 10]; })()'); pg.mouse.click(*r)
# a new garden of the made-up village as far as the third step: one parcel of 24 × 34 m
def neuer(pg, mehr=''):
    pg.goto(HIER + 'neu.html#ort=50.9836,11.0276,18.8' + mehr); ruhe(pg); mitte(pg); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000)
    pg.get_by_role('button', name='Das ist mein Grundstück').click(); gesucht(pg)
# … on the shelf, with trees, a neighbour's tree 2 m beyond the eastern side and a plan that fells the second and the fourth tree
PLAN = """async id => { const A = PROBE.ABLAGE, p = await A.lies(id), X = p.grenze.map(q => q[0]), o = Math.max(...X);
  p.name = 'Garten am Musterweg'; p.boden = p.boden || { art: 'lehm' };
  p.bestand = [...p.bestand.filter(d => d.typ !== 'baum'), { id: 'baum1', typ: 'baum', x: -8, y: -12, krone: 4, hoehe: 6, sicher: 1 }, { id: 'baum2', typ: 'baum', x: 0, y: -12, krone: 4, hoehe: 6, sicher: 1 }, { id: 'baum3', typ: 'baum', x: 8, y: -12, krone: 4, hoehe: 6, sicher: 1 }];
  p.umgebung = { ...(p.umgebung || { radius: 120 }), baeume: [[o + 2, 0, 3, 5]] };
  // (newer than what the 3D garden has just laid into its room)
  p.entwurf = { v: 1, stand: Date.now(), lager: { 'gbau-v1': JSON.stringify({ v: 1, items: [], best: { baeume: [1, 3] } }), 'vs-wasser-eur': '4' } };
  return [(await A.schreib(p)).ok, o]; }"""
def anlegen(pg):
    neuer(pg); pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*'); i = pg.evaluate("new URLSearchParams(location.search).get('g')")
    regal(pg); ok, ost = pg.evaluate(PLAN, i); assert ok; return i, ost
def regal(pg): pg.goto(HIER + 'probe/teilen.html'); pg.wait_for_function('window.PROBE && PROBE.ABLAGE')
lies = lambda pg, i: json.loads(pg.evaluate('async id => JSON.stringify(await PROBE.ABLAGE.lies(id))', i))
staende = lambda pg, i: json.loads(pg.evaluate('async id => JSON.stringify(await PROBE.ABLAGE.staende(id))', i))
plan = lambda p: json.loads(p['entwurf']['lager']['gbau-v1'])
def oeffne(pg, i): pg.goto(HIER + 'neu.html?g=' + i); gesucht(pg)
def flaeche(P): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))) / 2

with lib.browser() as b:
    if 'karte' in nur:
        ctx, pg, G = seite(b); i, ost = anlegen(pg); vor = lies(pg, i); merk = pg.evaluate("localStorage.getItem('pav-karte-v1')")
        # ---- the way there: the card's menu
        pg.goto(HIER); pg.wait_for_selector('.gp-mehr'); pg.click('.gp-mehr'); M1 = pg.inner_text('.gp-menue'); ck('the menu of a card has both ways: the border, and what stands there', 'Grenze ändern' in M1 and 'Haus, Bäume, Wege ändern' in M1, M1.replace('\n', ' | '))
        G.clear(); pg.get_by_role('menuitem', name='Haus, Bäume, Wege ändern').click(); pg.wait_for_url('**/neu.html?g=' + i); gesucht(pg); bild(pg, '1-was-hier-steht')
        t = sagt(pg); ck('it begins with what stands there, all of it on the map', 'Was hier steht' in t and '3 Bäume' in t and pg.evaluate('PLANER.S.schritt') == 3, t[:200].replace('\n', ' | '))
        ck('two steps, both open', pg.evaluate("[...document.querySelectorAll('#schritte button')].map(b => b.innerText.replace(/\\s+/g, ' ').trim() + (b.disabled ? ' –' : ''))") == ['1 Grenze', '2 Haus, Bäume, Wege'], pg.inner_text('#schritte'))
        ck('the search field is away', not pg.is_visible('.suche input'))
        ck('nothing it knows already is asked for again: no houses, no names of places', not [a for a, u in G if a in ('haeuser', 'suche')], str(sorted({a for a, u in G})))
        ck('no tree is proposed where somebody has looked already', not [d for d in paket(pg)['bestand'] if d.get('sicher', 1) < 1]); ck('nothing sticks out', not weit(pg), weit(pg))
        # ---- a tree goes, the border moves out: the neighbour's tree belongs to the garden now
        klick(pg, -8, -12); pg.keyboard.press('Delete'); pg.wait_for_timeout(80); ck('a tree that is gone: chosen and away', '2 Bäume' in sagt(pg), sagt(pg)[:80].replace('\n', ' | '))
        pg.get_by_role('button', name='Grenze ändern').click(); ruhe(pg); bild(pg, '2-grenze'); t = sagt(pg)
        ck('the border: it says that the plan stays and where the border is from', 'Grenze ändern' in t and 'bleibt an seinem Platz' in t and 'Grenze: amtlich' in t and 'von Hand' not in t, t[:400].replace('\n', ' | '))
        f0 = stand(pg)['flaeche']; m = seitenpunkt(vor['grenze'], 1); zieh(pg, m, (m[0] + 4, m[1])); s = stand(pg); t = sagt(pg); bild(pg, '3-gezogen')
        ck('its eastern side pulled out by 4 m', abs(s['flaeche'] - f0 - 4 * 34) < 14 and 'von Hand geändert' in t, f"{f0:.0f} → {s['flaeche']:.0f} m²")
        pg.click('.werkzeug button >> nth=0'); pg.wait_for_timeout(60); ck('one step back: the border of before, and no further', abs(stand(pg)['flaeche'] - f0) < .1 and pg.is_disabled('.werkzeug button >> nth=0') and 'von Hand' not in sagt(pg)); pg.click('.werkzeug button >> nth=1'); pg.wait_for_timeout(60)
        # (136 m² more: what stands on them is shown before one goes back into the garden)
        pg.get_by_role('button', name='Grenze übernehmen').click(); gesucht(pg); p = paket(pg); B = {d['id']: d for d in p['bestand'] if d['typ'] == 'baum'}; bild(pg, '4-mehr-grund')
        ck('what was taken away stays away, the neighbour’s tree is the garden’s own now', 'baum1' not in B and {'baum2', 'baum3'} <= set(B) and any(abs(d['x'] - ost - 2) < .1 for d in B.values()), str(sorted(B)))
        ck('the origin has not moved, so every metre of the plan holds', p['ort']['lat'] == vor['ort']['lat'] and p['ort']['lon'] == vor['ort']['lon'])
        # ---- leaving in the middle of it asks first
        fragt = []; pg.once('dialog', lambda d: (fragt.append(d.type), d.dismiss())); pg.click('a.marke'); pg.wait_for_timeout(500); ck('who leaves with changes is asked first', fragt == ['beforeunload'] and 'neu.html' in pg.url, str(fragt))
        pg.get_by_role('button', name='Speichern und in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); ck('kept, and into the same garden', pg.url.endswith('garten.html?g=' + i), pg.url)
        regal(pg); n = lies(pg, i); L = [d['id'] for d in n['bestand'] if d['typ'] == 'baum'] + [None] * len(n['umgebung'].get('baeume', []))
        ck('the garden on the shelf: larger, same name, same plan', abs(flaeche(n['grenze']) - flaeche(vor['grenze']) - 4 * 34) < 14 and n['name'] == vor['name'] and plan(n)['items'] == plan(vor)['items'] and n['entwurf']['lager']['vs-wasser-eur'] == '4')
        gefaellt = [L[k] for k in plan(n)['best']['baeume']]; nachbar = next(d['id'] for d in n['bestand'] if d['typ'] == 'baum' and abs(d['x'] - ost - 2) < .1)
        ck('the plan fells the same two trees as before, under their new numbers', gefaellt == ['baum2', nachbar] and n['entwurf']['stand'] > vor['entwurf']['stand'], f"{plan(n)['best']} {gefaellt}")
        q = [q['was'] for q in n['quellen'] if q['was'].startswith(('Grenze', 'Flurst'))]; ck('its sources say that the border was put right by hand', len(q) >= 1 and all('von Hand geändert' in w for w in q), str(q))
        Z = staende(pg, i); ck('„Frühere Stände“ has the garden as it was', len(Z) >= 1 and abs(Z[0]['flaeche'] - flaeche(vor['grenze'])) < 1, str([z['flaeche'] for z in Z]))
        ck('the new garden somebody else was busy with is left alone', pg.evaluate("localStorage.getItem('pav-karte-v1')") == merk)
        ck('one garden still, no second one', pg.evaluate('PROBE.ABLAGE.liste().then(L => L.length)') == 1)
        # ---- looked at, nothing changed: nothing written
        k0 = pg.evaluate('PROBE.ABLAGE.liste().then(L => L[0].geaendert)'); oeffne(pg, i); pg.get_by_role('button', name='Speichern und in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*'); regal(pg)
        ck('saved without a change: nothing is written, no state too many', pg.evaluate('PROBE.ABLAGE.liste().then(L => L[0].geaendert)') == k0 and len(staende(pg, i)) == len(Z))
        oeffne(pg, i); klick(pg, 0, -12); pg.keyboard.press('Delete'); pg.get_by_role('button', name='Zurück, ohne zu ändern').click(); pg.wait_for_url('**/garten.html?g=*'); regal(pg); ck('„Zurück, ohne zu ändern“ means it', json.dumps(lies(pg, i)) == json.dumps(n))
        # ---- another property altogether
        oeffne(pg, i); pg.click('#schritte button >> nth=0'); ruhe(pg); pg.click('.werkzeug button >> text=Neu anfangen'); pg.click('.wahl button >> nth=1')
        pg.evaluate("(() => { const o = PLANER.S.alt.ort; PLANER.grenze.setze({ o, P: [[70, 0], [90, 0], [90, 20], [70, 20]], hand: true }); })()"); pg.get_by_role('button', name='Grenze übernehmen').click(); pg.wait_for_timeout(200)
        ck('a border that has nothing to do with the garden is not taken for it', 'Das ist ein anderes Grundstück' in sagt(pg) and pg.evaluate('PLANER.S.schritt') == 2, sagt(pg)[:300].replace('\n', ' | '));        pg.once('dialog', lambda d: d.accept()); ctx.close()
        # ---- „Grenze ändern“ of the card: at the border at once, one button and one is back
        ctx, pg, G = seite(b); i, ost = anlegen(pg); vor = lies(pg, i); pg.goto(HIER); pg.wait_for_selector('.gp-mehr'); pg.click('.gp-mehr'); pg.get_by_role('menuitem', name='Grenze ändern').click(); pg.wait_for_url('**/neu.html?aendern=' + i); pg.wait_for_function('window.PLANER && PLANER.S.alt && PLANER.grenze.stand().zu'); ruhe(pg); m = seitenpunkt(vor['grenze'], 1); zieh(pg, m, (m[0] + 1, m[1]))
        pg.get_by_role('button', name='Grenze übernehmen').click(); pg.wait_for_url('**/garten.html?g=' + i, timeout=30000); regal(pg); n = lies(pg, i); ck('„Grenze ändern“: a metre more, one click, and back in the garden with everything planned', abs(flaeche(n['grenze']) - flaeche(vor['grenze']) - 34) < 6 and n['entwurf']['lager'] == vor['entwurf']['lager'] and n['ort'] == vor['ort'], f"{flaeche(vor['grenze']):.0f} → {flaeche(n['grenze']):.0f} m²"); ctx.close()
        # ---- nothing planned yet, and the wrong plot: the garden moves to the right one under its name
        ctx, pg, G = seite(b); neuer(pg); pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*'); i = pg.evaluate("new URLSearchParams(location.search).get('g')"); regal(pg); vor = lies(pg, i)
        pg.goto(HIER + 'neu.html?aendern=' + i); pg.wait_for_function('window.PLANER && PLANER.S.alt && PLANER.grenze.stand().zu'); ruhe(pg); pg.click('.werkzeug button >> text=Neu anfangen'); pg.evaluate("PLANER.karte.zeige(11.0276, 50.9824, 18.8, { sofort: true })"); ruhe(pg); mitte(pg); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000)
        pg.get_by_role('button', name='Grenze übernehmen').click(); gesucht(pg); pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=' + i, timeout=30000); regal(pg); n = lies(pg, i)
        ck('the wrong plot was taken and nothing is planned yet: the garden moves to the right one, under its name', n['ort']['lat'] != vor['ort']['lat'] and n['name'] == vor['name'] and pg.evaluate('PROBE.ABLAGE.liste().then(L => L.length)') == 1, [vor['ort'], n['ort'], n['name']]); ctx.close()
        # ---- a garden that is not here, one that is invented
        ctx, pg, G = seite(b); pg.goto(HIER + 'neu.html?g=gibt-es-nicht'); pg.wait_for_function('window.PLANER'); t = sagt(pg); ck('a garden that is not in this browser: a sentence and a way on', 'liegt nicht in diesem Browser' in t and pg.get_by_role('button', name='Zu „Meine Gärten“').count() == 1, t.replace('\n', ' | '))
        regal(pg); e = pg.evaluate("(async () => { const p = await (await fetch('../beispiele/eben.json')).json(); return (await PROBE.ABLAGE.schreib({ ...p, id: '' })).id; })()"); pg.goto(HIER + 'neu.html?g=' + e); pg.wait_for_function('window.PLANER'); ck('an invented one is on no map, and says so', 'erfunden' in sagt(pg), sagt(pg).replace('\n', ' | '))
        pg.goto(HIER); pg.wait_for_selector('.gp-mehr'); pg.click('.gp-mehr'); ck('… its card does not offer it', 'Umbenennen' in pg.inner_text('.gp-menue') and ' ändern' not in pg.inner_text('.gp-menue')); ctx.close()
        # ---- on a phone
        ctx, pg, G = seite(b, viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True); neuer_ok = True
        try: i, ost = anlegen(pg)
        except Exception as x: neuer_ok = False; print('note', str(x)[:200])
        if neuer_ok: oeffne(pg, i); bild(pg, '5-handy'); a = weit(pg); pg.get_by_role('button', name='Grenze ändern').click(); ruhe(pg); bild(pg, '6-handy-grenze'); ck('on a phone nothing sticks out', not a and not weit(pg), a + ' // ' + weit(pg))
        else: ck('on a phone the way there works', False)
        ctx.close()

    if 'neu' in nur:
        # a new garden: back to the border after the third step, and nothing of what was set there is lost
        ctx, pg, G = seite(b); neuer(pg); pg.click('[data-wz=baum]'); klick(pg, 6, -10); pg.keyboard.press('Escape'); pg.wait_for_timeout(80); p0 = paket(pg); von_hand = [d for d in p0['bestand'] if d.get('quelle') == 'hand']
        ck('a tree set by hand in the third step', len(von_hand) == 1, str(len(p0['bestand']))); n0 = len([1 for a, u in G if a == 'haeuser'])
        pg.click('#schritte button >> nth=1'); ruhe(pg); m = seitenpunkt(p0['grenze'], -1); zieh(pg, m, (m[0] - 2, m[1])); pg.get_by_role('button', name='Das ist mein Grundstück').click(); gesucht(pg); p1 = paket(pg); bild(pg, '7-noch-einmal')
        ck('back to the border and on again: the tree is still there, the border is the new one', [d for d in p1['bestand'] if d.get('quelle') == 'hand' and d['typ'] == 'baum' and abs(d['x'] - von_hand[0]['x']) < .02] and flaeche(p1['grenze']) - flaeche(p0['grenze']) > 50, f"{flaeche(p0['grenze']):.0f} → {flaeche(p1['grenze']):.0f} m²")
        ck('… and nothing was asked twice', len([1 for a, u in G if a == 'haeuser']) == n0)
        q = [q['was'] for q in p1['quellen'] if q['was'].startswith(('Grenze', 'Flurst'))]; ck('the border is named once among the sources', len(q) == 1, str(q))
        pg.click('#schritte button >> nth=1'); ruhe(pg); pg.click('.werkzeug button >> text=Neu anfangen'); pg.evaluate("PLANER.karte.zeige(11.0276, 50.9824, 18.8, { sofort: true })"); ruhe(pg); mitte(pg); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000)
        pg.get_by_role('button', name='Das ist mein Grundstück').click(); gesucht(pg); p2 = paket(pg); ck('another property: everything anew', p2['ort']['lat'] != p1['ort']['lat'] and not [d for d in p2['bestand'] if d.get('quelle') == 'hand'], str(p2['ort'])); ctx.close()

    if 'zweiter' in nur:
        # a second garden in the same browser: neither the name nor the border nor the town of the first one hangs on it. Berlin is 230 km from the village
        ctx, pg, G = seite(b); name = lambda: pg.evaluate('PLANER.S.name'); BERLIN = '52,4752 13,4023'; dort = 'Math.abs(PLANER.karte.ort().lon - 13.4023) < .002'
        # (the finds are not waited for: the name is there as soon as the third step is)
        def weiter(): pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3', timeout=20000)
        heisst = lambda: pg.evaluate('PLANER.S.paket.name')
        zu_sehen = lambda: pg.evaluate("(() => { const k = PLANER.grenze.kasten(), r = PLANER.karte.el.getBoundingClientRect(); if (!k) return null; const [x, y] = PLANER.karte.aufBild([(k[0] + k[2]) / 2, (k[1] + k[3]) / 2]); return x > 0 && y > 0 && x < r.width && y < r.height; })()")
        neuer(pg); ck('nobody searched: the garden is called after the town it lies in', name() == 'Garten in Musterdorf', name())
        pg.get_by_role('button', name='Name ändern oder als Datei speichern').click(); pg.fill('.namen input', 'Omas Garten'); pg.click('#schritte button >> nth=1'); ruhe(pg); m = seitenpunkt(stand(pg)['P'], -1); zieh(pg, m, (m[0] - 2, m[1])); weiter(); ck('its border put right: the name somebody gave it stays', heisst() == name() == 'Omas Garten', f"{heisst()} / {name()}")
        # not finished yet; another day another address is typed on the first page
        pg.click('#schritte button >> nth=1'); pg.wait_for_timeout(700); pg.goto('about:blank'); pg.goto(HIER + 'neu.html#suche=' + BERLIN.replace(' ', '%20')); pg.wait_for_function('window.PLANER && ' + dort, timeout=20000); ruhe(pg); bild(pg, '10-woanders')
        ck('an address far away: the old border is not in its way, and it is said', not stand(pg)['P'] and 'Neu angefangen, weil die alte Grenze weit weg liegt.' in sagt(pg), sagt(pg)[:300])
        pg.click('.werkzeug button >> text=Rückgängig'); pg.wait_for_timeout(1500); ruhe(pg); ck('taken back, it is there again, and to be seen', len(stand(pg)['P']) > 3 and zu_sehen() is True, str(zu_sehen()))
        pg.fill('input[name=q]', BERLIN); pg.keyboard.press('Enter'); pg.wait_for_function(dort, timeout=20000); ruhe(pg); mitte(pg); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); weiter(); ck('the new garden is not „Omas Garten“', name() == heisst() == 'Garten in Berlin', name())
        # the map moved by hand, and a border drawn there
        pg.click('#schritte button >> nth=1'); pg.evaluate("PLANER.karte.zeige(11.0276, 50.9836, 18.8, { sofort: true })"); ruhe(pg); pg.click('.wahl button >> text=Selbst zeichnen'); r = pg.evaluate('(() => { const r = PLANER.karte.el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()')
        for dx, dy in ((-90, -80), (90, -80), (90, 80), (-90, 80), (-90, -80)): pg.mouse.click(r[0] + dx, r[1] + dy); pg.wait_for_timeout(420)
        s = stand(pg); ck('drawn by hand far from the old border: begun anew', s['zu'] and len(s['P']) == 4 and zu_sehen() is True, json.dumps([s['zu'], len(s['P']), zu_sehen()])); weiter(); ck('… and called after its own town', name() == 'Garten in Musterdorf', name())
        # into the garden; the browser's „Back“ leads to the same garden, to put something right; „Neuer Garten“ begins with nothing
        pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*'); i = pg.evaluate("new URLSearchParams(location.search).get('g')"); pg.go_back(); pg.wait_for_function("window.PLANER && PLANER.S.schritt === 3 && document.body.innerText.includes('Was hier steht')", timeout=30000)
        ck('„Back“ from the garden: what stands there can be put right', pg.url.endswith('neu.html?g=' + i) and 'Was hier steht' in sagt(pg), pg.url)
        pg.goto(HIER); pg.goto(HIER + 'neu.html'); ruhe(pg); bild(pg, '11-neuer-garten'); ck('a new garden begins with the first question: no border, no name', pg.evaluate('PLANER.S.schritt') == 1 and not stand(pg)['P'] and not name(), json.dumps([pg.evaluate('PLANER.S.schritt'), len(stand(pg)['P']), name()]))
        pg.fill('input[name=q]', BERLIN); pg.keyboard.press('Enter'); pg.wait_for_function(dort, timeout=20000); ruhe(pg); mitte(pg); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); weiter(); pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*')
        regal(pg); L = pg.evaluate('(async () => (await PROBE.ABLAGE.liste()).map(k => k.name).sort())()'); ck('two gardens, each with its own name', L == ['Garten in Berlin', 'Garten in Musterdorf'], json.dumps(L, ensure_ascii=False)); ctx.close()

    if '3d' in nur:
        # in the garden itself: from its menu onto the map and back again. What was planned stands where it stood, the same trees are felled, and what does not fit any more is said
        ctx, pg, G = seite(b, leer=False); i, ost = anlegen(pg)
        def da(): pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.GG && GG.on", timeout=240000); pg.wait_for_timeout(700)
        pg.goto(HIER + 'garten.html?novoegel&g=' + i); da(); GEFAELLT = "JSON.stringify(GBAU.state.best.baeume.map(k => { const b = GBBEST.baum(k); return [b.x, b.y, b.weg]; }))"; BAENKE = "JSON.stringify(GBAU.state.items.filter(o => o.typ === 'gartenbank').map(o => [o.x, o.y]))"
        ck('the plan of the shelf is there: two trees are to be felled', len(json.loads(pg.evaluate(GEFAELLT))) == 2, pg.evaluate(GEFAELLT)); v = json.loads(pg.evaluate(GEFAELLT))
        for x, y in ((0, 0), (5, 9), (-9.5, 2)): pg.evaluate(f"GBAU.add('gartenbank', {x}, {y}, {{ az: 0, o: {{}} }})")
        pg.wait_for_timeout(300); b0 = json.loads(pg.evaluate(BAENKE)); h0 = pg.evaluate("GG.hinweise().map(h => h.text)")
        # (straight on, before the shelf has heard of the three benches)
        a = pg.evaluate("(() => { const a = document.querySelector('#menu [data-gp-aendern]'); return [a.hidden, a.getAttribute('href'), a.innerText]; })()"); ck('the menu of the 3D garden leads to the map', a[:2] == [False, 'neu.html?g=' + i], str(a)); pg.evaluate("document.querySelector('#menu [data-gp-aendern]').click()")
        pg.wait_for_url('**/neu.html?g=' + i); gesucht(pg); klick(pg, -8, -12); pg.keyboard.press('Delete'); pg.click('[data-wz=haus]'); zieh(pg, (1, 5), (9, 13)); pg.keyboard.press('Escape'); H = [d for d in paket(pg)['bestand'] if d['typ'] == 'haus']; ck('a house drawn where a bench is planned', len(H) == 1, str(len(H)))
        pg.get_by_role('button', name='Grenze ändern').click(); ruhe(pg); m = seitenpunkt(stand(pg)['P'], -1); zieh(pg, m, (m[0] + 4, m[1])); bild(pg, '8-haus-und-grenze')
        # (smaller than before, nothing new to look at: straight back, and the house goes along)
        pg.get_by_role('button', name='Grenze übernehmen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); da(); bild(pg, '9-3d'); n = json.loads(pg.evaluate(GEFAELLT)); b1 = json.loads(pg.evaluate(BAENKE))
        # (the packet keeps the neighbours' trees to 10 cm)
        ck('the same two trees are felled', len(n) == len(v) == 2 and all(math.dist(p[:2], q[:2]) < .1 and p[2] and q[2] for p, q in zip(v, n)), f'{v} → {n}'); ck('the three benches stand where they stood, though nobody waited for the shelf', b1 == b0 and len(b1) == 3, f'{b0} → {b1}')
        h1 = [h for h in pg.evaluate("GG.hinweise().map(h => h.text)") if h not in h0]; ck('what does not fit any more is said: the bench beyond the border, the bench in the house', any('Grundstück' in h or 'Grenze' in h for h in h1) and any('Haus' in h for h in h1), json.dumps(h1, ensure_ascii=False)[:600]); ctx.close()

    ck('no error on any page', not errs, ' | '.join(errs[:6]))
ck.done()
