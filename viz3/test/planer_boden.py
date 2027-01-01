# the general garden planner: yards, drives, terraces, ways and sheds no map knows, read from the photo a moment after the trees and hedges (docs/planer/auge.md; viz3/src/grund/baeume/auge.js,
# boden_fund.js). Nobody goes through a list: they are there, one click leaves them out, one that is chosen can be put right. On an invented photo (…/planer/probe/baeume.html?boden=1)
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_boden
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_boden'); ck = lib.Checks('planer_boden'); errs = []; fehlt = []; geholt = []
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: (fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None, geholt.append(r.url)))
    bild = lambda name: pg.screenshot(path=os.path.join(OUT, name + '.png'))
    def ruhe(): pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    def oeffne(q, ganz=True):
        pg.goto(f'http://localhost:{port}/planer/probe/baeume.html{q}', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG && !PROBE.funde.zustand().sucht', timeout=60000)
        if ganz: pg.wait_for_function('!PROBE.funde.zustand().spaeter', timeout=60000)
        ruhe()
    Z = lambda: pg.evaluate('(z => ({ spaeter: z.spaeter, wahl: z.wahl, dinge: z.dinge }))(PROBE.funde.zustand())')
    def art(d): return d.get('art') if d['typ'] == 'flaeche' else d.get('funktion') if d['typ'] == 'haus' else d['typ']
    arten = lambda: [art(d) for d in Z()['dinge']]
    zeile = lambda: pg.inner_text('.gp-fu-boden').replace('\u00a0', ' ') if pg.is_visible('.gp-fu-boden') else ''
    def klick(x, y):
        p = pg.evaluate("([x, y]) => { const r = PROBE.karte.el.getBoundingClientRect(), p = PROBE.funde.zustand().auf(x, y); return [p[0] + r.left, p[1] + r.top]; }", [x, y]); pg.mouse.move(*p); pg.mouse.click(*p); ruhe()

    # ---- first the trees and hedges, as before; then what lies on the ground ----
    oeffne('?finder=auge&boden=1&spaeter=3', ganz=False); z = Z(); vorher = z['dinge']
    ck('trees and hedges are there and the page can be used, the yards are still to come', z['spaeter'] and 'hof' not in arten() and sum(d['typ'] in ('baum', 'hecke') for d in vorher) > 3 and not zeile(), json.dumps(arten()))
    ck('the net for the ground has told the finder of the trees already; its weights are fetched once', len([u for u in geholt if 'netz/auge.bin' in u]) == 1, json.dumps([u for u in geholt if 'netz/' in u]))
    t = time.time(); pg.wait_for_function('!PROBE.funde.zustand().spaeter', timeout=60000); ruhe(); z = Z(); a = arten(); print('   the second look:', round(time.time() - t, 1), 's (3 of them waited)')
    ck('the drive and the shed no map knows are there', 'hof' in a and 'schuppen' in a, json.dumps(a))
    ck('nothing of what was there has gone or got another name', [d['id'] for d in z['dinge'] if d['id'] in {q['id'] for q in vorher}] == [d['id'] for d in vorher], json.dumps([d['id'] for d in z['dinge']]))
    ck('the panel says so in one line, with one click to leave them out', 'aus dem Luftbild übernommen' in zeile() and 'Weglassen' in zeile(), zeile()); bild('1_dazu')
    hof = next(d for d in z['dinge'] if d.get('art') == 'hof'); x, y = [q[0] for q in hof['umriss']], [q[1] for q in hof['umriss']]
    ck('the drive lies where it is, straight and with few corners', len(hof['umriss']) <= 6 and abs(min(x) + 12) < .6 and abs(max(x) + 8.4) < 1.3 and abs(min(y) - 8) < .8 and abs(max(y) - 20.4) < .1, json.dumps(hof['umriss']))

    # ---- one click leaves them out, and brings them back ----
    n = len(z['dinge']); pg.click('[data-tu=ohneboden]'); ruhe(); ck('„Weglassen“: they are gone, the rest stays', 'hof' not in arten() and 'schuppen' not in arten() and len(Z()['dinge']) < n and not zeile(), json.dumps(arten()))
    pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z: they are back', len(Z()['dinge']) == n and 'Weglassen' in zeile())

    # ---- one of them chosen and put right ----
    klick(-10.2, 13); w = Z()['wahl']; ck('a click into the yard means the yard', w == hof['id'], str(w)); bild('2_gewaehlt')
    pg.select_option('.gp-fu-karte [data-feld=belag]', 'kies'); ruhe(); d = next(d for d in Z()['dinge'] if d['id'] == w)
    ck('what it is made of can be said, and then it is the person’s', d['belag'] == 'kies' and d['sicher'] == 1, json.dumps(d))
    pg.select_option('.gp-fu-karte [data-feld=art]', 'parkplatz'); ruhe(); ck('… and what it is', next(d for d in Z()['dinge'] if d['id'] == w)['art'] == 'parkplatz' and 'Stellplatz' in pg.inner_text('.gp-fu-karte') or 'Parkplatz' in pg.inner_text('.gp-fu-karte'))
    pg.keyboard.press('Escape'); ruhe(); pg.click('[data-tu=ohneboden]'); ruhe(); ck('„Weglassen“ leaves that one alone', 'parkplatz' in arten() and 'schuppen' not in arten(), json.dumps(arten()))
    pg.keyboard.press('Control+z'); ruhe()
    pg.click('[data-tu=weiter]'); P = pg.evaluate('PROBE.fertig'); ck('they go along into the garden', P and any(d.get('belag') == 'kies' and d['typ'] == 'flaeche' for d in P['bestand']) and any(d.get('funktion') == 'schuppen' for d in P['bestand']))
    # a second search: what was changed stays, and nothing is there twice
    pg.evaluate('PROBE.funde.suche()'); pg.wait_for_function('!PROBE.funde.zustand().sucht && !PROBE.funde.zustand().spaeter', timeout=60000); ruhe(); a = arten(); ck('a second search: nothing is there twice', a.count('parkplatz') == 1 and a.count('hof') == 0 and a.count('schuppen') == 1, json.dumps(a))

    # ---- without the weights it is the step of before ----
    pg.route('**/netz/auge.*', lambda r: r.abort()); oeffne('?finder=auge&boden=1'); ck('no weights: trees and hedges as before, nothing breaks', len(Z()['dinge']) > 5 and not zeile() and 'hof' not in arten()); errs[:] = [e for e in errs if 'ERR_FAILED' not in e]
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()
