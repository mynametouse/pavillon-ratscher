#!/usr/bin/env python3
"""natur-stauden: the library's pictures of the perennials, herbs and vegetables, drawn from their models without a browser.

    nice -n 10 python3 tools/garten/stauden_karten.py                  # all the planner's plants that stand as models (gplan/gplan_3d.js KARTE)
    nice -n 10 python3 tools/garten/stauden_karten.py gruenkohl salbei  # only these

tools/garten/bilder.py photographs every entry in the running page; the plants' pictures were taken when a bed plant was two crossed cards (kale and lettuce looked like a
white cabbage). Here the same group of plants comes from tools/garten/stauden_bild.mjs (sun with its shadow, sky light, light through the leaves), on dug soil, on the day of the
year on which the kind looks its best. Writes viz3/extra/garten-bilder/dist/gbau/bilder/pflanze-<id>.jpg (400 x 300, at most 30 kB), one sheet of all to look at: --blatt out.png · --kb 12: at most so many kB each
"""
import io, json, os, re, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
B, H, MAX = 400, 300, 29500
# the day (of the year) of the picture: in flower, or as the harvest stands; else the middle of June
TAG = {'narzisse': 98, 'baerlauch': 126, 'schnittlauch': 156, 'walderdbeere': 166, 'gartenerdbeere': 168, 'pfluecksalat': 150, 'erbse': 180, 'buschbohne': 205, 'lavendel': 188,
       'tomate': 232, 'zucchini': 226, 'kuerbis': 262, 'sonnenblume': 224, 'phlox': 212, 'sonnenhut': 214, 'gruenkohl': 268, 'kartoffel': 172, 'moehre': 200, 'zwiebel': 190, 'lauch': 250,
       'knoblauch': 170, 'mangold': 200, 'rhabarber': 140, 'rosmarin': 122, 'thymian': 170, 'salbei': 168, 'ringelblume': 200, 'kapuzinerkresse': 230, 'schafgarbe': 190, 'akelei': 160,
       'minze': 205, 'dill': 196, 'petersilie': 180, 'liebstoeckel': 185, 'beinwell-bocking-14': 170, 'weissklee': 172, 'waldmeister': 130,
       # v27-arten: the forest garden's plants
       'giersch': 184, 'kuemmel': 148, 'suessdolde': 146, 'maedesuess': 196, 'guter-heinrich': 160, 'sauerampfer': 156, 'pastinake': 210, 'pimpinelle': 162, 'knoblauchsrauke': 130, 'taubnessel': 140,
       'brennnessel': 196, 'gundermann': 122, 'lungenkraut': 102, 'schluesselblume': 108, 'etagenzwiebel': 200, 'winterheckenzwiebel': 172, 'topinambur': 258, 'meerrettich': 180, 'dicke-bohne': 152,
       'zaunwicke': 176, 'feuerbohne': 214, 'taglilie': 196, 'fetthenne': 250, 'funkie': 206, 'rotklee': 180, 'straussenfarn': 180, 'suesslupine': 170, 'ewiger-kohl': 200,
       # V54: the plants found for the general planner (grund/klima/arten_neu.js)
       'beetrose': 178, 'rittersporn': 176, 'storchschnabel': 200, 'frauenmantel': 176, 'katzenminze': 166, 'steppensalbei': 164, 'herbstaster': 258, 'astilbe': 198, 'pfingstrose': 156,
       'bergenie': 116, 'herbstanemone': 222, 'margerite': 172, 'sonnenhut-gelb': 238, 'christrose': 40, 'chinaschilf': 262, 'lampenputzergras': 246, 'tulpe': 122, 'krokus': 80,
       'gurke': 216, 'paprika': 240, 'radieschen': 180, 'kohlrabi': 200, 'rote-bete': 200, 'spinat': 160, 'basilikum': 214, 'oregano': 214, 'fargesia': 190}
EL, FOV = 27.0, 30.0


def modelle():
    """{ id: [model, half its width, height] } – the planner's list and the models' measures from the page's own modules"""
    s = open(os.path.join(ROOT, 'viz3/src/gplan/gplan_3d.js'), encoding='utf8').read()
    t = s[s.index('const KARTE = {'):]
    paare = re.findall(r"^\s*'?([a-z0-9-]+)'?: '([a-z_]+)',", t[:t.index('};')], re.M)
    # (V54: … and those of grund/klima/arten_neu.js, which name their model themselves – as gplan_3d.js takes them)
    js = ("const { GBSTAUDEBAU: S } = await import('%s/viz3/src/gbau/gb_staude_bau.js'), { ARTENNEU: N } = await import('%s/viz3/src/grund/klima/arten_neu.js'); const P = %s, O = {}; "
          "for (const a of N.arten) if (/^(staude|gras|zwiebel)$/.test(a.darstellung.typ) && !P.some(q => q[0] === a.id)) P.push([a.id, N.mehr[a.id].modell]); for (const [i, a] of P) { const k = S.kennt(a); if (k) O[i] = [k, ...S.ARTEN[k].rahmen]; } "
          "console.log(JSON.stringify(O));") % (ROOT, ROOT, json.dumps(paare))
    r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def bild(pid, art, rx, h):
    n = 3 if rx > 0.55 else 5
    ab = rx * (1.15 if rx < 0.55 else 1.4)
    with tempfile.TemporaryDirectory() as tmp:
        f = os.path.join(tmp, 'b.png')
        q = subprocess.run(['node', '--no-warnings', os.path.join(ROOT, 'tools/garten/stauden_bild.mjs'), f] + [f'{art}:{TAG.get(pid, 166)}'] * n +
                           ['--beet', '--abstand', f'{ab / 0.72:.3f}', '--passend', '0.84', '--el', str(EL), '--b', str(B), '--h', str(H), '--ss', '3', '--fov', str(int(FOV)), '--fein', '1', '--winkel', '24'], capture_output=True, text=True)
        if not os.path.exists(f):
            print('FEHLT', pid, (q.stderr or q.stdout)[-300:]); return None
        im = Image.open(f).convert('RGB')
    for g in range(90, 28, -4):
        b = io.BytesIO(); im.save(b, 'JPEG', quality=g, optimize=True, progressive=True)
        if b.tell() <= MAX:
            break
    open(os.path.join(ZIEL, f'pflanze-{pid}.jpg'), 'wb').write(b.getvalue()); print(pid, art, n, 'Pflanzen', g, b.tell(), 'Bytes', flush=True)
    return im


def main(argv):
    global MAX
    blatt = argv[argv.index('--blatt') + 1] if '--blatt' in argv else None
    if '--kb' in argv: MAX = float(argv[argv.index('--kb') + 1]) * 1000   # v27-arten: smaller ones (all pictures together have 16 MB: tools/garten/bilder.py MAX_ALLE)
    nur = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] not in ('--blatt', '--kb'))]
    M = modelle(); L = [(i, *M[i]) for i in M if not nur or i in nur]; fertig = [(i, bild(i, a, rx, h)) for i, a, rx, h in L]
    if blatt:
        s = 6; W = Image.new('RGB', (s * B // 2, -(-len(fertig) // s) * H // 2))
        for k, (i, im) in enumerate(fertig):
            if im: W.paste(im.resize((B // 2, H // 2), Image.LANCZOS), (k % s * B // 2, k // s * H // 2))
        W.save(blatt)
    return 0 if all(im for _, im in fertig) else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
