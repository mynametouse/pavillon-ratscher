#!/usr/bin/env python3
"""bauen3d.py <target folder>: the 3D garden of any property (…/planer/garten.html), called by bauen.sh.

The program is the other garden's (viz3/src), seen through planer/naht.py: a copy of the modules, without what belongs to that garden, with the stand-ins of
src/grund/ersatz/ and a few changed lines, bundled like the main page. viz3/src itself is only read. Pictures, models and sounds come from one folder up (window.ASSET_BASE),
their lists (window.TEXMAN …) out of the page that lies there, so they always fit what is really there.
    garten.html         the page: guard, loader (planer/laden.js: reads the packet, then starts the program), the parts of viz3/shell it needs
    garten-<hash>.js    the program
    vorrat.json         what every garden waits for (vorrat.txt), fetched while somebody is still on the map (vorholen.js)
    leicht/             lighter versions of the website's pictures and the list of them (leicht/machen.py, leicht.js)
"""
import ast, glob, hashlib, json, os, re, shutil, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
VIZ = os.path.dirname(HIER)
SRC = os.path.join(VIZ, 'src')
sys.path[:0] = [HIER, os.path.join(HIER, 'leicht')]
import naht
import machen

ziel = os.path.abspath(sys.argv[1])
schnell = '--schnell' in sys.argv  # without --minify: for looking for a mistake
klein = [] if schnell else ['--minify']
BAU = os.path.join(VIZ, 'node_modules', '.pav', 'planer')  # (below node_modules: git leaves it out, and the packages are found from there)


def lies(p):
    with open(p, encoding='utf8') as f:
        return f.read()


def ende(t):
    sys.exit('planer/bauen3d.py: ' + t)


# ---- a function of viz3/build.py (a script, so it is taken out by its name), H: the folder it works in ----
def aus_build(name, H):
    f = [k for k in ast.parse(lies(os.path.join(VIZ, 'build.py'))).body if isinstance(k, ast.FunctionDef) and k.name == name]
    if len(f) != 1: ende(f'viz3/build.py has no {name} any more')
    raum = {'H': H, 'os': os, 'sys': sys, 'hashlib': hashlib, 'glob': glob, 'json': json}
    exec(compile(ast.Module(f, []), 'build.py', 'exec'), raum)
    return raum[name]


# ---- three.js with the small corrections of the main page ----
def drei(src):
    return [a.replace(os.path.join(VIZ, 'src') + os.sep, src + os.sep) for a in aus_build('three_ohne_doppelte', VIZ)()]


# ---- what a visit works out and the browser keeps for the next one (src/boot/laden_vorrat.js): { h: this program, q: per kind of result a mark of the files that work it out } ----
def marken(js):
    src = os.path.join(BAU, 'src'); p = os.path.join(src, 'boot', 'laden_vorrat.json'); T = json.loads(lies(p))
    T['gruppen'] = {g: F for g, F in T['gruppen'].items() if all(os.path.exists(os.path.join(src, f)) for f in F)}  # (the rest is of the other garden: nobody asks for it here)
    with open(p, 'w', encoding='utf8') as g: json.dump(T, g)
    return {'h': js.split('-')[1].split('.')[0], 'q': aus_build('vorrat_marken', BAU)(' '.join(os.path.basename(a) for a in drei(src) if a.startswith('--alias:three=')))}


# ---- which modules, in which order ----
def module():
    raus = [re.compile(x) for x in naht.RAUS]
    bleibt = [re.compile(x) for x in naht.BLEIBT]
    alle = [z.split('#', 1)[0].strip() for z in lies(os.path.join(SRC, 'modules.txt')).split('\n')]
    alle = [z for z in alle if z]
    ersatz = {os.path.relpath(f, os.path.join(SRC, 'grund', 'ersatz')).replace(os.sep, '/') for f in glob.glob(os.path.join(SRC, 'grund', 'ersatz', '**', '*.js'), recursive=True)}
    fremd = ersatz - set(alle)
    if fremd: ende('src/grund/ersatz has a stand-in for a module that is no longer in modules.txt: ' + ', '.join(sorted(fremd)))
    L = [m for m in alle if m in ersatz or any(r.match(m) for r in bleibt) or not any(r.match(m) for r in raus)]
    for m, nach in naht.DAZU.items():
        if not os.path.exists(os.path.join(SRC, m)): ende(f'naht.py DAZU: {m} does not exist')
        if nach is None: L.insert(0, m); continue
        if nach not in L: ende(f'naht.py DAZU: {m} is to come after {nach}, which is not there')
        L.insert(L.index(nach) + 1, m)
    return L, ersatz


