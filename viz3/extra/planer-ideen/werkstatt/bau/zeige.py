#!/usr/bin/env python3
"""Shows a building plan (JSON, docs/planer/ideen.md „Die Bauanleitung“) from several sides, in three seconds and without the planner.

  python3 zeige.py plan.json [out.jpg] [--seiten foto,-30,35/12,180,215/25] [--foto photo.jpg --kamera cam.json]

--seiten   turn[/tilt[/distance]] in degrees about the thing, 0 = its front; „foto“ stands for the camera in cam.json: { von: [x,y,z], yaw, pitch, roll, f, cx, cy } in pixels of the photo
Prints one line of JSON: what was put right, triangles, pieces, the box. Needs what tools/bootstrap.sh installs (playwright, pillow).
"""
import argparse, base64, functools, http.server, io, json, os, shutil, subprocess, sys, tempfile, threading

HIER = os.path.dirname(os.path.abspath(__file__))
VIZ = os.path.normpath(os.path.join(HIER, '..', '..', '..', '..'))


def buendel(nach):
    """the page's program, three out of the repo, core/assets.js replaced by a few lines"""
    os.makedirs(os.path.join(nach, 'blick'), exist_ok=True)
    os.symlink(os.path.join(VIZ, 'planer', 'blick', 'stoff'), os.path.join(nach, 'blick', 'stoff'))
    open(os.path.join(nach, 'index.html'), 'w').write('<!doctype html><meta charset=utf8><link rel=icon href="data:,"><body><script type=module src=werk.js></script>')
    q = os.path.join(nach, 'src')
    for o in ('core', 'grund/ideen'):
        os.makedirs(os.path.join(q, o))
    for n in ('bau_plan', 'bau_form', 'bau_bild', 'bau_stoff', 'id_ort'):
        shutil.copy(os.path.join(VIZ, 'src', 'grund', 'ideen', n + '.js'), os.path.join(q, 'grund', 'ideen'))
    shutil.copy(os.path.join(HIER, 'assets.js'), os.path.join(q, 'core'))
    # (id_ort.js asks it whether this is the planner's own page: it is)
    open(os.path.join(q, 'core', 'save.js'), 'w').write('export const SAVE = { raum: "p" };')
    t = open(os.path.join(HIER, 'werk.js'), encoding='utf8').read().replace('../../../../src/', './')
    open(os.path.join(q, 'werk.js'), 'w', encoding='utf8').write(t)
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(q, 'werk.js'), '--bundle', '--format=esm', '--log-level=error', '--outfile=' + os.path.join(nach, 'werk.js')],
                       cwd=VIZ, capture_output=True, text=True, env={**os.environ, 'NODE_PATH': os.path.join(VIZ, 'node_modules')})
    if r.returncode:
        sys.exit(r.stderr)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('plan')
    a.add_argument('nach', nargs='?')
    a.add_argument('--seiten', default='')
    a.add_argument('--foto')
    a.add_argument('--kamera')
    a = a.parse_args()
    from PIL import Image
    from playwright.sync_api import sync_playwright
    nach = a.nach or os.path.splitext(a.plan)[0] + '.jpg'
    cam = json.load(open(a.kamera)) if a.kamera else None
    seiten = (a.seiten or ('foto,' if cam else '') + '-30,35,180,215/25').split(',')
    with tempfile.TemporaryDirectory() as ordner:
        buendel(ordner)

        class Still(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *_):
                pass

        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Still, directory=ordner))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        L = []
        with sync_playwright() as p:
            exe = '/opt/pw-browsers/chromium'
            b = p.chromium.launch(**({'executable_path': exe} if os.path.exists(exe) else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            s = b.new_page(viewport={'width': 1000, 'height': 800})
            s.on('pageerror', lambda e: print('FEHLER', e, file=sys.stderr))
            s.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
            s.wait_for_function('window.fertig')
            r = s.evaluate('t => baue(t)', open(a.plan, encoding='utf8').read())
            print(json.dumps(r, ensure_ascii=False))
            if r.get('fehler'):
                sys.exit(1)
            foto = Image.open(a.foto).convert('RGB') if a.foto else None
            if foto:
                L.append(foto)
            for v in seiten:
                if v == 'foto' and not cam:
                    continue
                if v == 'foto':
                    k = {'b': foto.width if foto else 1000, 'h': foto.height if foto else 1000, **cam}
                else:
                    q = [float(x) for x in v.split('/')]
                    k = {'b': 760, 'h': 680, 'turn': q[0], 'tilt': q[1] if len(q) > 1 else 14, 'dist': q[2] if len(q) > 2 else 2.5}
                L.append(Image.open(io.BytesIO(base64.b64decode(s.evaluate('k => bild(k)', k).split(',')[1]))))
            b.close()
        srv.shutdown()
    hoch = 620
    L = [i.resize((int(i.width * hoch / i.height), hoch), Image.LANCZOS) for i in L]
    reihen, breit = [[]], 0
    for i in L:
        if breit + i.width > 1900 and reihen[-1]:
            reihen.append([])
            breit = 0
        reihen[-1].append(i)
        breit += i.width + 8
    o = Image.new('RGB', (max(sum(i.width + 8 for i in z) for z in reihen), len(reihen) * (hoch + 8)), 'white')
    for j, z in enumerate(reihen):
        x = 0
        for i in z:
            o.paste(i, (x, j * (hoch + 8)))
            x += i.width + 8
    o.save(nach, quality=90)
    print(nach, file=sys.stderr)


main()
