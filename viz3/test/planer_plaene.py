# planer/ladegewicht: how long one waits for the plans on the shelf „Gärten“ (grund/entwurf_ein.js, gbau/gb_entwurf.js, lazy/entwurf.js; docs/planer/tempo.md, „Die Pläne in der Bibliothek“)
#   gleich   they are begun as soon as the first picture stands and the plants are there, not a while later; the picture goes first
#   faeden   three workers give the shelf that one gives: the same gardens with the same prices, in the same order; the helpers are gone afterwards
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_plaene[:gleich|faeden]
import sys, os, json
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = sys.argv[1]; nur = lib.parts(('gleich', 'faeden')); ck = lib.Checks('planer_plaene'); errs = []; SEITE = f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'
# when the first picture stands, when the plants are there, when the first question goes to a worker – and whether a quarter of a second had gone by since both were there (a clock of the page:
# where a picture takes a second it is late itself, but still behind whatever was begun at once)
UHR = """(() => { const M = (window.UHR = {}), da = () => performance.now(), P = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (o, t) { if (o && o.vorschlaege && !M.beginn) { M.beginn = da(); M.spaet = !!M.viertel; } return P.call(this, o, t); };
  const u = setInterval(() => { if (!M.bild && window.PAV_LOADED) M.bild = da(); if (!M.pflanzen && window.GPLAN && GPLAN.ready) M.pflanzen = da();
    if (M.bild && M.pflanzen) { clearInterval(u); setTimeout(() => (M.viertel = da()), 250); } }, 10); })();"""
LANGSAM = "(() => { const f = window.fetch; window.fetch = (u, ...r) => /pflanzen\\.json/.test(String((u && u.url) || u)) ? new Promise(g => setTimeout(g, 5000)).then(() => f(u, ...r)) : f(u, ...r); })();"
with lib.browser() as b:
    def seite(mehr='', *vor):
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        for v in vor: pg.add_init_script(v)
        pg.goto(SEITE + mehr, wait_until='commit'); return pg
    def warte(pg, js, s=200):
        try: pg.wait_for_function(js, timeout=s * 1000, polling=200); return True
        except Exception: return False
    if 'gleich' in nur:
        pg = seite('', UHR, LANGSAM); ok = warte(pg, 'UHR.beginn && UHR.viertel'); u = pg.evaluate('UHR'); was = json.dumps({k: round(v) for k, v in u.items()})
        ck('the plans of the shelf are begun', ok, was); ck('… after the first picture', ok and u['beginn'] >= u['bild'], was); ck('… and as soon as the plants are there', ok and not u['spaet'], was); pg.context.close()
    if 'faeden' in nur:
        R = []
        for n in (1, 3):
            pg = seite(f'&faeden={n}', "window.HELFER = 0; setInterval(() => { if (window.GBENTWURF) HELFER = Math.max(HELFER, GBENTWURF.stand.helfer); }, 50);")
            ok = warte(pg, 'window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length && ENTEIN.stand.preise.every(p => p > 0) && !GBENTWURF.stand.helfer')
            s = pg.evaluate('({ karten: ENTEIN.stand.karten, preise: ENTEIN.stand.preise, zeilen: [...document.querySelectorAll(".gg-card")].map(k => k.innerText.replace(/\\s+/g, " ").trim()) })'); R.append(s)
            ck(f'{n} at work: the shelf is drawn', ok and len(s['karten']) > 4, json.dumps(s, ensure_ascii=False)[:300]); ck(f'… by {n - 1} helpers', pg.evaluate('HELFER') == n - 1, pg.evaluate('HELFER')); pg.context.close()
        ck('the same shelf from three as from one', R[0] == R[1], json.dumps(R, ensure_ascii=False)[:900])
ck.errors(errs, ['404']); ck.done()