# ---- a text with its changes: each place exactly once, otherwise the build stops ----
# (what stands there, what stands there instead)   or   (from this, up to before that, what stands there instead)
def aendere(name, text, liste):
    for q in liste:
        a = q[0]
        n = text.count(a)
        if n != 1: ende(f'naht.py: {name}: stands there {n} times instead of once: {a[:120]!r}')
        i = text.index(a)
        j = i + len(a)
        if len(q) == 3:
            j = text.find(q[1], j) if q[1] is not None else len(text)
            if j < 0: ende(f'naht.py: {name}: no {q[1][:120]!r} after {a[:80]!r}')
        text = text[:i] + q[-1] + text[j:]
    return text


def programm():
    L, ersatz = module()
    shutil.rmtree(BAU, ignore_errors=True)
    os.makedirs(BAU)
    src = os.path.join(BAU, 'src')
    shutil.copytree(SRC, src, ignore=lambda d, N: [n for n in N if n == 'ersatz' or n == '_main.js'])
    for m in ersatz: shutil.copy2(os.path.join(SRC, 'grund', 'ersatz', m), os.path.join(src, m))
    for f, liste in naht.TEXT.items():
        p = os.path.join(src, f)
        if not os.path.exists(p): ende(f'naht.py TEXT: {f} does not exist')
        t = aendere(f, lies(p), liste)
        with open(p, 'w', encoding='utf8') as g: g.write(t)
    # words of the other garden in the sentences: in the named files, at least once each
    for muster, was, wort in naht.WORTE:
        n = 0
        for f in sorted(glob.glob(os.path.join(src, muster))):
            t, k = re.subn(was, wort, lies(f), flags=re.M)
            if k:
                n += k
                with open(f, 'w', encoding='utf8') as g: g.write(t)
        if not n: ende(f'naht.py WORTE: nowhere in {muster}: {was}')
    # what is left out must not come back by an import: then its file is missing and esbuild says who asks for it
    # (naht.NEBEN: only the programs beside the page are made of them)
    drin = set(L) | set(naht.NEBEN)
    for m in [z.split('#', 1)[0].strip() for z in lies(os.path.join(SRC, 'modules.txt')).split('\n')]:
        if m and m not in drin: os.remove(os.path.join(src, m))
    # programs that run beside the page: made of the same copy, by a name that changes with their content
    for n in naht.LAZY:
        roh = os.path.join(BAU, 'lazy', n + '.js')
        r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', next(p for p in (os.path.join(src, o, n + '.js') for o in ('grund/lazy', 'lazy')) if os.path.exists(p)), '--bundle', *klein, '--format=esm', '--target=es2020', '--charset=utf8', '--log-level=warning', '--outfile=' + roh, *drei(src)], cwd=BAU, capture_output=True, text=True)
        if r.returncode: print(r.stdout + r.stderr, file=sys.stderr); sys.exit(1)
        name = f'{n}-{hashlib.sha1(open(roh, "rb").read()).hexdigest()[:8]}.js'
        os.makedirs(os.path.join(ziel, 'lazy'), exist_ok=True)
        shutil.copy2(roh, os.path.join(ziel, 'lazy', name))
        a, wer = f"new URL('lazy/{n}.js', new URL(BASE, document.baseURI))", []
        for m in L:
            t = lies(os.path.join(src, m))
            if a in t:
                wer.append(m)
                with open(os.path.join(src, m), 'w', encoding='utf8') as g: g.write(t.replace(a, f"new URL('lazy/{name}', document.baseURI)"))
        if len(wer) != 1: ende(f'naht.py LAZY: {n} is asked for by {wer or "nobody"}')
    with open(os.path.join(src, '_main.js'), 'w', encoding='utf8') as g:
        g.write(''.join("import './%s';\nimport 'data:text/javascript,window.PAVZ&&PAVZ(%%22%s%%22)';\n" % (m, m) for m in L))
    aus = os.path.join(BAU, 'garten.js')
    cmd = ['npx', '--yes', 'esbuild@0.24.0', os.path.join(src, '_main.js'), '--bundle', '--format=esm', '--target=es2020', '--charset=utf8', '--log-level=warning', '--log-limit=40', '--outfile=' + aus]
    cmd += drei(src)
    cmd += klein
    r = subprocess.run(cmd, cwd=BAU, capture_output=True, text=True)
    if r.returncode or r.stderr.strip():
        print((r.stdout + r.stderr)[:12000], file=sys.stderr)
        if r.returncode: sys.exit(1)
    # (V64, from viz3/build.py: a browser keeps a program whose letters all fit into one byte in half the memory. The umlauts do; dashes and quotation marks are written as numbers, which mean the same)
    # (and it begins when what an earlier visit worked out has been read, a second and a half later at the most: shell/head.html PAV_VORRAT)
    t = 'await (window.PAV_VORRAT && window.PAV_VORRAT.da);\n' + re.sub('[^\x00-\xff]', lambda m: json.dumps(m[0])[1:-1], lies(aus))
    with open(aus, 'w', encoding='utf8') as g: g.write(t)
    return aus, L


