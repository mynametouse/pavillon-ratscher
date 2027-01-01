"""What the walk on a device says, step by step: how long, how much memory the page and the drawing took (tools/handy/simulator.sh, mac.sh, android.sh: speicher.txt), pictures a second, what was missing.
    python tools/handy/auswerten.py <out>        (after: server.py … planer and simulator.sh)
On a phone Safari closes a page that takes too much; where exactly Apple does not say, about 1.5 GB on one with 4 GB (docs/features/auf-dem-handy.md), less on 3 GB."""
import json, os, re, sys
out = sys.argv[1]; M = [json.loads(l) for l in open(os.path.join(out, 'melde.jsonl'), encoding='utf8')]
S, t0 = [], None
if os.path.exists(os.path.join(out, 'speicher.txt')):
    for l in open(os.path.join(out, 'speicher.txt')):
        if l.startswith('# '): t0 = int(l[2:]); continue
        m = re.match(r'(\d+) (\S+) (\d+) ([\d.]+) ?(KB|MB|GB)', l)
        if m and t0: S.append((t0 + int(m[1]), 'page' if 'WebContent' in m[2] else 'draws' if 'GPU' in m[2] else 'browser', float(m[4]) * {'KB': 1 / 1024, 'MB': 1, 'GB': 1024}[m[5]]))
G = []
for z in M:
    if 'i' not in z: continue
    if not G or G[-1]['i'] != z['i']: G.append({'i': z['i'], 'name': z['name'], 'von': z['zeit'], 'bis': z['zeit'], 'bps': [], 'neu': z.get('neu'), 'z': z})
    g = G[-1]; g['bis'] = z['zeit']; g['z'] = z; g['bps'].append(z.get('bps') or 0); g['neu'] = g['neu'] or z.get('neu')
groesst = lambda g, was: max((mb for t, w, mb in S if w == was and g['von'] - 3 <= t <= g['bis'] + 3), default=0)
print(f"{'step':28} {'s':>4} {'page MB':>8} {'draws MB':>9} {'pictures/s':>11}  geometries textures programs")
for g in G: print(f"{g['name'][:28]:28} {g['bis'] - g['von'] + 3:4} {groesst(g, 'page'):8.0f} {groesst(g, 'draws'):9.0f} {max(g['bps'], default=0):11}  {g['z'].get('geo')} {g['z'].get('tex')} {g['z'].get('prog')}{'  THROWN AWAY BY THE BROWSER, OPENED AGAIN' if g['neu'] else ''}")
L = lambda k: list(dict.fromkeys(str(x) for z in M for x in z.get(k) or []))
for was, k in (('waited too long for', 'spaet'), ('in the way', 'U'), ('errors', 'F'), ('sticks out at the side', 'raus')):
    if L(k): print(f'{was}:', *L(k), sep='\n   ')
print('breadth, height, breadth of the page:', *sorted({tuple(z['breit']) for z in M if z.get('breit')}))
neu = [g['name'] for g in G if g['neu']]
print('THROUGH' if os.path.exists(os.path.join(out, 'fertig')) else 'NOT THROUGH, the last step: ' + (G[-1]['name'] if G else 'none'), '· largest page %.0f MB, drawing %.0f MB' % tuple(max((mb for _, w, mb in S if w == q), default=0) for q in ('page', 'draws')), '· thrown away: %d times' % len(neu))
