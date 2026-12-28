#!/usr/bin/env python3
"""Does the published page open on Windows? (docs/planer/grafik.md)   python live.py <address> …      Chrome with Direct3D, without a graphics card; the page takes the machine for one with an Intel
card, so it makes the programs a real computer gets. Prints what became of every garden and a small picture (data:image/jpeg;base64,…) for the eye."""
import base64, os, sys, time, urllib.request
from playwright.sync_api import sync_playwright

INTEL = """(() => { const P = WebGL2RenderingContext.prototype, g0 = P.getParameter, l0 = P.linkProgram; window.nProg = 0; window.VERLOREN = 0;
  P.getParameter = function (p) { return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)' : g0.call(this, p); };
  P.linkProgram = function (p) { window.nProg++; return l0.call(this, p); }; addEventListener('webglcontextlost', () => window.VERLOREN++, true); })();"""
schlecht = 0
# a state that has just been published reaches the visitors a few minutes later: PROGRAMM is the name of its program, garten-<hash>.js
if os.environ.get('PROGRAMM'):
    t0 = time.time(); seite = sys.argv[1].split('?')[0]
    while time.time() - t0 < 600:
        try: da = os.environ['PROGRAMM'] in urllib.request.urlopen(f'{seite}?{time.time():.0f}', timeout=20).read().decode()
        except Exception: da = False
        if da: break
        time.sleep(10)
    print(os.environ['PROGRAMM'], 'is there after' if da else 'is NOT there after', round(time.time() - t0), 's', flush=True); schlecht += not da
with sync_playwright() as p:
    for url in sys.argv[1:]:
        b = p.chromium.launch(channel='chrome', headless=True, ignore_default_args=['--disable-gpu'], args=['--use-angle=d3d11-warp', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'])
        pg = b.new_page(viewport={'width': 1280, 'height': 720}); pg.add_init_script(INTEL); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:160])); t0 = time.time(); s = {}
        pg.goto(url, wait_until='domcontentloaded', timeout=90000); print(b.version, url[-70:], flush=True)
        while time.time() - t0 < 420:
            time.sleep(5)
            try: s = pg.evaluate("({ da: !!window.PAV_LOADED, detail: !!(window.DETAIL && DETAIL.ready), n: window.nProg, einfach: !!(window.OHNE3D && OHNE3D.einfach), weg: window.VERLOREN, l: (document.getElementById('loading') || {}).textContent, gl: window.GAME ? (GAME.R.getContext().isContextLost() ? 'lost' : 'there') : '-', offen: window.BILDER ? BILDER.offen() : -1 })")
            except Exception as e: s = {'fehler': str(e)[:160]}
            if s.get('weg') or (s.get('da') and s.get('detail')): break
        gut = bool(s.get('da') and not s.get('weg') and s.get('gl') == 'there'); schlecht += not gut
        print('OK  ' if gut else 'BAD ', round(time.time() - t0), 's', s, err[:3], flush=True)
        try: pg.wait_for_timeout(6000); print('BILD data:image/jpeg;base64,' + base64.b64encode(pg.screenshot(type='jpeg', quality=45, scale='css', timeout=90000)).decode(), flush=True)
        except Exception as e: print('no picture:', str(e)[:160])
        b.close()
sys.exit(1 if schlecht else 0)
