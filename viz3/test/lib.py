"""Shared helpers for the browser tests (Playwright + Chromium/SwiftShader, see docs/WORKFLOW.md).

    import lib; out = lib.out('v16a')                 # <repo>/out/v16a, created
    with lib.browser() as b: pg = lib.page(b, 1000, 600); lib.boot(pg, port)
    lib.shot(pg, out, 'name')                          # renders one full frame (GAME.shot) → out/name.jpg
Port: first CLI argument of every test (test server: bash tools/csp/start8951.sh → 8951).
"""
import os, sys, time, json, base64, contextlib
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
# tools/ci/lavapipe.sh: Mesa's lavapipe draws in place of SwiftShader (31.12.2026: a picture of the product film took ten times as long on GitHub's machines as here, where lavapipe draws)
if os.environ.get('PAV_LAVAPIPE') == '1': ARGS = ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--disable-gpu-compositing', '--disable-gpu-rasterization', '--disable-accelerated-2d-canvas', '--disable-gpu-watchdog', '--autoplay-policy=no-user-gesture-required']

def stand(sha):
    """a commit to compare with is in this repository afterwards. Only what is not here already is fetched: fetched with a depth, a commit counts as the beginning of history in
    the whole repository from then on (.git/shallow), and nothing that follows it can be pushed any more (28.12.2026)"""
    import subprocess
    if subprocess.run(['git', '-C', ROOT, 'cat-file', '-e', sha + '^{tree}'], capture_output=True).returncode:
        subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth', '1', 'origin', sha], check=False)


def out(name):
    d = os.path.join(ROOT, 'out', name); os.makedirs(d, exist_ok=True); return d

def parts(known):
    """The parts of a test somebody asked for (a line of a list of tests: planer_karte_3d:ohne,haus), without a wish all of them. A part nobody knows
    ends the test: 28.12.2026 four parts of planer_karte_3d had passed on GitHub in no time, because two names with a comma between them were none."""
    asked = [a for s in sys.argv[2:] for a in s.split(',') if a]
    if wrong := [a for a in asked if a not in known]: sys.exit(f'FAIL no such part: {", ".join(wrong)} – there are {", ".join(known)}')
    return asked or known

def _brems(b, rate):
    """LANGSAM=4 python3 viz3/test/run.py … slows the processor of every page down that many times. What a test leaves to chance (a fixed wait, a click on
    something that is only being drawn) then fails here and not half an hour later on GitHub's machines."""
    def mit(neu):
        def f(*a, **kw):
            pg = neu(*a, **kw); pg.context.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': rate}); return pg
        return f
    def kontext(*a, **kw):
        c = raum(*a, **kw); c.new_page = mit(c.new_page); return c
    raum, b.new_page = b.new_context, mit(b.new_page); b.new_context = kontext

def _geduld(b, mal=3, hoechstens=180000):
    """GitHub's machines draw without a graphics card, and now and then one of them is given half the speed of the others: a change of view that takes 8 s takes 40 there. Three
    runs of the general planner in a row (30.12.2026) were red in five different places, each time a wait of 20 to 60 s that would have ended well a little later. So whoever waits
    for something there waits three times as long. Short waits (up to 4 s) stay: they are for what is expected not to come."""
    from playwright.sync_api import Page
    def mit(alt):
        def f(self, *a, **kw):
            t = kw.get('timeout')
            if isinstance(t, (int, float)) and 4000 < t < hoechstens: kw['timeout'] = min(t * mal, hoechstens)
            return alt(self, *a, **kw)
        f.geduldig = True; return f
    for n in ('wait_for_function', 'wait_for_selector', 'wait_for_url'):
        if not getattr(getattr(Page, n), 'geduldig', False): setattr(Page, n, mit(getattr(Page, n)))
    # (and once in a few hundred pictures Chrome there says „Unable to capture screenshot“ after a fifth of a second, 1.1.2027; asked again it takes it.
    # A page that is loaded anew while its first address is still on the way says „Not attached to an active page“, the same)
    def nochmal(alt, sagt):
        def f(self, *a, **kw):
            for i in range(3):
                try: return alt(self, *a, **kw)
                except Exception as e:
                    if i == 2 or sagt not in str(e): raise
                    self.wait_for_timeout(500)
        f.geduldig = True; return f
    for n, sagt in (('screenshot', 'Unable to capture screenshot'), ('reload', 'Not attached to an active page')):
        if not getattr(getattr(Page, n), 'geduldig', False): setattr(Page, n, nochmal(getattr(Page, n), sagt))
    raum = b.new_context
    def kontext(*a, **kw): c = raum(*a, **kw); c.set_default_timeout(30000 * mal); return c
    b.new_context = kontext