# ---- the lists of pictures, models and sounds: from the page one folder up ----
def listen():
    p = os.path.join(ziel, '..', 'index.html')
    if not os.path.exists(p): ende('there is no page one folder up (…/index.html): it holds the lists of the pictures and models')
    h = lies(p)
    aus = {}
    for n in ('TEXMAN', 'TEX2MAN', 'HDRIMAN', 'MODELMAN', 'SNDMAN', 'SKYMAN', 'CHARMAN', 'PLAYERMAN', 'PAV_BUILD'):
        m = re.search(r'^window\.%s=(.*);$' % n, h, re.M)
        if not m: ende(f'the page one folder up has no window.{n}')
        aus[n] = m.group(1)
    leer = {'SVMAN': 'null', 'SVMAN_B': 'null', 'VOICEMAN': '{"lines":[]}', 'VOICEX': '{"voices":{},"lines":[]}', 'PANOMAN': '{}', 'GIMAN_A': 'null', 'GIMAN_B': 'null', 'MUSICMAN': '[]', 'GEOMAN': '{}'}
    aus.update(leer)
    return ''.join(f'window.{k}={v};\n' for k, v in aus.items())


def leichte():
    """the lighter versions of the pictures (leicht/): copied into the folder, but only those made from the picture the website has today → { path: versions#mean colour }"""
    D = json.loads(lies(os.path.join(HIER, 'leicht', 'liste.json')))
    # going live, planer-live.yml fetches nothing of the website but the folder of the planner: git's list of its files says what the pictures are
    r = subprocess.run(['git', '-C', os.path.join(ziel, '..'), 'ls-tree', '-r', 'HEAD'], capture_output=True, text=True)
    git = {p: k.split()[2] for k, _, p in (z.partition('\t') for z in r.stdout.split('\n')) if p}
    aus, alt = {}, []
    for p, e in D.items():
        q = os.path.join(ziel, '..', p)
        if not (machen.sha(q) if os.path.exists(q) else git.get(p, '')).startswith(e['sha']): alt.append(p); continue
        teile = e['wie'].split()[0]
        for t in teile:
            f = os.path.join(ziel, 'leicht', t, machen.name(p))
            os.makedirs(os.path.dirname(f), exist_ok=True); shutil.copy2(machen.ziel(p, t), f)
        aus[p] = teile + ('#' + e['ton'] if 'ton' in e else '')
    if alt: print(f'planer: WARNING: {len(alt)} light pictures belong to an older original and are left out, the pictures themselves come (python3 viz3/planer/leicht/machen.py): ' + ', '.join(alt[:6]), file=sys.stderr)
    os.makedirs(os.path.join(ziel, 'leicht'), exist_ok=True)
    with open(os.path.join(ziel, 'leicht', 'liste.json'), 'w', encoding='utf8') as g: json.dump(aus, g, separators=(',', ':'))
    return aus


