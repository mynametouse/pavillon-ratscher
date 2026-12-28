#!/usr/bin/env python3
"""V55: every planned tree and shrub alone on a meadow, seen from the ground before the sky – to judge its shape, and as its card in the library.

    bash tools/browser_lock.sh python3 tools/garten/gehoelz_karten.py                         # a sheet of all of them in June → out/gehoelz/bogen_6.jpg
    … --nur flieder,feige   --monat 4,6,10,1   --alter 15   --sorten baum,strauch,kletter      # some, in other months, at another age
    … --karten                                                                                # their cards: viz3/extra/garten-bilder/dist/gbau/bilder/pflanze-<id>.jpg (KARTEN below:
                                                                                              #   which, and the month one buys them for), then python3 tools/garten/bilder.py --index

Needs viz3/dist (python3 viz3/build.py --fast) and Pillow. Fruit and berries keep the cards of tools/garten/obst_karten.mjs.
"""
import argparse, base64, io, json, math, os, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'viz3', 'test'))
import lib
OUT = os.path.join(ROOT, 'out', 'gehoelz')
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
TAG = {1: 20, 2: 50, 3: 80, 4: 112, 5: 136, 6: 172, 7: 198, 8: 228, 9: 258, 10: 288, 11: 320, 12: 345}
# what is bought for its flowers or its autumn stands so on its card (tools/garten/bilder.py leaves these to this file; fruit and berries: obst_karten.mjs; forest trees: the same picture as
# the one that stands already, bilder.py WIE_HEUTE)
KARTEN = {'birke': 6, 'kugelahorn': 6, 'kugeltrompetenbaum': 6, 'amberbaum': 10, 'esskastanie': 6, 'zierkirsche': 4, 'blutpflaume': 6, 'zierapfel': 5, 'bergkiefer': 6, 'lebensbaum-smaragd': 6,
          'faecherahorn': 10, 'tulpenmagnolie': 4, 'feige': 7, 'kirschlorbeer': 6, 'glanzmispel': 6, 'buchsbaum': 6, 'stechpalme': 6, 'rhododendron': 5, 'bauernhortensie': 7, 'rispenhortensie': 8,
          'flieder': 5, 'forsythie': 4, 'sommerflieder': 8, 'weigelie': 6, 'pfeifenstrauch': 6, 'roter-hartriegel': 10, 'berberitze': 10, 'garteneibisch': 8, 'kletterrose': 6, 'clematis': 7,
          'efeu': 6, 'wilder-wein': 10, 'blauregen': 5}
