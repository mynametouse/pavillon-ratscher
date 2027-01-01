# whole gardens drawn for the plot (src/entwurf/, src/grund/entwurf_ein.js) in the 3D garden, on the invented property with a pond (src/grund/entwuerfe/entw_muster.js):
#   regal    they are the first cards of the shelf, each with its plan, its price and its hours, and in its place from the first moment; a click lays one, no adviser warns, the card says
#            what the draft costs
#   fenster  „Warum so?“ opens the garden that lies there; a ready-made corner goes in, and the garden with it comes back into the 3D garden
#   wunsch   an answer changes the cards, lies with the garden and is there again after a reload; a click on a garden that is not drawn yet is kept until it is
#   nur      „Nur der Garten“: one click on the shelf, the cards are drawn anew and nothing new comes before the house; taken off again the garden that lies there is drawn for the whole
#            plot, and „Rückgängig“ brings back the one before (Falko, 30.12.2026, 21:53)
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_vorschlaege[:regal|fenster|wunsch|nur]
import sys, os, json, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import lib
from planer_bild import bild as foto
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['regal', 'fenster', 'wunsch', 'nur']
ORT = os.environ.get('ENTW_ORT', 'teich')
OUT = lib.out('planer_vorschlaege'); ck = lib.Checks('planer_vorschlaege'); errs = []
PAKET = subprocess.run(['node', '--input-type=module', '-e', "import { ENTWMUSTER } from './src/grund/entwuerfe/entw_muster.js'; console.log(JSON.stringify(ENTWMUSTER.ORTE[process.argv[1]].paket()))", ORT],
                       cwd=os.path.join(HIER, '..'), capture_output=True, text=True, check=True).stdout
