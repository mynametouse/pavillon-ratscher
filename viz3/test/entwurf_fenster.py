# entwurf (src/entwurf/entwurf_fenster.js): the window „Vorschläge für dein Grundstück“ in a small page of its own – the engine is not part of Falko's page, the general planner builds it in.
#   liste   the gardens come one after the other, the page stays awake, the best first, nothing scrolls sideways
#   garten  one of them: why everything lies where it lies, a ready-made corner in and out, another version, into the garden
#   fragen  an answer and a sign on the plan change the gardens and are handed on; Escape goes back step by step
#   plan    (V65) the plan can be read: its names 11 points high at least and none on another, on a laptop, after a resize and on a phone; plan and list mark each other's places; wheel,
#           click, drag, two fingers and a double tap enlarge and move it, one button leads back; opened for one garden (Falko's plot) Escape closes the window
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve entwurf_fenster[:liste|garten|fragen|plan]
import sys, os, json, threading, http.server, socketserver, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['liste', 'garten', 'fragen', 'plan']
OUT = lib.out('entwurf_fenster')
ck = lib.Checks('entwurf_fenster')
VIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEITE = '''<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Entwurf</title><body style="margin:0"><script type="module">
import { ENTFENSTER } from '/src/entwurf/entwurf_fenster.js';
import { ENTMUSTER } from '/src/entwurf/entwurf_muster.js';
import { GGORT } from '/src/gg/gg_ort.js';
// (Falko's plot: the file the unit tests read, turned as it lies)
const Q = new URLSearchParams(location.search), A = 23.457, c = Math.cos(A * Math.PI / 180), s = Math.sin(A * Math.PI / 180),
  site = Q.get('ort') !== 'falko' ? ENTMUSTER.ort(Q.get('ort')) : GGORT.ort(await (await fetch('/test/unit/fixtures/garten_site0_echt.json')).json(), { nach: (x, y) => [-1.2298 + x * c + y * s, -0.7766 - x * s + y * c], achse: A, hoehe: () => 0, ...GGORT.RATSCHER });
window.gelegt = null; window.gemerkt = null; window.zuletzt = performance.now(); window.pause = 0;
(function tick() { const t = performance.now(); window.pause = Math.max(window.pause, t - window.zuletzt); window.zuletzt = t; const q = s => document.querySelectorAll(s).length; window.zwischen ||= !!window.F && !F.S.fertig && q('.entw-k') > 0 && q('.entw-leer') > 0; requestAnimationFrame(tick); })();
window.F = ENTFENSTER.oeffne({ site, zeig: Q.get('zeig') || undefined, legen: D => (window.gelegt = D.K.id), merke: x => (window.gemerkt = x), zu: () => (window.weg = true), preis: id => (id === 'skandinavisch' ? '23.300 €' : ''), offen: an => (window.ruht = an) });
</script></body></html>'''


