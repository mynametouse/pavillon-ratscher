#!/usr/bin/env python3
"""dateien.txt: the files of the published site with the first ten signs of the hash git gives each of them – „<hash> <path>“, one a line, sorted.
The worker beside the page on phones (viz3/extra/ohne-netz/dist/sw.js) tells by it which of the files it keeps are still the right ones.

    python3 tools/site/dateien.py <folder of the site>        live.yml before the site is pushed; the browser test on viz3/dist

Left out: other pages under the same address, and what no phone asks for in one visit (voices, the woods on the horizon)."""
import hashlib, os, re, sys

WEG = re.compile(r'^(\.git|planer|status|filme|vorschau|welt-test|pano|weltwald|piper)(/|$)|^snd/(voice|radio)(/|$)|^(README\.md|\.nojekyll|plan\.json|dateien\.txt|sw\.js|app\.js|pavillon-ratscher\.html|_files\.json|_pub\.json)$|\.mp4$')


def liste(ort):
    L = []
    for d, unter, dateien in os.walk(ort, followlinks=True):
        r = os.path.relpath(d, ort).replace(os.sep, '/')
        r = '' if r == '.' else r + '/'
        unter[:] = sorted(u for u in unter if not WEG.search(r + u))
        for n in dateien:
            p = r + n
            if WEG.search(p): continue
            f = os.path.join(d, n)
            h = hashlib.sha1(b'blob %d\0' % os.path.getsize(f))
            with open(f, 'rb') as q:
                for b in iter(lambda: q.read(1 << 20), b''): h.update(b)
            L.append((p, h.hexdigest()[:10]))
    # (V63: of the programs only the one the page names – the one of the version before still lies there for pages that are open)
    try: jetzt = re.search(r'src="(programm/[0-9a-f]+\.js)"', open(os.path.join(ort, 'index.html'), encoding='utf8').read())
    except OSError: jetzt = None
    return sorted(x for x in L if not x[0].startswith('programm/') or (jetzt and x[0] == jetzt[1]))


if __name__ == '__main__':
    ort = sys.argv[1]
    L = liste(ort)
    ziel = os.path.join(ort, 'dateien.txt')
    if os.path.islink(ziel): os.remove(ziel)  # (a helper's dist borrows the lead's files through links: written through one, the list landed in the lead's folder)
    with open(ziel, 'w', encoding='utf8') as f: f.write(''.join(f'{h} {p}\n' for p, h in L))
    print('dateien.txt:', len(L), 'files')
