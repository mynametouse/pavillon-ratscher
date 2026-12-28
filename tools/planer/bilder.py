#!/usr/bin/env python3
"""The pictures on the cards of the general garden planner – templates, corners, the welcome –, taken from the planner itself in its three
invented gardens (viz3/planer/beispiele/), so that nobody sees the houses of the garden the program was first made for.

    bash viz3/planer/bauen.sh viz3/dist/planer                          # first: the page as it is now, beside the website's textures (tools/bootstrap.sh)
    bash tools/browser_lock.sh python3 tools/planer/bilder.py           # all of them, one garden after the other (about a quarter of an hour without a graphics card)
    bash tools/browser_lock.sh python3 tools/planer/bilder.py --nur ecke-teich,v-abendgarten
    … --nur ecke-teich --in hang                                        # to compare: taken in that garden, into out/planer-bilder/hang/
    python3 tools/planer/bilder.py --blatt                              # no browser: one sheet of all of them, out/planer-bilder/blatt.jpg – look at it before they go in

They go to viz3/planer/beispiele/bilder/ (the build copies them to …/planer/beispiele/bilder/; which card shows which: viz3/planer/naht_bilder.py), WebP, at most 40 kB each:
    v-<template>-tag, -abend            ENTVORLAGEN.LISTE (src/entwurf/entwurf_vorlagen.js), from the place one is led to (GGFERTIG.platz), in the evening from the second one where that
                                        has the fire (ABEND2); the tile „Vorlagen“ of the welcome is v-abendgarten-abend                       480 × 288
    ecke-<corner>-tag, -abend           GBSZENEN.LISTE, at its best place on the plot; how each is looked at comes from viz3/test/natur_szenen.py
    ding-<type>                         the few single things whose picture on the website shows more than the thing (naht_bilder.py EIGEN)
Checked by viz3/test/unit/planer_bilder.test.mjs (complete, small, none left over) and viz3/test/planer_worte.py (none of the other garden's is asked for).
"""
import argparse, ast, base64, glob, json, os, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TEST = os.path.join(ROOT, 'viz3', 'test')
ZIEL = os.path.join(ROOT, 'viz3', 'planer', 'beispiele', 'bilder')
OUT = os.path.join(ROOT, 'out', 'planer-bilder')
sys.path[:0] = [TEST, os.path.join(ROOT, 'viz3', 'planer')]
import naht_bilder
B, H = 480, 288
# where each one shows best what it is (all others: on flat land); looked at on 27. and 28.12.2026
WO = {
    'l-form': 'ecke-insel-pilz ecke-insel-schatten v-wassergarten v-modern v-familiengarten v-rosengarten v-landhaus',
    # (V57: two small plots, for the templates made for such: src/grund/entwuerfe/entw_muster.js KLEIN)
    'innenhof': 'v-hof',
    'handtuch': 'v-gartenzimmer',
    'hang': 'ecke-insel-bach ecke-bachbank ecke-bachspiel v-abendgarten v-haengematte v-japanisch v-naturgarten v-tafelgarten v-waldgarten v-skandinavisch',
}
# (in the evening they are looked at where the fire burns or the candles stand)
ABEND2 = ['familiengarten']
KLEIN = ('innenhof', 'handtuch')
wo = lambda n: next((g for g, L in WO.items() if n in L.split()), 'eben')


def aus(datei, *namen):
    """constants of a test of the other garden, by their names (the file is a script: it is read, not run)"""
    raum = {}
    with open(os.path.join(TEST, datei), encoding='utf8') as f: baum = ast.parse(f.read())
    for k in baum.body:
        if isinstance(k, ast.Assign) and getattr(k.targets[0], 'id', '') in namen: exec(compile(ast.Module([k], []), datei, 'exec'), raum)
    return [raum[n] for n in namen]


def node(js):
    return subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], cwd=ROOT, check=True, capture_output=True, text=True).stdout


def schlicht(b):
    """A WebP without the colour profile the browser puts in (sRGB, as without it): only the picture's own part."""
    i = b.index(b'VP8 ', 12); teil = b[i:i + 8 + int.from_bytes(b[i + 4:i + 8], 'little')]; teil += b'\0' * (len(teil) & 1)
    return b'RIFF' + (4 + len(teil)).to_bytes(4, 'little') + b'WEBP' + teil


