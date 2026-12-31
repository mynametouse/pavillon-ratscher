# a visitor who sees the general planner for the first time, picture by picture (V65): no test of single things (the other planer_* are), but of what somebody has in front of his eyes
#   laptop   the first page, the example on the slope, a garden from the shelf, walking in, enjoying, evening, plan, lists, tools – in a window of 1280 × 631 with a mouse
#   handy    the same on a phone (375 × 629, fingers)
#   eben, l-form   … with the other examples (laptop)
#   horn, schiller, foerster, liebermann, esters, muenter   a plot of one's own on the real map: museums with a garden, public places in five states (needs the network: GitHub only)
# Checked: nothing sticks out at the side, no error in the page, how long one waits. Pictures: out/planer_rundgang/<part>_<n>_<what>.png
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_rundgang:laptop
import collections, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TEILE = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['laptop', 'handy']
OUT = lib.out('planer_rundgang'); ck = lib.Checks('planer_rundgang'); errs = []
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
W = f'http://localhost:{port}/planer/'
ORTE = {'horn': 'Haus am Horn, Weimar', 'schiller': 'Schillers Gartenhaus, Jena', 'foerster': 'Karl-Foerster-Garten, Potsdam', 'liebermann': 'Colomierstraße 3, Berlin', 'esters': 'Haus Esters, Krefeld', 'muenter': 'Münter-Haus, Murnau am Staffelsee'}
RAUS = """(() => { const L = [], W = innerWidth; for (const e of document.querySelectorAll('body *')) { if (!(e instanceof HTMLElement) || /^(CANVAS|IMG|SCRIPT|STYLE)$/.test(e.tagName) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
  const r = e.getBoundingClientRect(); if (r.right <= W + 1 && r.left >= -1) continue; let p = e.parentElement, in_ = false; for (; p; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX) && p.getBoundingClientRect().right <= W + 1) { in_ = true; break; }
  if (!in_) L.push((e.id ? '#' + e.id : e.tagName + '.' + String(e.className).split(' ')[0]) + ' ' + Math.round(r.left) + '…' + Math.round(r.right) + ' ' + (e.innerText || '').slice(0, 24)); } return L.slice(0, 5); })()"""