RISPEN = {'flieder', 'blauregen', 'sommerflieder', 'rispenhortensie'}      # (on a small card a panicle is one bunch, not its hundred florets)
HILF = r"""window.GK = {
  blick(p, z, f) { const g = (a, b) => { const q = KERN.ground(a, b); return Number.isFinite(q) ? q : 0; }, dx = z[0] - p[0], dy = z[1] - p[1], e = g(p[0], p[1]) + p[2], t = g(z[0], z[1]) + z[2];
    GAME.view(p[0], p[1], e, (Math.atan2(dx, dy) * 180) / Math.PI, (Math.atan2(t - e, Math.hypot(dx, dy)) * 180) / Math.PI, f); return 0; },
  L: [], O: { month: 6 },
  setze(id, x, y, alter, monat) { const p = GPLAN.data.db.byId.get(id); GK.L = [{ p, x, y, age: alter, seed: 'k' + id, vis: true, picked: false }]; GK.O = { month: monat }; GP3D.sync(GK.L, GK.O); GPHOLZ.jetzt(); GP3D.sync(GK.L, GK.O);
    const s = GPLAN.M.sizeAt(p, alter, 'k' + id); return [s.h, s.w]; },
  alle(sorten) { return GPLAN.data.db.list.filter(p => sorten.includes({ laubbaum: 'baum', obstbaum: 'baum', nadelbaum: 'baum', strauch: 'strauch', kletter: 'kletter' }[(p.darstellung || {}).typ])).map(p => p.id); },
}; GP3D.neu = () => GP3D.sync(GK.L, GK.O); 0"""
B, H, FOV, AUGE = 620, 465, 46, 1.55
PLATZ, BLICK = (30.0, -19.0), math.radians(50)      # the meadow east of the garden, as tools/garten/bilder.py has it: field and hills behind, no tree, no building


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--nur', default=''); ap.add_argument('--monat', default='6'); ap.add_argument('--alter', type=float, default=15); ap.add_argument('--sorten', default='baum,strauch,kletter')
    ap.add_argument('--karten', action='store_true'); ap.add_argument('--port', type=int, default=9372); a = ap.parse_args(); os.makedirs(OUT, exist_ok=True)
    s = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(a.port), os.path.join(ROOT, 'viz3', 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    errs, bilder = [], {}
    try:
        with lib.browser() as b:
            pg = lib.page(b, B, H, errs, tier='mittel'); E = pg.evaluate; J = lambda q: json.loads(E('JSON.stringify(' + q + ')') or 'null')
            lib.garten(pg, a.port, '?gg&lage=echt&modus=garten&bauphase=0')
            for _ in range(300):
                if E("!!(window.GG && GG.on && GPLAN.ready && window.RATSCHER && RATSCHER.ready)"): break
                pg.wait_for_timeout(150); E("GAME.step(0.05); 0")
            E('window.GGNEU && GGNEU.zu && GGNEU.zu(); window.VERKEHR && (VERKEHR.autoOn(false), VERKEHR.clear()); 0'); E(HILF); o = PLATZ      # (no car on the road behind)
            E("GGANSICHT.geh('fuss', { sofort: true, x: %s, y: %s }); GAME.setView3 && GAME.setView3(false); document.body.classList.add('nur-bild'); 0" % (o[0], o[1] - 12)); lib.settle_light(pg)
            ids = [q for q in a.nur.split(',') if q] or (list(KARTEN) if a.karten else J('GK.alle(%s)' % json.dumps(a.sorten.split(','))))
            fov = J('GAME.cam.fov'); print('camera', fov); runde = {}
            for i in ids:
                for m in ([KARTEN.get(i, 6)] if a.karten else [int(q) for q in a.monat.split(',')]): runde.setdefault(m, []).append(i)
            for m in sorted(runde):
                E(f'LAUBJAHR.setze({TAG[m]}); BEWUCHS.set({{ doy: {174 if m in (6, 7) else TAG[m]} }}); 0')      # (the meadow is cut for hay on day 172)
                for _ in range(6): E('GAME.step(0.05); 0')
                lib.settle_light(pg)
                for i in runde[m]:
                    h, w = J(f"GK.setze('{i}', {o[0]}, {o[1]}, {a.alter}, {m})")
                    # as far off as the plant needs to fill the picture; a low one from a little nearer the ground
                    t = math.tan(math.radians(fov / 2)); d = max(1.2, max(h / 2, w / 2 * H / B * 1.1) / (0.42 * 2 * t) + w * 0.2); auge = min(AUGE, 0.5 + h * 0.42)
                    if d > 12: E(f'GAME.cam.fov = {2 * math.degrees(math.atan(t * d / 12))}; GAME.cam.updateProjectionMatrix(); 0'); d = 12          # (a tall tree with a wider angle: behind the camera stand the garden's houses)
                    E(f"GPBLNAH.S.an = {'false' if a.karten and i in RISPEN else 'true'}; GP3D.sync([], GK.O); 0")          # (not there while the camera walks past: its near flowers would stay)
                    E(f"GK.blick([{o[0] - d * math.sin(BLICK)}, {o[1] - d * math.cos(BLICK)}, {auge}], [{o[0]}, {o[1]}, {h * 0.47}], {FOV}); 0")
                    E('GP3D.sync(GK.L, GK.O); for (let k = 0; k < 40; k++) GAME.step(0.05); 0')          # (its flowers are built as one comes near, in small steps)
                    im = Image.open(io.BytesIO(base64.b64decode(E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.93); })()").split(',', 1)[1]))).convert('RGB')
                    bilder[(m, i)] = im; im.save(os.path.join(OUT, f'{i}_{m}.jpg'), quality=88)
                print('month', m, len(runde[m]), 'pictures', flush=True)
            print('shapes', J('GPHOLZ.zustand()')['gebaut'], 'longest', J('GPHOLZ.zustand()')['ms'], 'ms', [e for e in errs if e.startswith('PAGEERR')][:3])
    finally: s.terminate()
    if a.karten:
        for (m, i), im in bilder.items():
            c = im.resize((400, 300), Image.LANCZOS); q = 88
            while True:
                z = io.BytesIO(); c.save(z, 'JPEG', quality=q, optimize=True, progressive=True, subsampling='4:2:0')
                if len(z.getvalue()) <= 26000 or q <= 44: break
                q -= 3
            open(os.path.join(ZIEL, f'pflanze-{i}.jpg'), 'wb').write(z.getvalue())
    for m in sorted({k[0] for k in bilder}):
        L = [(i, im) for (mm, i), im in bilder.items() if mm == m]; n = 10; W, HH = 224, 168
        blatt = Image.new('RGB', (W * n, (HH + 13) * ((len(L) + n - 1) // n)), 'white'); dr = ImageDraw.Draw(blatt)
        for k, (i, im) in enumerate(L):
            x, y = (k % n) * W, (k // n) * (HH + 13); blatt.paste(im.resize((W, HH), Image.LANCZOS), (x, y)); dr.text((x + 3, y + HH), i, fill='black')
        blatt.save(os.path.join(OUT, f'bogen_{m}.jpg'), quality=90); print(os.path.join('out', 'gehoelz', f'bogen_{m}.jpg'), blatt.size)


if __name__ == '__main__': main()