NAH, SICHT, HELP = aus('natur_szenen.py', 'NAH', 'SICHT', 'HELP')
HELP2 = r"""window.PBILD = {
  // the picture as it stands, small: WebP, as good as it gets below 36 kB; and how much it shows (a plain or black one: nothing)
  // (nah: so much of it stays – on a card as wide as a thumb a whole garden is mostly sky)
  foto(b, h, nah = 1) { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'), W = Math.round(c.width * nah), H = Math.round((W * h) / b); k.width = b; k.height = h;
    const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, (c.width - W) / 2, (c.height - H) * (nah < 1 ? 0.72 : 0.5), W, H, 0, 0, b, h);
    let u, q = 0.86; do { u = k.toDataURL('image/webp', q); q -= 0.05; } while ((u.length - 23) * 0.75 > 36000 && q > 0.4); return JSON.stringify([u, NSZ.streu(k)]); },
  // everything that was set stands there with its own shape
  fertig: () => NSZ.fertig(GBAU.state.items.map(i => i.id)),
  // where grass grows is worked out a little every frame: done before the picture
  gras() { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && BWKARTE.tick && n < 20000) { BWKARTE.tick(); n++; } },
  leer() { for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); if (GPLAN.plannedClear) GPLAN.plannedClear(); GG.waehle(null); GG.arm(null); },
  fuss(p) { GGANSICHT.geh('fuss', { sofort: true, x: p.x, y: p.y, yaw: p.yaw }); },
  blick(p) { GAME.view(p.x, p.y, KERN.ground(p.x, p.y) + 1.62, p.yaw, -7, 58); },
  // things whose old picture showed more than the thing, in the flat garden: strings of lights at dusk before the house, through the apple tree's crown; others on the lawn
  ding(n) { const k = n.replace('lichterkette-frei-', ''); if (k === n) { GBAU.add(n, -1, -7, {}); return; }
    GGZEICHNEN.neu('lichterkette-frei', k === 'baum' ? [[-9.2, -9.6], [-5.9, -8.6]] : [[-3.4, 2.6], [1.4, 2.6]], { kette: k }, { b: 0.2 }); },
  dingBlick(n) { if (!/^lichterkette/.test(n)) return GAME.orbit(152, 24, 5.4, [-1, -7, 0.75]); const b = /-baum$/.test(n) ? [-7.6, -4.6, 180, 12] : [-1, -1.1, 0, 15]; GAME.view(b[0], b[1], KERN.ground(b[0], b[1]) + 1.6, b[2], b[3], 52); },
}; 0"""