class Still(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


srv = Server(('127.0.0.1', 0), functools.partial(Still, directory=VIZ))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/'

with lib.browser() as b:
    errs = []
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'favicon' not in m.text else None)
    pg.route('**/entwurf.html*', lambda r: r.fulfill(body=SEITE, content_type='text/html'))
    def auf(ort): pg.goto(URL + 'entwurf.html?ort=' + ort); pg.wait_for_function('window.F', timeout=60000)
    def fertig(): pg.wait_for_function('F.S.fertig', timeout=240000); pg.wait_for_timeout(120)
    ALLE = "document.querySelectorAll('.entw-k').length > 3 && !document.querySelector('.entw-leer')"
    def bild(n): pg.screenshot(path=os.path.join(OUT, n))
    def klick(s): pg.locator(s).first.click(timeout=20000)

    if 'liste' in ARG:
        auf('siedlung'); pg.wait_for_function("document.querySelectorAll('.entw-k').length > 0", timeout=60000)
        pg.wait_for_function(ALLE, timeout=60000); ck('all of them are there before the weaker ones are drawn again', E('F.S.rest === 0')); fertig()
        ck('the first garden is there while the others are still being drawn', E('window.zwischen'))
        r = E("({ n: document.querySelectorAll('.entw-k').length, p: F.S.D.map(d => d.guete.punkte), quer: document.querySelector('.entw-rechts').scrollWidth - document.querySelector('.entw-rechts').clientWidth, pause: Math.round(window.pause), id: [...document.querySelectorAll('.entw-k svg [id]')].map(e => e.id) })")
        ck('at least four gardens, none of them weak', r['n'] >= 4 and min(r['p']) >= 75, json.dumps(r['p'])); ck('nothing sticks out sideways', r['quer'] <= 0, str(r['quer']))
        ck('no two pictures share an id', len(set(r['id'])) == len(r['id']), str(len(r['id']))); ck('the page breathes in between', r['pause'] < 4000, f"{r['pause']} ms"); bild('liste.png')
        # (V65: what a garden is about, what is special about it here, its hours, its price where the page knows it – three cards in a row had said the same sentence)
        K = E("[...document.querySelectorAll('.entw-k')].map((k, i) => ({ id: F.S.D[i].K.id, idee: k.querySelector('p').textContent === F.S.D[i].K.idee, satz: k.querySelector('.entw-hier').textContent, z: k.querySelector('.entw-z').innerText.replace(/\\s+/g, ' '), h: F.S.D[i].guete.zahlen.stundenWoche }))")
        ck('every card: its idea, a sentence of its own about this plot, its hours of care', all(k['idee'] and k['satz'].endswith('.') and f"{str(k['h']).replace('.0', '').replace('.', ',')} h Pflege je Woche" in k['z'] for k in K) and all(a['satz'] != b['satz'] for a, b in zip(K, K[1:])), json.dumps([[k['satz'], k['z']] for k in K], ensure_ascii=False)[:600])
        ck('… and the price where it is known', [k['id'] for k in K if '€' in k['z']] == [k['id'] for k in K if k['id'] == 'skandinavisch'], '')
        # (1.1.2027: a finger rests on a card for a moment. What was exchanged between down and up heard no click: every seventh one was lost while the gardens were being drawn)
        auf('siedlung'); pg.wait_for_function("document.querySelectorAll('.entw-k').length > 1", timeout=60000); pg.mouse.move(*E("(r => [r.x + r.width / 2, r.y + 60])(document.querySelector('.entw-k').getBoundingClientRect())")); pg.mouse.down(); n = E('F.S.D.length'); pg.wait_for_timeout(1500)
        r = E('({ n: F.S.D.length, fertig: F.S.fertig })'); pg.mouse.up(); pg.wait_for_timeout(200); ck('a slow click on a card opens its garden while the others are still being drawn', not r['fertig'] and E("F.S.wahl !== null && !!document.querySelector('.entw-plan svg')"), f"{n} → {json.dumps(r)}")
        fertig(); ck('… and then they are all drawn', E('F.S.D.length') >= 4)
        auf('stadt'); fertig(); ck('seventy square metres get gardens, too', E("document.querySelectorAll('.entw-k').length") >= 3); bild('stadt.png')
    if 'garten' in ARG:
        auf('siedlung'); fertig(); klick('.entw-k'); pg.wait_for_timeout(200)
        r = E("({ t: document.querySelector('.entw-seite h2').textContent, n: document.querySelectorAll('.entw-w li').length, m: [...document.querySelectorAll('.entw-w li')].filter(e => /\\d/.test(e.textContent)).length })")
        ck('it says why everything lies where it lies, with numbers of this plot', r['n'] >= 6 and r['m'] >= 5, json.dumps(r, ensure_ascii=False)); bild('garten.png')
        klick('[data-e=reiter][data-id=ecken]'); n = E("document.querySelectorAll('[data-e=ecke]').length"); id = E("document.querySelector('[data-e=ecke]').dataset.id"); ck('ready-made corners that fit here', n >= 4, str(n))
        klick('[data-e=ecke]'); pg.wait_for_selector('[data-e=eckeweg]'); ck('one is in: in the plan and in the design', E(f"!!F.S.eins.raum['ecke-{id}']")); bild('ecke.png')
        klick('[data-e=eckeweg]'); pg.wait_for_function("!document.querySelector('[data-e=eckeweg]')"); ck('and out again', E(f"!F.S.eins.raum['ecke-{id}']"))
        vor = E("document.querySelector('.entw-plan svg').innerHTML"); klick('[data-e=anders]'); pg.wait_for_timeout(300); ck('another version is another garden', vor != E("document.querySelector('.entw-plan svg').innerHTML"))
        h = E("document.querySelector('.entw-seite .entw-z').innerText.match(/[\\d,]+/)[0]"); klick('[data-e=reiter][data-id=zahlen]'); ck('the numbers', E("document.querySelectorAll('.entw-m').length") >= 10)
        z = E("[...document.querySelectorAll('.entw-w li')].map(e => e.innerText).find(t => /in der Woche/.test(t))"); ck('the same hours above and in the numbers', {'0,5': 'eine halbe Stunde', '1': 'eine Stunde'}.get(h, h + ' Stunden') in z, f'{h} / {z}'); klick('[data-e=legen]'); ck('into the garden', E("gelegt === F.S.eins.K.id"))
    if 'fragen' in ARG:
        # (V65: beside one garden the wishes are folded away on a laptop, a button brings them back)
        auf('siedlung'); fertig(); klick('.entw-k'); ck('one garden has the room for itself, the wishes are behind a button', E("!document.querySelector('.entw-links').getClientRects().length && document.querySelector('.entw-plan').clientWidth > 850")); klick('[data-e=links]'); klick('[data-e=frage][data-id=haus]'); klick('[data-e=antwort][data-id=sauna]'); fertig()
        ck('an answer changes the garden one is looking at and all the others, and is handed on', E("!!F.S.eins.raum.haeuschen && F.S.D.every(d => d.raum.haeuschen && d.raum.haeuschen.haus.was === 'sauna') && gemerkt.antworten.haus === 'sauna'"))
        klick('[data-e=zeig][data-id=frei]'); r = pg.locator('.entw-plan svg').bounding_box(); pg.mouse.click(r['x'] + r['width'] * 0.5, r['y'] + r['height'] * 0.62); fertig()
        r = E("({ frei: gemerkt.info.frei, da: F.S.eins.flaechen.some(f => f.frei) })"); ck('a click in the plan says where: that stays free', len(r['frei'] or []) == 1 and r['da'], json.dumps(r)); bild('zeigen.png')
        klick('[data-e=zeigweg]'); fertig(); ck('signs can be taken away', E("Object.keys(gemerkt.info).length === 0"))
        pg.keyboard.press('Escape'); ck('Escape: back to all of them', E("document.querySelectorAll('.entw-k').length") >= 4); pg.keyboard.press('Escape'); ck('Escape again: closed', E("window.weg === true && window.ruht === false && !document.querySelector('.entw')"))
    if 'plan' in ARG:
        STAND = 'F.S.blatt.stand'
        # every name as it stands on the screen: how high its letters are, and does one lie on another?
        NAMEN = """(() => { const N = [...document.querySelectorAll('.entb-namen .entb-n')].map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent, h: parseFloat(getComputedStyle(e).fontSize), l: r.left, r: r.right, o: r.top + 1, u: r.bottom - 1 }; }),
          P = document.querySelector('.entw-plan').getBoundingClientRect(); return { n: N.length, h: Math.min(...N.map(q => q.h)), auf: N.flatMap((a, i) => N.slice(i + 1).filter(b => a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u).map(b => a.t + ' / ' + b.t)),
          aus: N.filter(q => q.l < P.left || q.r > P.right || q.o < P.top || q.u > P.bottom).map(q => q.t), doppelt: N.map(q => q.t).filter((t, i, L) => /Bungalow|Werkstatt/.test(t) && L.indexOf(t) !== i) }; })()"""
        lesbar = lambda wo, mind=6: (lambda q: ck(f'{wo}: every name 11 points high at least, none on another, a house named once', q['n'] >= mind and q['h'] >= 11 and not (q['auf'] or q['aus'] or q['doppelt']), json.dumps(q, ensure_ascii=False)))(E(NAMEN))
        AN = "[...document.querySelectorAll('.entw-liste .an b')].map(b => b.textContent)"
        SCHILD = "[...document.querySelectorAll('.entb-n.an')].map(b => b.textContent)"
        def zeig(ort, id): pg.goto(URL + f'entwurf.html?ort={ort}&zeig={id}'); pg.wait_for_selector('.entw-plan svg', timeout=90000); pg.wait_for_timeout(400)
        zeig('falko', 'skandinavisch'); lesbar('laptop', 12); q = E(STAND); ck('the long plot lies on its side and fills the width, north turned with it', 100 < q['dreh'] < 130 and q['mass'] > 10 and '-116' in E("document.querySelector('.entb-nord i').style.transform"), json.dumps(q, ensure_ascii=False)); bild('plan.png')
        ck('nothing else is drawn as long as nobody asks for it', E("F.S.D.length === 0 && !document.querySelector('.entw-lauf').textContent"))
        pg.locator('.entw-w li', has_text='Küchengarten').first.hover(); pg.wait_for_timeout(200); ck('a sentence marks its place in the plan', E("!!document.querySelector('.entb-marke path')") and E(SCHILD) == ['Küchengarten'], json.dumps(E(SCHILD), ensure_ascii=False)); bild('plan_marke.png')
        R = pg.locator('.entw-plan').bounding_box(); wo = lambda x, y: (R['x'] + R['width'] * x, R['y'] + R['height'] * y)
        # … and a place its sentence: the pointer on the name of the fire place
        n = E("(r => [r.left + r.width / 2, r.top + r.height / 2])([...document.querySelectorAll('.entb-n')].find(e => e.textContent === 'Feuerplatz').getBoundingClientRect())"); pg.mouse.move(*n); pg.wait_for_timeout(700)
        ck('a place marks its sentence, and the list goes there', E(AN) == ['Feuerplatz'] and E("(z => { const r = z.getBoundingClientRect(), l = z.closest('.entw-liste').getBoundingClientRect(); return r.top >= l.top - 1 && r.bottom <= l.bottom + 1; })(document.querySelector('.entw-liste .an'))"), json.dumps(E(AN), ensure_ascii=False))
        pg.mouse.move(*wo(0.5, 0.04)); pg.wait_for_timeout(200); ck('beside the plot nothing is marked', E(AN) == [] and not E("document.querySelector('.entb-marke')"))
        pg.mouse.click(*n); pg.wait_for_timeout(700); q = E(STAND); ck('a click enlarges the plan', q['zoom'] > 2 and E("document.querySelector('.entb-lupe').textContent") == 'Ganzer Plan', json.dumps(q, ensure_ascii=False)); lesbar('enlarged', 3); bild('plan_gross.png')
        X = "(b => +b.split(' ')[0])(document.querySelector('.entw-plan svg').getAttribute('viewBox'))"; x0 = E(X); pg.mouse.move(*wo(0.6, 0.5)); pg.mouse.down(); pg.mouse.move(*wo(0.4, 0.5), steps=4); pg.mouse.up(); pg.wait_for_timeout(400)
        ck('it is moved by hand, and stays as large', E(X) > x0 + 2 and E(STAND)['zoom'] == q['zoom'], f'{x0} → {E(X)}')
        z0 = E(STAND)['zoom']; pg.mouse.wheel(0, -240); pg.wait_for_timeout(500); z1 = E(STAND)['zoom']; pg.mouse.wheel(0, 3000); pg.mouse.wheel(0, 3000); pg.mouse.wheel(0, 3000); pg.mouse.wheel(0, 3000); pg.wait_for_timeout(500); ck('the wheel enlarges it and brings it back', z1 > z0 and E(STAND)['zoom'] <= z0, f"{z0} {z1} {E(STAND)['zoom']}")
        pg.mouse.dblclick(*wo(0.5, 0.96)); pg.wait_for_timeout(500); klick('.entb-lupe') if E(STAND)['zoom'] > 1 else None; pg.wait_for_timeout(500); ck('one button leads back to all of it', E(STAND)['zoom'] == 1 and E("document.querySelector('.entb-lupe').textContent") == 'Größer')
        pg.set_viewport_size({'width': 1000, 'height': 560}); pg.wait_for_timeout(500); lesbar('a smaller window'); pg.set_viewport_size({'width': 1280, 'height': 631}); pg.wait_for_timeout(400)
        klick('[data-e=reiter][data-id=ecken]'); pg.locator('.entw-e:has([data-e=ecke])').first.hover(); pg.wait_for_timeout(200); ck('where a ready-made corner would go is marked, too', E("!!document.querySelector('.entb-marke path')") and len(E(SCHILD)) == 1, json.dumps(E(SCHILD), ensure_ascii=False)); bild('plan_ecke.png')
        klick('.entb-lupe'); pg.wait_for_timeout(500); pg.keyboard.press('Escape'); pg.wait_for_timeout(500); ck('Escape: first the whole plan again', E("!!document.querySelector('.entw')") and E(STAND)['zoom'] == 1); pg.keyboard.press('Escape'); ck('… then the window is closed, not the list of all gardens', E("window.weg === true && !document.querySelector('.entw')"))
        zeig('falko', 'skandinavisch'); klick('[data-e=alle]'); pg.wait_for_function("document.querySelectorAll('.entw-k').length > 0", timeout=60000); ck('„Alle Vorschläge“ draws the others then', True)
        # a phone: 375 × 629, a finger
        c2 = b.new_context(viewport={'width': 375, 'height': 629}, device_scale_factor=2, has_touch=True, is_mobile=True); alt, pg = pg, c2.new_page(); E = pg.evaluate; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.route('**/entwurf.html*', lambda r: r.fulfill(body=SEITE, content_type='text/html'))
        zeig('falko', 'skandinavisch'); lesbar('phone', 5); q = E(STAND); ck('… and what found no room is known', len(q['ohne']) > 2, json.dumps(q, ensure_ascii=False)); bild('plan_handy.png')
        pg.locator('.entw-w li', has_text='Küchengarten').first.tap(); pg.wait_for_timeout(500); ck('a tap on a sentence marks its place, the plan stays in sight', E(SCHILD) == ['Küchengarten'] and E("(r => r.top >= 0 && r.bottom < innerHeight / 2)(document.querySelector('.entw-plan').getBoundingClientRect())"), json.dumps(E(SCHILD), ensure_ascii=False)); bild('plan_handy_marke.png')
        n = E("(r => [r.left + r.width / 2, r.top + r.height / 2])([...document.querySelectorAll('.entb-n')].find(e => e.textContent === 'Lichtung').getBoundingClientRect())"); pg.touchscreen.tap(*n); pg.wait_for_timeout(900)
        ck('a tap on a place marks its sentence, and it is in sight', E(AN) == ['Lichtung'] and E("(r => r.top > document.querySelector('.entw-plan').getBoundingClientRect().bottom - 2 && r.bottom < innerHeight)(document.querySelector('.entw-liste .an').getBoundingClientRect())") and E(STAND)['zoom'] == 1, json.dumps(E(AN), ensure_ascii=False))
        pg.touchscreen.tap(*n); pg.wait_for_timeout(80); pg.touchscreen.tap(*n); pg.wait_for_timeout(700); q = E(STAND); ck('a double tap enlarges it', q['zoom'] > 2, json.dumps(q, ensure_ascii=False)); lesbar('phone, enlarged', 3); bild('plan_handy_gross.png')
        ck('nothing sticks out sideways on the phone', E("document.querySelector('.entw').scrollWidth <= 375")); pg = alt; E = pg.evaluate
    ck('no errors', not errs, ' | '.join(errs[:3]))
ck.done()