def _starte(p, welcher):
    """BROWSER=firefox or webkit (Safari's engine) python3 viz3/test/run.py …: the same test in another browser (31.12.2026: people who try the planner bring their own).
    Firefox knows no phone (is_mobile), and it draws in 3D without a graphics card only when it is told to."""
    if welcher == 'webkit': return p.webkit.launch()
    if welcher != 'firefox': return p.chromium.launch(args=ARGS)
    b = p.firefox.launch(headless=os.environ.get('SICHTBAR') != '1', firefox_user_prefs={'webgl.force-enabled': True, 'webgl.disable-fail-if-major-performance-caveat': True, 'media.autoplay.default': 0})
    raum = b.new_context
    b.new_context = lambda *a, **kw: raum(*a, **{k: v for k, v in kw.items() if k != 'is_mobile'})
    return b

def zuhause(b, **kw):
    """A window whose stores outlive the page, as in a browser at home: the borrowed ones the tests draw in forget them in Safari's engine the moment a page is left, only a browser with a
    folder of its own keeps them there (measured on 1.1.2027)."""
    if b.browser_type.name != 'webkit': return b.new_context(**kw)
    import tempfile
    return b.browser_type.launch_persistent_context(tempfile.mkdtemp(), **kw)

@contextlib.contextmanager
def browser():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = _starte(p, os.environ.get('BROWSER', 'chromium'))
        if os.environ.get('LANGSAM'): _brems(b, float(os.environ['LANGSAM']))
        if os.environ.get('GITHUB_ACTIONS'): _geduld(b)
        try: yield b
        finally: b.close()

def preset(pg, tier='schnell'):
    """Skip the GPU benchmark at load (several minutes in SwiftShader): the render tier is preset like a choice by hand.
    'schnell' for logic tests, 'hoch' for pictures. Load time then ~2 min, with ?nogeo=1 (no real surroundings) ~1 min."""
    pg.add_init_script("try { localStorage.setItem('pav-tier', '" + tier + "'); } catch (e) {}")

def page(b, w=1000, h=640, errs=None, tier='schnell', **kw):
    pg = b.new_page(viewport={'width': w, 'height': h}, **kw)
    if tier: preset(pg, tier)
    if errs is not None:
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    return pg

def boot(pg, port, query='', freeze=True, figures=False):
    """Load the page and wait until the model is ready (SwiftShader: several minutes). freeze: stop the frame loop (tests step with GAME.step)."""
    t0 = time.time(); pg.goto(f'http://localhost:{port}/index.html{query}', timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
    if figures: pg.wait_for_function("!window.AVATAR || AVATAR.ready || AVATAR.failed", timeout=900000, polling=1000)
    time.sleep(3)
    if freeze: pg.evaluate("window.FREEZE = true")
    print('loaded', round(time.time() - t0), 's', flush=True)

def heute(query=''):
    """The garden as it is today – the old garage on its slab, no pavilion –, where a visitor starts, too: this is where the garden tests begin (v26-haerte).
    On the test server the page itself would show the finished pavilion (boot/boot.js), and some sixty tests looked at a garden nobody plans in.
    A test that needs another construction phase says so in its query (bauphase=fertig) or sets it itself (GAME.setPhase)."""
    return query if 'bauphase=' in query else query + ('&' if '?' in query else '?') + 'bauphase=0'

def garten(pg, port, query='', **kw):
    """The start of every garden test: boot() in the garden of today."""
    return boot(pg, port, heute(query), **kw)

def erst_klick(pg, p):
    """what is to be dragged is chosen first (V78: dragging over anything else turns the view, in the bird's view and on foot): a click on it, unless it is the chosen one already"""
    pg.mouse.move(p[0], p[1])
    if pg.evaluate("(() => { const g = window.GGGRIFF; if (!g || GAME.P.mode === 'top' || g.armiert()) return false; if (GAME.P.mode === 'walk') return !g.gewaehlt(); const c = g.greife().cands[0], s = g.gewaehlt(); return !!(c && !(s && s.art === c.art && String(s.id) === String(c.id))); })()"): pg.mouse.click(p[0], p[1])


def shot(pg, d, name, q=0.88):
    data = pg.evaluate(f"(() => {{ GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', {q}); }})()")
    open(os.path.join(d, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1])); print('shot', name, flush=True)

_missed = []

def page_shot(pg, d, name, timeout=40000):
    """The whole page with its UI as <d>/<name>.png – a picture for the eye, optional by design: on machines without a graphics card
    (GitHub Actions) a page screenshot is sometimes held back for longer than any sensible time-out. Then a note is printed and, after
    two misses, further pictures are skipped (so a test never fails or runs out of time over its pictures). Returns True when written."""
    if len(_missed) >= 2: return False
    try:
        pg.evaluate("GAME.shot()")
        pg.screenshot(path=os.path.join(d, name + '.png'), timeout=timeout); print('shot', name, flush=True); return True
    except Exception as e:
        _missed.append(name); print('note no picture', name, repr(e)[:120], flush=True); return False

