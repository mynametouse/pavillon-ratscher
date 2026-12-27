# the general garden planner, climate, soil, plants that suit and boundary distances (viz3/src/grund/klima/, …/planer/probe/klima.html): the whole page in the browser, against made-up
# answers of the services. The real ones: planer_klima_netz.py
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klima
import sys, os, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_klima'); ck = lib.Checks('planer_klima'); errs = []; gefragt = []
# thirty years, each alike: frost until 20 April and from 25 October on, −12 °C on 20 January
def wetter():
    d = {k: [] for k in ('time', 'temperature_2m_min', 'temperature_2m_max', 'precipitation_sum', 'sunshine_duration')}; t = datetime.date(1996, 1, 1)
    while t.year < 2026:
        n = (t - datetime.date(t.year, 1, 1)).days + 1
        d['time'].append(t.isoformat()); d['temperature_2m_min'].append(-12 if n == 20 else 0 if n <= 110 or n >= 298 else 10); d['temperature_2m_max'].append(20); d['precipitation_sum'].append(1.8); d['sunshine_duration'].append(28800); t += datetime.timedelta(1)
    return {'elevation': 208, 'daily': d}
def koerner(ton, sand, schluff, ph): return {'properties': {'layers': [{'name': n, 'unit_measure': {'d_factor': 10}, 'depths': [{'range': {'top_depth': 0, 'bottom_depth': 30}, 'values': {'mean': v}}]} for n, v in (('clay', ton), ('sand', sand), ('silt', schluff), ('phh2o', ph))]}}
with lib.browser() as b:
    cx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); pg = cx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    kopf = {'access-control-allow-origin': '*'}; W = json.dumps(wetter())
    def antwort(r):
        gefragt.append(r.request.url); u = r.request.url
        if 'open-meteo' in u: r.fulfill(status=200, headers=kopf, content_type='application/json', body=W)
        elif 'isric' in u: r.fulfill(status=200, headers=kopf, content_type='application/json', body=json.dumps(koerner(170, 130, 700, 71)))
        else: r.abort()
    cx.route(lambda u: not u.startswith(f'http://localhost:{port}/') and not u.startswith(('data:', 'blob:')), antwort)
    fertig = lambda: pg.wait_for_function('window.PROBE_FERTIG', timeout=30000)
    pg.goto(f'http://localhost:{port}/planer/probe/klima.html?ort=th', wait_until='load'); fertig()
    r = pg.evaluate("(() => { const { klima: k, boden: b, liste: L } = PROBE, n = {}; for (const x of L) n[x.passt] = (n[x.passt] || 0) + 1; return { zone: k.zone, frost: k.frostfrei, geschaetzt: k.geschaetzt, art: b.art, ph: b.ph, n, alle: L.length }; })()")
    print('note', json.dumps(r, ensure_ascii=False))
    ck('the climate came through', r['zone'] in ('7b', '8a') and not r['geschaetzt'], r)
    ck('the soil is suggested', r['art'] == 'schluff' and abs(r['ph'] - 7.1) < 0.01, r)
    ck('more than 200 plants are judged, most of them suit', r['alle'] > 200 and r['n']['ja'] > 100, r['n'])
    ck('one question each to two services, none to others', len(gefragt) == 2, [u[:70] for u in gefragt])
    ck('the place goes out to a kilometre only', all('50.98' in u and '50.977' not in u for u in gefragt), gefragt)
    pg.screenshot(path=os.path.join(OUT, 'thueringen.png'))
    # three answers make a heavy soil: the lavender moves from „suits“ to „with some effort“
    lav = lambda: pg.evaluate("PROBE.liste.find(p => p.id === 'lavendel').warum")
    for a in ('kneten:haelt', 'rollen:immer', 'reiben:klebrig'): pg.click(f'[data-antwort="{a}"]')
    ck('three answers: clay', pg.evaluate('PROBE.boden.art') == 'ton'); ck('the lavender is told to go into a raised bed', 'Hochbeet' in lav(), lav())
    pg.get_by_role('button', name='Schatten', exact=True).click()
    ck('shade: the lavender does not suit any more', pg.evaluate("PROBE.liste.find(p => p.id === 'lavendel').passt") == 'nein')
    pg.screenshot(path=os.path.join(OUT, 'ton_schatten.png'))
    # every state answers; the page never scrolls sideways
    for land in ('bw', 'by', 'be', 'hh', 'sh', 'sl'):
        pg.goto(f'http://localhost:{port}/planer/probe/klima.html?ort={land}&netz=nein', wait_until='load'); fertig()
        t = pg.evaluate("[document.body.innerText, document.documentElement.scrollWidth <= innerWidth && [...document.body.children].every(e => e.scrollWidth <= e.clientWidth + 1)]")
        ck(f'{land}: whole sentences, nothing sideways', not any(x in t[0] for x in ('undefined', 'NaN', 'null', '{')) and t[1], t[0][:200] if not t[1] else None)
        if land in ('by', 'sh'): pg.screenshot(path=os.path.join(OUT, land + '.png'))
    ck('without network nobody was asked', len(gefragt) == 2, gefragt[2:])
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck.errors(errs); ck.done()
