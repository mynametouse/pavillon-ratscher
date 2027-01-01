#!/usr/bin/env python3
"""setzen.py: puts the public start page and the landing page of the test phase into the built website (docs/planer/startseite.md, landingpage.md). ../bauen.py does it for SEITE=offen,
alone it goes into a site that is built already:
    python3 viz3/planer/erprobung/startseite/setzen.py <folder>/seite [https://address]
<seite>/index.html is the start page, <seite>/mittesten.html the landing page: which of the two stands at the root is a switch in the administration (../../konto/dienst/tor.js). marke.json is
the one place for the product's name and its own domain (empty: the address the site is built for). <seite>/start/ holds style, scripts, pictures and film of both. They are written for the root
of the site: planer/, hilfe, datenschutz … lie beside them. Where the product film lies there as well (planer/film/, ../bauen.py puts it there), the pages offer it: <!--FILM--> … <!--/FILM-->,
and film.js."""
import hashlib, json, os, re, shutil, subprocess, sys
HIER = os.path.dirname(os.path.abspath(__file__)); VIZ = os.path.abspath(os.path.join(HIER, '../../..'))
EINGANG = os.path.join(VIZ, 'src/grund/ideen/id_eingang.js')  # (the entrance for ideas; as long as it is not there, the button leads to the example garden)
MARKE = json.load(open(os.path.join(HIER, 'marke.json'), encoding='utf8'))
SEITEN = {'index.html': 'index.html', 'mittesten.html': 'landung.html', 'video.html': 'video.html'}  # (…/video: the product film alone, where there is one; …/film/ is a folder of pictures)
TEILE = ('start.css', 'start.js', 'minute.js', 'landung.css')
lies = lambda *o: open(os.path.join(HIER, *o), encoding='utf8').read()


def dateien():
    return [*TEILE, *sorted(f'{o}/{f}' for o in ('bilder', 'film') for f in os.listdir(os.path.join(HIER, o)) if not f.startswith('.'))]


def packe(f, start):
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(HIER, f), '--bundle', '--format=esm', '--target=es2022', '--charset=utf8', '--log-level=warning', '--minify', f'--outfile={start}/{f}'], cwd=VIZ)
    if r.returncode: sys.exit(f'startseite/{f} does not build')


def seite(f):
    """a page with the pieces both have: index.html holds them (<!--TEIL x--> … <!--/TEIL-->), landung.html names them ({{TEIL x}})"""
    T = dict(re.findall(r'<!--TEIL (\w+)-->\n(.*?)<!--/TEIL-->', lies('index.html'), flags=re.S))
    return re.sub(r'\{\{TEIL (\w+)\}\}', lambda m: T[m[1]].rstrip(), lies(f))


def loeschen():
    """the day by which the addresses of the testers are gone: the same one the service keeps to (../dienst/schema.js)"""
    j, m, t = re.search(r"ENDE = '(\d{4})-(\d\d)-(\d\d)'", lies('..', 'dienst', 'schema.js')).groups()
    return f"{int(t)}. {'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split()[int(m) - 1]} {j}"


def setze(ziel, adresse=''):
    start = os.path.join(ziel, 'start'); shutil.rmtree(start, ignore_errors=True); os.makedirs(start)
    adresse = (MARKE['adresse'] or adresse).rstrip('/'); film = os.path.exists(os.path.join(ziel, 'planer', 'film', 'planer.mp4')); T = {z: seite(f) for z, f in SEITEN.items() if film or z != 'video.html'}; dazu = ['dabei.js', 'landung.js']
    if os.path.exists(EINGANG): dazu.append('ideen.js'); T['index.html'] = T['index.html'].replace(' id="idee"', ' id="idee" data-eingang')
    if film: dazu.append('film.js')
    for f in dazu: packe(f, start)
    s = int(re.search(r'dauer: (\d+)', open(os.path.join(VIZ, 'planer', 'film.js'), encoding='utf8').read())[1])
    # (the version changes with every byte of the pages: old pieces never meet new ones in a visitor's store)
    V = hashlib.sha1(b''.join(open(p, 'rb').read() for p in [os.path.join(HIER, f) for f in ('index.html', 'landung.html', 'video.html', 'marke.json', *dateien())] + [f'{start}/{f}' for f in dazu])).hexdigest()[:8]
    for f in dateien():
        os.makedirs(os.path.dirname(os.path.join(start, f)), exist_ok=True)
        if f.endswith('.js'): open(os.path.join(start, f), 'w', encoding='utf8').write(re.sub(r"'\./(minute|ideen|film)\.js'", rf"'./\1.js?v={V}'", lies(f)))
        else: shutil.copy2(os.path.join(HIER, f), os.path.join(start, f))
    for z, t in T.items():
        if not film: t = re.sub(r'<!--FILM-->.*?<!--/FILM-->', '', t, flags=re.S)
        W = {'NAME': MARKE['name'], 'V': V, 'ADRESSE': adresse, 'DAUER': f'{s // 60}:{s % 60:02d}', 'LOESCHEN': loeschen()}
        for k, v in W.items(): t = t.replace('{{' + k + '}}', v)
        t = re.sub(r'<!--.*?-->', '', t, flags=re.S)
        if '{{' in t: sys.exit(f'startseite/{SEITEN[z]}: a place is left open: ' + t[t.index('{{'):][:40])
        open(os.path.join(ziel, z), 'w', encoding='utf8').write(t)
    return V


if __name__ == '__main__': print('start page', setze(*sys.argv[1:3]), '→', sys.argv[1])