def blatt(ordner=ZIEL):
    """all of them on one sheet, with their names"""
    from PIL import Image, ImageDraw
    L = sorted(glob.glob(os.path.join(ordner, '*.webp'))); n, w, h = 8, 240, 144
    S = Image.new('RGB', (n * (w + 4), (len(L) + n - 1) // n * (h + 15)), 'white'); d = ImageDraw.Draw(S)
    for i, p in enumerate(L):
        x, y = i % n * (w + 4), i // n * (h + 15)
        S.paste(Image.open(p).convert('RGB').resize((w, h)), (x, y)); d.text((x + 2, y + h + 2), os.path.basename(p)[:-5], fill='black')
    os.makedirs(OUT, exist_ok=True); S.save(os.path.join(OUT, 'blatt.jpg'), quality=82)
    print(f'{len(L)} pictures, {sum(os.path.getsize(p) for p in L) // 1024} kB → {os.path.relpath(OUT, ROOT)}/blatt.jpg')


def garten(b, port, name, L, ordner):
    """the pictures L of the ones that are taken in this invented garden; what did not work → list"""
    t0 = time.time(); fehler = []; errs = []
    ctx = b.new_context(viewport={'width': 2 * B, 'height': 2 * H}); ctx.add_init_script(f"for (const k of ['beispiel-{name}', '{name}']) localStorage.setItem('gp-' + k + '-tier', 'mittel')")
    pg = ctx.new_page()
    if name in KLEIN:
        paket = node(f"const {{ ENTWMUSTER }} = await import('./viz3/src/grund/entwuerfe/entw_muster.js'); console.log(JSON.stringify(ENTWMUSTER.KLEIN['{name}'].paket()))")
        pg.route(f'**/planer/beispiele/{name}.json', lambda r: r.fulfill(body=paket, content_type='application/json'))
    pg.on('pageerror', lambda e: errs.append('page error ' + str(e)[:200])); E = pg.evaluate;
    # (a tree without its needles looks like a dead one: every picture and model of the website has to be there)
    pg.on('response', lambda r: r.status >= 400 and errs.append(f'{r.status} {r.url[-80:]}')); J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg', wait_until='load')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000); pg.wait_for_timeout(1200)

    def schritte(n, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')

    def warte(sek=25):
        t = time.time()
        while time.time() - t < sek:
            schritte(4)
            if E('PBILD.fertig()'): return True
            pg.wait_for_timeout(100)
        return False

    def licht():
        for _ in range(80):
            schritte(1)
            if E('!window.DN || !DN.active || DN.ready()'): break
            pg.wait_for_timeout(100)
        E('window.DN && DN.active && DN.update(true)'); schritte(2)

    def foto(datei):
        E('PBILD.gras()'); schritte(2); u, streu = json.loads(E(f'PBILD.foto({B}, {H}, {0.8 if datei.startswith("v-") else 1})')); d = schlicht(base64.b64decode(u.split(',')[1]))
        if streu < 9: fehler.append(f'{datei}: shows nothing ({streu:.0f})'); return
        with open(os.path.join(ordner, datei + '.webp'), 'wb') as f: f.write(d)
        print(f'  {time.time() - t0:5.0f} s  {datei}  {len(d) // 1024} kB', flush=True)

    def dort(p):
        E(f'PBILD.fuss({json.dumps(p)})'); schritte(12); pg.wait_for_timeout(200); schritte(4); E(f'PBILD.blick({json.dumps(p)})')

    E('window.FREEZE = true'); E(HELP); E(HELP2)
    E("GAME.setView3 && GAME.setView3(false); GGSONNE.jahreszeit('sommer'); GBAU.view('3d'); NSZ.uhr(17); 0"); schritte(8); E('GPLAN.loadData().then(() => 0)'); licht()
    WINTER = J('GBSZENEN.LISTE.filter(z => z.winter).map(z => z.id)')
    print(f'{name}: {time.time() - t0:.0f} s until it stands there, level {E("GAME.RENDER.tier")}', flush=True)
    for n in L:
        try:
            if n.startswith('ding-'):
                abend = 'kette' in n
                if abend: E('NSZ.uhr(21.9); 0'); licht()
                E(f"PBILD.ding('{n[5:]}'); 0")
                if not warte(): fehler.append(f'{n}: not all of it came'); continue
                if abend: E('window.GGABEND && GGABEND.alle(true); 0'); schritte(20)
                E(f"PBILD.dingBlick('{n[5:]}'); 0"); schritte(6); E(f"PBILD.dingBlick('{n[5:]}'); 0"); foto(n)
                if abend: E('window.GGABEND && GGABEND.alle(null); NSZ.uhr(17); 0'); licht()
            elif n.startswith('v-'):
                z = n[2:]; E(f"ENTEIN.zeige('{z}'); 0"); t = time.time()
                while time.time() - t < 180 and not E(f"ENTEIN.stand.gezeigt === '{z}' && !ENTEIN.stand.wird && !GGIDEEN.laeuft"): schritte(2); pg.wait_for_timeout(200)
                p, p2 = J('GGFERTIG.platz(0)'), J('GGFERTIG.platz(1)')
                if not p or not warte(60): fehler.append(f'{n}: {json.dumps(J("ENTEIN.stand"))[:200]}, {p}'); continue
                # (what its house is painted like belongs to the plot, not to the template)
                E('NSZ.uhr(16.2); 0'); licht(); dort(p); foto(n + '-tag'); q = p2 if z in ABEND2 and p2 else p
                E('GGFERTIG.abend(true); NSZ.uhr(21.75); 0'); licht(); dort(q); schritte(8); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); schritte(16)
                E(f'PBILD.blick({json.dumps(q)})'); foto(n + '-abend'); E('GGFERTIG.abend(false); NSZ.uhr(17); 0'); licht()
            else:
                z = n[5:]; kalt = z in WINTER; alt = z.startswith('insel-')
                if kalt: E("GGSZENEN.anblick('winter'); 0")
                if alt: E('GPLAN.setAge && GPLAN.setAge(5); 0')
                E(f'NSZ.uhr({13 if kalt else 15}); 0'); licht(); q = J(f"NSZ.setz('{z}', 1, 0)")
                if not q or not q['n'] or not warte(): fehler.append(f'{n}: {json.dumps(q, ensure_ascii=False)[:200]}'); continue
                m = min(q['r'], 3.6); s = SICHT.get(z) or ((-24, max(2.1, m * 0.62), 1.5, 0.6, 58) if z in NAH else (28, m + 1.1, 1.62, 0.55, 54))
                v = f"NSZ.blick({json.dumps({k: q[k] for k in ('x', 'y', 'az')})}, {s[0]}, {s[1]}, {s[2]}, {s[3]}, {s[4]}); 0"
                E(v); schritte(10); pg.wait_for_timeout(200); schritte(6); E(v); foto(n + '-tag')
                # (half an hour after sunset, every candle, lantern and fire of it burns: gg/gg_szenen.js anblick)
                E('NSZ.uhr(16.45); 0' if kalt else 'GGSZENEN.abend(true); 0'); licht(); schritte(20)
                if z == 'kino':  # (in the evening the film runs)
                    E(f"(L => {{ const d = L.map(id => GBAU.state.items.find(t => t.id === id)).find(t => t && t.typ === 'freiluftkino'), X = d && window.GGSPASS && GGSPASS.ding(d.id); if (X) {{ X.z.stelle = 31; GGSPFILM.start(X); }} }})({json.dumps(q['ids'])}); 0"); schritte(24)
                E(v); foto(n + '-abend')
                E("GGSZENEN.anblick(''); 0")
        except Exception as ex: fehler.append(f'{n}: {str(ex)[:300]}')
        E('PBILD.leer(); 0'); schritte(3)
    ctx.close()
    return fehler + [f'{name}: {e}' for e in dict.fromkeys(errs)]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=9371); ap.add_argument('--nur', default=''); ap.add_argument('--in', dest='nur_in', default='', choices=['', 'eben', 'hang', 'l-form', *KLEIN]); ap.add_argument('--blatt', action='store_true'); a = ap.parse_args()
    if a.blatt: return blatt()
    import lib, run
    nur = [n for n in a.nur.split(',') if n]; ordner = os.path.join(OUT, a.nur_in) if a.nur_in else ZIEL; os.makedirs(ordner, exist_ok=True); server = None; fehler = []
    # what there is, asked of the program's own lists
    alle = json.loads(node("""
        const { GBSZENEN } = await import('./viz3/src/gbau/gb_szenen.js'), { ENTVORLAGEN } = await import('./viz3/src/entwurf/entwurf_vorlagen.js');
        console.log(JSON.stringify([...ENTVORLAGEN.LISTE.map(v => 'v-' + v.id), ...GBSZENEN.LISTE.map(z => 'ecke-' + z.id)]));""")) + ['ding-' + k for k in naht_bilder.EIGEN]
    fremd = [n for n in nur if n not in alle]
    if fremd: sys.exit('there is no ' + ', '.join(fremd))
    if not run.port_open(a.port):
        server = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(a.port), os.path.join(ROOT, 'viz3', 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            if run.port_open(a.port): break
            time.sleep(0.2)
    try:
        with lib.browser() as b:
            for name in ('eben', 'l-form', 'hang', *KLEIN):
                L = [n for n in nur or alle if (a.nur_in or wo(n)) == name]
                if L: fehler += garten(b, a.port, name, L, ordner)
    finally:
        if server: server.terminate()
    blatt(ordner)
    for f in fehler: print('FAIL', f)
    sys.exit(1 if fehler else 0)


if __name__ == '__main__': main()
