# natur-baeume: the places the pictures and the times of the garden's trees are taken from (natur_baeume_blick.py, natur_baeume_zeit.py) – no test of its own.
import time, json
import lib

TAGE = {'april': 108, 'mai': 125, 'juni': 152, 'sommer': 172, 'oktober': 290, 'herbst': 301, 'november': 311, 'winter': 15}
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
BAEUME = 'birke+kirsche+weide+pine+ash+oakA'
# the views: fuss (x, y, yaw, pitch, fov, eye) in the world's metres (x east, y north), vogel (az, el, r, target)
VIEWS = {
    'norden': ('fuss', (-3.0, 3.0, 28, 9, 62, 1.65)),  # the trees by the brook from the lawn
    'erle': ('fuss', (-1.5, -7.5, 66, 17, 62, 1.65)),  # the tall alder behind the washhouse
    'apfel': ('fuss', (-9.6, -15.0, 250, 6, 58, 1.65)),  # the old apple tree, 9 m
    'apfel_nah': ('fuss', (-14.2, -16.6, 249, 12, 62, 1.65)),  # … 4 m
    'kirsche': ('fuss', (-9.2, -20.5, 187, 11, 60, 1.65)),  # the big cherry, 14 m
    'suedwest': ('fuss', (-6.0, -10.0, 214, 5, 62, 1.65)),  # the south end with its hedges
    'hecke': ('fuss', (-15.5, -13.5, 292, 2, 60, 1.65)),  # the hedge belt, 6 m
    'bach': ('fuss', (4.5, 12.5, 18, 9, 62, 1.65)),  # the trees over the brook, near
    'gegen': ('fuss', (4.0, 8.0, 318, 10, 62, 1.65)),  # against the evening sun
    'krone': ('fuss', (8.0, 17.0, 60, 38, 62, 1.65)),  # up into a crown
    'stamm': ('fuss', (9.6, 2.2, 50, -4, 58, 1.65)),  # the alder's foot, 3 m
    'reihe': ('fuss', (0.0, 42.0, 0, 9, 74, 1.65), (0, 70, 0, BAEUME)),  # the trees of the kit beside each other, 28 m away
    'reihe_fern': ('fuss', (0.0, 42.0, 0, 5, 40, 1.65), (0, 106, 1, BAEUME)),  # … 64 m, the middle level
    'straeucher': ('fuss', (0.0, 54.0, 0, 3, 62, 1.65), (0, 64, 0, 'bushA+bushB+bushC+bushD')),  # the hedge's four, 10 m
    'vogel': ('vogel', (250, 38, 68, [0, -6, 1])),
    'vogel_tief': ('vogel', (205, 20, 58, [-4, -8, 3])),
    'vogel_nord': ('vogel', (20, 24, 52, [2, 4, 3])),
}


def schritte(pg, n=4, dt=0.05):
    for _ in range(n):
        pg.evaluate(f"GAME.step({dt})")


def garten(pg):
    """The garden mode at the garden's real place, nothing selected, no bubbles over the picture."""
    pg.evaluate("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
    pg.evaluate("KERN.scenario('gartenbau').run()")
    schritte(pg, 10)
    time.sleep(1.0)
    pg.evaluate("GAME.setView3 && GAME.setView3(false); window.GG && GG.waehle && GG.waehle(null)")
    pg.evaluate("document.querySelectorAll('#toast').forEach(e => (e.style.visibility = 'hidden'))")


def tag(pg, doy, h):
    """The date in the scenario's year (2026) and the hour: the day's sky and light are worked out anew."""
    pg.evaluate(f"DN.e0 = Math.round(Date.UTC(2026, 0, {doy}) / 864e5) - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {float(h) * 60}; if (!DN.active) GAME.setMode('auto'); DN.update(true); 0")
    schritte(pg, 6)
    time.sleep(1.5)  # (a picture the day asks for the first time – blossom, fruit, bare twigs – is loaded)
    lib.settle_light(pg)
    schritte(pg, 4)


def blick(pg, name):
    """The camera at one of the VIEWS, light and shadows settled."""
    kind, a = VIEWS[name][:2]
    E = pg.evaluate
    if kind == 'vogel':
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0")
        schritte(pg, 3)
        E(f"GAME.orbit({a[0]}, {a[1]}, {a[2]}, {json.dumps(a[3])}); 0")
    else:
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a[0]}, y: {a[1]} }}); 0")
        schritte(pg, 3)
        E("GAME.setView3 && GAME.setView3(false); 0")
        E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + {a[5]}, {a[2]}, {a[3]}, {a[4]}); 0")
    schritte(pg, 6)
    time.sleep(0.4)
    schritte(pg, 2)
    if kind == 'fuss':
        E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + {a[5]}, {a[2]}, {a[3]}, {a[4]}); 0")
    lib.settle_light(pg, 4)
    if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
        E("SCHATTEN.settle(); 0")
