# echt-bauen on a phone (iPhone 13: 390 × 844 upright, 844 × 390 lying, touch): the winter garden is built – the step card, the bar and the
# people are in the picture together, everything one taps is inside the window and big enough, nothing covers the bar; then „Selbst bauen“
# on foot: the card, the marker, the stick and the button. Pictures in out/garten_echt_handy/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9172 --serve garten_echt_handy
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_echt_handy')
ck = lib.Checks('garten_echt_handy')
IPHONE = dict(is_mobile=True, has_touch=True, device_scale_factor=2,
              user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')
# the buttons in the panels of the show: outside the window, too small to tap, or covered by something else
TASTEN = """(() => { const W = innerWidth, H = innerHeight, L = [...document.querySelectorAll('#ggschau button, #ggmit button')]
  .filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
  const R = L.map(b => { const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, o = document.elementFromPoint(x, y);
    return { t: (b.getAttribute('aria-label') || b.title || b.textContent || '').trim().slice(0, 24), ph: b.dataset.ph !== undefined, b: Math.round(r.width), h: Math.round(r.height), x: Math.round(x), y: Math.round(y),
      raus: r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1, zu: !(o && (b === o || b.contains(o))) }; });
  return { n: R.length, raus: R.filter(r => r.raus), zu: R.filter(r => !r.raus && r.zu), klein: R.filter(r => r.h < 30 || r.b < (r.ph ? 12 : 30)), quer: document.documentElement.scrollWidth > W + 2 }; })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 390, 844, errs, tier='schnell', **IPHONE)
    lib.boot(pg, port, '')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def shot(name):
        steps(2)
        E("new Promise(r => requestAnimationFrame(() => r()))")
        lib.page_shot(pg, OUT, name)

    def tasten(wo):
        t = J(TASTEN)
        ck(f'{wo}: every button inside the window, free and big enough to tap', t['n'] >= 3 and not t['raus'] and not t['zu'] and not t['klein'] and not t['quer'], json.dumps(t, ensure_ascii=False)[:700])

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("void KERN.scenario('wintergarten').run()")
        da = lib.until(pg, "window.GGSCHAU && GGSCHAU.an && GGSCHAU.B && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 200)
        ck('the winter garden is being built on the phone', da)
        for name, w, h in (('hoch', 390, 844), ('quer', 844, 390)):
            pg.set_viewport_size({'width': w, 'height': h})
            steps(4)
            for i in (6, 18, 30):
                E(f"(() => {{ const B = GGSCHAU.B; B.zu({i}); B.spiel(true); B.springe(); }})()")
                for _ in range(40):
                    E("GAME.step(0.1)")
                E("GGSCHAU.B.springe()")
                shot(f'{name}_{i + 1:02d}')
            tasten(name)
        pg.set_viewport_size({'width': 390, 'height': 844})
        E("GGSCHAU.B.zu(10)")
        E("GGSCHAU.wechsle('selbst')")
        steps(6)
        # (the own figure is the game's, the other three are the stage's)
        lib.until(pg, "GGSCHAU.B.LEUTE.filter(q => q.fig && q.fig.da()).length >= 3", 60)
        steps(20)
        m = J("({ an: GGSCHAU.an, art: GGSCHAU.S.art, mode: GAME.P.mode, act: KERN.acts().some(a => a.id === 'mit:tun') })")
        ck('„Selbst bauen“ on the phone: on foot, with something to do', m['an'] and m['art'] == 'selbst' and m['mode'] == 'walk' and m['act'], json.dumps(m))
        shot('selbst_hoch')
        tasten('selbst bauen')
        pg.set_viewport_size({'width': 844, 'height': 390})
        steps(6)
        shot('selbst_quer')
        E("GGSCHAU.ende()")
        steps(4)
        pg.set_viewport_size({'width': 390, 'height': 844})
        steps(4)
        # back in the phone's own window: the building chosen there offers the three ways
        E("(() => { const it = GBAU.state.items.find(q => q.typ === 'anbau-wintergarten'); GBAU.select(it.id); })()")
        steps(4)
        shot('danach')
        kn = J("[...document.querySelectorAll('#gbau [data-schau]')].filter(b => b.offsetParent).map(b => b.textContent.trim())")
        ck('the phone’s window offers „Zuschauen“, „Selbst bauen“ and „Bauheft“', len(kn) == 3 and kn[0] == 'Zuschauen' and kn[2] == 'Bauheft', json.dumps(kn, ensure_ascii=False))
        E("document.querySelector('#gbau [data-schau=\"zu\"]').click()")
        ck('… and it starts from there', lib.until(pg, "GGSCHAU.an && GGSCHAU.S.art === 'zuschauen'", 60))
        steps(20)
        shot('von_dort')
        E("GGSCHAU.ende()")
        steps(4)
        E("localStorage.removeItem('pav-gbau-v1')")
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:600])
        try:
            shot('fehler')
        except Exception:
            pass
    ck.errors(errs)
ck.done()
