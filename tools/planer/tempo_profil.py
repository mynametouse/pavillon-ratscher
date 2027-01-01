# Where the page's own time goes while a template is laid out: the longest stretches in which the picture stands still (LONG) and the busiest functions. Build with names first:
# python3 viz3/planer/bauen3d.py viz3/dist/planer --schnell, then as tempo_vorlage.py: … tempo_profil.py <port> <packet.json> <card> <seconds after the click> [hart]
import sys, json, re, time, collections
import os; W = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, W + '/viz3/test'); import lib
port, pfad, karte, dauer = sys.argv[1:5]; P = open(pfad).read(); t0 = time.time(); U = lambda *s: print(f'{time.time() - t0:6.1f} s ', *s, flush=True)
with lib.browser() as b:
    cx = b.new_context(viewport={'width': 1280, 'height': 720}); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); pg = cx.new_page(); E = []; pg.on('pageerror', lambda e: E.append(str(e)[:300]))
    pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN && ENTEIN.stand.plaetze.length", timeout=150000, polling=300); U('there')
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
    if len(sys.argv) > 5: pg.evaluate('GLINFO.soft = false')
    c = pg.locator('.gg-card', has_text=karte).first; c.scroll_into_view_if_needed(); c.click(); U('clicked')
    cdp = cx.new_cdp_session(pg); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 2000}); cdp.send('Profiler.start')
    for _ in range(int(float(dauer) / 5)): pg.wait_for_timeout(5000)
    pr = cdp.send('Profiler.stop')['profile']; U('stopped', pg.evaluate("(() => { const e = ENTEIN.stand; return JSON.stringify([!!e.gezeigt, e.wird, GBAU.state.items.length, GGIDEEN.laeuft]); })()"))
    N = {n['id']: n for n in pr['nodes']}; eltern = {k: n['id'] for n in pr['nodes'] for k in n.get('children', [])}; selbst = collections.Counter(); ganz = collections.Counter(); dt = pr['timeDeltas']
    name = lambda n: f"{n['callFrame']['functionName'] or '(anon)'} {n['callFrame']['url'].split('/')[-1][:14]}:{n['callFrame']['lineNumber'] + 1}"
    for s, d in zip(pr['samples'], dt):
        selbst[name(N[s])] += d; k = s; da = set()
        while k is not None:
            m = name(N[k]); (da.add(m), ganz.update({m: d})) if m not in da else None; k = eltern.get(k)
    print('LONG')
    t = pr['startTime']; A = []; lauf = None
    for s, d in zip(pr['samples'], dt):
        t += d; n = name(N[s]); frei = n.startswith('(idle)') or n.startswith('(program)')
        if frei:
            if lauf and lauf[1] - lauf[0] > 4e5: A.append(lauf)
            lauf = None
        else:
            lauf = lauf or [t - d, t, collections.Counter()]; lauf[1] = t; k = s; da = set()
            while k is not None:
                m = name(N[k]); (da.add(m), lauf[2].update({m: d})) if m not in da else None; k = eltern.get(k)
    for x in sorted(A, key=lambda q: q[0] - q[1])[:7]:
        print(f"   {(x[1] - x[0]) / 1e6:5.2f} s at {(x[0] - pr['startTime']) / 1e6:5.1f}: " + ' | '.join(f"{k.split(' ')[0]}:{k.split(':')[-1]} {v / 1e6:.2f}" for k, v in x[2].most_common(26) if not k.startswith('(root)')))
    print('SELF'); [print(f'   {v / 1e6:7.2f} s  {k}') for k, v in selbst.most_common(22)]
    print('TOTAL'); [print(f'   {v / 1e6:7.2f} s  {k}') for k, v in ganz.most_common(70)]; print(E[:3])
