"""papier.py: prints the garden of the film as the planner prints it, sheet by sheet → $ARBEIT/papier/blatt_##.png, and the sheets that lie on the table → tisch_#.png"""
import os, time
from PIL import Image
from drehen import BLAETTER, MORGEN, naturgarten
from ort import ARBEIT
from szene import Szene, browser
Z = ARBEIT + '/papier/'; os.makedirs(Z, exist_ok=True)
# the sheets on the table by the words they begin with: the planner prints more of them from time to time, and then they have other numbers (the cover is the first; of two parts the second is meant)
WORTE = {0: '', 4: 'Bauen und pflanzen', 8: 'Was Maße im Feld', 10: 'Material zum Bestellen'}


def drucke(b):
    s = Szene(b, 1280, 800); s.uhr(MORGEN); s.vorlage('naturgarten'); naturgarten(s, True)
    with s.pg.expect_popup(timeout=60000) as neu: s.E('GGPAPIER.drucke(); 0')
    w = neu.value; t = time.time()
    while time.time() - t < 300 and not s.E('GGPAPIER.S.fertig'): s.schritte(1); s.pg.wait_for_timeout(300)
    w.wait_for_timeout(1200); open(Z + 'heft.html', 'w', encoding='utf8').write(w.content()); s.sag('printed', s.E('GGPAPIER.S.fertig')); s.zu()
    c = b.new_context(viewport={'width': 900, 'height': 1200}, device_scale_factor=2); p = c.new_page(); p.goto('file://' + Z + 'heft.html'); p.wait_for_timeout(1500); L = p.query_selector_all('.blatt')
    for i, e in enumerate(L): e.screenshot(path=f'{Z}blatt_{i:02d}.png')
    T = [' '.join(e.inner_text().split()) for e in L]; c.close(); return T


def kraeftig(im, n):
    """ink on paper in the sun: thin grey lines would drown in the light, so what is dark gets darker (the cover's picture only a little)"""
    stufen = lambda s: lambda v: max(0, min(255, round((v - s) / (255 - s) * 255)))
    if n > 1: return im.point(stufen(135 if n == 4 else 95))
    o = im.point(lambda v: round(255 * (v / 255) ** 1.1)); k = round(im.height * .516)
    if n == 0: o.paste(im.crop((0, k, im.width, im.height)).point(stufen(95)), (0, k))
    return o


if __name__ == '__main__':
    with browser() as b: T = drucke(b)
    for n, *_ in BLAETTER:
        i = n and max((i for i, t in enumerate(T) if t.startswith(WORTE[n])), default=n)
        print(f'„{T[i][:40]}“: sheet {i + 1} of {len(T)}'); kraeftig(Image.open(f'{Z}blatt_{i:02d}.png').convert('RGB'), n).save(f'{Z}tisch_{n}.png')
