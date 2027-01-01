# planer/ladegewicht: how long one waits for the plans on the shelf „Gärten“ (grund/entwurf_ein.js, gbau/gb_entwurf.js, lazy/entwurf.js; docs/planer/tempo.md, „Die Pläne in der Bibliothek“)
#   gleich   they are begun as soon as the first picture stands and the plants are there, not a while later; the picture goes first
#   faeden   three workers give the shelf that one gives: the same gardens with the same prices, in the same order; the helpers are gone afterwards
#   wieder   the next visit: the same gardens stand there at once, nothing is drawn (grund/entwuerfe/entw_lager.js), and one of them can be laid
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_plaene[:gleich|faeden|wieder]
import sys, os, json
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = sys.argv[1]; nur = lib.parts(('gleich', 'faeden', 'wieder')); ck = lib.Checks('planer_plaene'); errs = []; SEITE = f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'
# when the first picture stands, when the plants are there, when the first question goes to a worker – and whether a quarter of a second had gone by since both were there (a clock of the page:
# where a picture takes a second it is late itself, but still behind whatever was begun at once)
UHR = """(() => { const M = (window.UHR = {}), da = () => performance.now(), W = Worker, P = W.prototype.postMessage;
  // (leer: nothing was asked of it in the moment it was called)
  window.Worker = class extends W { constructor(u, o) { super(u, o); if (/entwurf/.test(u) && !M.ruf) { M.ruf = da(); Promise.resolve().then(() => (M.leer = !this.gefragt)); } } };
  Worker.prototype.postMessage = function (o, t) { this.gefragt = true; if (o && (o.vorrat || o.vorschlaege) && !M.beginn) { M.beginn = da(); M.spaet = !!M.viertel; } return P.call(this, o, t); };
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
        ck('the plans of the shelf are begun', ok, was); ck('… after the first picture', ok and u['beginn'] >= u['bild'], was); ck('… and as soon as the plants are there', ok and not u['spaet'], was)
        ck('… by a worker that was called while they were on their way', ok and u['leer'] and u['ruf'] < u['pflanzen'], was); pg.context.close()
    if 'faeden' in nur:
        R = []
        for n in (1, 3):
            pg = seite(f'&faeden={n}', "window.HELFER = 0; setInterval(() => { if (window.GBENTWURF) HELFER = Math.max(HELFER, GBENTWURF.stand.helfer); }, 50);")
            # (… and every card says its price: the shelf is written in the next picture, and where the processor draws it that is late)
            ok = warte(pg, 'window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length && ENTEIN.stand.preise.every(p => p > 0) && !GBENTWURF.stand.helfer && [...document.querySelectorAll(".gg-card")].filter(k => k.querySelector("[data-vorlage]") && /€/.test(k.innerText)).length === ENTEIN.stand.karten.length')
            s = pg.evaluate('({ karten: ENTEIN.stand.karten, preise: ENTEIN.stand.preise, zeilen: [...document.querySelectorAll(".gg-card")].map(k => k.innerText.replace(/\\s+/g, " ").trim()) })'); R.append(s)
            ck(f'{n} at work: the shelf is drawn', ok and len(s['karten']) > 4, json.dumps(s, ensure_ascii=False)[:300]); ck(f'… by {n - 1} helpers', pg.evaluate('HELFER') == n - 1, pg.evaluate('HELFER')); pg.context.close()
        anders = [[k, x, y] for k in R[0] for x, y in zip(R[0][k] + [None] * 30, R[1][k] + [None] * 30) if x != y]
        ck('the same shelf from three as from one', R[0] == R[1], json.dumps(anders, ensure_ascii=False)[:400])
    if 'wieder' in nur:
        ctx = lib.zuhause(b, viewport={'width': 1280, 'height': 631})
        ctx.add_init_script("""(() => { const M = (window.FRAGT = []), P = Worker.prototype.postMessage;
          Worker.prototype.postMessage = function (o, t) { for (const k of ['vorrat', 'vorschlaege']) if (o && o[k]) M.push(k); return P.call(this, o, t); }; })();""")
        LIES = '''({ karten: ENTEIN.stand.karten, preise: ENTEIN.stand.preise, gaerten: ENTEIN.stand.karten.map(id => { const k = ENTEIN.karte(id); return JSON.stringify([k.idee, k.satz, k.warum, k.gruende, k.stunden, k.bild]); }),
          zeilen: [...document.querySelectorAll(".gg-card")].filter(k => k.querySelector("[data-vorlage]")).map(k => k.innerText.replace(/\\s+/g, " ").trim()) })'''
        FERTIG = '''window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length && [...document.querySelectorAll(".gg-card")].filter(k => k.querySelector("[data-vorlage]") && /€/.test(k.innerText)).length === ENTEIN.stand.karten.length'''
        R = []
        for besuch in (1, 2):
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(SEITE + '&faeden=2', wait_until='commit'); ok = warte(pg, FERTIG)
            R.append({**pg.evaluate(LIES), 'fragt': pg.evaluate('FRAGT'), 'da': pg.evaluate('GBENTWURF.stand.vorrat')})
            if besuch == 1:
                ck('the first visit draws the shelf, and looks for none before', ok and R[0]['fragt'] == ['vorschlaege', 'vorschlaege'] and len(R[0]['karten']) > 4, R[0]['fragt'])
                ck('… and both workers put away what they have drawn', warte(pg, "window.caches && caches.open('gp-plaene').then(c => c.keys()).then(k => k.length === 2)", 20)); pg.close()
        ck('the next visit has it ready and draws nothing', ok and R[1]['fragt'] == ['vorrat'] and R[1]['da'] == 1, [R[1]['fragt'], R[1]['da']])
        anders = [[k, x[:200] if x else x, y[:200] if y else y] if k == 'gaerten' else [k, x, y] for k in ('karten', 'preise', 'gaerten', 'zeilen') for x, y in zip(R[0][k] + [None] * 30, R[1][k] + [None] * 30) if x != y]
        ck('… the same gardens, plans, words and prices', not anders, json.dumps(anders, ensure_ascii=False)[:500])
        id = R[1]['karten'][0]; pg.evaluate('id => void ENTEIN.zeige(id)', id)
        ck('a click lays one of them', warte(pg, f"ENTEIN.stand.gezeigt === '{id}' && !ENTEIN.stand.wird", 90) and pg.evaluate('GBAU.state.items.length') > 3, pg.evaluate('ENTEIN.stand.fehler')); pg.close(); ctx.close()
ck.errors(errs, ['404']); ck.done()
