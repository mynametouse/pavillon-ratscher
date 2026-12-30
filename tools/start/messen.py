#!/usr/bin/env python3
"""How long from opening the page until the garden can be used, visit after visit (docs/features/natur-laden.md, chapter V65).

    python3 tools/start/messen.py <dist folder> [--besuche 3] [--cpu 1] [--frage '&x=1'] [--profil <file>] [--handy] [--netz MBIT,MS] [--jung 600] [--aus file.json] [--zeichnen] [--programm MS] [--vor 'js put into the page before it']

One browser profile on the disk for all visits, the browser started anew for each: the files and the translated program are kept from one visit to the next as at home. The page comes from a
server that answers like GitHub's (tools/start/seiten.py), its program a file of its own (tools/site/wie_live.sh). Nothing is drawn while it counts (tools/planer/tempo_zaehler.js; --zeichnen: it
is), the card's name is the laptop's, and a shader program takes --programm milliseconds, four at a time beside the page (30: the browser still
has them, as on every visit but the first after a new version; 450: as Windows makes them anew, docs/features/natur-fluss.md). Seconds are this machine's: good for comparing two builds, not for telling Falko.
"""
import argparse, collections, json, os, shutil, socket, statistics, subprocess, sys, tempfile, time
HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HIER, '..', '..')); sys.path.insert(0, os.path.join(ROOT, 'viz3', 'test')); import lib
from playwright.sync_api import sync_playwright

HANDY = dict(viewport={'width': 375, 'height': 629}, device_scale_factor=3, is_mobile=True, has_touch=True,
             user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
VOR = """
try { localStorage.setItem('pav-tier', 'mittel'); performance.setResourceTimingBufferSize(4000); } catch (e) {}
window.__M = { lang: [] }; try { new PerformanceObserver(l => { for (const e of l.getEntries()) __M.lang.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
{ const t = setInterval(() => { if (!window.PAV_LOADED) return; if (!__M.auf) __M.auf = performance.now(); if (document.body.dataset.gg === '1' && !__M.gg) { __M.gg = performance.now(); clearInterval(t); requestAnimationFrame(() => requestAnimationFrame(() => (__M.nutzbar = performance.now()))); } }, 15); }
"""


def server(dist, jung):
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]
    p = subprocess.Popen([sys.executable, os.path.join(HIER, 'seiten.py'), str(port), dist, '--jung', str(jung)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', port)) == 0: return p, port
        time.sleep(0.1)
    raise SystemExit('no server')


def besuch(pw, profil, url, a, prof=None, vor=''):
    kw = dict(HANDY) if a.handy else dict(viewport={'width': 1280, 'height': 631}, device_scale_factor=1.5)
    ctx = pw.chromium.launch_persistent_context(profil, args=lib.ARGS, **kw); errs = []
    try:
        pg = ctx.pages[0] if ctx.pages else ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        opt = {'leer': True, 'programmMs': a.programm} if not a.zeichnen else {'leer': False}
        if a.handy: opt['karte'] = None
        pg.add_init_script(f'window.TEMPO_OPT = {json.dumps(opt)};' + VOR + vor)
        if not a.zeichnen: pg.add_init_script(open(os.path.join(ROOT, 'tools', 'planer', 'tempo_zaehler.js'), encoding='utf8').read())
        cdp = ctx.new_cdp_session(pg); cdp.send('Performance.enable', {'timeDomain': 'threadTicks'})
        if a.netz: mb, ms = (float(x) for x in a.netz.split(',')); cdp.send('Network.enable'); cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': ms, 'downloadThroughput': mb * 1e6 / 8, 'uploadThroughput': 1e6})
        if a.cpu != 1: cdp.send('Emulation.setCPUThrottlingRate', {'rate': a.cpu})
        if prof: cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500}); cdp.send('Profiler.start')
        t0 = time.time(); pg.goto(url, wait_until='commit', timeout=60000)
        pg.wait_for_function('window.__M && __M.nutzbar', timeout=400000, polling=100)
        if prof:
            P = cdp.send('Profiler.stop')['profile']; m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
            json.dump({'profil': P, 'metrik': m, 'lz': pg.evaluate('({ a: LADEZEIT.S.abschnitt, e: LADEZEIT.S.ende, w: LADEZEIT.werte(1300) })')}, open(prof, 'w'))
        m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
        r = pg.evaluate("""() => { const w = LADEZEIT.werte(1300), n = __M.nutzbar; return { nutzbar: Math.round(n), auf: Math.round(__M.auf), gg: Math.round(__M.gg), abschnitte: w.abschnitte, seite: w.seite, module: w.module, moduleSumme: w.moduleSumme, bau: w.bau,
          dateien: w.dateien, lang: __M.lang.filter(l => l[0] < n), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, prog: GAME.R.info.programs.length, vorrat: window.LADEVORRAT ? { ...LADEVORRAT.S, wer: Object.keys(LADEVORRAT.S.wer).length, t: [...((window.PAV_VORRAT || {}).t || []), window.PAV_T1] } : null,
          res: performance.getEntriesByType('resource').map(e => [e.name.replace(/^https?:\\/\\/[^/]+\\//, ''), Math.round(e.startTime), Math.round(e.responseEnd), e.transferSize, e.encodedBodySize, e.decodedBodySize]) }; }""")
        r['cpu'] = {k: round(m.get(k, 0), 2) for k in ('TaskDuration', 'ScriptDuration', 'V8CompileDuration', 'LayoutDuration', 'RecalcStyleDuration', 'TaskOtherDuration')}
        r['wand'] = round(time.time() - t0, 1); r['errs'] = errs
        # (Chrome writes the translated program to the disk a few seconds after the page is there)
        pg.wait_for_timeout(a.danach * 1000)
        return r
    finally: ctx.close()


