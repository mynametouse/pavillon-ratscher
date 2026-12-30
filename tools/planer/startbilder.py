#!/usr/bin/env python3
"""The pictures of the first page (…/planer/, src/grund/ablage/gaerten.js), taken from the planner itself in its four invented gardens:

    bash viz3/planer/bauen.sh viz3/dist/planer                          # first: the page as it is now, beside the website's textures (tools/bootstrap.sh)
    bash tools/browser_lock.sh python3 tools/planer/startbilder.py      # about three minutes without a graphics card
    … --nur hang                                                        # one of them: garten, eben, hang, l-form, schrebergarten

They go to viz3/planer/beispiele/start/ (WebP, sRGB without a profile):
    garten-tag, garten-abend     the ready evening garden on the flat plot, from the place one is led to       1600 × 760, at most 330 kB
    eben, hang, l-form, schrebergarten   each example as it is today, a few steps above the ground                    720 × 450, at most 90 kB
kaskade=an: the fine shadows a real computer has (a browser without a graphics card leaves them out by itself and shows teeth like a comb's at their edges).
Take them again when houses, plants, light or the examples have clearly changed. Checked by viz3/test/unit/planer_start_bilder.test.mjs.
"""
import argparse, base64, io, json, os, subprocess, sys, time

HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path[:0] = [os.path.join(ROOT, 'viz3', 'test'), HIER]
import bilder, lib, run
ZIEL = os.path.join(ROOT, 'viz3', 'planer', 'beispiele', 'start')
# where one stands: x, y, height above the sea of the plot's zero, heading (0 north, 90 east), tilt, angle of view
BLICK = {'eben': (-1, -22, 3, 0, -5, 58), 'hang': (1.5, -33, 6.4, 1, -8, 55), 'l-form': (18, -20, 8, 310, -14, 55), 'schrebergarten': (-3.6, -8.6, 2.2, 21, -5, 58)}


def oeffne(b, port, name, w, h, stufe):
    ctx = b.new_context(viewport={'width': w, 'height': h}); ctx.add_init_script(f"localStorage.setItem('gp-beispiel-{name}-tier', '{stufe}')")
    pg = ctx.new_page(); fehlt = []; pg.on('response', lambda r: r.status >= 400 and fehlt.append(r.url[-90:])); E = pg.evaluate
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg&novoegel&kaskade=an', wait_until='load')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=180000); pg.wait_for_timeout(1000)
    E('window.FREEZE = true'); E(bilder.HELP); E(bilder.HELP2)
    E("GAME.setView3 && GAME.setView3(false); GGSONNE.jahreszeit('sommer'); GBAU.view('3d'); NSZ.uhr(17); 0"); schritte(pg, 6); E('GPLAN.loadData().then(() => 0)'); ruhig(pg)
    return ctx, pg, fehlt


def schritte(pg, n): pg.evaluate(f'(() => {{ for (let i = 0; i < {n}; i++) GAME.step(0.05); }})()')


def ruhig(pg, sek=30):
    """everything that was set stands there, no photo is on its way, the light is that of the hour"""
    t = time.time()
    while time.time() - t < sek:
        schritte(pg, 3)
        if pg.evaluate("PBILD.fertig() && (!window.DN || !DN.active || DN.ready()) && !(window.HOCH && HOCH.S.wartet) && !(window.BILDER && BILDER.offen())"): break
        pg.wait_for_timeout(120)
    pg.evaluate('window.DN && DN.active && DN.update(true)'); schritte(pg, 3)


def foto(pg, datei, breite, grenze):
    from PIL import Image
    pg.evaluate('PBILD.gras()'); schritte(pg, 2)
    im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/png'); })()").split(',')[1]))).convert('RGB')
    if im.width != breite: im = im.resize((breite, round(im.height * breite / im.width)), Image.LANCZOS)
    for q in range(84, 40, -4):
        im.save(p := os.path.join(ZIEL, datei + '.webp'), quality=q, method=6)
        if os.path.getsize(p) <= grenze * 1024: break
    print(f'  {datei}  {im.width} × {im.height}  {os.path.getsize(p) // 1024} kB (quality {q})', flush=True)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=9373); ap.add_argument('--nur', default=''); a = ap.parse_args()
    nur = [n for n in a.nur.split(',') if n] or ['garten', *BLICK]; os.makedirs(ZIEL, exist_ok=True); server = None; alles = []
    if not run.port_open(a.port):
        server = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(a.port), os.path.join(ROOT, 'viz3', 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        while not run.port_open(a.port): time.sleep(0.2)
    try:
        for name in nur:
            with lib.browser() as b:
                if name == 'garten':
                    ctx, pg, fehlt = oeffne(b, a.port, 'eben', 1600, 760, 'hoch')
                    r = json.loads(pg.evaluate("GGFERTIG.zeige('abendgarten').then(r => JSON.stringify(r))")); p = pg.evaluate('JSON.stringify(GGFERTIG.platz(0))')
                    if not r.get('ok'): sys.exit(f'the evening garden did not come: {r}')
                    ruhig(pg); pg.evaluate(f'PBILD.fuss({p})'); schritte(pg, 12); ruhig(pg); pg.evaluate(f'PBILD.blick({p})'); foto(pg, 'garten-tag', 1600, 330)
                    pg.evaluate('GGFERTIG.abend(true); 0'); ruhig(pg); schritte(pg, 8); pg.evaluate('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); schritte(pg, 20)
                    ruhig(pg); pg.evaluate(f'PBILD.blick({p})'); foto(pg, 'garten-abend', 1600, 330)
                else:
                    ctx, pg, fehlt = oeffne(b, a.port, name, 1152, 720, 'hoch'); v = ', '.join(map(str, BLICK[name]))
                    pg.evaluate("document.querySelector('[data-v=fuss]') && 0"); pg.evaluate(f'GAME.view({v}); 0'); schritte(pg, 6); ruhig(pg); pg.evaluate(f'GAME.view({v}); 0'); foto(pg, name, 720, 90)
                alles += fehlt; ctx.close()
    finally:
        if server: server.terminate()
    for u in dict.fromkeys(alles): print('MISSING', u)
    sys.exit(1 if alles else 0)


if __name__ == '__main__': main()