def werkzeug(pg, wid, timeout=60000):
    """„Garten planen“ (natur-ordnung, 23.12.2026): a tool or window of a module switched with real clicks, as a user does it – what is on has a chip under the
    picture (#ggwerk), everything else stands in the window „Werkzeuge“ of the bar."""
    sel = lambda wo: f'{wo} [data-w="{wid}"], {wo} [data-knopf="{wid}"]'
    if pg.evaluate("s => (e => !!e && e.getClientRects().length > 0)(document.querySelector(s))", sel('#ggwerk')):
        pg.click(sel('#ggwerk'), timeout=timeout)
        return True
    if pg.evaluate("GG.fenster !== 'werkzeuge'"): pg.click('#ggtop [data-gg=werkzeuge]', timeout=timeout)
    pg.click(sel('#ggpop'), timeout=timeout)
    return True

def regal(pg, fach, gruppe=None, timeout=60000):
    """… one of the seven shelves by a real click on its sign, and one of its groups by a click on its tile (a long shelf shows its groups first)."""
    # (natur-menue: on foot, in a narrow window and beside two other windows the library waits folded behind its button)
    if pg.evaluate("!!document.querySelector('#ggbib.zu')"): pg.click('#ggbib [data-bib=auf]', timeout=timeout)
    pg.click(f'#ggbib .gg-regale [data-fach={fach}]', timeout=timeout)
    if gruppe:
        # (v26-menue: fewer groups; a name of before leads to the one its things stand in now)
        gruppe = pg.evaluate("a => (window.GGORD && GGORD.gruppe ? GGORD.gruppe(a[0], a[1]) : a[1])", [fach, gruppe])
        h = f'#ggbib h5[data-gruppe="{gruppe}"]'
        pg.wait_for_selector(h, timeout=timeout, state='attached')
        # (another group stands open there from last time: a second click on the sign leads back to all of them)
        if not pg.evaluate("s => document.querySelector(s).getClientRects().length", h): pg.click(f'#ggbib .gg-regale [data-fach={fach}]', timeout=timeout)
        pg.wait_for_selector(h, timeout=timeout)
        if pg.evaluate("s => document.querySelector(s).classList.contains('zu')", h): pg.click(h, timeout=timeout)

def karte(pg, name):
    """… the card of one variant by its own name – „Kiesweg“, „Lattenzaun“ – (v26-menue: the shelves have one card per kind; the search shows a kind's card as
    exactly the variant asked for). → its place among '#ggbib .gg-card', -1 when there is none. The word stays in the search: karte(pg, '') empties it."""
    pg.evaluate("n => { if (document.querySelector('#ggbib.zu')) document.querySelector('#ggbib [data-bib=auf]').click(); GG.bibliothek.suche(n); }", name)
    pg.evaluate("new Promise(r => requestAnimationFrame(() => r()))")
    return pg.evaluate("n => (n ? [...document.querySelectorAll('#ggbib .gg-card')].findIndex(c => c.querySelector('b').textContent === n) : -1)", name)

def art(pg, familie, name, timeout=60000):
    """… a variant with two real clicks: „13 Arten“ on the kind's card (its group is open), then its picture in the strip."""
    pg.click(f'#ggbib .gg-grid:not([hidden]) .gg-card:has(b:text-is("{familie}")) [data-arten]', timeout=timeout)
    # (under the picture stands only what makes it different; its full name is the label)
    pg.click(f'#ggbib .gg-arten .gg-art[aria-label="{name}"]', timeout=timeout)

def settle_light(pg, tries=80):
    """After changing the clock or the light mode: wait until the day/night textures (sky, image light, baked GI mix) are there."""
    for i in range(tries):
        pg.evaluate("GAME.step(0.05)")
        if pg.evaluate("!window.DN || !DN.active || DN.ready()"): break
        time.sleep(0.3)
    pg.evaluate("window.DN && DN.active && DN.update(true); GAME.step(0.05)")

def until(pg, cond, sec=90, dt=0.05):
    """Steps the frozen page until the condition (JS) holds. Never await KERN.until or a scenario's run() in a test: with the frame loop
    stopped nobody calls KERN.update, and the page waits for ever."""
    t0 = time.time()
    while time.time() - t0 < sec:
        pg.evaluate(f"GAME.step({dt})")
        if pg.evaluate(f"!!({cond})"): return True
        time.sleep(0.1)
    print('note not reached in', sec, 's:', cond[:140], flush=True)
    return False

