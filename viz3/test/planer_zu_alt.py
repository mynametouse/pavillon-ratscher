# viz3/planer/zu_alt.js: a browser from before spring 2023 cannot read the planner's program. It is told so, in words that fit the device, instead of sitting in front of an empty page (2.1.2027). Here one
# thing such a browser lacks is taken away before the page begins; a browser that has everything sees nothing of it
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_zu_alt
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; OUT = lib.out('planer_zu_alt'); ck = lib.Checks('planer_zu_alt'); W = f'http://localhost:{port}/planer/'
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1'
MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15'
IPAD = MAC  # (an iPad says the same and has fingers)
WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.110 Safari/537.36'
OHNE = {'Safari 15': "(() => { const R = RegExp; window.RegExp = function (m, f) { if (String(m).includes('(?<=')) throw new SyntaxError('Invalid regular expression: invalid group specifier name'); return new R(m, f); }; window.RegExp.prototype = R.prototype; delete window.DecompressionStream; })()",
        'Chrome 96': "delete AbortSignal.timeout; delete Array.prototype.findLast;"}
def auf(b, seite, ua, weg, sprache='de-DE', **kw):
    c = b.new_context(**{'viewport': {'width': 375, 'height': 629}, 'user_agent': ua, 'locale': sprache, **kw}); pg = c.new_page(); pg.set_default_timeout(20000)
    if weg: pg.add_init_script(OHNE[weg])
    pg.goto(W + seite, wait_until='domcontentloaded'); pg.wait_for_timeout(500)
    return c, pg, (pg.inner_text('#zu-alt') if pg.locator('#zu-alt').count() else '')
with lib.browser() as b:
    for seite, ua, weg, sprache, kw, soll in (
        ('index.html', IOS, 'Safari 15', 'de-DE', {'has_touch': True, 'is_mobile': True}, ['iOS 16.4', 'Softwareupdate', 'Laptop']),
        ('neu.html', IPAD, 'Safari 15', 'de-DE', {'has_touch': True, 'is_mobile': True, 'viewport': {'width': 820, 'height': 1180}}, ['iOS 16.4', 'Softwareupdate']),
        ('garten.html?beispiel=eben', MAC, 'Safari 15', 'de-DE', {'viewport': {'width': 1280, 'height': 631}}, ['Safari 16.4', 'Chrome oder Firefox']),
        ('neu.html', WIN, 'Chrome 96', 'de-DE', {'viewport': {'width': 1280, 'height': 631}}, ['Mitte 2023', 'neu']),
        ('index.html', IOS, 'Safari 15', 'en-GB', {'has_touch': True, 'is_mobile': True}, ['iOS 16.4', 'Software Update', 'laptop'])):
        c, pg, t = auf(b, seite, ua, weg, sprache, **kw); wer = f"{seite.split('?')[0]}, {weg}, {sprache}"; r = pg.evaluate("(e => e ? [innerWidth, innerHeight, e.clientWidth, e.clientHeight, e.scrollWidth, document.elementFromPoint(innerWidth / 2, innerHeight / 2) === e || e.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))] : null)(document.getElementById('zu-alt'))")
        ck(f'{wer}: it is said, and what helps', all(s in t for s in soll), t[:300]); ck(f'{wer}: over the whole page, nothing sticks out', bool(r) and r[:2] == r[2:4] and r[4] <= r[0] and r[5], r)
        pg.screenshot(path=os.path.join(OUT, f"{seite.split('.')[0]}-{weg.split()[0]}-{sprache[:2]}.png")); c.close()
    for seite in ('index.html', 'neu.html'):
        c, pg, t = auf(b, seite, None or 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', '', viewport={'width': 1280, 'height': 631}); ck(f'{seite}: a browser of today sees nothing of it', not t and pg.evaluate('!window.ZU_ALT'), t[:200]); c.close()
ck.done()
