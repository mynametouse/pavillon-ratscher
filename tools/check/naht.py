"""One base for both planners (docs/BASIS.md): the general planner is built from viz3/src through the seams in viz3/planer/naht*.py, each of which must find its place exactly once.
This says in a second which ones no longer do – all of them, not the first one only as the build does. Whoever changes such a place sets the seam right in the same commit and
says so in docs/planer/an-planer.md.
    python3 tools/check/naht.py     exit 1: a seam finds its place no more, or a module the planner leaves out comes back by an import
"""
import fnmatch, glob, os, re, sys

VIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'viz3')
SRC = os.path.join(VIZ, 'src')
if not os.path.exists(os.path.join(VIZ, 'planer', 'naht.py')): sys.exit(0)
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(VIZ, 'planer'))
import naht

fehler, stellen = [], 0


def lies(p):
    with open(p, encoding='utf8') as f:
        return f.read()


def aendere(name, text, liste):
    """the same as in viz3/planer/bauen3d.py, but it goes on after a place that is not there"""
    global stellen
    for q in liste:
        stellen += 1
        a, n = q[0], text.count(q[0])
        if n != 1:
            fehler.append(f'{name}: {n} times instead of once: {a[:150]!r}')
            continue
        i = text.index(a)
        j = i + len(a)
        if len(q) == 3:
            j = text.find(q[1], j) if q[1] is not None else len(text)
            if j < 0:
                fehler.append(f'{name}: no {q[1][:100]!r} after {a[:80]!r}')
                continue
        text = text[:i] + q[-1] + text[j:]
    return text


def baum(ordner):
    return {os.path.relpath(f, ordner).replace(os.sep, '/'): f for f in glob.glob(os.path.join(ordner, '**', '*.js'), recursive=True)}


# the planner's copy of the modules: its stand-ins in place of the garden's own
ersatz = baum(os.path.join(SRC, 'grund', 'ersatz'))
datei = {r: f for r, f in baum(SRC).items() if not r.startswith('grund/ersatz/') and r != '_main.js'} | ersatz
text = {r: lies(f) for r, f in datei.items()}
for r, liste in naht.TEXT.items():
    if r in text: text[r] = aendere(r, text[r], liste)
    else: fehler.append(f'{r}: this module is gone')
for muster, was, wort in naht.WORTE:
    k = 0
    for r in text:
        if fnmatch.fnmatch(r, muster) and r.count('/') == muster.count('/'):
            text[r], n = re.subn(was, wort, text[r], flags=re.M)
            k += n
    if not k: fehler.append(f'nowhere in {muster}: {was[:150]}')
for n, liste in naht.SEITE.items():
    eigen = os.path.join(VIZ, 'planer', 'schale', n)
    aendere('shell/' + n, lies(eigen if os.path.exists(eigen) else os.path.join(VIZ, 'shell', n)), liste)

# what it leaves out must not come back by an import
alle = [z for z in (z.split('#', 1)[0].strip() for z in lies(os.path.join(SRC, 'modules.txt')).split('\n')) if z]
da = {m for m in alle if m in ersatz or any(re.match(x, m) for x in naht.BLEIBT) or not any(re.match(x, m) for x in naht.RAUS)} | set(naht.DAZU)
weg, gesehen, offen = set(alle) - da, set(), list(da)
while offen:
    m = offen.pop()
    if m in gesehen or m not in text: continue
    gesehen.add(m)
    for a, b in re.findall(r"^(?:import|export)\b[^;]*?from\s*'(\.[^']+)'|^import\s*'(\.[^']+)'", text[m], re.M):
        z = os.path.normpath(os.path.join(os.path.dirname(m), a or b)).replace(os.sep, '/')
        if z in weg: fehler.append(f'{m} imports {z}, which the general planner leaves out')
        else: offen.append(z)

if fehler: print(f'FAIL {len(fehler)} (viz3/planer/naht*.py)\n  ' + '\n  '.join(fehler))
else: print(f'the general planner finds all {stellen} places and {len(naht.WORTE)} words it changes in viz3/src, {len(gesehen)} modules')
sys.exit(1 if fehler else 0)
