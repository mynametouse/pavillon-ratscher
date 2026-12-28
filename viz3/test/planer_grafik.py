# planer/grafik: what the graphics card gets, and what happens when it gives up (docs/planer/grafik.md)
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_grafik        one part only: planer_grafik:programme
import sys, os
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, glsl
port = int(sys.argv[1]); TEILE = [t for a in sys.argv[2:] for t in a.split(',')] or ['programme', 'notfall', 'sperre']; ck = lib.Checks('planer_grafik'); errs = []
ORT = f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'

def programme(b):
    """no surface works through lines that can do nothing here, and none is so large that a driver gives up (28.12.2026: a new laptop's did, over the ground)"""
    pg = lib.page(b, 900, 560, errs); pg.add_init_script(glsl.LAUSCHER); pg.goto(ORT); pg.wait_for_function('window.PAV_LOADED', timeout=120000); pg.wait_for_function('DETAIL.ready', timeout=120000)
    L = pg.evaluate('GLSL.map(p => p.f)'); G = sorted(((glsl.groesse(f), i) for i, f in enumerate(L)), reverse=True); boden = [f for f in L if 'vec4 gPaint' in f]
    ck('there is one program for the ground', len(set(boden)) == 1, str(len(boden)))
    ck('no program reads light baked for a house that does not stand here', not [f for f in L if 'uGIA' in f or 'uSVOn' in f], str(sum('uGIA' in f for f in L)))
    ck('no lamp is dimmed round the pavilion of the other garden', not [f for f in L if 'svLeakF' in f], str(sum('svLeakF' in f for f in L)))
    haupt = glsl.funktionen(boden[0])[0]['main'][0][1] if boden else ''
    ck('the grain of the land is reckoned once for a place', haupt.count('landKorn(') == 1 and 'landDetail(' not in haupt, str([haupt.count('landKorn('), haupt.count('landDetail(')]))
    f = sorted(((n, w) for t in L if glsl.groesse(t) > 9000 for w, n in glsl.frueh(t).items() if n > 2 and w != 'textureCubeUV'), reverse=True)   # (three's own, called three times, holds)
    ck('no large program calls a function that leaves early more than twice (on Windows the compiler runs out of its stack)', not f, str(f[:4]))
    ck('the largest program stays below 27000 characters', G[0][0] <= 27000, str([g for g, _ in G[:5]])); pg.context.close()

# the graphics gives up while the garden is loading, as often as sessionStorage says (as a driver that breaks down over a program does: the picture is gone, the next page may have one again)
STURZ = """(() => { const g = HTMLCanvasElement.prototype.getContext, L = WebGL2RenderingContext.prototype.linkProgram; let n = 0; window.nachher = null;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /^webgl/.test(t) && sessionStorage.gesperrt ? null : g.call(this, t, ...a); };
  WebGL2RenderingContext.prototype.linkProgram = function (p) { if (window.nachher !== null) window.nachher++; const r = L.call(this, p);
    if (this.canvas.isConnected && ++n === 12 && +sessionStorage.sturz > 0) { sessionStorage.sturz--; const e = this.getExtension('WEBGL_lose_context'); e.loseContext();
      if (sessionStorage.sperre) { sessionStorage.gesperrt = '1'; sessionStorage.removeItem('sperre'); setTimeout(() => { window.nachher = 0; e.restoreContext(); }, 700); } } return r; }; })();"""
MELDUNG = "(document.querySelector('.o3') || { innerText: '' }).innerText"

def seite(b):
    pg = lib.page(b, 1280, 720, errs); pg.add_init_script(glsl.LAUSCHER + STURZ); pg.goto(ORT)
    return pg, pg.evaluate, lambda: (pg.wait_for_function('window.PAV_LOADED && window.OHNE3D && !OHNE3D.S.sturz', timeout=120000), pg.wait_for_function('DETAIL.ready', timeout=120000))

