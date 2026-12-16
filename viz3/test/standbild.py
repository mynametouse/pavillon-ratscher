# standbild (16.12.2026): the still picture as an average of frames shifted by a fraction of a pixel (render/standbild.js, STANDBILD).
# Falko picked „Standbild wie ein Foto“: when the camera stands, the picture turns smooth – edges, leaves, fences – and stays as it was
# while anything moves. The tests' browser has no graphics card, so the page is asked with ?standbild=an (off there by default) and the
# samples are drawn by hand (the frame loop stands under FREEZE): sample 0 is the normal still frame, each further one adds to the average.
# Checks: on and ready; sample 0 is the still frame as before; the samples add no shader program; the camera's shift is taken back after
# every sample; the average is the same picture, only calmer at its edges (less energy between neighbouring pixels); a movement
# (halt) or a change starts anew; only an animation (the water's ripples) adds to the average in the model view and starts anew on foot;
# switched off, the loop draws as before; no page errors. Pictures in out/standbild/ (one frame, the average, a crop of each).
import sys, os, time, json, base64, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('standbild')
ck = lib.Checks('standbild')
W, H = 960, 560

def img(url):
    from PIL import Image
    return Image.open(io.BytesIO(base64.b64decode(url.split(',', 1)[1]))).convert('RGB')

def rauh(im):
    """the energy between neighbouring pixels: mean of |p − mean of its 4 neighbours| over the picture (0–255)"""
    import numpy as np
    a = np.asarray(im, dtype=np.float32).mean(axis=2)
    n = (a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]) / 4.0
    return float(np.abs(a[1:-1, 1:-1] - n).mean())

def diff(a, b):
    import numpy as np
    return float(np.abs(np.asarray(a, dtype=np.float32) - np.asarray(b, dtype=np.float32)).mean())

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    lib.boot(pg, port, '?gg&standbild=an&wetter=klar')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    CANVAS = "document.querySelector('#stage canvas')"

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        st = J("window.STANDBILD ? STANDBILD.state() : null")
        ck('STANDBILD is there and on (?standbild=an without a graphics card)', st is not None and st['an'], json.dumps(st))
        E("GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 40, [2, -5, 1])")
        steps(10)
        time.sleep(0.5)
        steps(4)
        # the normal still frame, as the loop drew it so far
        a0 = img(E(f"(() => {{ GAME.shot(); return {CANVAS}.toDataURL('image/png'); }})()"))
        p0 = E("GAME.R.info.programs.length")
        # sample 0: the same frame through the average
        s0 = img(E(f"(() => {{ const ok = STANDBILD.still(performance.now(), false); return ok ? {CANVAS}.toDataURL('image/png') : ''; }})()") or 'x,')
        d0 = diff(a0, s0)
        ck('sample 0 is the still frame as before (no shift, mean difference under 1 of 255)', d0 < 1.0, f'{d0:.3f}')
        # the further samples, as the loop would draw them while nothing moves
        E("STANDBILD.S.n = 10; STANDBILD.S.warten = 0; 0")
        ks, views, url = [], [], ''
        for i in range(9):
            # (the canvas is read in the same task as the last sample: it keeps no picture beyond that)
            r = J("(() => { const ok = STANDBILD.weiter(performance.now() + 1000); const v = GAME.cam.view;"
                  f" return {{ ok, k: STANDBILD.S.k, view: !!(v && v.enabled), url: {'%s.toDataURL(\'image/png\')' % CANVAS if i == 8 else "''"} }}; }})()")
            ks.append(r['k'])
            views.append(r['view'])
            url = r['url'] or url
        avg = img(url)
        st = J("STANDBILD.state()")
        ck('the still view gets its samples one by one and then stops (k 2 … 10)', ks == list(range(2, 11)), f'{ks} {json.dumps(st)}')
        more = J("STANDBILD.weiter(performance.now() + 1000)")
        ck('no sample after its count', more is False, str(more))
        ck("the camera's shift is taken back after every sample", not any(views), str(views))
        p1 = E("GAME.R.info.programs.length")
        ck('the samples add no shader program', p1 == p0, f'{p0} → {p1}')
        r0, r1, dd = rauh(a0), rauh(avg), diff(a0, avg)
        ck('the average is the same picture (mean difference under 3 of 255)', dd < 3.0, f'{dd:.3f}')
        ck('… only calmer at its edges (energy between neighbouring pixels at least 4 % lower)', r1 < r0 * 0.96, f'{r0:.3f} → {r1:.3f}')
        print('ms per sample', st['ms'], flush=True)
        a0.save(os.path.join(OUT, 'ein_bild.png'))
        avg.save(os.path.join(OUT, 'mittel_aus_10.png'))
        box = (W // 2 - 160, H // 2 - 100, W // 2 + 160, H // 2 + 100)
        a0.crop(box).resize((640, 400)).save(os.path.join(OUT, 'ein_bild_ausschnitt.png'))
        avg.crop(box).resize((640, 400)).save(os.path.join(OUT, 'mittel_aus_10_ausschnitt.png'))
        # a movement starts anew; only an animation adds to the average in the model view, on foot it starts anew
        r = J("(() => { STANDBILD.halt(); const k0 = STANDBILD.S.k; STANDBILD.still(performance.now(), false); const k1 = STANDBILD.S.k;"
              " STANDBILD.still(performance.now(), true); const k2 = STANDBILD.S.k; STANDBILD.still(performance.now(), false); const k3 = STANDBILD.S.k;"
              " return [k0, k1, k2, k3]; })()")
        ck('a movement (halt) and a change start anew, an animation adds a sample (model view)', r == [0, 1, 2, 1], str(r))
        r = J("(() => { const m = GAME.P.mode; GAME.P.mode = 'walk'; try { STANDBILD.still(performance.now(), false); STANDBILD.still(performance.now(), true); return STANDBILD.S.k; } finally { GAME.P.mode = m; } })()")
        ck('on foot an animation starts anew (no trail behind a figure)', r == 1, str(r))
        # the time journey's split view and a shifted camera of someone else: the loop draws as before
        r = J("(() => { GAME.cam.setViewOffset(100, 100, 1, 1, 100, 100); try { return STANDBILD.still(performance.now(), false); } finally { GAME.cam.clearViewOffset(); } })()")
        ck("a camera shifted by someone else: no sample (the loop draws as before)", r is False, str(r))
        r = J("(() => { STANDBILD.schalte(false); const a = STANDBILD.still(performance.now(), false), b = STANDBILD.weiter(performance.now() + 1000); STANDBILD.schalte(true); return [a, b]; })()")
        ck('switched off: no sample, the loop draws as before', r == [False, False], str(r))
        ck('no error inside', not J("STANDBILD.state().fehler"), J("STANDBILD.state().fehler"))
    except Exception as e:
        ck('test ran through', False, repr(e)[:300])
    ck.errors(errs)
ck.done()