def zeile(i, r):
    A = {a['name']: a for a in r['abschnitte']}; k = '  '.join(f"{n} {A[n]['ms'] / 1000:.1f}/{A[n]['arbeit'] / 1000:.1f}" for n in A)
    return f"{i}. usable {r['nutzbar'] / 1000:5.1f} s  open {r['auf'] / 1000:5.1f}  busy {sum(l[1] for l in r['lang']) / 1000:5.1f}  cpu {r['cpu']['TaskDuration']:5.1f} (script {r['cpu']['ScriptDuration']:.1f})  modules {r['moduleSumme'] / 1000:.1f}  files {r['dateien']['n']} ({r['dateien']['mb']:.0f} MB, {r['dateien']['cache']} kept)  heap {r['heap']}  |  {k}" + (f"  |  store {v['n']} taken, {v['neu']} new, {v['mb']:.0f} MB, asked, there, program ready {[round(x or 0) for x in v['t']]} {v['fehler']}" if (v := r.get('vorrat')) else '')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('dist'); ap.add_argument('--besuche', type=int, default=3); ap.add_argument('--cpu', type=float, default=1); ap.add_argument('--frage', default=''); ap.add_argument('--profil'); ap.add_argument('--handy', action='store_true')
    ap.add_argument('--netz'); ap.add_argument('--jung', type=int, default=600); ap.add_argument('--aus'); ap.add_argument('--zeichnen', action='store_true'); ap.add_argument('--danach', type=float, default=4); ap.add_argument('--ordner'); ap.add_argument('--vor', default=''); ap.add_argument('--programm', type=int, default=30); a = ap.parse_args()
    p, port = server(os.path.abspath(a.dist), a.jung); prof = a.ordner or tempfile.mkdtemp(prefix='start-profil-'); R = []
    try:
        with sync_playwright() as pw:
            for i in range(a.besuche):
                r = besuch(pw, prof, f'http://localhost:{port}/index.html?gg&modus=garten&lage=echt&bauphase=0{a.frage}', a, a.profil if a.profil and i == a.besuche - 1 else None, a.vor); R.append(r); print(zeile(i + 1, r), flush=True)
                if r['errs']: print('   ', len(r['errs']), 'errors:', ' | '.join(r['errs'][:3])[:500], flush=True)
    finally:
        p.terminate()
        if not a.ordner: shutil.rmtree(prof, ignore_errors=True)
    if a.aus: json.dump(R, open(a.aus, 'w'))
