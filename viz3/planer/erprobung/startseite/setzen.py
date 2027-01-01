#!/usr/bin/env python3
"""setzen.py: puts the public start page into the built website (docs/planer/startseite.md). ../bauen.py does it for SEITE=offen, alone it goes into a site that is built already:
    python3 viz3/planer/erprobung/startseite/setzen.py <folder>/seite
<seite>/index.html is the page, <seite>/start/ its style, script, pictures and film. The page is written for the root of the site: planer/, hilfe, datenschutz … lie beside it.
Where the product film lies there as well (planer/film/, ../bauen.py puts it there), the page offers it: <!--FILM--> … <!--/FILM--> in index.html, and film.js."""
import hashlib, os, re, shutil, subprocess, sys
HIER = os.path.dirname(os.path.abspath(__file__)); VIZ = os.path.abspath(os.path.join(HIER, '../../..'))
EINGANG = os.path.join(VIZ, 'src/grund/ideen/id_eingang.js')  # (the entrance for ideas; as long as it is not there, the button leads to the example garden)
NAME = 'Gartenplaner'  # the one place where the product's name stands (Falko gives it, F17)
TEILE = ('start.css', 'start.js', 'minute.js')


def dateien():
    return [*TEILE, *sorted(f'{o}/{f}' for o in ('bilder', 'film') for f in os.listdir(os.path.join(HIER, o)) if not f.startswith('.'))]


def packe(f, start):
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(HIER, f), '--bundle', '--format=esm', '--target=es2022', '--charset=utf8', '--log-level=warning', '--minify', f'--outfile={start}/{f}'], cwd=VIZ)
    if r.returncode: sys.exit(f'startseite/{f} does not build')


def setze(ziel, adresse='', name=NAME):
    start = os.path.join(ziel, 'start'); shutil.rmtree(start, ignore_errors=True); os.makedirs(start)
    t = open(os.path.join(HIER, 'index.html'), encoding='utf8').read(); dazu = []
    if os.path.exists(EINGANG): dazu.append('ideen.js'); t = t.replace(' id="idee"', ' id="idee" data-eingang')
    if os.path.exists(os.path.join(ziel, 'planer', 'film', 'planer.mp4')): dazu.append('film.js')
    else: t = re.sub(r'<!--FILM-->.*?<!--/FILM-->', '', t, flags=re.S)
    for f in dazu: packe(f, start)
    s = int(re.search(r'dauer: (\d+)', open(os.path.join(VIZ, 'planer', 'film.js'), encoding='utf8').read())[1])
    # (the version changes with every byte of the page: old pieces never meet new ones in a visitor's store)
    V = hashlib.sha1(b''.join(open(p, 'rb').read() for p in [os.path.join(HIER, f) for f in ('index.html', *dateien())] + [f'{start}/{f}' for f in dazu])).hexdigest()[:8]
    for f in dateien():
        os.makedirs(os.path.dirname(os.path.join(start, f)), exist_ok=True)
        if f.endswith('.js'): open(os.path.join(start, f), 'w', encoding='utf8').write(re.sub(r"'\./(minute|ideen|film)\.js'", rf"'./\1.js?v={V}'", open(os.path.join(HIER, f), encoding='utf8').read()))
        else: shutil.copy2(os.path.join(HIER, f), os.path.join(start, f))
    for k, v in {'NAME': name, 'V': V, 'ADRESSE': adresse.rstrip('/'), 'DAUER': f'{s // 60}:{s % 60:02d}'}.items(): t = t.replace('{{' + k + '}}', v)
    t = re.sub(r'<!--.*?-->', '', t, flags=re.S)
    if '{{' in t: sys.exit('startseite/index.html: a place is left open: ' + t[t.index('{{'):][:40])
    open(os.path.join(ziel, 'index.html'), 'w', encoding='utf8').write(t)
    return V


if __name__ == '__main__': print('start page', setze(sys.argv[1], *sys.argv[2:3]), '→', sys.argv[1])
