# natur-tagebuch (23.12.2026): the building diary – photos at the place they were taken from, beside the model, only in this browser. The „photos“ are
# made here from the model itself (a hut being built in May, July and October, each from a slightly other place, graded and grained like a photo, with
# a camera's notes put in by hand: time, lens – and a place, which must never turn up anywhere). With the real mouse and real files:
#   an empty book · a photo chosen: day and lens read, reduced to 1600 px, no notes left in it · a page written, read, turned · the place found with two
#   spots in the photo and the same two in the model · the next photos „from here“ · slider, blend, time-lapse, „so soll es werden“ · standpoints, hours
#   and costs beside the plan · the booklet on A4 (heft.pdf) · the file out (opened with Python's zipfile) and in · the camera points in the garden · a full store: said, nothing lost ·
#   nothing leaves the browser · the frame's keys stay away · everything as before afterwards.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9221 --serve natur_tagebuch
# Pictures in out/natur_tagebuch/.
import sys, os, json, time, base64, struct, io, zipfile, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('natur_tagebuch')
ck = lib.Checks('natur_tagebuch')
T0 = time.time()

def exif(zeit, b35, w, h):
    """a camera's notes as a phone writes them: orientation, time, lens, size – and the place (50.49° N, 10.74° E)"""
    def ifd(ein, start):
        kopf, daten, p = struct.pack('<H', len(ein)), b'', start + 2 + 12 * len(ein) + 4
        for tag, typ, n, wert in ein:
            if isinstance(wert, bytes):
                kopf += struct.pack('<HHII', tag, typ, n, p + len(daten)); daten += wert
            elif typ == 3: kopf += struct.pack('<HHIHH', tag, typ, n, wert, 0)
            else: kopf += struct.pack('<HHII', tag, typ, n, wert)
        return kopf + b'\0\0\0\0' + daten
    z = zeit.encode() + b'\0'; eins = lambda e, g: ifd([(0x0112, 3, 1, 1), (0x0132, 2, 20, b'2031:01:01 00:00:00\0'), (0x8769, 4, 1, e), (0x8825, 4, 1, g)], 8)
    n0 = len(eins(0, 0)); e0 = 8 + n0
    e = ifd([(0x9003, 2, 20, z), (0xa002, 4, 1, w), (0xa003, 4, 1, h), (0xa405, 3, 1, b35)], e0); g0 = e0 + len(e)
    rat = lambda *v: b''.join(struct.pack('<II', a, b) for a, b in v)
    g = ifd([(1, 2, 2, 0x4e), (2, 5, 3, rat((50, 1), (29, 1), (24, 1))), (3, 2, 2, 0x45), (4, 5, 3, rat((10, 1), (44, 1), (24, 1)))], g0)
    t = b'II*\0' + struct.pack('<I', 8) + eins(e0, g0) + e + g
    return b'\xff\xe1' + struct.pack('>H', len(t) + 8) + b'Exif\0\0' + t

HELP = r"""window.TB = {
  // the model from (x, y) as a photo: the middle of the canvas, 4 : 3 or 3 : 4, larger than what is kept, graded and grained
  foto(k, hoch, breit) { window.FOVX = k.fov; GAME.setView3 && GAME.setView3(false); GAME.view(k.x, k.y, k.z, k.yaw, k.pitch, k.fov); GAME.shot();
    const cv = document.querySelector('#stage canvas'), a = hoch ? 3 / 4 : 4 / 3, h = cv.height, w = Math.round(h * a), c = document.createElement('canvas'); c.height = breit / a; c.width = breit; const g = c.getContext('2d');
    g.filter = 'contrast(1.14) saturate(1.2) sepia(.16) brightness(1.05)'; g.imageSmoothingQuality = 'high'; g.drawImage(cv, (cv.width - w) / 2, 0, w, h, 0, 0, c.width, c.height); g.filter = 'none';
    const v = g.createRadialGradient(c.width / 2, c.height / 2, c.height * .35, c.width / 2, c.height / 2, c.width * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,12,0,.38)'); g.fillStyle = v; g.fillRect(0, 0, c.width, c.height);
    const n = document.createElement('canvas'); n.width = n.height = 256; const q = n.getContext('2d'), D = q.createImageData(256, 256); let s = 7; for (let i = 0; i < D.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const r = (s >> 9) & 255; D.data[i] = D.data[i + 1] = D.data[i + 2] = r; D.data[i + 3] = 13; } q.putImageData(D, 0, 0);
    g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, c.width, c.height); delete window.FOVX; return c.toDataURL('image/jpeg', .9); },
  tag(j, m, t, h, min) { DN.e0 = Date.UTC(j, m - 1, t) / 864e5 - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60 + min; CLOCK.ui(); },
  // a place to stand 10 m from the hut that sees buildings of today behind it and no tree close by
  stand(id) { const it = GBAU.state.items.find(q => q.id === id), S = GPLAN.site(), out = []; const drin = (p, L) => GBREGELN.inP(p, L);
    for (let a = 0; a < 360; a += 10) { const w = a * Math.PI / 180, d = 10.5, x = it.x + Math.sin(w) * d, y = it.y + Math.cos(w) * d, yaw = (a + 180) % 360;
      if (S.buildings.some(b => drin([x, y], b.foot)) || Math.abs(STREAM.across(x, y)) < 3) continue; let n = 0, baum = 0;
      const winkel = (X, Y) => ((Math.atan2(X - x, Y - y) * 180 / Math.PI - yaw + 540) % 360) - 180;
      const Z = new Set(); for (const b of S.buildings) { const c = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]), e = Math.hypot(c[0] - x, c[1] - y); if (b.key !== 'pavillon' && Math.abs(winkel(...c)) < 25 && e > 9 && e < 34) Z.add(b.key); }
      for (const t of S.trees) { const e = Math.hypot(t[0] - x, t[1] - y); if (e < 16 && Math.abs(winkel(t[0], t[1])) < 34) baum += e < 6 ? 3 : 1; if (e < 2) baum += 9; }
      out.push({ a, x, y, yaw, n: Z.size, baum, q: Math.min(2, Z.size) * 3 - baum }); }
    return out.sort((p, q) => q.q - p.q)[0]; },
  // corners of today's things as the true camera sees them: found by asking the model through the stage's own picker (30 × 11 spots since V26 – at 15 × 8 there were four to
  // six corners, and on 23.12.2026 two of them above each other were the best pair; the spots go to and fro across the picture, so that a slow machine sees all of it too)
  ecken(k, a) { const S = GGTBBLICK.S, alt = [S.k, S.a]; S.k = k; S.a = a; const L = []; const t0 = performance.now(); for (let i = 1; i < 31 && performance.now() - t0 < 60000; i++) for (let j = 1; j < 12; j++) { const t = GGTBBLICK.treffer((i * 13 % 31) / 31, j / 16); if (t && t.ecke && t.tiefe > 4 && t.tiefe < 45) { const b = GGTBKAM.bild(k, a, t.p); if (b[0] > .04 && b[0] < .96 && b[1] > .04 && b[1] < .96) L.push({ p: t.p, u: b[0], v: b[1], t: t.tiefe }); } } [S.k, S.a] = alt; return L; },
  // how far things lie from where the photo has them (share of the photo's height) – the ground 6 to 20 m ahead, the hut's corners
  versatz(k, w, a) { let m = 0; const f = GGTBKAM.achsen({ ...w, pitch: 0, roll: 0 }); for (const [v, s, z] of [[7, -2, 0], [9, 2, 1.5], [12, -3, 2.5], [15, 4, 0], [20, 0, 3]]) { const P = [w.x + f.f[0] * v + f.r[0] * s, w.y + f.f[1] * v + f.r[1] * s, z], A = GGTBKAM.bild(w, a, P), B = GGTBKAM.bild(k, a, P); m = Math.max(m, B[2] > 0 ? Math.hypot((A[0] - B[0]) * a, A[1] - B[1]) : 9); } return m; },
  // where a thing stands behind the new photo: in the model as the camera of now sees it, or in the earlier photo (taken by the true camera W) as it lies there
  hinten(P, W) { const S = GGTBBLICK.S, T = S.vorlage; if (!T) { const b = GGTBKAM.bild(S.k, S.a, P); return TB.seite(b[0], b[1]); } const a = T.w / T.h, o = GGTBKAM.bild(W, a, P), z = GGTBKAM.durch(GGTBKAM.abbildung(S.k, S.a, T.kam, a, S.o.tiefe || 12), o[0] * a, o[1]); return TB.seite(z[0] / S.a, z[1]); },
  seite(u, v) { const p = GGTBBLICK.seite(u, v), b = document.getElementById('ggtbk').getBoundingClientRect(); return [b.left + p[0], b.top + p[1]]; },
}; 0"""

