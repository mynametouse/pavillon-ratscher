# the general garden planner: one's own photo beside the plan (src/grund/fotos/) – dropped on the garden with the notes of a phone, three rings dragged into place, the slider,
# before and after as one picture. The photos are drawn by the program itself: from a camera that is known, so that one can say whether it was found.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_fotos          (needs the website's pictures and models: extra/planer-fotos/tests.txt)
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_bild import bild as aufnahme
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
OUT = lib.out('planer_fotos'); ck = lib.Checks('planer_fotos'); errs = []
NOTIZEN = open(os.path.join(HIER, '..', 'planer', 'probe', 'fotos_notizen.js'), encoding='utf8').read().replace('export function', 'function')
# photos dropped on the garden: [JPEG as text, what the phone wrote (x, y in metres of the garden) or nothing]
WURF = "async L => {" + NOTIZEN + """
  const d = new DataTransfer(), o = GRUNDSTUECK.ort;
  L.forEach(([b64, n], i) => { let B = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const p = o.lat * Math.PI / 180; // (metres of a degree there, WGS84)
    if (n) B = mitNotizen(B, { lon: o.lon + n.x / (111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p)), lat: o.lat + n.y / (111132.95 - 559.85 * Math.cos(2 * p)), ...n });
    d.items.add(new File([B], `IMG_${i}.jpg`, { type: 'image/jpeg', lastModified: Date.UTC(2027, 4, 9, 10) })); });
  for (const t of ['dragover', 'drop']) document.querySelector('#stage canvas').dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d })); }"""