class Besuch:
    def __init__(self, b, teil, finger=False, netz=False):
        self.teil, self.finger, self.n, self.t = teil, finger, 0, time.time()
        kw = dict(viewport={'width': 375, 'height': 629}, is_mobile=True, has_touch=True, device_scale_factor=2, user_agent=UA) if finger else dict(viewport={'width': 1280, 'height': 631})
        self.ctx = b.new_context(bypass_csp=True, service_workers='block', locale='de-DE', **kw)
        # (like a visitor: a page that knows it is being driven leaves out the introduction)
        self.ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { for (const k of ['hang', 'eben', 'l-form']) localStorage.setItem('gp-beispiel-' + k + '-tier', 'schnell'); } catch (e) {}")
        self.pg = self.ctx.new_page(); self.pg.set_default_timeout(150000)
        self.pg.on('pageerror', lambda e: errs.append('PAGEERR ' + teil + ' ' + str(e)[:300]))
        # (how often one visitor asks each of the open services: what fifty of them at once would mean)
        self.dienste = collections.Counter(); self.bytes = collections.Counter()
        def merke(r):
            h = r.url.split('/')[2] if r.url.startswith('http') else ''
            if h and not h.startswith('localhost'): self.dienste[h + (' ' + str(r.status) if r.status >= 400 else '')] += 1
        self.pg.on('response', merke)
        self.pg.on('requestfailed', lambda r: r.url.startswith('http') and 'localhost' not in r.url and self.dienste.update({r.url.split('/')[2] + ' keine Antwort: ' + str(r.failure)[:40]: 1}))
        self.E = self.pg.evaluate

    def bild(self, was):
        """a picture of what is there now, and whether something sticks out at the side"""
        self.n += 1; name = f'{self.teil}_{self.n:02d}_{was}'; lib._missed.clear()
        if self.E("!!(window.GAME && GAME.shot && window.PAV_LOADED)"): lib.page_shot(self.pg, OUT, name)
        else:
            try: self.pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=60000)
            except Exception as e: print('note no picture', name, repr(e)[:120])
        r = self.E(RAUS); t = round(time.time() - self.t); print(f'   {name}: after {t} s', json.dumps(r, ensure_ascii=False) if r else '', flush=True)
        ck(f'{name}: nothing sticks out at the side', not r and self.E('document.documentElement.scrollWidth <= innerWidth + 1'), json.dumps(r, ensure_ascii=False)); self.t = time.time()

    def bis(self, js, s=150):
        try: self.pg.wait_for_function(js, timeout=s * 1000, polling=300); return True
        except Exception: return False

    def tipp(self, wo, n=0):
        """a click as a hand does it, a tap as a finger does it"""
        q = self.pg.locator(wo).nth(n)
        try: (q.tap if self.finger else q.click)(timeout=90000); return True
        except Exception as e: print('   no tap on', wo, repr(e)[:160], flush=True); return False

    def ruhe(self, ms=1500): self.pg.wait_for_timeout(ms); self.bis("!(window.GGANSICHT && GGANSICHT.fliegt)", 40)

    def fenster(self): return self.E("[...document.querySelectorAll('#p-3d > *, body > *')].filter(e => e instanceof HTMLElement && e.id && e.getClientRects().length && e.innerText && e.innerText.trim()).map(e => e.id + ': ' + e.innerText.replace(/\\s+/g, ' ').slice(0, 90))")

    def garten(self):
        """in the 3D garden of whatever plot: first sight, a garden from the shelf, walking in, enjoying, evening, plan, lists, tools"""
        pg, E = self.pg, self.E
        da = self.bis("window.PAV_LOADED && window.GG && GG.on", 300); ck(f'{self.teil}: the 3D garden opens and the planner with it', da, pg.url);
        if not da: self.bild('nicht_da'); return
        self.ruhe(9000); print('   open:', json.dumps(self.fenster(), ensure_ascii=False)[:1500], flush=True); self.bild('erster_blick')
        # the welcome is closed as one closes it, by its button
        for _ in range(3):
            if not E("!!document.querySelector('#ggneu:not([hidden]), #ggeinhub:not([hidden])')"): break
            self.tipp('#ggneu:not([hidden]) button:has-text("Los geht"), #ggeinhub:not([hidden]) button:has-text("Los geht"), #ggeinhub:not([hidden]) .geh-x'); self.ruhe(800)
        self.ruhe(2500); self.bild('garten')
        if self.finger: E("GG.bibliothek.zeige('ideen'); 0"); self.ruhe()
        self.bis("window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft", 240); self.ruhe(); self.bild('regal')
        t0 = time.time(); self.tipp('#ggbib .gg-card'); ok = self.bis("!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 8 && !(window.GB3D && GB3D.steigt())", 200); wie = E('ENTEIN.stand.gezeigt')
        ck(f'{self.teil}: one tap lays a whole garden', ok, f'{wie} after {time.time() - t0:.0f} s'); self.ruhe(4000); self.bild(f'vorlage_{wie}')
        K = json.loads(E("JSON.stringify([...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.querySelector('.entein-plan, img[src^=\"blob:\"]')).map(k => [k.querySelector('b').textContent, k.querySelectorAll('.gg-fertig-bild img').length]))"))
        ck(f'{self.teil}: every garden on the shelf has its photo by day and in the evening', bool(K) and all(n >= 2 for _, n in K), json.dumps([q for q in K if q[1] < 2], ensure_ascii=False))
        # what the adviser says of a garden the planner has drawn itself: nothing against it, tips apart
        H = json.loads(E("JSON.stringify([GG.hinweise().length, GG.hinweisGruppen().filter(g => !g.rat).map(g => g.lv + ' ' + g.kopf), GG.hinweisGruppen().filter(g => g.rat).map(g => g.kopf), document.querySelector('#ggtop [data-gg=hinweise]').innerText])")); print('   adviser:', json.dumps(H, ensure_ascii=False)[:900], flush=True)
        ck(f'{self.teil}: the adviser warns of nothing in it', not [h for h in H[1] if h.startswith('warn')], json.dumps(H[1], ensure_ascii=False)[:300])
        if self.finger:
            r = json.loads(E("JSON.stringify((e => e && [!e.hidden, e.innerText, e.getBoundingClientRect().right <= innerWidth])(document.querySelector('#ggbib .gg-dort')))"))
            ck(f'{self.teil}: beside the folded library stand its name and the way into it', bool(r) and r[0] and 'Hineingehen' in r[1] and r[2], json.dumps(r, ensure_ascii=False))
        self.tipp('#ggbib [data-bib=hinein]' if self.finger else '#ggbib [data-fertig=hin]'); self.ruhe(5000); E("window.GBSTAUDE && GBSTAUDE.fertig()"); self.ruhe(3000)
        ck(f'{self.teil}: one arrives in the garden, and there is only the garden', E("document.body.dataset.gggeht") == 'da' and E("GG.ansichtNow()") == 'fuss', str(E("[document.body.dataset.gggeht, GG.ansichtNow()]"))); print('   stands at', json.dumps(E("GGFERTIG.platz(0)")), flush=True); self.bild('hineingehen')
        if self.finger: pg.touchscreen.tap(200, 300)
        else:
            for i in range(8): pg.mouse.move(600 + 8 * i, 300 + 3 * i)
        # (they fade in; a machine that draws without a graphics card needs some seconds for that)
        ck(f'{self.teil}: … with the first move the menus are there', self.bis("document.body.dataset.gggeht !== 'da' && getComputedStyle(document.getElementById('ggtop')).opacity > 0.9", 30)); self.bild('zu_fuss')
        E("document.querySelector('#ggtop [data-bereich=geniessen]')?.click()"); self.ruhe(5000); self.bild('geniessen')
        E("window.CLOCK && (CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 20.6 * 60); window.DN && DN.update(true); 0"); self.bis("!window.DN || !DN.active || DN.ready()", 60); self.ruhe(5000); self.bild('abend')
        E("document.querySelector('#ggtop [data-bereich=garten], #gggzurueck')?.click(); window.GGGENUSS && GGGENUSS.aus && GGGENUSS.aus(); 0"); self.ruhe(3000)
        E("GG.ansicht('plan'); 0"); self.ruhe(3500); self.bild('plan')
        E("GG.ansicht('vogel'); 0"); self.ruhe(3500)
        for k in ('listen', 'hinweise', 'werkzeuge'): self.tipp(f'#ggtop [data-gg={k}]'); self.ruhe(1200); self.bild(k); pg.keyboard.press('Escape'); self.ruhe(500)
        ck(f'{self.teil}: the plan is kept', self.bis('window.PLANER_GESICHERT', 60))


