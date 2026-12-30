#!/usr/bin/env python3
"""Two builds measured in turns on the same machine (tools/start/messen.py), later visits only; what others do here at the same time only ever adds, so the least and the middle count.

    python3 tools/start/vergleich.py out/start/alt out/start/neu [--runden 4] [--programm 30] [--netz 50,25 --jung 20] [--handy] [--erster | --fassung] [--frage '&tex2=0'] [--aus file.json]
"""
import argparse, json, os, shutil, statistics, sys, tempfile, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import messen
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('dist', nargs=2); ap.add_argument('--runden', type=int, default=4); ap.add_argument('--programm', type=int, default=30); ap.add_argument('--netz'); ap.add_argument('--jung', type=int, default=600)
ap.add_argument('--handy', action='store_true'); ap.add_argument('--frage', default='&tex2=0'); ap.add_argument('--aus'); ap.add_argument('--cpu', type=float, default=1); ap.add_argument('--erster', action='store_true', help='the first visit, every time with an empty profile'); ap.add_argument('--fassung', action='store_true', help='each visit is the first one after a new version of the program: its file is new, everything else is there')
a = ap.parse_args(); a.zeichnen = False; a.danach = 9
O = []
for d in a.dist: p, port = messen.server(os.path.abspath(d), a.jung); O.append([os.path.basename(d.rstrip('/')), p, port, tempfile.mkdtemp(prefix='start-profil-'), []])
def url(o): return f'http://localhost:{o[2]}/index.html?gg&modus=garten&lage=echt&bauphase=0{a.frage}'
try:
    with sync_playwright() as pw:
        for i in range(a.runden + (0 if a.erster else 1)):
            for o in (O if i % 2 == 0 else O[::-1]):
                if a.erster: shutil.rmtree(o[3], ignore_errors=True); os.makedirs(o[3])
                if a.fassung and i: urllib.request.urlopen(f'http://localhost:{o[2]}/__fassung').read()
                r = messen.besuch(pw, o[3], url(o) + (f'&besuch={i}' if a.fassung else ''), a)  # (another address: the page itself is asked for, as after ten minutes on GitHub's pages); print(f'{o[0]:6s}', messen.zeile(i + 1, r)[:330], flush=True)
                if a.erster or i: o[4].append(r)
finally:
    for o in O: o[1].terminate(); shutil.rmtree(o[3], ignore_errors=True)
def werte(r):
    w = {'usable': r['nutzbar'] / 1000, 'loading picture gone': r['auf'] / 1000, 'main thread, processor': r['cpu']['TaskDuration'], 'main thread, busy': sum(l[1] for l in r['lang']) / 1000}
    w.update({x['name']: x['ms'] / 1000 for x in r['abschnitte']}); w['after it, until usable'] = (r['nutzbar'] - r['auf']) / 1000; return w
W = [[werte(r) for r in o[4]] for o in O]
print(f"\n{'seconds':28s} {O[0][0] + ' least':>12s} {'middle':>8s} {O[1][0] + ' least':>12s} {'middle':>8s}   least     middle")
for k in W[0][0]:
    v = [[w.get(k, 0) for w in L] for L in W]; m = [(min(x), statistics.median(x)) for x in v]
    print(f'{k:28s} {m[0][0]:12.2f} {m[0][1]:8.2f} {m[1][0]:12.2f} {m[1][1]:8.2f}   ' + ' '.join(f'{100 * (m[1][j] / m[0][j] - 1):+6.0f} %' if m[0][j] > 0.05 else '       ' for j in (0, 1)))
if a.aus: json.dump({o[0]: w for o, w in zip(O, W)}, open(a.aus, 'w'))
