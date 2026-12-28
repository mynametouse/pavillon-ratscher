# b3d.py lade <garden> [query]      opens the 3D garden (a packet in viz3/dist/planer/beispiele/<garden>.json)
# b3d.py lege <idea>                lays a card's garden
# b3d.py js '<expression>'          evaluates
# b3d.py bild <name> <view> …       view: vogel:x,y,az,el,r | fuss:x,y,yaw[,pitch] | wie (as it stands)
import sys, os, json, time, base64
from playwright.sync_api import sync_playwright
OUT = os.environ.get('AUS', '/tmp/entwurf'); PORT = 8961
t0 = time.time(); say = lambda *a: print(round(time.time() - t0, 1), 's', *a, flush=True)
STILL = "window.MODUS && MODUS.choosing && MODUS.close(); if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + (window.B3DT || 900); CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0"
GRAS = "(() => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && BWKARTE.tick && n < 40000) { BWKARTE.tick(); n++; } return n; })()"
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333'); was, arg = sys.argv[1], sys.argv[2:]
    if was == 'lade':
        for c in b.contexts[1:] if len(b.contexts) > 1 else []: c.close()
        for c in b.contexts:
            for q in c.pages: q.close()
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: say('PAGEERR', str(e)[:400])); pg.on('console', lambda m: say('CONSOLE', m.text[:300]) if m.type == 'error' else None)
        pg.add_init_script("try { localStorage.setItem('gp-beispiel-%s-tier', 'mittel'); localStorage.setItem('gp-willkommen', '1'); } catch (e) {}" % arg[0])
        pg.goto(f'http://localhost:{PORT}/planer/garten.html?beispiel={arg[0]}&gg&novoegel&kaskade=an' + (arg[1] if len(arg) > 1 else ''), wait_until='load')
        pg.wait_for_function('window.PAV_LOADED', timeout=300000); say('loaded')
        pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=60000)
        pg.wait_for_function('window.ENTEIN && ENTEIN.stand.karten.length > 6', timeout=300000, polling=500); say('cards', pg.evaluate('JSON.stringify([ENTEIN.stand.karten, ENTEIN.stand.ms])'))
        pg.evaluate(STILL)
    else:
        pg = [q for c in b.contexts for q in c.pages if 'garten.html' in q.url][0]
        pg.on('pageerror', lambda e: say('PAGEERR', str(e)[:400])); pg.on('console', lambda m: say('CONSOLE', m.text[:300]) if m.type == 'error' else None)
        if was == 'lege':
            say(pg.evaluate("async id => JSON.stringify(await ENTEIN.zeige(id)).slice(0, 200)", arg[0]))
            pg.wait_for_function("!GGIDEEN.laeuft && !(window.GB3D && GB3D.steigt())", timeout=240000, polling=500); pg.wait_for_timeout(2500)
            say(pg.evaluate("JSON.stringify([GBAU.state.items.length, GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text).slice(0, 12), GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text).slice(0, 12)])"))
            say('grass', pg.evaluate(GRAS))
        elif was == 'js': say(pg.evaluate(arg[0]))
        elif was == 'bild':
            pg.evaluate(STILL)
            for i, v in enumerate(arg[1:]):
                art, _, w = v.partition(':'); w = [float(q) for q in w.split(',')] if w else []
                if art == 'vogel': pg.evaluate("([x, y, az, el, r]) => { GG.ansicht('vogel', { sofort: true }); const P = GAME.P; Object.assign(P, { mode: 'orbit', az, el, r }); P.tgt = [x, y, KERN.ground(x, y) || 0]; GAME.render(); }", w)
                if art == 'fuss': pg.evaluate("([x, y, yaw, pitch]) => { GBAU.on && 0; GAME.view(x, y, (KERN.ground(x, y) || 0) + 1.62, yaw, pitch ?? -4); }", w)
                if i == 0 or art == 'fuss': pg.wait_for_timeout(600)
                d = pg.evaluate("() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.88); }")
                n = f'{OUT}/{arg[0]}-{i + 1}.jpg'; open(n, 'wb').write(base64.b64decode(d.split(',')[1])); say(n)