with lib.browser() as b:
    pg = b.new_context(viewport={'width': 1280, 'height': 631}, accept_downloads=True).new_page(); pg.set_default_timeout(90000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on"); pg.wait_for_timeout(800)
    E = lambda s, *a: pg.evaluate(s, *a)
    bild = lambda n: aufnahme(pg, OUT, n)
    ruhig = lambda: pg.wait_for_function("FOTOBUEHNE.B.an && !FOTOBUEHNE.B.alt && !GGTBBLICK.S.flug && !!FOTOBUEHNE.B.sig")
    kamera = lambda: E("(({ x, y, yaw, pitch }) => ({ x, y, yaw, pitch }))(GGTBBLICK.S.k)")
    def daneben(k): return ((k['x'] - W['x']) ** 2 + (k['y'] - W['y']) ** 2) ** .5, abs((k['yaw'] - W['yaw'] + 180) % 360 - 180)
    # the camera of the photo: a place of its own on this example, with the house and a tree before it (where a visitor starts may change). No trunk stands within ten metres: right before
    # the lens it would be somewhere else in the picture for every hand's breadth the camera is found beside the right place
    W = E("(() => { const [x, y, yaw] = [-4, -18.5, 0]; return { x, y, z: KERN.ground(x, y) + 1.6, yaw, pitch: -3, roll: 0, fov: 52 }; })()")
    E("GBAU.view('3d')"); foto = "(k => GGTBBLICK.modellbild(k, 4 / 3, 1600).split(',')[1])"
    pg.wait_for_function('DETAIL.ready') # (blades and grit in the ground come after the garden: a photo without them is another lawn than the plan it is compared with)
    E(foto, W); pg.wait_for_timeout(2500); J = E(foto, W) # (near trees come in full)
    handy = dict(x=W['x'] + 3.1, y=W['y'] - 2.2, genau=4.7, richtung=W['yaw'] + 9, b35=26, zeit='2027:06:01 17:10:00', w=1600, h=1200)

    # ---- dropped: the garden stands behind it as the phone says, three rings on what one knows ----
    E(WURF, [[J, handy]]); pg.wait_for_function('GGTBBLICK.an'); ruhig(); k = kamera(); bild('1-hineingezogen')
    ck('a photo dropped on the garden opens where the phone says it was taken', abs(k['x'] - handy['x']) < .05 and abs(k['y'] - handy['y']) < .05 and abs(k['yaw'] - handy['richtung']) < .1, k)
    R = E('FOTOBUEHNE.ringe'); ck('three rings lie on it, each with its name', len(R) == 3 and pg.locator('.gp-fo-ring b:visible').count() == 3, R)
    ck('what is to be done stands above', 'Zieh jeden Ring' in pg.inner_text('.gp-fo-tu'), pg.inner_text('.gg-tbk-kopf'))
    alt = {r['id'] for r in R}; pg.click('[data-gp-andere="0"]'); ruhig(); neu = {r['id'] for r in E('FOTOBUEHNE.ringe')}
    ck('„fehlt im Foto“ brings another one', len(neu) == 3 and len(alt - neu) == 1, [sorted(alt), sorted(neu)])
    for n in range(3):
        r = E('FOTOBUEHNE.ringe')[0]
        x, y = E("([W, p]) => { const b = GGTBKAM.bild(W, 4 / 3, p), s = GGTBBLICK.seite(b[0], b[1]), r = GGTBBLICK.S.el.getBoundingClientRect(); return [s[0] + r.left, s[1] + r.top]; }", [W, r['p']])
        pg.mouse.move(r['x'], r['y']); pg.mouse.down(); pg.mouse.move(r['x'] + 9, r['y'] + 4); pg.mouse.move(x, y, steps=3); pg.mouse.up(); ruhig()
    weg, dreh = daneben(kamera()); bild('2-drei-ringe')
    ck('three rings dragged into place find the camera', weg < .7 and dreh < 1.2 and 'Das passt' in pg.inner_text('.gp-fo-tu'), f'{weg:.2f} m, {dreh:.2f}°, {pg.inner_text(".gp-fo-tu")}')

    # ---- beside the plan ----
    pg.click('[data-tbk=fertig]'); pg.wait_for_function("GGTBBLICK.an && GGTBBLICK.S.art === 'vergleich' && !GGTBBLICK.S.flug"); pg.wait_for_timeout(500); bild('3-schieber')
    ck('done: photo and plan with the slider between them, the book stays shut', pg.locator('.gg-tbk-teiler i').is_visible() and not E('GGTAGEBUCH.an') and pg.inner_text('[data-tbk=zu]') == 'Garten')
    d = E("""async () => { const c = await FOTOBILD.blatt('neben'), b = Math.round(c.width * .47), T = [];
      // (made smaller by halves: every point is the mean of what lies there – picked out one by one the blades of the lawn differ more than the two pictures do)
      for (const l of [c.width * .017, c.width * .507]) { let q = c, r = [l, c.height * .12, b, c.height * .74], x; for (let w = 768; w >= 48; w /= 2) { const k = document.createElement('canvas'); k.width = w; k.height = w * .75; x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(q, ...r, 0, 0, w, w * .75); q = k; r = [0, 0, w, w * .75]; } T.push(x.getImageData(0, 0, 48, 36).data); }
      // how much the two differ when one is pushed over the other: least when not at all
      const D = (dx, dy) => { let s = 0; for (let y = 4; y < 32; y++) for (let X = 4; X < 44; X++) for (let q = 0; q < 3; q++) s += Math.abs(T[0][(y * 48 + X) * 4 + q] - T[1][((y + dy) * 48 + X + dx) * 4 + q]); return s / (28 * 40 * 3); };
      return [c.width, c.height, D(0, 0), D(3, 0), D(-3, 0), D(0, 3), D(0, -3)].map(v => Math.round(v * 10) / 10); }""")
    ck('on the sheet photo and plan show the same thing at the same place', d[0] > 2400 and d[2] < 24 and d[2] < min(d[3:]), d)
    pg.click('[data-gp-bild]'); pg.wait_for_selector('.gp-fo-schale canvas'); bild('4-als-bild')
    with pg.expect_download() as D: pg.click('.gp-fo-schale [data-gp-art=neben]')
    D.value.save_as(os.path.join(OUT, '5-vorher-nachher.jpg')); n = os.path.getsize(os.path.join(OUT, '5-vorher-nachher.jpg'))
    ck('before and after are saved as one picture', D.value.suggested_filename.startswith('Vorher-nachher-') and D.value.suggested_filename.endswith('2027-06-01.jpg') and n > 150000, f'{D.value.suggested_filename} {n}')
    pg.click('[data-tbk=zu]'); pg.wait_for_selector('#gpfotos .gp-fo-g img'); pg.wait_for_timeout(700); bild('6-fenster')
    ck('back in the garden the photo lies in „Vergleichen: Foto“', pg.locator('#gpfotos .gp-fo-g li').count() == 1 and pg.locator('#gpfotos [data-reiter=foto][aria-selected=true]').count() == 1)
    # (also where the letters are wider than those of the website)
    E("document.querySelector('#gpfotos').style.setProperty('--f-body', 'DejaVu Sans, Verdana, sans-serif')")
    rand = E("(() => { const a = document.querySelector('#gpfotos .gg-kopf-x').getBoundingClientRect(), b = document.querySelector('#gpfotos').getBoundingClientRect(); return b.right - a.right; })()"); ck('the head of the window holds all its tabs and the ×', rand >= 6, rand)

    # ---- one that knows nothing ----
    E(WURF, [[J, None]]); pg.wait_for_function("GGTBBLICK.an && GGTBBLICK.S.art === 'finden'"); ruhig()
    ck('a photo without a place asks for it', 'Zeig links im Plan' in pg.inner_text('.gp-fo-tu') and not E('FOTOBUEHNE.ringe.length'), pg.inner_text('.gp-fo-tu'))
    # eight metres north of where it began, the look to the north-east
    X, Y, blick = W['x'] + 2, W['y'] + 8, 40
    m = pg.locator('.gg-tbk-mini').bounding_box()
    punkt = lambda x, y: E("([x, y, b]) => { const m = document.querySelector('.gg-tbk-mini').viewBox.baseVal, p = GGTBBLICK.S.mini.zu(x, y); return [b.x + p[0] * b.width / m.width, b.y + p[1] * b.height / m.height]; }", [x, y, m])
    (ax, ay), (zx, zy) = punkt(X, Y), punkt(X + 12 * math.sin(math.radians(blick)), Y + 12 * math.cos(math.radians(blick)))
    pg.mouse.move(ax, ay); pg.mouse.down(); pg.mouse.move(zx, zy, steps=2); pg.mouse.up(); pg.wait_for_function('FOTOBUEHNE.ringe.length > 0'); k = kamera()
    ck('a click in the plan and a pull say where and which way', math.hypot(k['x'] - X, k['y'] - Y) < .6 and abs(k['yaw'] - blick) < 4, k)
    pg.click('[data-tbk=ab]'); pg.wait_for_selector('#gpfotos .gp-fo-g li:nth-child(2)')
    for _ in range(2): pg.locator('#gpfotos .gp-fo-weg').first.click(force=True); pg.wait_for_timeout(500)
    pg.wait_for_function("document.querySelectorAll('#gpfotos .gp-fo-g li').length === 1"); ck('× and a second click delete a photo', E('FOTOS.alle().length') == 1)
    ck('all of it lies in the store of this garden, nothing in that of the other one', E("""(async () => GP_WACHE.verstoesse.length === 0 && Object.keys(localStorage).every(k => k.startsWith('gp-')) && (await indexedDB.databases()).every(d => d.name.startsWith('gp-')))()"""),
       E("(async () => JSON.stringify([GP_WACHE.verstoesse, (await indexedDB.databases()).map(d => d.name)]))()"))
    ck.errors(errs); ck.done()
