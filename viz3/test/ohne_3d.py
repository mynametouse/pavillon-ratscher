# V55 (Falko, 28.12.2026, 14:00: „gerade scheint der garten nicht zu laden in 3d“ – the page stood grey and empty, his browser had taken the 3D graphics away): then the page says what
# has happened and what helps, a click tries again, and when there is 3D again the garden loads.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9355 --serve ohne_3d
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('ohne_3d'); ck = lib.Checks('ohne_3d')
with lib.browser() as b:
    errs = []; pg = lib.page(b, 1280, 631, errs, tier='schnell'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    # the browser gives no page a 3D picture for as long as sessionStorage says so
    pg.add_init_script("""(() => { const g = HTMLCanvasElement.prototype.getContext; if (sessionStorage.getItem('kein3d') === null) sessionStorage.setItem('kein3d', '1');
      HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /^webgl/.test(t) && sessionStorage.getItem('kein3d') === '1' ? null : g.call(this, t, ...a); }; })()""")
    pg.goto(f'http://localhost:{port}/index.html?modus=garten', timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function("document.querySelector('.o3 button')", timeout=120000); pg.wait_for_timeout(600)
    r = J("(() => { const t = document.querySelector('.o3 h2'), q = t.getBoundingClientRect(), o = document.elementFromPoint(q.left + 20, q.top + q.height / 2), l = document.querySelector('.o3').getBoundingClientRect(); return [t.textContent, !!o && !!o.closest('.o3'), Math.round(l.top), Math.round(l.bottom), innerHeight, document.querySelector('.o3').innerText]; })()")
    ck('the page says that there is no 3D picture, in plain words, and it is to be seen', r[0] == 'Gerade kommt kein 3D-Bild' and r[1] and r[2] >= 56 and r[3] <= r[4], json.dumps(r, ensure_ascii=False)[:900])
    ck('it says that nothing is lost and how to start the browser again', 'gespeichert' in r[5] and 'chrome://restart' in r[5] and 'chrome://settings/system' in r[5])
    ck('the line of the build has not covered it', 'konnte nicht geladen werden' not in E("document.getElementById('loading').textContent")); pg.screenshot(path=os.path.join(OUT, 'meldung.png'))
    pg.click('.o3 [data-o3="nochmal"]'); pg.wait_for_timeout(200)
    ck('a click while there is none says so, the page stays', 'Noch nicht' in E("document.querySelector('[data-o3-s]').textContent"), E("document.querySelector('[data-o3-s]').textContent"))
    pg.click('.o3 [data-o3="kopie"]'); pg.wait_for_timeout(300); ck('the address can be copied', E("document.querySelector('.o3 [data-o3=kopie]').textContent") in ('Kopiert', 'Markiert: Strg+C'))
    # there is 3D again: by itself, within ten seconds
    E("sessionStorage.setItem('kein3d', '0'); window.alt = 1; 0")
    pg.wait_for_function("!window.alt && window.GAME", timeout=180000); pg.wait_for_function("GAME.loaded && GAME.loaded()", timeout=600000, polling=1000)
    ck('there is 3D again: the page loads anew by itself, the garden is there', not E("!!document.querySelector('.o3')") and J("sessionStorage.getItem('pav-ohne3d')") == '1' and E("document.querySelectorAll('#stage canvas').length") >= 1); lib.page_shot(pg, OUT, 'danach')
    E("sessionStorage.setItem('kein3d', '1'); 0"); pg.reload(wait_until='domcontentloaded', timeout=300000); pg.wait_for_function("document.querySelector('.o3 button')", timeout=120000)
    E("sessionStorage.setItem('kein3d', '0'); window.alt = 1; 0"); pg.click('.o3 [data-o3="nochmal"]'); pg.wait_for_function("!window.alt && window.GAME", timeout=180000)
    ck('… and with a click at once; the count begins anew', J("sessionStorage.getItem('pav-ohne3d')") == '0', str(J("sessionStorage.getItem('pav-ohne3d')")))
    # the picture is lost while the garden stands there and does not come back: the same message; it comes back after all: the garden again
    # (ten minutes after it has loaded: what is lost while loading, or in the first minute, is a crash over a program – the page then comes back as the simple view, planer_grafik:notfall)
    pg.wait_for_function("GAME.loaded && GAME.loaded()", timeout=600000, polling=1000); E("OHNE3D.S.fertig -= 600000; window.verloren = GAME.R.getContext().getExtension('WEBGL_lose_context'); sessionStorage.setItem('kein3d', '1'); verloren.loseContext(); 0")
    pg.wait_for_function("document.querySelector('.o3 button')", timeout=60000, polling=500)
    ck('lost while one plans: the same message, after a quarter of a minute', E("document.querySelector('.o3 h2').textContent") == 'Gerade kommt kein 3D-Bild' and E("document.body.classList.contains('ohne-3d')")); pg.screenshot(path=os.path.join(OUT, 'verloren.png'))
    # (the page loads anew for that: the light of the sky and what was drawn once lay on the card alone, the lawn stayed black without it)
    E("sessionStorage.setItem('kein3d', '0'); window.alt = 1; verloren.restoreContext(); 0"); pg.wait_for_function("!window.alt && window.GAME && GAME.loaded && GAME.loaded()", timeout=600000, polling=1000); pg.wait_for_function("!document.querySelector('.o3') && document.getElementById('loading').hidden", timeout=60000, polling=300)
    ck('it comes back: the page loads anew, the message is gone, the garden is there', E("document.getElementById('loading').hidden && !document.body.classList.contains('ohne-3d') && !GAME.R.getContext().isContextLost()"))
    errs[:] = [e for e in errs if 'WebGL' not in e and 'context' not in e.lower()]
    ck.errors(errs)
ck.done()