KARTEN = """[...document.querySelectorAll('.gg-card')].filter(k => k.querySelector('img[src^="blob:"]')).map(k => ({ t: k.innerText.replace(/\\s+/g, ' ').trim(), b: k.querySelector('img[src^="blob:"]').naturalWidth }))"""
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
SUMME = "GG.summe().alles" # (V64: with the trees and shrubs, as the bar says)
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=PAKET, content_type='application/json'))
    # (a slow line: the plants come long after the page, and the gardens are drawn all the same)
    pg.add_init_script("(() => { const f = window.fetch; window.fetch = (u, ...r) => /pflanzen\\.json/.test(String((u && u.url) || u)) ? new Promise(g => setTimeout(g, 5000)).then(() => f(u, ...r)) : f(u, ...r); })()")
    def warte(js, s=150):
        try: pg.wait_for_function(js, timeout=s * 1000, polling=300); return True
        except Exception: return False
    def auf(mehr=''):
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel{mehr}', wait_until='load')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN", timeout=150000)
    # (the last price stands in the page one frame after it is known, and without a graphics card a frame may take seconds: the page itself is asked)
    def gezeichnet(): return warte(f"ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.preise.every(p => p > 0) && (K => K.length === ENTEIN.stand.karten.length && K.every(k => k.b > 0 && k.t.includes('€')))({KARTEN})")
    def liegt(vor=''): return warte(f"!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 8 && !(window.GB3D && GB3D.steigt()) {vor}", 90)
    # (without a graphics card the first pictures after a reload take most of a minute, and a click waits for two of them)
    def tippe(s): pg.locator(s).first.click(timeout=150000)
    # (where the cards stand in the list, noted from the first time the shelf has some)
    pg.add_init_script("""(() => { const O = (window.ORTE = []); let alt = '';
      setInterval(() => { const l = document.querySelector('#ggbib .gg-liste'); if (!l || !window.ENTEIN || !l.querySelector('.gg-card')) return;
        const o = l.getBoundingClientRect().top - l.scrollTop, s = [...l.querySelectorAll('.gg-card')].filter(k => k.offsetParent).map(k => { const r = k.getBoundingClientRect(); return k.querySelector('b').textContent + ' ' + Math.round(r.left) + '/' + Math.round(r.top - o); }).join(' | ');
        if (s !== alt) O.push((alt = s)); }, 100); })()""")
    auf(); da = gezeichnet(); K = E(KARTEN); st = E('ENTEIN.stand')
    ck('gardens drawn for this plot stand first on the shelf', da and len(K) >= 5 and E("!!document.querySelector('.gg-card').querySelector('img[src^=\"blob:\"]') && [...document.querySelectorAll('.gg-card .gg-fertig-bild')].length >= 15"), f"{len(K)} cards in {st['ms']} ms {st['fehler']}")
    ck('each has its plan, its price and its hours', all(k['b'] > 0 and '€' in k['t'] and 'h Pflege' in k['t'] for k in K), ' | '.join(k['t'] for k in K)[:400])
    ck('… and that line is not cut off', E("[...document.querySelectorAll('.gg-card')].filter(k => k.querySelector('img[src^=\"blob:\"]')).every(k => { const s = k.querySelector('small'); return s && s.scrollWidth <= s.clientWidth + 1; })"))
    if 'regal' in ARG: O = E('ORTE'); ck('no card has moved since the shelf was first there', len(O) == 1, f'{len(O)} states: ' + ' → '.join(o[:160] for o in O[:4]))
    def lege(js, name):
        E(js); ok = liegt(); pg.wait_for_timeout(2500); w = E(WARNT); st = E('ENTEIN.stand')
        ck(name, ok and not w, f"{st['gezeigt']}: {E('GBAU.state.items.length')} things, {E('GPLAN.state.items.length')} plants; " + ' | '.join(w)[:400]); return st
    # (a click on the first card, as a finger does it)
    ERSTE = """(() => { const k = document.querySelector('.gg-card img[src^="blob:"]').closest('.gg-card'), q = k.querySelector('button') || k; q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); q.click(); })()"""
    if 'regal' in ARG or 'fenster' in ARG:
        st = lege(ERSTE, 'a click lays the garden, no adviser warns')
    if 'regal' in ARG:
        foto(pg, OUT, f'{ORT}-regal'); S = E(SUMME); P = st['preise'][st['karten'].index(st['gezeigt'])]
        ck('the card says what the draft costs', abs(S - P) < 1, f'{P:.0f} € / {S:.0f} €')
        ck('nothing of another garden on the cards', not any(x in json.dumps(K, ensure_ascii=False) for x in ('Bach', 'undefined', 'NaN')))
        # (planer, 28.12.2026: where there had been lawn stood a shrub, and one began in the middle of it)
        E("GGANSICHT.geh('fuss', { sofort: true })"); pg.wait_for_timeout(900); z = E("""(() => { const p = GAME.P; return { x: p.x, y: p.y, mode: p.mode, w: GGFIGUR.S.w,
          laub: GPLAN.entries().filter(e => { const k = GPLAN.M.crown(e.p, GPLAN.M.sizeAt(e.p, e.age, e.seed)); return e.vis && e.age !== null && k.zb < 1.5 && k.h > 0.5 && Math.hypot(e.x - p.x, e.y - p.y) < k.r; }).map(e => e.p.id) }; })()""")
        ck('on foot one stands beside the new shrubs, not in one', z['mode'] == 'walk' and not z['laub'], json.dumps(z)); foto(pg, OUT, f'{ORT}-fuss')
        ck('… and no leaves hide the figure', warte('GGFIGUR.S.w > 1', 90), json.dumps(z['w'])); E("GGANSICHT.geh('vogel', { sofort: true })"); ck('from above every leaf is there', warte('GGFIGUR.S.w === 0', 90), json.dumps(E('GGFIGUR.S.w')))
    if 'fenster' in ARG:
        tippe('[data-entein=eins]'); pg.wait_for_selector('.entw-plan svg', timeout=60000); pg.wait_for_timeout(300); name = E("document.querySelector('.entw-seite h2').textContent")
        ck('„Warum so?“ shows the garden that lies there and gives reasons', E("document.querySelectorAll('.entw-w li').length") >= 6 and name == E('GGIDEEN.regal.gezeigt'), name)
        foto(pg, OUT, f'{ORT}-fenster'); tippe('[data-e=reiter][data-id=ecken]'); pg.wait_for_selector('[data-e=ecke]', timeout=30000); ecke = E("document.querySelector('[data-e=ecke]').dataset.id")
        tippe('[data-e=ecke]'); pg.wait_for_selector('[data-e=eckeweg]', timeout=60000); E('window.VORHER = JSON.stringify(GBAU.state.items)')
        tippe('[data-e=legen]'); pg.wait_for_selector('.entw-plan', state='detached', timeout=30000); lege('0', f'with a ready-made corner more ({ecke}) it comes back into the 3D garden')
        ck('… and is another one than before', E('JSON.stringify(GBAU.state.items) !== window.VORHER')); foto(pg, OUT, f'{ORT}-ecke')
    if 'wunsch' in ARG:
        def frage():
            E("(d => d && !d.open && d.querySelector('summary').click())(document.querySelector('#ggbib [data-falt=\"ideen:mehr\"]')); 0"); pg.wait_for_timeout(300)  # (V61: with a garden that lies there the wishes stand in the fold)
            tippe('[data-entein=alle]'); pg.wait_for_selector('[data-e=frage][data-id=haus]', timeout=60000); tippe('[data-e=frage][data-id=haus]'); pg.wait_for_selector('[data-e=antwort][data-id=sauna]')
        ck('nobody has said anything yet', E("document.querySelector('[data-entein=alle]').textContent") == 'Wünsche angeben')
        frage(); ck('nothing is asked that this page cannot do yet', E("document.querySelectorAll('[data-e=frage]').length > 4 && !document.querySelector('[data-e=frage][data-id=bestand]')"))
        tippe('[data-e=antwort][data-id=sauna]'); pg.wait_for_timeout(400); foto(pg, OUT, f'{ORT}-frage'); tippe('.entw [data-e=zu]'); pg.wait_for_selector('.entw', state='detached', timeout=30000)
        ck('the cards are drawn again with the wish', gezeichnet() and E("document.querySelector('[data-entein=alle]').textContent") == 'Wünsche ändern', json.dumps(E('ENTEIN.stand'))[:200])
        lege(ERSTE, 'the garden with the sauna somebody asked for'); ck('… has it', E("GBAU.state.items.some(it => /sauna/.test(it.typ))"), E("[...new Set(GBAU.state.items.map(it => it.typ))].join(' ')")[:300])
        # (as a first visit: a shelf that has been drawn is there at once the next time, planer_plaene:wieder)
        auf('&ohnevorrat'); warte("document.querySelectorAll('.gg-card [data-vorlage]').length > 3", 60); frueh = E("[ENTEIN.stand.karten.length, ENTEIN.stand.plaetze[2]]"); pg.locator('.gg-card').nth(2).click(timeout=150000)
        ck('a click on a garden that is not drawn yet: it is laid as soon as it is', frueh[0] == 0 and warte("ENTEIN.stand.gezeigt && !ENTEIN.stand.wird") and E('ENTEIN.stand.gezeigt') == frueh[1], f"{frueh}, {E('ENTEIN.stand.gezeigt')}"); gezeichnet()
        ck('after a reload the wish is still there', E("document.querySelector('[data-entein=alle]').textContent") == 'Wünsche ändern'); frage()
        ck('… and marked in the window', E("document.querySelector('[data-e=antwort][data-id=sauna]').getAttribute('aria-pressed')") == 'true')
    if 'nur' in ARG:
        def mehr(): E("(d => d && !d.open && d.querySelector('summary').click())(document.querySelector('#ggbib [data-falt=\"ideen:mehr\"]')); 0"); pg.wait_for_timeout(300)
        mehr(); hat = E("(b => b && [b.textContent, b.getAttribute('aria-pressed')])(document.querySelector('[data-entein=teil]'))"); ck('the shelf has a switch „Nur der Garten“, and it is off', hat == ['Nur der Garten', 'false'], json.dumps(hat, ensure_ascii=False))
        tippe('[data-entein=teil]'); da = gezeichnet(); mehr(); ck('one click, and the gardens are drawn anew for the garden alone', da and E("document.querySelector('[data-entein=teil]').getAttribute('aria-pressed')") == 'true', json.dumps(E('ENTEIN.stand'))[:200])
        if not E('ENTEIN.stand.gezeigt'): lege(ERSTE, 'a click lays one of them, no adviser warns')
        foto(pg, OUT, f'{ORT}-nur'); mehr(); tippe('[data-entein=eins]'); pg.wait_for_selector('.entw-plan svg', timeout=60000); pg.wait_for_timeout(600); t = E("document.querySelector('.entw-plan').innerText"); foto(pg, OUT, f'{ORT}-nur-fenster')
        ck('the plan says what stays as it is', 'Bleibt, wie es ist' in t, t.replace('\n', ' ')[:300]); pg.keyboard.press('Escape'); pg.wait_for_selector('.entw-plan', state='detached', timeout=30000)
        E('window.VORHER = JSON.stringify(GBAU.state.items)'); mehr(); tippe('[data-entein=teil]'); ok = warte("JSON.stringify(GBAU.state.items) !== window.VORHER && !GGIDEEN.laeuft && !ENTEIN.stand.wird", 150) and gezeichnet()
        ck('taken off again, the garden that lies there is drawn for the whole plot', ok and E('GBAU.state.items.length') > 8, str(E('GBAU.state.items.length')))
        E("GG.verlauf.zurueck(); 0"); ck('„Rückgängig“ brings back the garden before', warte('JSON.stringify(GBAU.state.items) === window.VORHER', 60))
    ck('the guard had nothing to stop', E('GP_WACHE.verstoesse.length') == 0)
    ck.errors(errs, ['404']); ctx.close()
ck.done()
