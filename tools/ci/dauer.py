"""How long the browser tests take on GitHub, for a fair share of them per machine (feat.yml): reads the logs of finished runs, writes viz3/test/dauer.json.

    python3 tools/ci/dauer.py 51299038482 51284968533     # one or more runs, the newest first; what is already known and not in them stays
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

REPO = 'mynametouse/pavillon-ratscher'
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'viz3', 'test', 'dauer.json')
LINE = re.compile(r'(?:PASS|FAIL) +(\S+) +(\d+) s\b')


def gh(*a): return subprocess.run(['gh', *a, '-R', REPO], capture_output=True, text=True).stdout


def main(runs):
    alt = json.load(open(FILE, encoding='utf-8')) if os.path.exists(FILE) else {}
    neu = {}
    for run in runs:
        J = json.loads(gh('run', 'view', run, '--json', 'jobs') or '{"jobs": []}')['jobs']
        with ThreadPoolExecutor(8) as ex:
            for log in ex.map(lambda j: gh('run', 'view', run, '--job', str(j['databaseId']), '--log'), [j for j in J if j['conclusion'] in ('success', 'failure')]):
                for test, s in LINE.findall(log): neu.setdefault(test, int(s))
    alt.update(neu)
    with open(FILE, 'w', encoding='utf-8') as f: json.dump(dict(sorted(alt.items())), f, ensure_ascii=False, indent=0); f.write('\n')
    print('%d tests, %d of them new or measured again' % (len(alt), len(neu)))


if __name__ == '__main__': main(sys.argv[1:]) if len(sys.argv) > 1 else print(__doc__)