# the same count without the app's GLCHECK (older builds, e.g. the published one)
GLCOUNT = """(R, lim) => { const gl = R.getContext(), ST = new Set([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY_SHADOW]);
  const out = { limit: lim, programs: 0, maxFrag: 0, maxVert: 0, bad: [], broken: [] };
  for (const p of R.info.programs || []) { const prog = p.program; if (!prog) continue; out.programs++; if (p.diagnostics && p.diagnostics.runnable === false) out.broken.push(p.name);
    const fs = (gl.getShaderSource(p.fragmentShader) || '').replace(/\\/\\/.*$/gm, ''), vs = (gl.getShaderSource(p.vertexShader) || '').replace(/\\/\\/.*$/gm, ''); let f = 0, v = 0; const names = [];
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(prog, i); if (!u || !ST.has(u.type)) continue; const b = u.name.replace(/\\[.*$/, ''), re = new RegExp('\\\\b' + b + '\\\\b');
      const inF = re.test(fs), inV = re.test(vs); if (inF || !inV) f += u.size; if (inV) v += u.size; names.push(b); }
    out.maxFrag = Math.max(out.maxFrag, f); out.maxVert = Math.max(out.maxVert, v); if (f > lim || v > lim) out.bad.push({ name: p.name, frag: f, vert: v, samplers: names }); }
  return out; }"""

def check_gl(pg, limit=16):
    """V16b1: every compiled shader program within the textures a GPU must allow (WebGL 2 minimum: 16 per shader stage; many laptops,
    Macs and phones have no more – SwiftShader here allows 32, so too many would go unnoticed), and none broken. Returns (ok, report)."""
    import json as _j
    r = _j.loads(pg.evaluate(f"JSON.stringify(window.GLCHECK ? GLCHECK.run({limit}) : ({GLCOUNT})(GAME.R, {limit}))"))
    ok = not r['bad'] and not r['broken'] and r['maxFrag'] <= limit and r['maxVert'] <= limit
    return ok, r

class Checks:
    """Named checks with one result line and an exit code – what viz3/test/run.py and the CI read (plan: claude/pavillon-umbau.md, phase 0).
        ck = lib.Checks('smoke')
        ck('werkstatt actions', n > 0, f'{n} actions')      # prints 'OK   …' or 'FAIL …', returns the condition
        ck.errors(errs)                                       # uncaught page errors fail (errs from lib.page(errs=[]))
        ck.done()                                             # 'RESULT smoke: 5/5 ok in 74 s', exit code 1 if anything failed
    """
    def __init__(self, name):
        self.name, self.ok, self.fail, self.t0 = name, [], [], time.time()

    def __call__(self, what, cond, info=''):
        (self.ok if cond else self.fail).append(what)
        print(('OK   ' if cond else 'FAIL ') + what, info, flush=True)
        return bool(cond)

    def errors(self, errs, ignore=('Texture marked for update',)):
        """Uncaught exceptions on the page fail; console errors are only listed (some come from the browser itself)."""
        bad = [e for e in errs if e.startswith('PAGEERR') and not any(i in e for i in ignore)]
        con = [e for e in errs if e.startswith('CONSOLE') and not any(i in e for i in ignore)]
        for e in con[:5]: print('note', e[:300], flush=True)
        return self('no uncaught page errors', not bad, ' | '.join(e[:200] for e in bad[:3]))

    def done(self):
        n = len(self.ok) + len(self.fail)
        tail = (' – FAIL: ' + ', '.join(self.fail[:6])) if self.fail else ''
        print(f'RESULT {self.name}: {len(self.ok)}/{n} ok in {round(time.time() - self.t0)} s{tail}', flush=True)
        sys.exit(1 if self.fail or not n else 0)


# feat/ruckler: the shader programs now ([name, key] each, without those of things that arrive on their own) and, between two such lists, the new ones
# with what is different in the key of the nearest one that was there before (three: getProgramCacheKey) – a test that counts says which one came late
def progs_liste(pg):
    # (one without a name says what it is by what it is told: its uniforms)
    return json.loads(pg.evaluate("JSON.stringify(GAME.R.info.programs.filter(p => !p.pavAnkunft).map(p => [p.name || '(' + Object.keys(p.getUniforms().map).slice(0, 9).join(' ') + ')', String(p.cacheKey)]))"))


def progs_neu(vorher, nachher):
    alt, out = {k for _, k in vorher}, []
    for n, k in nachher:
        if k in alt: continue
        ks, best = k.split(','), None
        for n0, k0 in vorher:
            k0s = k0.split(',')
            if len(k0s) != len(ks): continue
            d = [f'{i}:{a[:60]}|{b[:60]}' for i, (a, b) in enumerate(zip(k0s, ks)) if a != b]
            if best is None or len(d) < len(best[1]): best = (n0, d)
        out.append(f"{n or '?'} (next to {best[0] or '?'}: {' '.join(best[1][:6])})" if best else f"{n or '?'} {k[:160]}")
    return out
