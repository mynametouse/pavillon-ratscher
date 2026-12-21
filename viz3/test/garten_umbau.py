# garten-umbau (V21u, Falko 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“):
# „Bestand darf sich ändern“ shows a row per building of today; the style cards are drawn again and weigh what may change – a card whose
# garden moves or pulls down a building says so, and its draft has the building moved or taken away (GBAU.state.best).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve garten_umbau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_umbau')
ck = lib.Checks('garten_umbau')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(js, s=240):
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(js):
                return True
            time.sleep(0.5)
        return False

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); localStorage.removeItem('pav-ideen-umbau')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("0")
        pg.click('#ggbib [data-regal=ideen]', timeout=120000)
        ok = warte("GGIDEEN.regal.stile >= 8 && GGIDEEN.regal.stileFertig")
        ck('the eight style cards as they stand', ok and not any(J("GGIDEEN.regal.stilUmbau")), J("GGIDEEN.regal.stilUmbau"))
        pg.click('[data-ideen-bestand="1"]', timeout=60000)
        steps(4)
        z = J("[...document.querySelectorAll('.gg-ideen-umbau-zeile')].map(e => e.querySelector('.gg-ideen-umbau-name').textContent + ':' + [...e.querySelectorAll('.gg-chip.on')].map(c => c.textContent).join('+'))")
        ck('„Bestand darf sich ändern“: a row per building of today, set as Falko said (Holzhaus, Bungalow, Carport stay)',
           len(z) == 7 and any(x.startswith('Garage:versetzen+abreißen') for x in z) and not any(('Holzhaus' in x or 'Bungalow' in x or 'Carport' in x) and ('versetzen' in x or 'abreißen' in x) for x in z), json.dumps(z, ensure_ascii=False))
        ok = warte("GGIDEEN.regal.stile >= 8 && GGIDEEN.regal.stileFertig", 600)
        U = J("GGIDEEN.regal.stilUmbau")
        mit = [i for i, u in enumerate(U) if u]
        ck('the cards are drawn again with the changes weighed – some gardens change a building and say so', ok and len(U) == 8 and len(mit) >= 1, json.dumps(U, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a_regal')
        if mit:
            i = mit[0]
            E(f"GGIDEEN.stilKarte({i})")
            steps(20)
            time.sleep(1.0)
            steps(10)
            best = J("GBAU.state.best")
            u = U[i]
            ok2 = bool(best) and all((('abgerissen' in x and any(v.get('weg') for v in best.values())) or ('versetzt' in x and any(('dx' in v or 'da' in v) and not v.get('weg') for v in best.values()))) for x in u)
            ck('its draft has the building moved or taken away', ok2, json.dumps([u, best], ensure_ascii=False))
            lib.page_shot(pg, OUT, 'b_entwurf')
        # a setting off: never again in a card
        pg.click('[data-umbau="garage:versetzen"]', timeout=60000)
        pg.click('[data-umbau="garage:abreissen"]', timeout=60000)
        ok = warte("GGIDEEN.regal.stile >= 8 && GGIDEEN.regal.stileFertig", 600)
        U2 = J("GGIDEEN.regal.stilUmbau")
        ck('what is switched off for a building is never done to it (the garage stays), and the setting is kept',
           ok and not any('Garage' in x for u in U2 for x in u) and J("JSON.parse(localStorage.getItem('pav-ideen-umbau') || 'null')")['garage'] == [], json.dumps(U2, ensure_ascii=False))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
