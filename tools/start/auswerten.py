#!/usr/bin/env python3
"""Where the start's time goes, read from a profile taken by messen.py --profil on a readable build (tools/start/klar.sh).

    python3 tools/start/auswerten.py <profile.json> <program .js of the readable build> [--n 40] [--teil Module]
"""
import bisect, collections, json, re, sys
sys.setrecursionlimit(30000)
P0 = json.load(open(sys.argv[1])); N = int(sys.argv[sys.argv.index('--n') + 1]) if '--n' in sys.argv else 40; TEIL = sys.argv[sys.argv.index('--teil') + 1] if '--teil' in sys.argv else None
anf = []
for i, z in enumerate(open(sys.argv[2], encoding='utf-8').read().split('\n')):
    m = re.match(r'^// ((?:src|node_modules|\.\./|\.pav)[^ ]*)$', z)
    if m: anf.append((i, m[1].replace('node_modules/', '')))
ST = [a for a, _ in anf]
def modul(cf):
    if 'programm/' not in cf['url']: return '(' + (cf['url'].split('/')[-1][:40] or 'browser') + ')'
    i = bisect.bisect_right(ST, cf['lineNumber']) - 1; return anf[i][1] if i >= 0 else '(page)'
P = P0['profil']; nodes = {n['id']: n for n in P['nodes']}; eltern = {c: n['id'] for n in P['nodes'] for c in n.get('children', [])}
nav = P0['metrik']['NavigationStart'] * 1e6; A = [(n, nav + t * 1000) for n, t in P0['lz']['a']] + [('danach', nav + P0['lz']['e'] * 1000)]
def abschnitt(t):
    x = 'vorher'
    for n, a in A:
        if t >= a: x = n
    return x
K = {}
def kette(i):
    if i in K: return K[i]
    p = eltern.get(i); k = kette(p) if p else (); m = modul(nodes[i]['callFrame']); f = (nodes[i]['callFrame']['functionName'] or '(anonymous)', m, nodes[i]['callFrame']['lineNumber'] + 1)
    K[i] = k + ((m, f),); return K[i]
selbst, ganz, fself, fganz, summe = (collections.defaultdict(collections.Counter) for _ in range(5)); leer = collections.Counter()
t = P['startTime']; dt = P['timeDeltas']
for i, sid in enumerate(P['samples']):
    t += dt[i]; d = (dt[i + 1] if i + 1 < len(dt) else 0) / 1000; name = nodes[sid]['callFrame']['functionName']; a = abschnitt(t)
    if name == '(idle)': leer[a] += d; continue
    k = kette(sid); m, f = k[-1]
    for s in (a, 'alles'):
        summe[s]['x'] += d; selbst[s][m] += d; fself[s][f] += d
        for q in {x[0] for x in k}: ganz[s][q] += d
        for q in {x[1] for x in k}: fganz[s][q] += d
print('== seconds of work and of waiting'); [print(f"   {n:20s} {summe[n]['x'] / 1000:6.2f} work {leer[n] / 1000:6.2f} idle") for n in ['vorher'] + [n for n, _ in A] + ['alles']]
for s in ([TEIL] if TEIL else ['alles'] + [n for n, _ in A]):
    n = N if TEIL or s in ('alles', 'Module', 'danach') else max(12, N // 2)
    print(f'\n== {s}: modules with what they call (ms) | on their own');
    for (k, v), (k2, v2) in zip([q for q in ganz[s].most_common(n)], [q for q in selbst[s].most_common(n)]): print(f'{v:8.0f}  {k[:60]:60s} | {v2:8.0f}  {k2[:60]}')
    print(f'-- {s}: functions with what they call (ms) | on their own')
    for ((f, m, z), v), ((f2, m2, z2), v2) in zip(fganz[s].most_common(n), fself[s].most_common(n)): print(f'{v:8.0f}  {(f[:34] + " " + m[-34:] + ":" + str(z))[:74]:74s} | {v2:8.0f}  {f2[:34]} {m2[-40:]}:{z2}')
