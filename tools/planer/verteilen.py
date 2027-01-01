"""Shares the browser tests of the planner among GitHub's machines by how long they took before, the longest first, each to the machine that has least to do.
(One after the other, as they stand in the list, left one machine ten minutes and another seventeen.)

    python3 tools/planer/verteilen.py viz3/planer/tests.txt 2/8      the tests of the second of eight machines, one a line (planer.yml)
    python3 tools/planer/verteilen.py viz3/planer/tests.txt --alle 8  who would do what, and for how long
    python3 tools/planer/verteilen.py --lies 53105810328 …           the times of finished runs, the newest first, into viz3/planer/dauer.json; what is not in them stays
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HIER = os.path.dirname(os.path.abspath(__file__))
DAUER = os.path.join(HIER, '..', '..', 'viz3', 'planer', 'dauer.json')
REPO = 'repos/mynametouse/pavillon-ratscher/actions'
ZEILE = re.compile(r'(?:PASS|FAIL) +(planer\S+) +(\d+) s\b')
NEU = 120  # seconds of a test nobody has measured yet


def zeiten(): return json.load(open(DAUER, encoding='utf-8')) if os.path.exists(DAUER) else {}


def teile(liste, n):
    """→ [[seconds, [test, …]], …] of n machines"""
    D, T = zeiten(), []
    for z in open(liste, encoding='utf-8'):
        t = z.split('#', 1)[0].split()
        if t and t[0] not in T: T.append(t[0])
    last = [[0, []] for _ in range(n)]
    for t in sorted(T, key=lambda t: (-D.get(t, NEU), t)):
        m = min(last, key=lambda m: m[0]); m[0] += D.get(t, NEU) + 3; m[1].append(t)
    for m in last: m[1].sort(key=T.index)  # (on its machine each in the order of the list: what a branch has put first runs first)
    return last


def lies(laeufe):
    def gh(*a): return subprocess.run(['gh', 'api', *a], capture_output=True, text=True).stdout
    alt, neu = zeiten(), {}
    for lauf in laeufe:
        J = json.loads(gh(f'{REPO}/runs/{lauf}/jobs?per_page=100') or '{"jobs": []}')['jobs']
        with ThreadPoolExecutor(6) as ex:
            for log in ex.map(lambda j: gh(f'{REPO}/jobs/{j["id"]}/logs'), [j for j in J if j['name'].startswith('Seite im Browser') and j['conclusion'] in ('success', 'failure')]):
                for test, s in ZEILE.findall(log): neu.setdefault(test, int(s))
    alt.update(neu)
    with open(DAUER, 'w', encoding='utf-8') as f: json.dump(dict(sorted(alt.items())), f, ensure_ascii=False, indent=0); f.write('\n')
    print(f'{len(alt)} tests, {len(neu)} of them measured in these runs')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--lies'] and len(a) > 1: lies(a[1:])
    elif len(a) == 3 and a[1] == '--alle':
        for i, (s, T) in enumerate(teile(a[0], int(a[2])), 1): print(f'{i}: {s} s  {" ".join(T)}')
    elif len(a) == 2:
        i, n = map(int, a[1].split('/')); print('\n'.join(teile(a[0], n)[i - 1][1]))
    else: sys.exit(__doc__)
