"""The phone version in WebKit, the engine of Safari, on a machine without a Mac (V60, .github/workflows/handy.yml): Playwright's WebKit as an iPhone 12 mini, the page walking through its
areas by itself (tools/handy/server.py), a picture every few seconds, every error of the page, and the memory of WebKit's process.
    python tools/handy/webkit.py <address> <out> [device] [seconds] [landscape]
It is the same JavaScript engine and the same layout as on the phone, but not the same graphics: how fast it draws here says nothing."""
import glob, json, os, sys, time
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], sys.argv[2]; geraet = sys.argv[3] if len(sys.argv) > 3 else 'iPhone 12 Mini'; sek = int(sys.argv[4]) if len(sys.argv) > 4 else 420; quer = len(sys.argv) > 5
os.makedirs(out, exist_ok=True); F = open(os.path.join(out, 'webkit.log'), 'w')
def sag(*a): print(*a, flush=True); print(*a, file=F, flush=True)
def speicher():
    L = []
    for p in glob.glob('/proc/[0-9]*'):
        try:
            c = open(p + '/cmdline').read().replace('\0', ' ')
            if 'webkit' not in c.lower() or 'Process' not in c.split(' ')[0]: continue
            s = {l.split(':')[0]: int(l.split()[1]) for l in open(p + '/smaps_rollup') if l.split(':')[0] in ('Pss', 'Private_Dirty', 'SwapPss')}
            L.append((os.path.basename(c.split(' ')[0]), s.get('Pss', 0) // 1024, s.get('Private_Dirty', 0) // 1024))
        except (OSError, ValueError): pass
    return sorted(L, key=lambda x: -x[1])
with sync_playwright() as p:
    b = p.webkit.launch(); d = dict(p.devices[geraet + (' landscape' if quer else '')]); d.pop('default_browser_type', None)
    c = b.new_context(**d, locale='de-DE'); c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })"); g = c.new_page() # (a steered browser gets the old bar: gg/gg_modus.js)
    t0 = time.time()
    g.on('console', lambda m: m.type in ('error', 'warning') and sag(round(time.time() - t0), m.type, m.text[:300]))
    g.on('pageerror', lambda e: sag(round(time.time() - t0), 'PAGEERROR', str(e)[:600])); g.on('crash', lambda *_: sag(round(time.time() - t0), 'CRASH'))
    sag(b.version, d['viewport'], d['user_agent']); g.goto(url, wait_until='commit', timeout=60000); alt = ''
    while time.time() - t0 < sek:
        time.sleep(5); n = round(time.time() - t0)
        try:
            z = [json.loads(l) for l in open(os.path.join(out, 'melde.jsonl')).read().splitlines()[-1:]]; z = z[0] if z else {}
            s = f"{z.get('runde', 0)} {z.get('schritt')} {z.get('laedt', '')[:40]!r}"
            if s != alt or n % 30 < 6: sag(n, s, 'geo', z.get('geo'), 'tex', z.get('tex'), 'prog', z.get('prog'), 'bps', z.get('bps'), 'breit', z.get('breit'), speicher(), z.get('netz'), z.get('F', [])[-3:]); alt = s
            g.screenshot(path=os.path.join(out, f'{n:04d}.jpg'), type='jpeg', quality=70, timeout=45000)
            N = z.get('netz') or {}
            if z.get('schritt') == 'ende' and (z.get('runde') == 2 and N.get('lager') or not N.get('darf')): break # (the third round reads the page from its own store)
        except Exception as e: sag(n, 'BILD', str(e)[:200])
    b.close()