def seite(js):
    namen = [z.split('#', 1)[0].strip() for z in lies(os.path.join(VIZ, 'shell', 'parts.txt')).split('\n')]
    t = ''
    for n in namen:
        if not n or n in naht.SEITE_OHNE: continue
        eigen = os.path.join(HIER, 'schale', n)
        t += aendere('shell/' + n, lies(eigen if os.path.exists(eigen) else os.path.join(VIZ, 'shell', n)), naht.SEITE.get(n, []))
    t = t.replace('<!--CREDITS-->', '')
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(HIER, 'laden.js'), os.path.join(HIER, 'leicht_seite.js'), '--bundle', *klein, '--format=iife', '--target=es2020', '--charset=utf8', '--log-level=warning', '--outdir=' + BAU], cwd=VIZ, capture_output=True, text=True)
    if r.returncode: print(r.stdout + r.stderr, file=sys.stderr); sys.exit(1)
    lader = os.path.join(BAU, 'laden.js')
    # the show while the garden loads (schau.js): what draws one's own plot runs beside the page; its film and the pictures of its chapters (schau_schneiden.py), if they are there, and the
    # upright one for phones with its own (schau_hoch.py)
    schau = os.path.join(BAU, 'schau.js')
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(HIER, 'schau_arbeiter.js'), '--bundle', *klein, '--format=esm', '--target=es2020', '--charset=utf8', '--log-level=warning', '--outfile=' + schau], cwd=VIZ, capture_output=True, text=True)
    if r.returncode: print(r.stdout + r.stderr, file=sys.stderr); sys.exit(1)
    sname = 'lazy/schau-%s.js' % hashlib.sha1(open(schau, 'rb').read()).hexdigest()[:8]
    os.makedirs(os.path.join(ziel, 'lazy'), exist_ok=True); shutil.copy2(schau, os.path.join(ziel, sname))
    v = lambda f: '%s?v=%s' % (os.path.relpath(f, HIER).replace(os.sep, '/'), hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]) if os.path.exists(f) else ''
    bilder = lambda *d: {os.path.basename(f)[:-5]: v(f) for f in sorted(glob.glob(os.path.join(HIER, *d, '*.webp')))} or None
    film, hoch = os.path.join(HIER, 'schau', 'schau.mp4'), {'film': v(os.path.join(HIER, 'schau', 'hoch.mp4')), 'bilder': bilder('schau', 'hoch')}
    skript = lambda s: '<script>\n' + s.replace('</script', '<\\/script') + '\n</script>'
    kopf = '<!doctype html><html lang="de" data-look="ruhig" data-finger="an" data-figur="frei" data-stauden="nah"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">' + lies(os.path.join(HIER, 'app.html')) + skript(lies(os.path.join(HIER, 'wache.js')) + "\nwindow.ASSET_BASE='../';window.EZ_TREE_BASE='../tree/';window.PLANER=true;")
    # (the second language, if there is one: viz3/extra/planer-englisch/bauen.mjs; right behind the guard)
    englisch = os.path.join(ziel, 'sprache', 'kopf-3d.html')
    if os.path.exists(englisch): kopf = kopf.replace('</script>', '</script>' + lies(englisch), 1)
    # (and before all of them: a browser that is too old is told so)
    kopf = kopf.replace('<script>', skript(lies(os.path.join(HIER, 'zu_alt.js'))) + '<script>', 1)
    kopf += '</head><body>'
    ende_ = skript(listen()) + skript('window.LEICHT=%s;\n' % json.dumps(leichte(), separators=(',', ':')) + lies(os.path.join(BAU, 'leicht_seite.js')))
    ende_ += skript('window.PLANER_PROGRAMM=%s;Object.assign(window.PAV_BUILD,%s);window.PLANER_SCHAU=%s;window.PLANER_SCHAUFILM=%s;window.PLANER_SCHAUBILDER=%s;window.PLANER_SCHAUHOCH=%s;' % (json.dumps(js), json.dumps(marken(js)), json.dumps(sname), json.dumps(v(film)), json.dumps(bilder('schau')), json.dumps(hoch))) + skript(lies(lader))
    if t.count('<!--SCRIPTS-->') != 1: ende('shell: <!--SCRIPTS--> has to stand there once')
    return kopf + t.replace('<!--SCRIPTS-->', ende_) + '</body></html>'


# the program of the show while the garden loads: the first thing that page asks for
def sname_schau(ziel): return next('lazy/' + f for f in os.listdir(os.path.join(ziel, 'lazy')) if f.startswith('schau-'))


if __name__ == '__main__':
    p, L = programm()
    b = open(p, 'rb').read()
    js = 'garten-%s.js' % hashlib.sha1(b).hexdigest()[:8]
    shutil.copy2(p, os.path.join(ziel, js))
    with open(os.path.join(ziel, 'garten.html'), 'w', encoding='utf8') as g: g.write(seite(js))
    V = [z.split() for z in lies(os.path.join(HIER, 'vorrat.txt')).split('\n') if z.strip() and not z.startswith('#')]  # (a second word: „laptop“ or „handy“ only)
    weg = [v[0] for v in V if not os.path.exists(os.path.join(ziel, '..', v[0]))]
    if weg:
        # (going live, planer-live.yml fetches nothing of the website but the folder of the planner: then its list of files says what lies there)
        r = subprocess.run(['git', '-C', os.path.join(ziel, '..'), 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True)
        alle = set(r.stdout.split('\n'))
        weg = [v for v in weg if v not in alle]
    if weg: ende('vorrat.txt names files the website does not have any more: ' + ', '.join(weg))
    neben = [sname_schau(ziel), *sorted('lazy/' + f for f in os.listdir(os.path.join(ziel, 'lazy')) if f.startswith('ferne-'))]
    with open(os.path.join(ziel, 'vorrat.json'), 'w', encoding='utf8') as g: json.dump([js, *neben, *(['../' + v[0], v[1]] if len(v) > 1 else '../' + v[0] for v in V)], g, indent=0)
    print(f'planer: garten.html with {len(L)} modules, {len(b) // 1024} kB')
