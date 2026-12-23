# v25-haerte (docs/features/v25-haerte.md): everything in „Garten planen“ used once, as an impatient person does it – every card of every shelf set, dragged,
# turned, every button of its properties pressed, deleted, undone and done again; saved and loaded, also drafts of V21 to V23; before and after, years,
# seasons, weather, night, on foot; every window opened and closed with Esc; a quarter of an hour of chance with a fixed beginning; the shop's window.
# A find is: anything the console says, a window that stays, a number that does not come back, something that grows and never goes.
#
# Two ways, the same script inside the page (viz3/test/nachbau/haerte_seite.js):
#   nachbau=…   the whole model in node, without a browser and without a picture – a click takes milliseconds, so everything is tried, several at a time
#   the others  a real browser: fewer steps, but real pointers, real CSS, real shaders, every thing drawn
#   python3 viz3/test/v25_haerte.py 8951 karten,1          one part (the number: which slice)
# Parts: nachbau=karten · nachbau=zufall · nachbau=wechsel · nachbau=speichern · karten,1 … karten,4 · speichern · wechsel · zufall · laden
import sys, os, json, time, subprocess, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else 'karten,1'
TEIL, _, REST = ARG.partition(',')
HIER = os.path.dirname(os.path.abspath(__file__))
NB = os.path.join(HIER, 'nachbau')
OUT = lib.out('v25_haerte')
ck = lib.Checks('v25_haerte')


# ---------------------------------------------------------------- without a browser ----------------------------------------------------------------
def nachbau(was):
    """several runs side by side, each a slice of the work; their output goes into out/v25_haerte/<part>.txt, the finds are printed here"""
    N = int(os.environ.get('NACHBAU', '3'))
    minuten = os.environ.get('MINUTEN', '14')
    # readable names in what a fault says: the build of the test machine is squeezed (--min)
    dist = os.path.join(lib.ROOT, 'viz3', 'dist')
    if os.environ.get('CI'):
        subprocess.run([sys.executable, os.path.join(lib.ROOT, 'viz3', 'build.py'), '--fast'], cwd=lib.ROOT, check=True, stdout=subprocess.DEVNULL)
    L = []
    for t in was.split('+'):
        teil, _, w = t.partition(':')
        if w: L.append((teil, w))
        elif teil == 'zufall': L += [(teil, str(s + 1)) for s in range(N)]
        elif teil in ('karten', 'wechsel'): L += [(teil, f'{i + 1}/{N}') for i in range(N)]
        elif teil == 'alt': L += [(teil, v) for v in ('V21q', 'V22h', 'V23a', 'V23b')]
        else: L.append((teil, '1/1'))
    P = []
    for teil, w in L:
        n = f'{teil}_{w}'.replace('/', '-').replace(':', '_').replace('=', '_').replace(',', '-')
        aus = os.path.join(OUT, n)
        env = dict(os.environ, MINUTEN=minuten, AUS=aus + '.json', PAV_DIST=dist)
        f = open(aus + '.txt', 'w')
        P.append((teil, w, aus, f, subprocess.Popen(['node', '--no-warnings', '--max-old-space-size=4000', os.path.join(NB, 'haerte.mjs'), teil, w], cwd=lib.ROOT, env=env, stdout=f, stderr=subprocess.STDOUT)))
    n = 0
    for teil, w, aus, f, p in P:
        try: rc = p.wait(timeout=(int(float(minuten)) + 14) * 60)
        except subprocess.TimeoutExpired: p.kill(); rc = 'Zeit um'
        f.close()
        text = open(aus + '.txt', errors='replace').read()
        i = text.find('\nFUND')
        ende = re.search(r'^ENDE (.*)$', text, re.M)
        E = json.loads(ende.group(1)) if ende else {}
        n += E.get('n', 0)
        print(f'--- {teil} {w}: {json.dumps(E, ensure_ascii=False)[:500]}', flush=True)
        if i >= 0: print(text[i:i + 12000], flush=True)
        if not ende: print(text[-3000:], flush=True)
        ck(f'{teil} {w}: nothing found', rc == 0 and ende, f"{E.get('n', 0)} acts, {E.get('funde', '?')} finds, exit {rc}")
        # what is alive after everything has been cleared away: no more than at the beginning, a little for what is kept to be quick
        v, m = E.get('vorher'), E.get('nachher')
        if v and m:
            ck(f'{teil} {w}: what is taken away is gone (objects, geometries, textures)', m['objekte'] <= v['objekte'] * 1.1 + 60 and m['geometrien'] <= v['geometrien'] * 1.25 + 120 and m['texturen'] <= v['texturen'] * 1.4 + 60,
               json.dumps({k: [v[k], m[k]] for k in v}))
    print('acts together', n, flush=True)


if TEIL.startswith('nachbau='):
    nachbau(ARG[len('nachbau='):])
    ck.done()