with lib.browser() as b:
    errs, fremd = [], []
    ctx = b.new_context(viewport={'width': 1366, 'height': 680}, accept_downloads=True); pg = ctx.new_page(); lib.preset(pg, 'mittel')
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')
    def warte(cond, sec=40):
        t = time.time()
        while time.time() - t < sec:
            if E(f'!!({cond})'): return True
            steps(1); time.sleep(0.12)
        print('note not reached:', cond[:150], flush=True); return False
    def bild(name):
        E("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"); time.sleep(0.45); lib.page_shot(pg, OUT, name, 60000); print('  ', name, round(time.time() - T0), 's', flush=True)
    def druck(sel, n=0):
        q = pg.locator(sel).nth(n)
        try: q.click(timeout=6000)
        except Exception as ex: print('note click by script', sel, repr(ex)[:90], flush=True); q.evaluate('e => e.click()')
    def waehle(sel, F, n=0):
        with pg.expect_file_chooser(timeout=20000) as fc: druck(sel, n)
        fc.value.set_files(F)
    def teil(name, f):
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:260] for e in neu[:4]]))
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E(HELP); steps(8); E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0"); lib.settle_light(pg)
    Z = {}
    pg.on('request', lambda r: fremd.append(r.method + ' ' + r.url) if not r.url.startswith((f'http://localhost:{port}/', 'blob:', 'data:')) or r.method != 'GET' else None)

    def szene():
        # a hut on open ground with buildings of today behind it; the draft's own place for it
        fr = J("""(() => { const S = GPLAN.site(), T = S.trees, inP = GBREGELN.inP, out = []; for (let x = -34; x < 34; x += 1) for (let y = -46; y < 34; y += 1) { let ok = true; for (let i = -3; ok && i <= 3; i += 1.5) for (let j = -3; ok && j <= 3; j += 1.5) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => inP(p, b.foot))) ok = false; } if (!ok) continue;
          let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y) - t[2]); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y) - 1); let b = 1e9; for (const q of S.buildings) if (q.key !== 'pavillon') for (const p of q.foot) b = Math.min(b, Math.hypot(p[0] - x, p[1] - y)); if (b > 4 && b < 14) out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 4); })()""")
        x, y = fr[0][0], fr[0][1]; i = E(f"GBAU.add('laube', {x}, {y}, {{ az: GBLAGE.lies(90), o: {{}} }})"); E("GG.waehle(null); 0"); steps(20); time.sleep(0.4); steps(4)
        s = J(f"TB.stand({i})"); print('hut', i, fr[0], 'stand', s, flush=True)
        g = E(f"KERN.ground({s['x']}, {s['y']}) || 0"); Z.update(hut=i, x=x, y=y, name=E(f"GBAU.built(GBAU.state.items.find(q => q.id === {i})).facts.name"))
        W = dict(x=s['x'], y=s['y'], z=g + 1.62, yaw=s['yaw'], pitch=-3.0, roll=0, fov=52.0); r = math.radians(W['yaw'])
        rechts = lambda m, dy, dp: dict(W, x=W['x'] + math.cos(r) * m, y=W['y'] - math.sin(r) * m, yaw=(W['yaw'] + dy) % 360, pitch=W['pitch'] + dp)
        Z['kam'] = [W, rechts(0.35, 3.0, -1.0), rechts(-0.3, -2.5, 0.6)]
        n = E(f"GBAUFBAU.phasenVon(GB3D.LIVE.get({i}).B).length"); T = [((2026, 5, 9, 10, 42), 1), ((2026, 7, 18, 17, 20), min(3, n - 1)), ((2026, 10, 4, 15, 5), None)]
        # focal length „as with 35 mm film“ of that angle of view, as a phone rounds it
        b35 = round(21.633 / (math.tan(math.radians(52) / 2) * math.sqrt(1 + (4 / 3) ** 2))); Z['F'] = []
        for k, (d, ph) in enumerate(T):
            E(f"GBAUFBAU.zeige({i}, {json.dumps(ph)}); TB.tag({d[0]}, {d[1]}, {d[2]}, {d[3]}, {d[4]}); 0"); steps(10); lib.settle_light(pg); steps(4)
            u = E(f"TB.foto({json.dumps(Z['kam'][k])}, false, 2400)"); j = base64.b64decode(u.split(',')[1]); j = j[:2] + exif(f'{d[0]}:{d[1]:02d}:{d[2]:02d} {d[3]:02d}:{d[4]:02d}:12', b35, 2400, 1800) + j[2:]
            Z['F'].append(j); open(os.path.join(OUT, f'foto_{k + 1}.jpg'), 'wb').write(j); print('photo', k + 1, len(j) // 1024, 'kB', round(time.time() - T0), 's', flush=True)
        # an upright one from somewhere else, without any notes
        E("TB.tag(2026, 5, 23, 18, 30); 0"); steps(6); lib.settle_light(pg); hoch = dict(rechts(3.2, -14, 2), fov=60.0); u = E(f"TB.foto({json.dumps(hoch)}, true, 1200)"); Z['hoch'] = base64.b64decode(u.split(',')[1]); Z['khoch'] = hoch
        E(f"GBAUFBAU.zeige({i}, null); TB.tag(2026, 6, 1, 11, 0); GGANSICHT.geh('vogel', {{ sofort: true, ganz: true }}); 0"); steps(10); lib.settle_light(pg)
        Z['vor'] = J("({ mode: GAME.P.mode, tgt: GAME.P.tgt, r: GAME.P.r, e0: DN.e0, t: CLOCK.t, n: GAME.R.info.programs.filter(p => !p.pavAnkunft).length })")
        ck('three photos of a hut being built, with a camera’s notes', len(Z['F']) == 3 and all(b'2026:' in f[:900] for f in Z['F']), '')

    def leer():
        warte("GGTAGEBUCH.speicher.art", 20); ck('kept in the browser', E("GGTAGEBUCH.speicher.art") == 'browser', E("GGTAGEBUCH.speicher.art"))
        ck('a place in the window „Werkzeuge“, with a sentence', E("GG.funktionen().some(f => f.id === 'tagebuch' && /Tagebuch$/.test(f.name) && f.satz.length > 10)"), ''); bild('01_leiste')
        lib.werkzeug(pg, 'tagebuch', timeout=15000); warte("GGTAGEBUCH.an && document.querySelector('#ggtb .gg-tb-anfang')"); bild('02_leer')
        t = E("document.querySelector('#ggtb').textContent"); ck('empty: what it is for, and the sentence about who sees it', 'Das erste Foto' in t and 'Nichts wird hochgeladen' in t and 'weder gelesen noch gespeichert' in t, '')
        v = E("GG.ansichtNow()"); pg.keyboard.press('Tab'); pg.keyboard.press('r'); steps(2); ck('the workplace’s keys do nothing behind the open book', E("GG.ansichtNow()") == v and E("GGTAGEBUCH.an"), v)

    def schreiben():
        waehle('#ggtb [data-tb="dazu"]', [{'name': 'IMG_2041.jpg', 'mimeType': 'image/jpeg', 'buffer': Z['F'][0]}])
        warte("GGTAGEBUCH.alle().length === 1 && document.querySelector('#ggtb .gg-tb-titel')", 60); warte("(m => m && m.naturalWidth > 0)(document.querySelector('#ggtb .gg-tb-foto img'))")
        e = J("GGTAGEBUCH.alle()[0]"); f = e['fotos'][0]; ck('day and hour come out of the photo', e['tag'] == '2026-05-09' and e['zeit'] == '10:42' and 'aus dem Foto' in E("document.querySelector('#ggtb .rechts').textContent"), json.dumps(e)[:300])
        ck('at most 1600 px, its lens noted', max(f['w'], f['h']) == 1600 and abs(f['w'] / f['h'] - 4 / 3) < 0.01 and 20 < (f['b35'] or 0) < 40, json.dumps(f))
        roh = base64.b64decode(E(f"GGTAGEBUCH.speicher.bild('{f['id']}').then(b => new Promise(r => {{ const x = new FileReader(); x.onload = () => r(x.result.split(',')[1]); x.readAsDataURL(b); }}))"))
        ck('the picture kept holds nothing of the camera’s notes – no time, no place', roh[:2] == b'\xff\xd8' and b'Exif' not in roh and b'2026:05' not in roh and b'GPS' not in roh, f'{len(roh) // 1024} kB')
        ck('… nor does the entry', not any(w in json.dumps(e).lower() for w in ('gps', 'lat', 'lon"', '50.49', '10.74')), '')
        bild('03_schreiben'); pg.fill('#ggtb [data-f="titel"]', 'Fundament für die Laube'); pg.fill('#ggtb [data-f="text"]', 'Christoph hat den Bagger mitgebracht, bis Mittag waren die Löcher ausgehoben. Danach Kies hinein, verdichtet und die Steine gesetzt.\n\nMit der Schnur über Kreuz gemessen: vier Millimeter Unterschied. Das reicht.\n\nMorgen kommt das Holz.')
        druck('#ggtb [data-wetter="heiter"]'); pg.fill('#ggtb [data-f="grad"]', '17'); pg.fill('#ggtb [data-f="stunden"]', '6:30'); pg.fill('#ggtb [data-f="kosten"]', '84,50')
        o = J("[...document.querySelectorAll('#ggtb [data-f=\"bau\"] option')].map(o => [o.value, o.textContent])"); pg.select_option('#ggtb [data-f="bau"]', f"bau:{Z['hut']}"); ck('the draft’s buildings and those of today to choose from', [f"bau:{Z['hut']}", Z['name']] in o and any(v.startswith('bestand:') for v, _ in o), json.dumps(o, ensure_ascii=False)[:400])
        bild('04_geschrieben'); druck('#ggtb [data-tb="fertig"]'); warte("!GGTAGEBUCH.U.edit && document.querySelector('#ggtb .gg-tb-werte')"); e = J("GGTAGEBUCH.alle()[0]")
        ck('kept as written', e['stunden'] == 6.5 and e['kosten'] == 84.5 and e['wetter'] == 'heiter' and e['grad'] == 17 and e['bau']['id'] == Z['hut'] and e['titel'] == 'Fundament für die Laube', json.dumps(e, ensure_ascii=False)[:400])
        t = E("document.querySelector('#ggtb .rechts').textContent"); ck('to read: the day in words, the sums so far beside the plan', 'Samstag, 9. Mai 2026' in t and '84,50 €' in t and 'von etwa' in t, t[-200:]); bild('05_seite')

    def paar(P, W, alt):
        # one pair with the real mouse: the spot in the photo where the true camera has it, then the same thing behind it where it now stands
        b0 = J(f"GGTBKAM.bild({json.dumps(W)}, GGTBBLICK.S.a, {json.dumps(P)})"); q = J(f"TB.seite({b0[0]}, {b0[1]})"); pg.mouse.move(q[0] - 20, q[1] - 9); pg.mouse.click(*q); steps(1)
        return q, J(f"TB.hinten({json.dumps(P)}, {json.dumps(alt)})")

    def ausrichten(k, stueck, name=None):
        W = Z['kam'][k]; steps(3); E('GAME.shot()')
        if 'ecken' not in Z:
            L = J(f"TB.ecken({json.dumps(W)}, 4 / 3)"); print('corners', len(L), 'rays', J("GGTBBLICK.S.n"), flush=True)
            # (only what all three photos show: they are taken from slightly other places, and one corner stood at the very edge of the first)
            da = lambda K, e: (lambda q: 0.03 < q[0] < 0.97 and 0.03 < q[1] < 0.97)(J(f"GGTBKAM.bild({json.dumps(K)}, 4 / 3, {json.dumps(e['p'])})")); L = [e for e in L if all(da(K, e) for K in Z['kam'])]; print('in all three photos', len(L), flush=True)
            best = max(((a, c) for a in L for c in L), key=lambda z: math.hypot((z[0]['u'] - z[1]['u']) * 4 / 3, z[0]['v'] - z[1]['v']) - 0.01 * abs(z[0]['t'] - z[1]['t']))
            Z['ecken'] = [best[0]['p'], best[1]['p']]; Z['alleEcken'] = L; ck('corners of today’s things to hold on to', len(L) >= 4 and math.hypot((best[0]['u'] - best[1]['u']) * 4 / 3, best[0]['v'] - best[1]['v']) > 0.3, json.dumps(best)[:300])
        if stueck:
            # the small plan: a click a metre beside where one really stood, drawn into the direction one looked
            m = J(f"(() => {{ const s = document.querySelector('.gg-tbk-mini'), r = s.getBoundingClientRect(), M = GGTBBLICK.S.mini, f = r.width / s.viewBox.baseVal.width, a = M.zu({W['x']} + 0.8, {W['y']} - 0.7), y = {W['yaw'] + 5} * Math.PI / 180, b = M.zu({W['x']} + 0.8 + Math.sin(y) * 14, {W['y']} - 0.7 + Math.cos(y) * 14); return [[r.left + a[0] * f, r.top + a[1] * f], [r.left + b[0] * f, r.top + b[1] * f]]; }})()")
            pg.mouse.move(*m[0]); pg.mouse.down(); pg.mouse.move((m[0][0] + m[1][0]) / 2, (m[0][1] + m[1][1]) / 2); pg.mouse.move(*m[1]); pg.mouse.up(); steps(2)
            k0 = J("GGTBBLICK.S.k"); ck('a click and a drag in the small plan put one there', math.hypot(k0['x'] - W['x'], k0['y'] - W['y']) < 1.7 and abs((k0['yaw'] - W['yaw'] + 540) % 360 - 180) < 9, json.dumps(k0)); bild(name + '_a')
        v0 = E(f"TB.versatz(GGTBBLICK.S.k, {json.dumps(W)}, 4 / 3)")
        for i, P in enumerate(Z['ecken']):
            if i == 0 and (stueck or k == 2): e0 = J(f"GGTBKAM.bild({json.dumps(W)}, GGTBBLICK.S.a, {json.dumps(P)})"); p0 = J(f"TB.seite({e0[0]}, {e0[1]})"); pg.mouse.move(p0[0] + 3, p0[1] + 2); steps(1); ck('a glass at the pointer', E("!document.querySelector('.gg-tbk-lupe').hidden"), ''); bild((name or f'08_foto_{k + 1}') + '_lupe')
            q, r = paar(P, W, Z['kam'][k - 1] if k else W)
            if i == 0 and (stueck or k == 2): warte("GGTBBLICK.S.vorlage || GGTBBLICK.S.schnapp", 30); pg.mouse.move(r[0] - 9, r[1] + 4); steps(1); bild((name or f'08_foto_{k + 1}') + '_b')
            pg.mouse.move(r[0] - 15, r[1] + 6); pg.mouse.click(*r); steps(16)
            print('   pair', i + 1, [round(v) for v in q + r], J("({ n: GGTBBLICK.S.paare.length, halb: !!GGTBBLICK.S.halb, erg: GGTBBLICK.S.erg && { guete: GGTBBLICK.S.erg.guete, rms: GGTBBLICK.S.erg.rms, weg: GGTBBLICK.S.erg.weg }, p: GGTBBLICK.S.paare.map(p => p.p), ms: GGTBBLICK.S.n.ms })"), flush=True)
        z = J("({ k: GGTBBLICK.S.k, erg: GGTBBLICK.S.erg, n: GGTBBLICK.S.paare.length })"); v1 = E(f"TB.versatz(GGTBBLICK.S.k, {json.dumps(W)}, 4 / 3)")
        ck(f'photo {k + 1}: two pairs, and the photo lies on the model', z['n'] == 2 and z['erg']['guete'] == 'gut' and v1 < (0.08 if k == 0 else 0.11), json.dumps({'vorher': round(v0, 3), 'nachher': round(v1, 3), 'k': z['k'], 'soll': W})[:600])
        if stueck: bild(name + '_c'); E("GGTBBLICK.S.mix = 50; GGTBBLICK.S.q.mix.value = 50; GGTBBLICK.lege()"); bild(name + '_d')

    def finden():
        druck('#ggtb [data-tb="richte"]'); warte("GGTBBLICK.an && GGTBBLICK.S.art === 'finden' && GGTBBLICK.S.q.a.naturalWidth > 0"); steps(4); lib.settle_light(pg)
        ck('the garden of today behind the photo, in the light of that day', E("GGANSICHT.vorherAn") and E("DN.e0 + Math.floor(CLOCK.t / 1440)") == E("Date.UTC(2026, 4, 9) / 864e5"), '')
        w = E("document.querySelector('#ggtbk .gg-tbk-wort').textContent"); ck('it leads: first where one stood, then a spot in the photo', 'Wo hast du gestanden' in w, w)
        ausrichten(0, True, '06_finden'); n = E("document.querySelector('#ggtbk [data-tbk-name]').value"); pg.fill('#ggtbk [data-tbk-name]', 'Blick zur Laube'); druck('#ggtbk [data-tbk="fertig"]')
        warte("!GGTBBLICK.an && GGTAGEBUCH.standpunkte().length === 1 && document.querySelector('#ggtb .gg-tb-ort b')"); s = J("GGTAGEBUCH.standpunkte()[0]"); W = Z['kam'][0]
        ck('the standpoint is kept where one stood', s['name'] == 'Blick zur Laube' and math.hypot(s['kam']['x'] - W['x'], s['kam']['y'] - W['y']) < 1.6 and n.startswith('Blick '), json.dumps([n, s['kam']]))
        ck('afterwards the garden is as it was: view, day, draft', J("[GAME.P.mode, DN.e0, CLOCK.t, GGANSICHT.vorherAn]") == [Z['vor']['mode'], Z['vor']['e0'], Z['vor']['t'], False], json.dumps(J("[GAME.P.mode, DN.e0, CLOCK.t, GGANSICHT.vorherAn]"))); bild('07_seite_standpunkt')

    def spaeter():
        T = [('Balken stehen', 'Zu dritt aufgestellt. Die Eckpfosten sind im Lot, die Pfetten liegen. Beim letzten Kopfband hat es angefangen zu tröpfeln, aber da war das Meiste geschafft.', 'bedeckt', '19', '14', '612', 1), ('Fertig bis auf den Anstrich', 'Die Tür schließt. Im Winter kommt das Regal hinein, gestrichen wird im Frühjahr.', 'sonne', '15', '9,5', '143,20', 2)]
        for titel, text, w, grad, std, eur, k in T:
            E("GGTAGEBUCH.vergleiche(GGTAGEBUCH.standpunkte()[0].id)"); warte("GGTBBLICK.an && GGTBBLICK.S.art === 'vergleich'"); steps(3)
            waehle('#ggtbk [data-tbk="neu"]', [{'name': f'IMG_{3000 + k}.jpg', 'mimeType': 'image/jpeg', 'buffer': Z['F'][k]}])
            warte("GGTBBLICK.an && GGTBBLICK.S.art === 'finden' && GGTBBLICK.S.q.a.naturalWidth > 0", 60); steps(4); lib.settle_light(pg); ck('the earlier photo lies behind the new one', bool(E("GGTBBLICK.S.vorlage && !GGTBBLICK.S.q.b.hidden")), ''); ausrichten(k, False)
            if k == 1:
                druck('#ggtbk [data-tbk-hinten="modell"]'); druck('#ggtbk [data-tbk-mit]'); steps(3); ck('… and the model with the draft, for what stands on the photo already', E("!GGTBBLICK.S.vorlage && !GGANSICHT.vorherAn"), ''); bild('08_mit_entwurf')
                druck('#ggtbk [data-tbk-mit]'); druck('#ggtbk [data-tbk-hinten="foto"]'); ck('back to the earlier photo', E("!!GGTBBLICK.S.vorlage && GGANSICHT.vorherAn && getComputedStyle(document.querySelector('#ggtbk .gg-tbk-mit')).display === 'none'"), '')
            ck(f'photo {k + 1} is known to belong to that standpoint', E("GGTBBLICK.S.fs.sp") == E("GGTAGEBUCH.standpunkte()[0].id"), ''); druck('#ggtbk [data-tbk="fertig"]'); warte("!GGTBBLICK.an && document.querySelector('#ggtb .gg-tb-titel')")
            pg.fill('#ggtb [data-f="titel"]', titel); pg.fill('#ggtb [data-f="text"]', text); druck(f'#ggtb [data-wetter="{w}"]'); pg.fill('#ggtb [data-f="grad"]', grad); pg.fill('#ggtb [data-f="stunden"]', std); pg.fill('#ggtb [data-f="kosten"]', eur); pg.select_option('#ggtb [data-f="bau"]', f"bau:{Z['hut']}")
            druck('#ggtb [data-tb="fertig"]'); warte("!GGTAGEBUCH.U.edit")
        # a page without a photo, one with an upright photo of its own
        E("GGTAGEBUCH.neu({}).then(id => GGTAGEBUCH.aendere(id, { tag: '2026-05-16', titel: 'Holz geholt', text: 'Zwölf Balken und die Schalung vom Sägewerk, zwei Fuhren mit dem Anhänger.', stunden: 3, kosten: 388, bau: { art: 'bau', id: %d, typ: 'laube', name: 'Gartenlaube', x: null, y: null, entw: 'A' } }, true)).then(() => GGTAGEBUCH.fertig())" % Z['hut'])
        E("GGTAGEBUCH.oeffne({ seite: 'blatt' })"); steps(1); druck('#ggtb .gg-tb-kopf [data-tb="neu"]'); warte("GGTAGEBUCH.U.edit"); waehle('#ggtb [data-tb="dazu"]', [{'name': 'Abend.jpg', 'mimeType': 'image/jpeg', 'buffer': Z['hoch']}]); warte("GGTAGEBUCH.alle().some(e => e.fotos.some(f => f.h > f.w))", 60)
        t = E("document.querySelector('#ggtb .gg-tb-zeitvon').textContent"); ck('a photo without notes: the day of the file, and it asks', 'stimmt das' in t, t); pg.fill('#ggtb [data-f="tag"]', '2026-05-23'); pg.fill('#ggtb [data-f="zeit"]', '18:30'); pg.fill('#ggtb [data-f="titel"]', 'Feierabend am Bungalow'); druck('#ggtb [data-tb="fertig"]'); warte("!GGTAGEBUCH.U.edit && GGTAGEBUCH.alle().length === 5"); bild('09_hochformat')
        L = J("GGTAGEBUCH.alle().map(e => [e.tag, e.titel])"); ck('five pages in the order of the days', [q[0] for q in L] == ['2026-05-09', '2026-05-16', '2026-05-23', '2026-07-18', '2026-10-04'], json.dumps(L, ensure_ascii=False))
        ck('three photos of one standpoint, May, July, October', J("GGTBREIN.reihenWorte(GGTAGEBUCH.standpunkte()[0].R)") == ['Mai', 'Juli', 'Oktober'], '')

    def vergleichen():
        E("GGTAGEBUCH.oeffne({ seite: 'blatt', id: GGTAGEBUCH.alle()[3].id })"); warte("document.querySelectorAll('#ggtb .gg-tb-folge button').length === 3 && [...document.querySelectorAll('#ggtb img[data-bild]')].every(m => m.naturalWidth > 0)"); bild('10_seite_reihe')
        druck('#ggtb .gg-tb-ort .gg-tb-b'); warte("GGTBBLICK.an && GGTBBLICK.S.art === 'vergleich' && GGTBBLICK.S.q.a.naturalWidth > 0"); steps(12); lib.settle_light(pg); druck('#ggtbk [data-tbk-art="schieber"]'); steps(4)
        z = J("({ art: GGTBBLICK.wahl.art, i: GGTBBLICK.S.i, re: GGTBBLICK.S.re, vor: GGANSICHT.vorherAn, n: document.querySelectorAll('#ggtbk .gg-tbk-f').length })"); ck('the July photo beside the model with the draft', z['i'] == 1 and z['re'] == 'entwurf' and not z['vor'] and z['n'] == 4, json.dumps(z)); bild('11_schieber')
        r = J("GGTBBLICK.S.r"); y = r['y'] + r['h'] * 0.6; pg.mouse.move(r['x'] + r['w'] * 0.5, y); pg.mouse.down(); pg.mouse.move(r['x'] + r['w'] * 0.4, y); pg.mouse.move(r['x'] + r['w'] * 0.25, y); pg.mouse.up(); steps(1)
        ck('the line between them follows the hand', abs(E("GGTBBLICK.S.teil") - 0.25) < 0.01 and abs(E("GGTBBLICK.S.q.halb.getBoundingClientRect().width / GGTBBLICK.S.r.w") - 0.25) < 0.01, E("GGTBBLICK.S.q.halb.style.width")); bild('12_schieber_links')
        pg.select_option('#ggtbk [data-tbk-re]', 'f2'); steps(3); warte("GGTBBLICK.S.q.b.naturalWidth > 0"); E("GGTBBLICK.S.teil = .5; GGTBBLICK.lege()"); bild('12a_foto_foto')
        pg.select_option('#ggtbk [data-tbk-re]', 'heute'); steps(3); ck('… or the garden of today', E("GGANSICHT.vorherAn"), ''); bild('13_heute'); druck('#ggtbk [data-tbk-art="blende"]'); steps(3); E("(r => { r.value = 45; r.dispatchEvent(new Event('input', { bubbles: true })); })(document.querySelector('#ggtbk [data-tbk-mix]'))"); pg.select_option('#ggtbk [data-tbk-re]', 'entwurf'); steps(3); bild('14_ueberblendet')
        druck('#ggtbk [data-tbk-art="film"]'); steps(4); warte("GGTBBLICK.S.q.film && GGTBBLICK.S.q.film.every(m => m.naturalWidth > 0)"); a = E("GGTBBLICK.S.film.t"); steps(10); ck('the time-lapse runs by itself', E("GGTBBLICK.S.film.t") > a + 0.3, str([a, E("GGTBBLICK.S.film.t")]))
        for name, t in (('15_film_mai', 0.4), ('16_film_blende', 2.25), ('17_film_juli', 3.6), ('18_film_soll', 9.9)):
            E(f"GGTBBLICK.S.film.an = false; GGTBBLICK.S.film.t = {t}; GGTBBLICK.lege()"); steps(1); bild(name)
        ck('it ends with what it shall become', 'So soll es werden' in E("document.querySelector('#ggtbk .gg-tbk-film b').textContent") and E("GGTBBLICK.S.q.film.every(m => +m.style.opacity === 0)"), '')
        # every photo fills the picture: no edge of one wanders through the film
        v = J("""(() => { const Z = GGTBBLICK.S.zk; return { fov: Z.kam.fov, voll: GGTBBLICK.S.o.fotos.map(f => { const I = GGTBKAM.umkehr(GGTBKAM.abbildung(Z.kam, 4 / 3, f.kam, f.w / f.h, GGTBBLICK.S.tiefe)); return [[0, 0], [4 / 3, 0], [4 / 3, 1], [0, 1]].every(q => { const p = GGTBKAM.durch(I, q[0], q[1]); return p[2] > 0 && p[0] > -1e-4 && p[0] < f.w / f.h + 1e-4 && p[1] > -1e-4 && p[1] < 1.0001; }); }) }; })()""")
        ck('the time-lapse shows what all photos show: each of them fills the picture', all(v['voll']) and v['fov'] > 35, json.dumps(v))
        # how still the pictures lie on each other: the same corners, photo by photo, in the picture of the film
        s = J("""(() => { const F = GGTBBLICK.S.o.fotos, Z = GGTBBLICK.S.zk, W = %s, P = %s, wo = i => { const H = GGTBKAM.abbildung(Z.kam, 4 / 3, F[i].kam, F[i].w / F[i].h, GGTBBLICK.S.tiefe); return P.map(p => { const b = GGTBKAM.bild(W[i], 4 / 3, p); return GGTBKAM.durch(H, b[0] * 4 / 3, b[1]); }); }, A = wo(0); return F.map((f, i) => Math.max(...wo(i).map((z, k) => Math.hypot(z[0] - A[k][0], z[1] - A[k][1])))); })()""" % (json.dumps(Z['kam']), json.dumps([q['p'] for q in Z['alleEcken'][:40]])))
        # (six hundredths of the picture's height: the photos are hung up by the two corners of today's garden that lie furthest apart, and since V23b the houses
        # have other corners than those this was measured with – 0.053 with them, each photo within its own bounds above)
        ck('the photos lie on each other although each was taken a little beside the other', max(s) < 0.06, json.dumps([round(v, 4) for v in s])); pg.keyboard.press('Escape'); warte("!GGTBBLICK.an && !document.getElementById('ggtb').hidden"); ck('Esc: back in the book, the garden as before', J("[GAME.P.mode, DN.e0, CLOCK.t]") == [Z['vor']['mode'], Z['vor']['e0'], Z['vor']['t']], '')

    def seiten():
        druck('#ggtb [data-tb-seite="reihen"]'); warte("document.querySelector('#ggtb .gg-tb-reihe')"); bild('19_standpunkte')
        k = J("[...document.querySelectorAll('#ggtb .gg-tb-kp')].map(g => { const a = g.querySelector('circle').getBoundingClientRect(), t = g.querySelector('text:not(.n)').getBoundingClientRect(), b = document.querySelector('#ggtb .rechts').getBoundingClientRect(); return [g.textContent, a.width > 0 && t.left >= b.left && t.right <= b.right && t.top >= b.top && t.bottom <= b.bottom]; })"); ck('beside the photos the garden with every standpoint, the name on the page', len(k) == 1 and k[0][1] and 'Blick zur Laube' in k[0][0], json.dumps(k, ensure_ascii=False))
        druck('#ggtb [data-tb-seite="summe"]'); warte("document.querySelector('#ggtb .gg-tb-gesamt')"); bild('20_summen'); m = J("[...document.querySelectorAll('#ggtb .gg-tb-monate span')].map(e => [e.querySelector('small').textContent, e.querySelector('b').textContent, Math.round(e.querySelector('i').getBoundingClientRect().height)])")
        ck('hours month by month, as high as they are many', [q[0] for q in m] == ['Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt'] and [q[1] for q in m] == ['9,5', '', '14', '', '', '9,5'] and m[1][2] == 0 and abs(m[0][2] / max(1, m[2][2]) - 9.5 / 14) < 0.03, json.dumps(m))
        t = E("document.querySelector('#ggtb .gg-tb-buch').textContent"); s = J("GGTBREIN.summen(GGTAGEBUCH.alle(), GGTAGEBUCH.plan())"); h = [q for q in s['je'] if q.get('plan')]
        ck('hours and costs per building beside the plan', len(h) == 1 and h[0]['stunden'] == 33 and abs(h[0]['kosten'] - 1227.7) < 0.01 and h[0]['plan']['std'] > 0 and '33' in t and '1.227,70' in t, json.dumps(s['ges']) + json.dumps(h)[:400])
        # the same on a large screen
        pg.set_viewport_size({'width': 1920, 'height': 1080}); steps(2); druck('#ggtb [data-tb-seite="reihen"]'); warte("document.querySelector('#ggtb .gg-tb-kp')"); bild('20a_gross_standpunkte'); E("GGTAGEBUCH.oeffne({ seite: 'blatt', id: GGTAGEBUCH.alle()[0].id })"); steps(2); warte("(m => m && m.naturalWidth > 0)(document.querySelector('#ggtb .gg-tb-foto img'))"); bild('20b_gross_seite')
        u = J("['.links', '.rechts'].map(k => { const s = document.querySelector('#ggtb ' + k), b = s.getBoundingClientRect(); return [...s.children].filter(e => e.getBoundingClientRect().height > 0).every(e => { const r = e.getBoundingClientRect(); return r.bottom <= b.bottom + 1 && r.right <= b.right + 1; }); })"); ck('on a large screen everything stays on its page', all(u), json.dumps(u)); pg.set_viewport_size({'width': 1366, 'height': 680}); steps(2)
        druck('#ggtb [data-tb-seite="blatt"]'); warte("GGTAGEBUCH.U.seite === 'blatt'"); E("GGTAGEBUCH.oeffne({ seite: 'blatt', id: GGTAGEBUCH.alle()[3].id })"); steps(1); time.sleep(0.4); a = E("GGTAGEBUCH.U.id"); pg.keyboard.press('ArrowLeft'); steps(1); time.sleep(0.4); ck('the arrow keys turn the pages', E("GGTAGEBUCH.U.id") != a, '')

    def heft():
        # the booklet: a window with A4 sheets, as a PDF to look at; nothing runs over a sheet
        with pg.expect_popup(timeout=30000) as po: druck('#ggtb [data-tb="druck"]')
        w = po.value
        for _ in range(200):
            steps(1); time.sleep(0.2)
            if w.evaluate("!!document.querySelector('section.b.titel') && [...document.images].every(m => m.complete && m.naturalWidth > 0)"): break
        z = json.loads(w.evaluate("JSON.stringify({ art: [...document.querySelectorAll('section.b')].map(b => b.className), ueber: [...document.querySelectorAll('section.b')].map(b => b.scrollHeight - b.clientHeight), img: document.images.length, titel: document.body.innerText.slice(0, 300) })"))
        ck('the booklet: cover, a sheet per day, the row of the standpoint with „so soll es werden“, the sums', z['art'][0] == 'b titel' and 'b reihe' in z['art'] and 'b summe' in z['art'] and 'Mai bis Oktober 2026' in z['titel'] and J("GGTAGEBUCH.U.heft.soll") == 1, json.dumps(z, ensure_ascii=False)[:500])
        ck('nothing runs over the edge of a sheet', max(z['ueber']) <= 1, json.dumps(z['ueber'])); w.pdf(path=os.path.join(OUT, 'heft.pdf'), prefer_css_page_size=True, print_background=True); print('heft.pdf', os.path.getsize(os.path.join(OUT, 'heft.pdf')) // 1024, 'kB', flush=True); w.close()
        ck('the garden behind is as it was', J("[GAME.P.mode, GAME.P.tgt, GGANSICHT.vorherAn, GGTBBLICK.an]") == [Z['vor']['mode'], Z['vor']['tgt'], False, False], '')

    def datei():
        with pg.expect_download(timeout=60000) as dl: druck('#ggtb [data-tb="raus"]')
        p = os.path.join(OUT, dl.value.suggested_filename); dl.value.save_as(p); Z['zip'] = open(p, 'rb').read(); z = zipfile.ZipFile(io.BytesIO(Z['zip'])); n = z.namelist(); j = json.loads(z.read('tagebuch.json')); B = [q for q in n if q.startswith('bilder/')]
        ck('one file, a ZIP any computer opens: four photos with names one understands, the texts', z.testzip() is None and len(B) == 4 and any('2026-05-09_Fundament' in q for q in B) and 'Balken stehen' in z.read('Bautagebuch.txt').decode('utf-8-sig') and len(j['eintraege']) == 5, json.dumps(n))
        ck('no place in it anywhere', not any(b'Exif' in z.read(q) or b'GPS' in z.read(q) for q in B) and not any(w in json.dumps(j).lower() for w in ('gps', 'latitude')), ''); bild('21_gesichert')
        # everything thrown away, the file loaded: all is back, nothing twice
        E("(async () => { for (const e of GGTAGEBUCH.alle()) await GGTAGEBUCH.speicher.schreibe({ eintraege: [{ ...e, weg: Date.now(), geaendert: Date.now() }] }); GGTAGEBUCH.zeichne(); return 1; })()"); steps(1); ck('all thrown away', E("GGTAGEBUCH.alle().length") == 0, '')
        waehle('#ggtb [data-tb="rein"]', [{'name': 'Bautagebuch.zip', 'mimeType': 'application/zip', 'buffer': Z['zip']}]); warte("GGTAGEBUCH.alle().length === 5", 60); k = J("GGTAGEBUCH.alle()"); ck('the file loaded: every page is back', [e['titel'] for e in k] == [e['titel'] for e in sorted(j['eintraege'], key=lambda e: e['tag'])] and len(J("GGTAGEBUCH.standpunkte()")) == 1, '')
        waehle('#ggtb [data-tb="rein"]', [{'name': 'Bautagebuch.zip', 'mimeType': 'application/zip', 'buffer': Z['zip']}]); warte("/schon da/.test(document.querySelector('#ggtb .gg-tb-sag').textContent)", 30); ck('loaded twice, nothing is there twice', E("GGTAGEBUCH.alle().length") == 5, '')
        # another look into the browser's store: it is really there
        n = E("(async () => { const S = GGTBSPEICHER.mach(); await S.oeffne(); const L = S.eintraege().filter(e => !e.weg); const b = await S.bild(L.find(e => e.fotos.length).fotos[0].id); return [L.length, b ? b.size : 0]; })()"); ck('kept: a fresh look into the store finds five pages and the photos', n[0] == 5 and n[1] > 20000, json.dumps(n))

    def voll():
        # the browser's store takes nothing more
        E("window.TBalt = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (n, m) { if (m === 'readwrite') throw new DOMException('voll', 'QuotaExceededError'); return TBalt.call(this, n, m); }; 0")
        E("GGTAGEBUCH.oeffne({ seite: 'blatt', id: GGTAGEBUCH.alle()[1].id })"); steps(1); warte("document.querySelector('#ggtb [data-tb=\"stift\"]')"); druck('#ggtb [data-tb="stift"]'); warte("GGTAGEBUCH.U.edit"); pg.fill('#ggtb [data-f="text"]', 'Zwölf Balken, die Schalung, und auf dem Rückweg Regen.'); druck('#ggtb [data-tb="fertig"]'); warte("!GGTAGEBUCH.U.edit && !document.querySelector('#ggtb .gg-tb-note').hidden")
        t = E("document.querySelector('#ggtb .gg-tb-note').textContent"); ck('the store is full: said in words, the page is still there, a way out is offered', 'voll' in t and 'Als Datei sichern' in t and E("GGTAGEBUCH.alle()[1].text").startswith('Zwölf Balken, die') and E("GGTAGEBUCH.speicher.offen()") == 1, t); bild('22_speicher_voll')
        E("IDBDatabase.prototype.transaction = TBalt; 0"); druck('#ggtb [data-tb="nochmal"]'); warte("GGTAGEBUCH.speicher.offen() === 0"); ck('room again: written after all', E("GGTAGEBUCH.speicher.offen()") == 0 and E("document.querySelector('#ggtb .gg-tb-note').hidden"), '')
        waehle('#ggtb .gg-tb-kopf [data-tb="rein"]', [{'name': 'liste.zip', 'mimeType': 'application/zip', 'buffer': b'kein Tagebuch'}]); warte("/keine Tagebuch-Datei/.test(document.querySelector('#ggtb .gg-tb-sag').textContent)"); ck('a wrong file is refused in words', E("GGTAGEBUCH.alle().length") == 5, '')

    def garten():
        pg.keyboard.press('Escape'); warte("!GGTAGEBUCH.an"); steps(3); ck('Esc closes the book, the workplace is back', E("!document.body.dataset.ggtb && getComputedStyle(document.getElementById('ggtop')).display !== 'none'"), '')
        E(f"GGANSICHT.geh('vogel', {{ sofort: true, x: {Z['x']}, y: {Z['y']} }}); 0"); steps(6); E('GAME.shot()'); steps(2); p = J("(b => b && !b.hidden ? b.getBoundingClientRect() : null)(document.querySelector('#ggtbp button'))"); ck('a small camera point stands in the Vogelblick', bool(p), json.dumps(p)); bild('23_vogel_punkt')
        E("GG.waehle('bau', %d); 0" % Z['hut']); steps(3); t = E("(document.querySelector('#ggeig .gg-tb-teil') || {}).textContent || ''"); ck('the properties of the hut know its pages', '4 Seiten' in t and '33 Std.' in t, t); bild('24_eigenschaften'); E("GG.waehle(null); 0")
        E(f"GGANSICHT.geh('plan', {{ sofort: true, x: {Z['x']}, y: {Z['y']} }}); 0"); steps(8); n = E("document.querySelectorAll('#topsvg .gg-tb-p').length"); ck('… and in the plan, with the way one looked', n == 1, str(n)); bild('25_plan_punkt')
        s = J("GGTAGEBUCH.standpunkte()[0].kam"); q = J(f"(() => {{ GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({s['x']}, 0.1, {-s['y']}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")
        pg.mouse.move(*q); steps(1); pg.mouse.click(*q); steps(4); ck('a click on it opens the photos of that place', E("GGTBBLICK.an && GGTBBLICK.S.art === 'vergleich'"), json.dumps(q)); pg.keyboard.press('Escape'); steps(4); ck('and Esc leads back to the plan', E("!GGTBBLICK.an && GAME.P.mode") == 'top' and not E("document.body.dataset.ggtb"), str(E("GAME.P.mode")))
        # and there on foot, with the way back to the photos
        E("GGTAGEBUCH.vergleiche(GGTAGEBUCH.standpunkte()[0].id, 0)"); warte("GGTBBLICK.an"); steps(3); druck('#ggtbk [data-tbk="hin"]'); steps(8); w = J("({ m: GAME.P.mode, d: Math.hypot(GAME.P.x - GGTAGEBUCH.standpunkte()[0].kam.x, GAME.P.y - GGTAGEBUCH.standpunkte()[0].kam.y), yaw: Math.abs(GGTBKAM.wrap(GAME.P.yaw - GGTAGEBUCH.standpunkte()[0].kam.yaw)), buch: GGTAGEBUCH.an || GGTBBLICK.an, tasten: !!document.body.dataset.ggtb })")
        ck('„Hingehen“: on foot where the photo was taken, looking the same way', w['m'] == 'walk' and w['d'] < 0.6 and w['yaw'] < 1 and not w['buch'] and not w['tasten'], json.dumps(w)); lib.settle_light(pg); bild('26_hingehen')
        # a photo shows the garden of today: the large house someone tries out as an idea is away while the place is found, and stands again after it
        E("GAME.setPhase(999); GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(2); h = E("window.PHASE | 0"); e = J("GGTAGEBUCH.alle()[0].id"); E("GGTAGEBUCH.oeffne({ seite: 'blatt' })"); steps(1); E(f"GGTAGEBUCH.richte({json.dumps(e)}, 0); 0"); warte("GGTBBLICK.an"); steps(2)
        w = J("({ ph: window.PHASE | 0, haeuser: GGTBBLICK.heute().map(b => b.name), wahl: [...document.querySelectorAll('#ggtbk [data-tbk-wahl] option')].map(o => o.textContent) })"); pg.keyboard.press('Escape'); warte("!GGTBBLICK.an"); steps(1); w['danach'] = E("window.PHASE | 0"); pg.keyboard.press('Escape'); warte("!GGTAGEBUCH.an"); E("GAME.setPhase(0); 0"); steps(2)
        ck('today is the garden with the garage: an idea tried out on its slab is away meanwhile', h > 0 and w['ph'] == 0 and w['danach'] == h and 'Garage' in w['haeuser'] and 'Pavillon' not in w['haeuser'], json.dumps(w, ensure_ascii=False))

        # „Jahre“ moves the day of the year: the book ends it, and today is today
        if E("!!window.GGJAHRE"):
            E("GG.ansicht('vogel'); 0"); steps(2); d0 = E("DN.e0"); E("GGJAHRE.zeige(true); 0"); steps(4); a = E("GGJAHRE.an"); E("GGTAGEBUCH.oeffne({ seite: 'blatt' })"); steps(2); ck('the book ends „Jahre“', a and not E("GGJAHRE.an") and E("DN.e0") == d0, json.dumps([a, d0, E("DN.e0")])); pg.keyboard.press('Escape'); warte("!GGTAGEBUCH.an")

    # what the graphics card had to learn: by section, with the names – choosing a building and the plan bring some of their own, the diary none
    progr = lambda: J("Object.fromEntries(GAME.R.info.programs.map(p => [p.id, p.name]))")

    teil('szene', szene)
    for name, f in (('leer', leer), ('schreiben', schreiben), ('finden', finden), ('spaeter', spaeter), ('vergleichen', vergleichen), ('seiten', seiten), ('heft', heft), ('datei', datei), ('voll', voll), ('garten', garten)):
        a = progr(); teil(name, f); b = progr(); Z.setdefault('prog', {})[name] = [v for k, v in b.items() if k not in a]; print('programs', name, len(a), '->', len(b), Z['prog'][name], flush=True)
    eigen = {k: v for k, v in Z['prog'].items() if k != 'garten'}; ck('no shader program more for the book, the finding and the comparing', sum(len(v) for v in eigen.values()) <= 2, json.dumps(eigen))
    ck('nothing left this browser: no request to anywhere else, none that carries something', not fremd, json.dumps(fremd[:5]))
    pg.close(); ck.errors(errs); ck.done()