with lib.browser() as b:
    for teil, wer in (('laptop', 'hang'), ('handy', 'hang'), ('eben', 'eben'), ('l-form', 'l-form')):
        if teil not in TEILE: continue
        B = Besuch(b, teil, finger=teil == 'handy'); B.pg.goto(W, wait_until='load'); B.pg.wait_for_selector('.gp-beispiel .gp-auf'); B.ruhe(800); B.bild('startseite')
        B.E("scrollTo(0, 1e6)"); B.ruhe(400); B.bild('startseite_unten'); B.E("scrollTo(0, 0)")
        B.tipp(f'.gp-beispiel[data-b={wer}] .gp-auf'); B.pg.wait_for_timeout(2500); B.bild('laedt'); B.garten()
        B.pg.goto(W, wait_until='load'); B.pg.wait_for_selector('.gp-blatt'); B.ruhe(1200); B.bild('mein_garten'); B.ctx.close()
    # a plot of one's own, from the search box into the 3D garden: public places only (museums with a garden), each in another state with its own offices
    for teil, wo in ORTE.items():
        if teil not in TEILE: continue
        B = Besuch(b, teil); pg = B.pg; pg.goto(W, wait_until='load'); pg.wait_for_selector('.gp-neu'); B.ruhe(600)
        s = pg.locator('input[type=search], input[type=text]').first; s.fill(wo); s.press('Enter'); pg.wait_for_url('**/neu.html*'); da = B.bis("window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt() && PLANER.grenze.stand().zu", 60); B.ruhe(3000); B.bild('gefunden')
        print('   place', B.E("JSON.stringify([PLANER.S.ort, PLANER.S.bundesland, PLANER.grenze.stand().zu, document.getElementById('tafel').innerText.replace(/\\s+/g, ' ').slice(0, 500)])"), flush=True)
        if not da:
            # (nothing found by itself: the plot in the middle of the picture is clicked, as somebody does)
            pg.mouse.click(814, 338); da = B.bis("PLANER.grenze.stand().zu", 30); B.ruhe(1500); B.bild('angeklickt')
        ck(f'{teil}: the plot is found', da)
        if da and B.tipp('button:has-text("Das ist mein Grundstück")'):
            B.bis("PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht", 150); B.ruhe(2500); B.bild('funde'); print('   found', B.E("document.getElementById('tafel').innerText.replace(/\\s+/g, ' ').slice(0, 1200)"), flush=True)
            B.E("try { localStorage.setItem('gp-' + PLANER.S.id + '-tier', 'schnell'); } catch (e) {} 0")
            B.tipp('button:has-text("Passt so, in 3D öffnen")'); B.pg.wait_for_url('**/garten.html?g=*', timeout=90000); B.garten()
        print('   DIENSTE', teil, json.dumps(B.dienste.most_common(40), ensure_ascii=False), flush=True); B.ctx.close()
    ck.errors(errs); ck.done()