def notfall(b):
    """the graphics gives up while the garden is loading: it comes back by itself as the simple view"""
    pg, E, da = seite(b); E("sessionStorage.sturz = sessionStorage.sperre = '1'; 0"); pg.reload(wait_until='domcontentloaded'); pg.wait_for_function("document.querySelector('.o3')", timeout=60000, polling=200)
    t = E(MELDUNG); ck('the graphics gives up while loading: the page says what happened, that nothing is lost and what comes', all(w in t for w in ('abgestürzt', 'gespeichert', 'einfachen Ansicht')), t[:300])
    ck('no second window over it', not E("[...document.querySelectorAll('dialog')].some(d => d.open)"))
    # (a browser keeps 3D back for about two minutes after a crash, and gives the lost picture back by itself: the programs that brought the graphics down must not be made again meanwhile)
    pg.wait_for_timeout(12000); t = E(MELDUNG); ck('no 3D for a while: the message says how long that takes and how it goes faster', 'zwei Minuten' in t and 'chrome://restart' in t, t[:400]); lib.page_shot(pg, lib.out('planer_grafik'), 'warten')
    n = E('window.nachher'); ck('the picture given back meanwhile is left alone: no program is made again', n == 0, str(n)); E("sessionStorage.removeItem('gesperrt')")
    pg.wait_for_function('window.OHNE3D && OHNE3D.einfach', timeout=60000); da(); L = E('GLSL.map(p => p.f)'); G = sorted((glsl.groesse(f) for f in L), reverse=True)
    ck('it loads by itself as the simple view, no program is large', len(L) > 40 and G[0] <= 18000, str([len(L), G[:4]])); lib.page_shot(pg, lib.out('planer_grafik'), 'einfach')
    h = E("(document.querySelector('.o3-hin') || { innerText: '' }).innerText"); ck('… and says so, with the way back to the full one', 'Einfache Ansicht' in h and 'Volle Ansicht' in h, h[:200])
    ck('what is remembered lies in the room of the planner', E("[localStorage.getItem('gp-einfach-v1') !== null, Object.keys(localStorage).filter(k => k.startsWith('pav-') && k !== 'pav-tier').length]") == [True, 0], str(E('Object.keys(localStorage)'))[:300])
    E('window.alt = 1; 0'); pg.click('.o3-hin [data-o3="voll"]'); pg.wait_for_function('!window.alt && window.OHNE3D', timeout=60000); da(); ck('„Volle Ansicht“: the full picture again', not E('OHNE3D.einfach') and E("localStorage.getItem('gp-einfach-v1')") is None); pg.context.close()

def sperre(b):
    """the simple view gives up as well: a message stands there and nothing loads for ever; no 3D from the start is another matter"""
    pg, E, da = seite(b); E("localStorage.setItem('gp-einfach-v1', JSON.stringify({ at: Date.now() })); 0")
    E("sessionStorage.sturz = '9'; window.alt = 1; 0"); pg.reload(wait_until='domcontentloaded'); pg.wait_for_function("document.querySelector('.o3')", timeout=60000, polling=200); E('window.alt = 1; 0'); pg.wait_for_timeout(13000); t = E(MELDUNG)
    ck('the simple view gives up as well: it says what helps, nothing loads by itself any more', E('window.alt') == 1 and 'chrome://restart' in t and 'Meine Gärten' in t, t[:400]); lib.page_shot(pg, lib.out('planer_grafik'), 'meldung')
    E("sessionStorage.sturz = '0'; 0"); pg.click('.o3 [data-o3="nochmal"]'); pg.wait_for_function('!window.alt && window.OHNE3D', timeout=60000); da(); ck('a click tries again, still the simple view', E('OHNE3D.einfach'))
    # the browser gives no page a picture for a while (a crash in another tab): no simple view for that, the garden comes when there is 3D again
    E("localStorage.removeItem('gp-einfach-v1'); sessionStorage.gesperrt = '1'; window.alt = 1; 0"); pg.reload(wait_until='domcontentloaded'); pg.wait_for_function("document.querySelector('.o3 button')", timeout=60000); t = E(MELDUNG); offen = E("[...document.querySelectorAll('dialog')].filter(d => d.open).length")
    ck('no 3D from the start: one message, not two', offen == 0 and 'Meine Gärten' in t, f'{offen} {t[:200]}'); E("sessionStorage.removeItem('gesperrt'); window.alt = 1; 0")
    pg.wait_for_function('!window.alt && window.OHNE3D', timeout=60000); da(); ck('… there is 3D again: the full garden by itself', not E('OHNE3D.einfach')); pg.context.close()

with lib.browser() as b:
    for t in TEILE: globals()[t](b)
ck.errors(errs, ['404', 'WebGL', 'context']); ck.done()
